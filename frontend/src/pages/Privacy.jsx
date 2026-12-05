import { Link } from 'react-router-dom';
import { ShieldCheck, HardDrive, Clock, Lock, ArrowLeft } from 'lucide-react';

const SECTIONS = [
  {
    title: '1. Overview',
    body: 'Adtech Corp is designed with privacy first. You can use our PDF, Image, Video, and Audio tools without creating an account or entering any payment details.',
  },
  {
    title: '2. Browser-Based Processing (Image & Audio Tools)',
    body: 'Our Image Editor and Audio Editor process your files directly inside your web browser using Canvas and the Web Audio API. Your images and audio files stay on your own device and are not uploaded to external cloud servers.',
  },
  {
    title: '3. Local Browser Cache (IndexedDB & localStorage)',
    body: 'To prevent losing your active work during page refreshes or tab switching, Adtech Corp stores active editor sessions, audio/media drafts, and task progress locally in your browser cache (IndexedDB and localStorage). This data stays strictly on your device until you clear it manually using the Reset or Delete Cache button.',
  },
  {
    title: '4. Temporary Server Processing (PDF & Video Tools)',
    body: 'Tools that require server-side engines (such as PDF merge/split/conversion and FFmpeg video encoding) temporarily upload your files to our server strictly to perform the requested operation. Temporary uploads and processed outputs are automatically deleted after approximately 2 hours.',
  },
  {
    title: '5. Optional Account Information',
    body: 'Creating an account is completely optional. If you choose to register, we store only your name, email address, securely hashed password (using bcrypt), and a basic log of your processed file history. We never store plain-text passwords.',
  },
  {
    title: '6. No Data Selling & No Third-Party Ads Tracking',
    body: 'We do not sell, rent, or trade your personal information or uploaded files to third parties. Your documents and media are never inspected manually or used to train AI models.',
  },
  {
    title: '7. Your Controls & Data Deletion',
    body: 'You can clear all locally cached editor files and task history at any time using the trash icon in the floating Task Widget or by clearing your browser site data. You can also log out anytime to clear your local authentication token.',
  },
  {
    title: '8. Policy Updates',
    body: 'We may revise this Privacy Policy as Adtech Corp grows and introduces new tools. Any updates will be reflected on this page with an updated effective date.',
  },
];

export default function Privacy() {
  return (
    <main className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="max-w-4xl mx-auto">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-600 hover:text-ilred mb-6"
        >
          <ArrowLeft size={16} /> Back to Home
        </Link>

        {/* Glassy Dark Header */}
        <div className="rounded-2xl bg-neutral-950 text-white p-8 shadow-xl border border-white/10 mb-8">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 px-3 py-1 rounded-full mb-3">
            <ShieldCheck size={14} /> Privacy First
          </div>
          <h1 className="text-3xl font-bold">Privacy Policy</h1>
          <p className="text-sm text-gray-400 mt-2">
            Last updated: December 2026 · Clear, simple explanation of how Adtech Corp handles your files.
          </p>
        </div>

        {/* Summary Cards */}
        <div className="grid sm:grid-cols-3 gap-4 mb-8">
          <div className="bg-white rounded-xl p-5 border border-gray-200 shadow-sm">
            <HardDrive className="text-ilred mb-2" size={20} />
            <p className="font-semibold text-gray-900 text-sm">Local Browser Cache</p>
            <p className="text-xs text-gray-600 mt-1">
              Active drafts stay on your device until you manually delete them.
            </p>
          </div>
          <div className="bg-white rounded-xl p-5 border border-gray-200 shadow-sm">
            <Clock className="text-ilred mb-2" size={20} />
            <p className="font-semibold text-gray-900 text-sm">2-Hour Auto-Cleanup</p>
            <p className="text-xs text-gray-600 mt-1">
              Server temp files for PDF & Video exports are deleted automatically.
            </p>
          </div>
          <div className="bg-white rounded-xl p-5 border border-gray-200 shadow-sm">
            <Lock className="text-ilred mb-2" size={20} />
            <p className="font-semibold text-gray-900 text-sm">No Data Selling</p>
            <p className="text-xs text-gray-600 mt-1">
              Your files are never shared, sold, or accessed by third parties.
            </p>
          </div>
        </div>

        {/* Policy Sections */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm divide-y divide-gray-100">
          {SECTIONS.map((sec) => (
            <section key={sec.title} className="p-6 sm:p-7">
              <h2 className="text-lg font-bold text-gray-900 mb-2">{sec.title}</h2>
              <p className="text-sm text-gray-600 leading-relaxed">{sec.body}</p>
            </section>
          ))}
        </div>

        <p className="text-center text-xs text-gray-500 mt-8">
          Please also review our{' '}
          <Link to="/terms" className="text-ilred font-semibold hover:underline">
            Terms & Conditions
          </Link>
          .
        </p>
      </div>
    </main>
  );
}