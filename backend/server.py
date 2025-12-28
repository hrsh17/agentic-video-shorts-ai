from fastapi import FastAPI, APIRouter, UploadFile, File, HTTPException, BackgroundTasks
from starlette.responses import FileResponse
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
from pathlib import Path
from datetime import datetime, timezone
import os
import uuid
import logging
import shutil

from processing.video_processor import VideoProcessor

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Models
class VideoJobCreate(BaseModel):
    filename: str

class VideoJob(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    filename: str
    status: str = "pending"  # pending, processing, completed, failed
    progress: int = 0
    message: str = ""
    clips_count: int = 0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Clip(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    job_id: str
    filename: str
    duration: float
    engagement_score: float
    thumbnail: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Routes
@api_router.get("/")
async def root():
    return {"message": "ViralClip API - AI-Powered Short Video Generator"}

@api_router.post("/upload", response_model=VideoJob)
async def upload_video(background_tasks: BackgroundTasks, file: UploadFile = File(...)):
    """Upload a video and start processing"""
    try:
        # Validate file
        if not file.filename.lower().endswith(('.mp4', '.mov', '.avi', '.mkv', '.webm')):
            raise HTTPException(status_code=400, detail="Unsupported file format. Use MP4, MOV, AVI, MKV, or WEBM")
        
        # Create job
        job_id = str(uuid.uuid4())
        upload_path = Path(ROOT_DIR) / "uploads" / f"{job_id}_{file.filename}"
        upload_path.parent.mkdir(parents=True, exist_ok=True)
        
        # Save uploaded file
        with open(upload_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        
        # Create job in database
        job = VideoJob(
            id=job_id,
            filename=file.filename,
            status="pending",
            message="Video uploaded successfully"
        )
        
        job_dict = job.model_dump()
        job_dict['created_at'] = job_dict['created_at'].isoformat()
        job_dict['updated_at'] = job_dict['updated_at'].isoformat()
        await db.video_jobs.insert_one(job_dict)
        
        # Start processing in background
        background_tasks.add_task(process_video_task, job_id, str(upload_path))
        
        return job
        
    except Exception as e:
        logger.error(f"Upload error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/jobs/{job_id}", response_model=VideoJob)
async def get_job(job_id: str):
    """Get job status"""
    job = await db.video_jobs.find_one({"id": job_id}, {"_id": 0})
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    if isinstance(job['created_at'], str):
        job['created_at'] = datetime.fromisoformat(job['created_at'])
    if isinstance(job['updated_at'], str):
        job['updated_at'] = datetime.fromisoformat(job['updated_at'])
    
    return job

@api_router.get("/jobs/{job_id}/clips", response_model=List[Clip])
async def get_clips(job_id: str):
    """Get generated clips for a job"""
    clips = await db.clips.find({"job_id": job_id}, {"_id": 0}).to_list(100)
    
    for clip in clips:
        if isinstance(clip['created_at'], str):
            clip['created_at'] = datetime.fromisoformat(clip['created_at'])
    
    return clips

@api_router.get("/clips/{clip_id}/download")
async def download_clip(clip_id: str):
    """Download a generated clip"""
    clip = await db.clips.find_one({"id": clip_id}, {"_id": 0})
    if not clip:
        raise HTTPException(status_code=404, detail="Clip not found")
    
    clip_path = Path(ROOT_DIR) / "outputs" / clip['filename']
    if not clip_path.exists():
        raise HTTPException(status_code=404, detail="Clip file not found")
    
    return FileResponse(clip_path, media_type="video/mp4", filename=clip['filename'])

@api_router.delete("/clips/{clip_id}")
async def delete_clip(clip_id: str):
    """Delete a clip"""
    clip = await db.clips.find_one({"id": clip_id}, {"_id": 0})
    if not clip:
        raise HTTPException(status_code=404, detail="Clip not found")
    
    # Delete file
    clip_path = Path(ROOT_DIR) / "outputs" / clip['filename']
    if clip_path.exists():
        clip_path.unlink()
    
    # Delete from database
    await db.clips.delete_one({"id": clip_id})
    
    return {"message": "Clip deleted successfully"}

@api_router.get("/jobs", response_model=List[VideoJob])
async def get_all_jobs():
    """Get all jobs"""
    jobs = await db.video_jobs.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    
    for job in jobs:
        if isinstance(job['created_at'], str):
            job['created_at'] = datetime.fromisoformat(job['created_at'])
        if isinstance(job['updated_at'], str):
            job['updated_at'] = datetime.fromisoformat(job['updated_at'])
    
    return jobs

async def process_video_task(job_id: str, video_path: str):
    """Background task to process video"""
    try:
        # Update job status
        await db.video_jobs.update_one(
            {"id": job_id},
            {"$set": {
                "status": "processing",
                "message": "Starting video analysis...",
                "updated_at": datetime.now(timezone.utc).isoformat()
            }}
        )
        
        # Initialize processor
        processor = VideoProcessor(job_id, video_path, db)
        
        # Process video
        clips = await processor.process()
        
        # Update job status
        await db.video_jobs.update_one(
            {"id": job_id},
            {"$set": {
                "status": "completed",
                "message": f"Generated {len(clips)} viral clips",
                "clips_count": len(clips),
                "progress": 100,
                "updated_at": datetime.now(timezone.utc).isoformat()
            }}
        )
        
    except Exception as e:
        logger.error(f"Processing error: {str(e)}")
        await db.video_jobs.update_one(
            {"id": job_id},
            {"$set": {
                "status": "failed",
                "message": f"Error: {str(e)}",
                "updated_at": datetime.now(timezone.utc).isoformat()
            }}
        )

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()