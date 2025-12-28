import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Zap, Scissors, Sparkles, TrendingUp, Clock, Download } from "lucide-react";
import { Button } from "@/components/ui/button";

const Home = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#09090b]">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 glass-card border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-2"
          >
            <Zap className="w-8 h-8 text-[#6366f1]" strokeWidth={1.5} />
            <span className="text-2xl font-bold" style={{ fontFamily: 'Syne, sans-serif' }}>ViralClip</span>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <Button
              data-testid="nav-get-started-btn"
              onClick={() => navigate('/upload')}
              className="btn-primary px-6 py-2 rounded-md text-white font-medium"
            >
              Get Started
            </Button>
          </motion.div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 px-6 overflow-hidden">
        {/* Background glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[800px] bg-[#6366f1] rounded-full blur-[150px] opacity-10"></div>
        
        <div className="max-w-6xl mx-auto relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center"
          >
            <h1 className="text-6xl md:text-7xl lg:text-8xl font-extrabold tracking-tight mb-6" style={{ fontFamily: 'Syne, sans-serif' }}>
              Turn Long Videos Into
              <span className="block mt-2 text-gradient">Viral Shorts</span>
            </h1>
            <p className="text-xl md:text-2xl text-zinc-400 max-w-3xl mx-auto mb-12 leading-relaxed">
              AI-powered video editor that automatically finds the most engaging moments,
              removes silence, adds captions, and creates perfect 9:16 clips for YouTube Shorts & Reels.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button
                data-testid="hero-create-clips-btn"
                onClick={() => navigate('/upload')}
                className="btn-primary px-8 py-6 text-lg rounded-md font-semibold"
              >
                <Zap className="w-5 h-5 mr-2" />
                Create Viral Clips
              </Button>
              <Button
                data-testid="hero-how-it-works-btn"
                variant="outline"
                className="px-8 py-6 text-lg rounded-md bg-transparent border-white/10 text-white hover:bg-white/5"
              >
                How It Works
              </Button>
            </div>
          </motion.div>

          {/* Feature Preview */}
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="mt-20"
          >
            <div className="glass-card rounded-xl p-2 glow-primary">
              <img
                src="https://images.unsplash.com/photo-1764557175375-9e2bea91530e?crop=entropy&cs=srgb&fm=jpg&q=85"
                alt="Video editing interface"
                className="w-full h-auto rounded-lg"
              />
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-6">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-5xl font-bold mb-4" style={{ fontFamily: 'Syne, sans-serif' }}>
              AI-Powered Editing
            </h2>
            <p className="text-xl text-zinc-400">Everything you need to create viral content</p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                icon: <Sparkles className="w-8 h-8" strokeWidth={1.5} />,
                title: "Smart AI Analysis",
                description: "Detects emotion, energy, and engagement peaks to find the best moments"
              },
              {
                icon: <Scissors className="w-8 h-8" strokeWidth={1.5} />,
                title: "Auto Silence Removal",
                description: "Removes all silent gaps and low-energy parts for maximum retention"
              },
              {
                icon: <TrendingUp className="w-8 h-8" strokeWidth={1.5} />,
                title: "9:16 Vertical Format",
                description: "Smart auto-framing keeps speakers centered in perfect vertical format"
              },
              {
                icon: <Zap className="w-8 h-8" strokeWidth={1.5} />,
                title: "Dynamic Captions",
                description: "Auto-generated captions perfectly synced with speech"
              },
              {
                icon: <Clock className="w-8 h-8" strokeWidth={1.5} />,
                title: "Fast Processing",
                description: "Get your viral clips in minutes, not hours"
              },
              {
                icon: <Download className="w-8 h-8" strokeWidth={1.5} />,
                title: "Export Ready",
                description: "Download high-quality MP4 files ready for upload"
              }
            ].map((feature, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.1 }}
                data-testid={`feature-card-${idx}`}
                className="glass-card p-8 rounded-xl hover:border-[#6366f1]/30 transition-all group"
              >
                <div className="text-[#6366f1] mb-4 group-hover:scale-110 transition-transform">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-semibold mb-2" style={{ fontFamily: 'Syne, sans-serif' }}>
                  {feature.title}
                </h3>
                <p className="text-zinc-400 leading-relaxed">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-6">
        <div className="max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="glass-card rounded-2xl p-12 text-center glow-primary"
          >
            <h2 className="text-4xl md:text-5xl font-bold mb-6" style={{ fontFamily: 'Syne, sans-serif' }}>
              Ready to Go Viral?
            </h2>
            <p className="text-xl text-zinc-400 mb-8 max-w-2xl mx-auto">
              Upload your long-form video and let AI create multiple viral-ready clips in minutes.
              100% free, no signup required.
            </p>
            <Button
              data-testid="cta-start-creating-btn"
              onClick={() => navigate('/upload')}
              className="btn-primary px-10 py-6 text-lg rounded-md font-semibold"
            >
              <Zap className="w-5 h-5 mr-2" />
              Start Creating Now
            </Button>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 py-8">
        <div className="max-w-6xl mx-auto px-6 text-center text-zinc-500">
          <p>© 2025 ViralClip. Powered by AI. Built for creators.</p>
        </div>
      </footer>
    </div>
  );
};

export default Home;