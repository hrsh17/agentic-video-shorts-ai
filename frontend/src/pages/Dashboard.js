import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, Download, Play, Sparkles, Clock, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import axios from "axios";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Dashboard = () => {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const [job, setJob] = useState(null);
  const [clips, setClips] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchJobStatus();
    const interval = setInterval(fetchJobStatus, 3000); // Poll every 3 seconds
    
    return () => clearInterval(interval);
  }, [jobId]);

  const fetchJobStatus = async () => {
    try {
      const response = await axios.get(`${API}/jobs/${jobId}`);
      setJob(response.data);
      
      if (response.data.status === 'completed') {
        fetchClips();
      }
      
      setLoading(false);
    } catch (error) {
      console.error('Error fetching job:', error);
      toast.error('Failed to fetch job status');
    }
  };

  const fetchClips = async () => {
    try {
      const response = await axios.get(`${API}/jobs/${jobId}/clips`);
      setClips(response.data);
    } catch (error) {
      console.error('Error fetching clips:', error);
    }
  };

  const downloadClip = async (clipId, filename) => {
    try {
      const response = await axios.get(`${API}/clips/${clipId}/download`, {
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      toast.success('Clip downloaded successfully');
    } catch (error) {
      console.error('Download error:', error);
      toast.error('Failed to download clip');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#09090b] flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-[#6366f1]/30 border-t-[#6366f1] rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-zinc-400">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#09090b] p-6">
      {/* Header */}
      <div className="max-w-7xl mx-auto mb-8">
        <Button
          data-testid="back-to-home-btn"
          onClick={() => navigate('/')}
          variant="ghost"
          className="text-zinc-400 hover:text-white mb-6"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Home
        </Button>
        
        <div className="flex items-center justify-between flex-wrap gap-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <h1 className="text-4xl font-bold mb-2" style={{ fontFamily: 'Syne, sans-serif' }}>
              Processing Dashboard
            </h1>
            <p className="text-lg text-zinc-400">{job?.filename}</p>
          </motion.div>
          
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex items-center gap-3"
          >
            <div className={`px-4 py-2 rounded-full text-sm font-medium ${
              job?.status === 'completed' ? 'bg-green-500/10 text-green-400' :
              job?.status === 'processing' ? 'bg-blue-500/10 text-blue-400 status-badge' :
              job?.status === 'failed' ? 'bg-red-500/10 text-red-400' :
              'bg-zinc-800 text-zinc-400'
            }`}>
              {job?.status.toUpperCase()}
            </div>
          </motion.div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto">
        {/* Processing Status */}
        {(job?.status === 'pending' || job?.status === 'processing') && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            data-testid="processing-status-card"
            className="glass-card rounded-xl p-8 mb-8"
          >
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 rounded-full bg-[#6366f1]/10 flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-[#6366f1] animate-pulse" />
              </div>
              <div>
                <h3 className="text-xl font-semibold" style={{ fontFamily: 'Syne, sans-serif' }}>
                  {job?.message}
                </h3>
                <p className="text-sm text-zinc-500">This may take a few minutes...</p>
              </div>
            </div>
            
            <Progress value={job?.progress || 0} className="h-2" />
            <p className="text-right text-sm text-zinc-500 mt-2">{job?.progress || 0}%</p>
          </motion.div>
        )}

        {/* Error State */}
        {job?.status === 'failed' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            data-testid="error-status-card"
            className="glass-card rounded-xl p-8 mb-8 border-red-500/20"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-red-500/10 flex items-center justify-center">
                <AlertCircle className="w-6 h-6 text-red-400" />
              </div>
              <div>
                <h3 className="text-xl font-semibold text-red-400" style={{ fontFamily: 'Syne, sans-serif' }}>
                  Processing Failed
                </h3>
                <p className="text-zinc-400 mt-1">{job?.message}</p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Completed - Clips Gallery */}
        {job?.status === 'completed' && clips.length > 0 && (
          <div>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-8"
            >
              <h2 className="text-3xl font-bold mb-4" style={{ fontFamily: 'Syne, sans-serif' }}>
                Generated Clips ({clips.length})
              </h2>
              <p className="text-zinc-400">
                Your viral-ready clips are ready! Download or preview them below.
              </p>
            </motion.div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {clips.map((clip, idx) => (
                <motion.div
                  key={clip.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.1 }}
                  data-testid={`clip-card-${idx}`}
                  className="clip-card glass-card rounded-xl overflow-hidden border border-white/10 hover:border-[#6366f1]/30"
                >
                  {/* Thumbnail/Preview */}
                  <div className="aspect-[9/16] bg-zinc-900 relative group">
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-16 h-16 rounded-full bg-[#6366f1]/20 group-hover:bg-[#6366f1]/30 flex items-center justify-center backdrop-blur-sm transition-all">
                        <Play className="w-8 h-8 text-[#6366f1]" fill="#6366f1" />
                      </div>
                    </div>
                    <div className="absolute top-4 right-4 px-3 py-1 bg-black/60 backdrop-blur-sm rounded-full text-xs font-medium">
                      Clip {idx + 1}
                    </div>
                  </div>
                  
                  {/* Info */}
                  <div className="p-4">
                    <div className="flex items-center gap-4 mb-4 text-sm text-zinc-500">
                      <div className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        <span>{Math.round(clip.duration)}s</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <TrendingUp className="w-4 h-4" />
                        <span>{Math.round(clip.engagement_score * 100)}%</span>
                      </div>
                    </div>
                    
                    <div className="flex gap-2">
                      <Button
                        data-testid={`download-clip-btn-${idx}`}
                        onClick={() => downloadClip(clip.id, clip.filename)}
                        className="flex-1 bg-[#6366f1] hover:bg-[#5558e3] text-white rounded-md"
                        size="sm"
                      >
                        <Download className="w-4 h-4 mr-1" />
                        Download
                      </Button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {/* Empty State */}
        {job?.status === 'completed' && clips.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card rounded-xl p-12 text-center"
          >
            <div className="w-16 h-16 rounded-full bg-zinc-800 flex items-center justify-center mx-auto mb-4">
              <Sparkles className="w-8 h-8 text-zinc-500" />
            </div>
            <h3 className="text-xl font-semibold mb-2" style={{ fontFamily: 'Syne, sans-serif' }}>
              No clips generated
            </h3>
            <p className="text-zinc-400">
              The AI couldn't detect engaging segments in this video. Try uploading a video with more dynamic content.
            </p>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;