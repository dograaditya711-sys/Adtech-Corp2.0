import { useLayoutEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import Tool from './pages/Tool';
import Split from './pages/Split';
import Editor from './pages/Editor';
import ImageEditor from './pages/ImageEditor';
import AudioEditor from './pages/AudioEditor';
import VideoEditor from './pages/VideoEditor';
import TextToPdf from './pages/TextToPdf';
import ResumeBuilder from './pages/ResumeBuilder';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import Register from './pages/Register';
import Terms from './pages/Terms';
import Privacy from './pages/Privacy';
import { AuthProvider } from './context/AuthContext';
import { TaskProvider } from './context/TaskContext';
import RequireAuth from './components/RequireAuth';
import FloatingTaskWidget from './components/FloatingTaskWidget';
import AudioTune from './pages/AudioTune';
import SocialDownloader from './pages/SocialDownloader';

function ScrollToTop() {
  const { pathname, search, hash } = useLocation();

  useLayoutEffect(() => {
    if (hash) {
      const target = document.querySelector(hash);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [pathname, search, hash]);

  return null;
}

export default function App() {
  return (
    <AuthProvider>
      <TaskProvider>
        <ScrollToTop />
        <Navbar />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/split" element={<Split />} />
          <Route path="/dashboard" element={<RequireAuth><Dashboard /></RequireAuth>} />
          <Route path="/edit" element={<RequireAuth><Editor /></RequireAuth>} />
          <Route path="/text-to-pdf" element={<RequireAuth><TextToPdf /></RequireAuth>} />
          <Route path="/resume-builder" element={<RequireAuth><ResumeBuilder /></RequireAuth>} />
          <Route path="/image-editor" element={<RequireAuth><ImageEditor /></RequireAuth>} />
          <Route path="/audio-editor" element={<RequireAuth><AudioEditor /></RequireAuth>} />
          <Route path="/video-editor" element={<RequireAuth><VideoEditor /></RequireAuth>} />
          <Route path="/login" element={<Login />} />
          <Route path="/audio-tune" element={<RequireAuth><AudioTune /></RequireAuth>} />
<Route path="/social-downloader" element={<RequireAuth><SocialDownloader /></RequireAuth>} />
          <Route path="/register" element={<Register />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/:tool" element={<RequireAuth><Tool /></RequireAuth>} />
        </Routes>
        <Footer />
        <FloatingTaskWidget />
      </TaskProvider>
    </AuthProvider>
  );
}