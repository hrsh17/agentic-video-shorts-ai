import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import axios from "axios";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ClipViewer = () => {
  const { clipId } = useParams();
  const navigate = useNavigate();
  const [clip, setClip] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchClip();
  }, [clipId]);

  const fetchClip = async () => {
    try {
      const response = await axios.get(`${API}/clips/${clipId}`);
      setClip(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching clip:', error);
      toast.error('Failed to load clip');
      setLoading(false);
    }
  };

  const downloadClip = async () => {
    try {
      const response = await axios.get(`${API}/clips/${clipId}/download`, {
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', clip.filename);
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
          <p className="text-zinc-400">Loading clip...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#09090b] p-6">
      <div className="max-w-4xl mx-auto">
        <Button
          onClick={() => navigate(-1)}
          variant="ghost"
          className="text-zinc-400 hover:text-white mb-6"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card rounded-xl overflow-hidden"
        >
          {/* Video Player */}
          <div className="aspect-[9/16] bg-zinc-900 max-w-md mx-auto">
            <video
              src={`${API}/clips/${clipId}/download`}
              controls
              className="w-full h-full"
            />
          </div>
          
          {/* Clip Info */}
          <div className="p-6">
            <h2 className="text-2xl font-bold mb-4" style={{ fontFamily: 'Syne, sans-serif' }}>
              {clip?.filename}
            </h2>
            
            <div className="flex gap-4 mb-6 text-sm text-zinc-400">
              <span>Duration: {Math.round(clip?.duration || 0)}s</span>
              <span>Engagement: {Math.round((clip?.engagement_score || 0) * 100)}%</span>
            </div>
            
            <Button
              onClick={downloadClip}
              className="btn-primary w-full py-3 rounded-md"
            >
              <Download className="w-5 h-5 mr-2" />
              Download Clip
            </Button>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default ClipViewer;