import { Link } from 'react-router-dom';
import { Scale, CheckCircle2, AlertTriangle, ArrowLeft } from 'lucide-react';

const SECTIONS = [
  {
    title: '1. Acceptance of Terms',
    body: 'By accessing or using Adtech Corp (including our PDF, Image, Video, and Audio tools), you agree to be bound by these Terms and Conditions. If you do not agree with any part of these terms, please stop using the website.',
  },
  {
    title: '2. Service Access',
    body: 'Adtech Corp provides document and media editing tools at no charge, without mandatory subscriptions. Most tools work without creating an account. Optional accounts are provided solely for tracking your recent file processing history.',
  },
  {
    title: '3. User Content & Intellectual Property',
    body: 'You retain 100% ownership and all rights to the files you upload, edit, or convert on Adtech Corp. You are solely responsible for ensuring that you have the legal right or permission to process, edit, or convert any PDF, image, video, or audio file you use with our tools.',
  },
  {
    title: '4. Prohibited Uses',
    body: 'You agree not to use Adtech Corp to process unlawful, harmful, or copyright-infringing material without authorization, upload malware or malicious scripts, attempt to bypass server limits, or disrupt the availability of the service through automated abuse.',
  },
  {
    title: '5. Temporary File Handling & No Permanent Storage',
    body: 'Adtech Corp is a processing tool, not a cloud backup service. Files uploaded for server-side processing (such as PDF tools and Video Editor exports) are stored temporarily and automatically removed after approximately 2 hours. Always download and back up your processed files immediately.',
  },
  {
    title: '6. Disclaimer of Warranties ("As-Is")',
    body: 'All tools on Adtech Corp are provided on an "as-is" and "as-available" basis without warranties of any kind. While we strive for accurate conversions and reliable exports, we do not guarantee error-free output, uninterrupted uptime, or compatibility with every corrupted or encrypted file format.',
  },
  {
    title: '7. Limitation of Liability',
    body: 'To the fullest extent permitted by law, Adtech Corp and its developers shall not be liable for any direct, indirect, incidental, or consequential damages, including data loss, file corruption, or business interruption resulting from your use of the platform.',
  },
  {
    title: '8. Changes to These Terms',
    body: 'We may update these Terms and Conditions from time to time as new tools and features are added. Continued use of Adtech Corp after updates constitutes your acceptance of the revised terms.',
  },
];

export default function Terms() {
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
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ilred bg-ilred/15 border border-ilred/30 px-3 py-1 rounded-full mb-3">
            <Scale size={14} /> Legal
          </div>
          <h1 className="text-3xl font-bold">Terms & Conditions</h1>
          <p className="text-sm text-gray-400 mt-2">
            Last updated: December 2026 · Effective immediately for all Adtech Corp tools.
          </p>
        </div>

        {/* Highlights */}
        <div className="grid sm:grid-cols-2 gap-4 mb-8">
          <div className="bg-white rounded-xl p-5 border border-gray-200 shadow-sm flex items-start gap-3">
            <CheckCircle2 className="text-emerald-500 shrink-0 mt-0.5" size={20} />
            <div>
              <p className="font-semibold text-gray-900 text-sm">You Own Your Files</p>
              <p className="text-xs text-gray-600 mt-1">
                Adtech Corp never claims ownership over your documents, images, videos, or audio tracks.
              </p>
            </div>
          </div>
          <div className="bg-white rounded-xl p-5 border border-gray-200 shadow-sm flex items-start gap-3">
            <AlertTriangle className="text-amber-500 shrink-0 mt-0.5" size={20} />
            <div>
              <p className="font-semibold text-gray-900 text-sm">Download Promptly</p>
              <p className="text-xs text-gray-600 mt-1">
                Server temp files auto-delete within 2 hours; always save your final output locally.
              </p>
            </div>
          </div>
        </div>

        {/* Content Sections */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm divide-y divide-gray-100">
          {SECTIONS.map((sec) => (
            <section key={sec.title} className="p-6 sm:p-7">
              <h2 className="text-lg font-bold text-gray-900 mb-2">{sec.title}</h2>
              <p className="text-sm text-gray-600 leading-relaxed">{sec.body}</p>
            </section>
          ))}
        </div>

        <p className="text-center text-xs text-gray-500 mt-8">
          Also read our{' '}
          <Link to="/privacy" className="text-ilred font-semibold hover:underline">
            Privacy Policy
          </Link>{' '}
          to learn how your files and local cache are handled.
        </p>
      </div>
    </main>
  );
}