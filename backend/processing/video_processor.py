import os
import cv2
import numpy as np
import librosa
import subprocess
from pathlib import Path
from typing import List, Dict, Tuple
import logging
import uuid
from datetime import datetime, timezone
import speech_recognition as sr
from pydub import AudioSegment
from pydub.silence import detect_nonsilent
from moviepy.editor import VideoFileClip, concatenate_videoclips, CompositeVideoClip, TextClip
import tempfile
import shutil

logger = logging.getLogger(__name__)

class VideoProcessor:
    def __init__(self, job_id: str, video_path: str, db):
        self.job_id = job_id
        self.video_path = video_path
        self.db = db
        self.root_dir = Path(__file__).parent.parent
        self.temp_dir = self.root_dir / "temp" / job_id
        self.output_dir = self.root_dir / "outputs"
        self.temp_dir.mkdir(parents=True, exist_ok=True)
        self.output_dir.mkdir(parents=True, exist_ok=True)
        
    async def process(self) -> List[str]:
        """Main processing pipeline"""
        try:
            await self.update_progress(10, "Extracting audio...")
            audio_path = await self.extract_audio()
            
            await self.update_progress(20, "Analyzing audio for energy and engagement...")
            audio_features = await self.analyze_audio(audio_path)
            
            await self.update_progress(40, "Transcribing speech...")
            transcript = await self.transcribe_audio(audio_path)
            
            await self.update_progress(60, "Detecting engaging segments...")
            segments = await self.detect_engaging_segments(audio_features, transcript)
            
            await self.update_progress(70, "Processing video clips...")
            clips = await self.generate_clips(segments)
            
            await self.update_progress(90, "Cleaning up temporary files...")
            await self.cleanup()
            
            return clips
            
        except Exception as e:
            logger.error(f"Processing error: {str(e)}")
            await self.cleanup()
            raise
    
    async def update_progress(self, progress: int, message: str):
        """Update job progress"""
        await self.db.video_jobs.update_one(
            {"id": self.job_id},
            {"$set": {
                "progress": progress,
                "message": message,
                "updated_at": datetime.now(timezone.utc).isoformat()
            }}
        )
    
    async def extract_audio(self) -> str:
        """Extract audio from video using FFmpeg"""
        audio_path = str(self.temp_dir / "audio.wav")
        
        cmd = [
            'ffmpeg', '-i', self.video_path,
            '-vn', '-acodec', 'pcm_s16le',
            '-ar', '16000', '-ac', '1',
            audio_path, '-y'
        ]
        
        subprocess.run(cmd, check=True, capture_output=True)
        return audio_path
    
    async def analyze_audio(self, audio_path: str) -> Dict:
        """Analyze audio for energy, pitch, and engagement signals"""
        # Load audio
        y, sr_rate = librosa.load(audio_path, sr=16000)
        
        # Calculate features
        # Energy (RMS)
        rms = librosa.feature.rms(y=y)[0]
        
        # Zero crossing rate (speech activity)
        zcr = librosa.feature.zero_crossing_rate(y)[0]
        
        # Spectral centroid (brightness/pitch)
        spectral_centroid = librosa.feature.spectral_centroid(y=y, sr=sr_rate)[0]
        
        # Tempo
        tempo, _ = librosa.beat.beat_track(y=y, sr=sr_rate)
        
        # Onset strength (sudden changes)
        onset_env = librosa.onset.onset_strength(y=y, sr=sr_rate)
        
        return {
            'rms': rms,
            'zcr': zcr,
            'spectral_centroid': spectral_centroid,
            'tempo': tempo,
            'onset_env': onset_env,
            'duration': len(y) / sr_rate
        }
    
    async def transcribe_audio(self, audio_path: str) -> List[Dict]:
        """Transcribe audio with approximate timestamps"""
        recognizer = sr.Recognizer()
        
        # Load audio
        audio = AudioSegment.from_wav(audio_path)
        
        # Split into chunks (30 seconds each)
        chunk_length_ms = 30000
        chunks = []
        
        for i in range(0, len(audio), chunk_length_ms):
            chunk = audio[i:i + chunk_length_ms]
            chunk_path = str(self.temp_dir / f"chunk_{i}.wav")
            chunk.export(chunk_path, format="wav")
            
            try:
                with sr.AudioFile(chunk_path) as source:
                    audio_data = recognizer.record(source)
                    text = recognizer.recognize_google(audio_data)
                    
                    chunks.append({
                        'start': i / 1000,
                        'end': (i + len(chunk)) / 1000,
                        'text': text
                    })
            except sr.UnknownValueError:
                # Could not understand audio
                pass
            except Exception as e:
                logger.warning(f"Transcription error for chunk {i}: {str(e)}")
        
        return chunks
    
    async def detect_engaging_segments(self, audio_features: Dict, transcript: List[Dict]) -> List[Dict]:
        """Detect the most engaging segments based on audio features and speech"""
        duration = audio_features['duration']
        rms = audio_features['rms']
        onset_env = audio_features['onset_env']
        
        # Calculate engagement score for each second
        hop_length = 512
        sr_rate = 16000
        time_per_frame = hop_length / sr_rate
        
        # Normalize features
        rms_norm = (rms - rms.min()) / (rms.max() - rms.min() + 1e-8)
        onset_norm = (onset_env - onset_env.min()) / (onset_env.max() - onset_env.min() + 1e-8)
        
        # Combine features for engagement score
        engagement = 0.6 * rms_norm + 0.4 * onset_norm
        
        # Apply smoothing
        from scipy.ndimage import gaussian_filter1d
        engagement_smooth = gaussian_filter1d(engagement, sigma=10)
        
        # Find peaks (high engagement moments)
        from scipy.signal import find_peaks
        peaks, properties = find_peaks(engagement_smooth, height=0.5, distance=int(60 / time_per_frame))
        
        # Create segments around peaks (60 seconds each)
        segments = []
        target_duration = 60  # seconds
        
        for peak in peaks[:5]:  # Top 5 segments
            peak_time = peak * time_per_frame
            start_time = max(0, peak_time - target_duration / 2)
            end_time = min(duration, start_time + target_duration)
            
            # Ensure minimum duration
            if end_time - start_time < 30:
                continue
            
            # Find relevant transcript
            segment_text = ""
            for trans in transcript:
                if trans['start'] >= start_time and trans['end'] <= end_time:
                    segment_text += " " + trans['text']
            
            segments.append({
                'start': start_time,
                'end': end_time,
                'engagement_score': float(engagement_smooth[peak]),
                'text': segment_text.strip()
            })
        
        # Sort by engagement score
        segments.sort(key=lambda x: x['engagement_score'], reverse=True)
        
        return segments[:3]  # Return top 3 segments
    
    async def generate_clips(self, segments: List[Dict]) -> List[str]:
        """Generate final video clips with 9:16 format, captions, and editing"""
        clips = []
        
        for idx, segment in enumerate(segments):
            try:
                clip_id = str(uuid.uuid4())
                output_filename = f"{self.job_id}_clip_{idx + 1}_{clip_id}.mp4"
                output_path = self.output_dir / output_filename
                
                # Load video
                video = VideoFileClip(self.video_path).subclip(segment['start'], segment['end'])
                
                # Convert to 9:16 (vertical format)
                target_width = 1080
                target_height = 1920
                
                # Calculate crop dimensions
                video_aspect = video.w / video.h
                target_aspect = target_width / target_height
                
                if video_aspect > target_aspect:
                    # Video is wider, crop width
                    new_width = int(video.h * target_aspect)
                    x_center = video.w / 2
                    x1 = int(x_center - new_width / 2)
                    video_cropped = video.crop(x1=x1, width=new_width)
                else:
                    # Video is taller, crop height
                    new_height = int(video.w / target_aspect)
                    y_center = video.h / 2
                    y1 = int(y_center - new_height / 2)
                    video_cropped = video.crop(y1=y1, height=new_height)
                
                # Resize to target resolution
                video_resized = video_cropped.resize((target_width, target_height))
                
                # Remove silence
                video_final = await self.remove_silence(video_resized, segment['start'])
                
                # Add simple caption overlay (using moviepy)
                if segment['text']:
                    caption_clip = TextClip(
                        segment['text'][:100] + "..." if len(segment['text']) > 100 else segment['text'],
                        fontsize=50,
                        color='white',
                        bg_color='rgba(0,0,0,0.6)',
                        size=(target_width - 100, None),
                        method='caption'
                    ).set_position(('center', 'bottom')).set_duration(min(5, video_final.duration))
                    
                    video_final = CompositeVideoClip([video_final, caption_clip])
                
                # Write output
                video_final.write_videofile(
                    str(output_path),
                    codec='libx264',
                    audio_codec='aac',
                    fps=30,
                    preset='medium',
                    logger=None
                )
                
                # Close clips
                video.close()
                video_final.close()
                
                # Save to database
                clip_data = {
                    'id': clip_id,
                    'job_id': self.job_id,
                    'filename': output_filename,
                    'duration': segment['end'] - segment['start'],
                    'engagement_score': segment['engagement_score'],
                    'created_at': datetime.now(timezone.utc).isoformat()
                }
                
                await self.db.clips.insert_one(clip_data)
                clips.append(clip_id)
                
            except Exception as e:
                logger.error(f"Error generating clip {idx}: {str(e)}")
                continue
        
        return clips
    
    async def remove_silence(self, video_clip, segment_start):
        """Remove silent parts from video"""
        try:
            # Extract audio from the clip
            audio_path = str(self.temp_dir / f"clip_audio_{segment_start}.wav")
            video_clip.audio.write_audiofile(audio_path, logger=None)
            
            # Load with pydub
            audio = AudioSegment.from_wav(audio_path)
            
            # Detect non-silent chunks (keep audio above -40dB)
            nonsilent_chunks = detect_nonsilent(audio, min_silence_len=500, silence_thresh=-40)
            
            if len(nonsilent_chunks) == 0:
                return video_clip
            
            # Create subclips for non-silent parts
            subclips = []
            for start_ms, end_ms in nonsilent_chunks:
                start_sec = start_ms / 1000
                end_sec = end_ms / 1000
                
                if end_sec - start_sec > 1:  # Keep chunks longer than 1 second
                    subclips.append(video_clip.subclip(start_sec, end_sec))
            
            if len(subclips) > 0:
                # Concatenate non-silent clips
                final_clip = concatenate_videoclips(subclips)
                return final_clip
            else:
                return video_clip
                
        except Exception as e:
            logger.warning(f"Could not remove silence: {str(e)}")
            return video_clip
    
    async def cleanup(self):
        """Clean up temporary files"""
        try:
            if self.temp_dir.exists():
                shutil.rmtree(self.temp_dir)
            
            # Remove original upload
            upload_path = Path(self.video_path)
            if upload_path.exists():
                upload_path.unlink()
                
        except Exception as e:
            logger.warning(f"Cleanup error: {str(e)}")