import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Upload as UploadIcon, ArrowLeft, Video, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import axios from "axios";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Upload = () => {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile && droppedFile.type.startsWith('video/')) {
      setFile(droppedFile);
    } else {
      toast.error('Please upload a video file');
    }
  };

  const handleFileSelect = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
    }
  };

  const handleUpload = async () => {
    if (!file) {
      toast.error('Please select a video file');
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await axios.post(`${API}/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      toast.success('Upload successful! Processing started...');
      navigate(`/dashboard/${response.data.id}`);
    } catch (error) {
      console.error('Upload error:', error);
      toast.error(error.response?.data?.detail || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#09090b] p-6">
      {/* Header */}
      <div className="max-w-4xl mx-auto mb-8">
        <Button
          data-testid="back-button"
          onClick={() => navigate('/')}
          variant="ghost"
          className="text-zinc-400 hover:text-white mb-6"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Home
        </Button>
        
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h1 className="text-4xl md:text-5xl font-bold mb-4" style={{ fontFamily: 'Syne, sans-serif' }}>
            Upload Your Video
          </h1>
          <p className="text-lg text-zinc-400">
            Upload a podcast, interview, lecture, or any long-form video. AI will analyze it and generate viral clips.
          </p>
        </motion.div>
      </div>

      {/* Upload Zone */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-4xl mx-auto"
      >
        <div
          data-testid="upload-dropzone"
          onDrop={handleDrop}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          className={`upload-zone glass-card rounded-xl p-12 border-2 border-dashed cursor-pointer ${
            dragOver ? 'drag-over' : 'border-white/10'
          }`}
        >
          <input
            data-testid="file-input"
            type="file"
            accept="video/*"
            onChange={handleFileSelect}
            className="hidden"
            id="file-upload"
          />
          
          <label htmlFor="file-upload" className="cursor-pointer block">
            <div className="flex flex-col items-center text-center">
              <div className="w-20 h-20 rounded-full bg-[#6366f1]/10 flex items-center justify-center mb-6">
                <UploadIcon className="w-10 h-10 text-[#6366f1]" strokeWidth={1.5} />
              </div>
              
              {file ? (
                <div className="mb-6">
                  <div className="flex items-center gap-3 glass-card px-6 py-4 rounded-lg mb-4">
                    <Video className="w-6 h-6 text-[#6366f1]" />
                    <div className="text-left">
                      <p className="font-medium">{file.name}</p>
                      <p className="text-sm text-zinc-500">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                    </div>
                  </div>
                  <p className="text-zinc-400">Drop another file to replace</p>
                </div>
              ) : (
                <div className="mb-6">
                  <h3 className="text-2xl font-semibold mb-2" style={{ fontFamily: 'Syne, sans-serif' }}>
                    Drop your video here
                  </h3>
                  <p className="text-zinc-400 text-lg">or click to browse</p>
                </div>
              )}
              
              <div className="flex flex-wrap gap-2 justify-center text-sm text-zinc-500">
                <span className="px-3 py-1 bg-zinc-900 rounded-full">MP4</span>
                <span className="px-3 py-1 bg-zinc-900 rounded-full">MOV</span>
                <span className="px-3 py-1 bg-zinc-900 rounded-full">AVI</span>
                <span className="px-3 py-1 bg-zinc-900 rounded-full">MKV</span>
                <span className="px-3 py-1 bg-zinc-900 rounded-full">WEBM</span>
              </div>
            </div>
          </label>
        </div>

        {/* Info Cards */}
        <div className="grid md:grid-cols-2 gap-6 mt-8">
          <div className="glass-card p-6 rounded-xl">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-lg bg-[#6366f1]/10 flex items-center justify-center flex-shrink-0">
                <AlertCircle className="w-5 h-5 text-[#6366f1]" />
              </div>
              <div>
                <h4 className="font-semibold mb-2" style={{ fontFamily: 'Syne, sans-serif' }}>Best Results</h4>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  Videos with clear speech, dynamic audio, and engaging content work best. Podcasts, interviews, and vlogs are ideal.
                </p>
              </div>
            </div>
          </div>
          
          <div className="glass-card p-6 rounded-xl">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-lg bg-[#d946ef]/10 flex items-center justify-center flex-shrink-0">
                <Video className="w-5 h-5 text-[#d946ef]" />
              </div>
              <div>
                <h4 className="font-semibold mb-2" style={{ fontFamily: 'Syne, sans-serif' }}>What Happens Next</h4>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  AI will analyze your video, detect engaging moments, remove silence, and generate 3-5 viral-ready clips in ~60 seconds each.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Upload Button */}
        {file && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-8 text-center"
          >
            <Button
              data-testid="start-processing-btn"
              onClick={handleUpload}
              disabled={uploading}
              className="btn-primary px-12 py-6 text-lg rounded-md font-semibold"
            >
              {uploading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2"></div>
                  Uploading...
                </>
              ) : (
                <>
                  <UploadIcon className="w-5 h-5 mr-2" />
                  Start Processing
                </>
              )}
            </Button>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
};

export default Upload;