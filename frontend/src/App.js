import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "sonner";
import "@/App.css";
import Home from "@/pages/Home";
import Upload from "@/pages/Upload";
import Dashboard from "@/pages/Dashboard";
import ClipViewer from "@/pages/ClipViewer";

function App() {
  return (
    <div className="App noise-bg">
      <Toaster position="top-right" theme="dark" />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/upload" element={<Upload />} />
          <Route path="/dashboard/:jobId" element={<Dashboard />} />
          <Route path="/clip/:clipId" element={<ClipViewer />} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;