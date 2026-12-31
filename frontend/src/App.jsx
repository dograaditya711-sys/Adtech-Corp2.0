import { Suspense, lazy, useEffect, useState } from 'react'; // <-- NAYA ADD KIYA (useState)
import { Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { TaskProvider } from './context/TaskContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import RequireAuth from './components/RequireAuth';
import FloatingTaskWidget from './components/FloatingTaskWidget';
import DownloadNotifyBridge from './components/DownloadNotifyBridge';
import IntroSplash from './components/IntroSplash'; // <-- NAYA ADD KIYA
// Home ko direct load rakha hai taaki app kholte hi turant open ho
import Home from './pages/Home';
import AppDownloadDock from './components/AppDownloadDock';
// Baaki saare heavy pages tabhi load honge jab user unhe kholega
const Tool = lazy(() => import('./pages/Tool'));
const Split = lazy(() => import('./pages/Split'));
const Editor = lazy(() => import('./pages/Editor'));
const ImageEditor = lazy(() => import('./pages/ImageEditor'));
const AudioEditor = lazy(() => import('./pages/AudioEditor'));
const VideoEditor = lazy(() => import('./pages/VideoEditor'));
const AudioTune = lazy(() => import('./pages/AudioTune'));
const TextToPdf = lazy(() => import('./pages/TextToPdf'));
const ResumeBuilder = lazy(() => import('./pages/ResumeBuilder'));
const SocialDownloader = lazy(() => import('./pages/SocialDownloader'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const Terms = lazy(() => import('./pages/Terms'));
const Privacy = lazy(() => import('./pages/Privacy'));

function PageLoader() {
  return (
    <div
      style={{
        minHeight: '70vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#0a0a0a',
        color: '#a1a1aa',
        fontSize: '14px',
      }}
    >
      Loading...
    </div>
  );
}

function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const target = document.querySelector(hash);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);

  return null;
}

export default function App() {
  // <-- NAYA ADD KIYA: Netflix-style Intro Splash
  const [showSplash, setShowSplash] = useState(() => {
    return !sessionStorage.getItem('adtech_splash_seen');
  });

  const handleSplashDone = () => {
    sessionStorage.setItem('adtech_splash_seen', '1');
    setShowSplash(false);
  };

  return (
    <>
      {showSplash && <IntroSplash onFinish={handleSplashDone} />}
      <AuthProvider>
        <TaskProvider>
          <ScrollToTop />
          <Navbar />
          <Suspense fallback={<PageLoader />}>
            <Routes>
              {/* Public Pages */}
              <Route path="/" element={<Home />} />
              <Route path="/split" element={<Split />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/terms" element={<Terms />} />
              <Route path="/privacy" element={<Privacy />} />

              {/* Protected Tool Pages */}
              <Route path="/dashboard" element={<RequireAuth><Dashboard /></RequireAuth>} />
              <Route path="/edit" element={<RequireAuth><Editor /></RequireAuth>} />
              <Route path="/text-to-pdf" element={<RequireAuth><TextToPdf /></RequireAuth>} />
              <Route path="/resume-builder" element={<RequireAuth><ResumeBuilder /></RequireAuth>} />
              <Route path="/image-editor" element={<RequireAuth><ImageEditor /></RequireAuth>} />
              <Route path="/audio-editor" element={<RequireAuth><AudioEditor /></RequireAuth>} />
              <Route path="/video-editor" element={<RequireAuth><VideoEditor /></RequireAuth>} />
              <Route path="/audio-tune" element={<RequireAuth><AudioTune /></RequireAuth>} />
              <Route path="/social-downloader" element={<RequireAuth><SocialDownloader /></RequireAuth>} />

              {/* Dynamic Catch-All Tool Route (Must Stay Last) */}
              <Route path="/:tool" element={<RequireAuth><Tool /></RequireAuth>} />
            </Routes>
          </Suspense>
          <Footer />
          <FloatingTaskWidget />
          <DownloadNotifyBridge />
          <AppDownloadDock />
        </TaskProvider>
      </AuthProvider>
    </>
  );
}