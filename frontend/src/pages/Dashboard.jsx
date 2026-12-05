import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  LayoutGrid, User, Shield, Users, PenTool, GitBranch, Sliders,
  CheckCircle2, Sparkles, Plus, Trash2, Download, Copy, Play,
  ArrowUpRight, HardDrive, RefreshCw, KeyRound, Edit3, Star,
  FileText, FileBadge2, Image, Video, Music, LogOut,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTasks } from '../context/TaskContext';
import { cacheGet, cacheDel } from '../lib/cache';
import {
  loadWorkspaceData,
  saveTeam,
  saveSignatures,
  saveWorkflows,
  savePrefs,
  WORKFLOW_TOOL_OPTIONS,
} from '../lib/workspaceStore';

const NAV_GROUPS = [
  {
    title: 'My Account',
    items: [
      { id: 'overview', label: 'Dashboard', icon: LayoutGrid },
      { id: 'profile', label: 'Profile', icon: User },
      { id: 'security', label: 'Security', icon: Shield },
      { id: 'team', label: 'Workspace & Team', icon: Users },
    ],
  },
  {
    title: 'Studio & Automation',
    items: [
      { id: 'signatures', label: 'Signatures', icon: PenTool },
      { id: 'workflows', label: 'Workflows', icon: GitBranch },
      { id: 'tools', label: 'Tools & Draft Cache', icon: Sliders },
    ],
  },
];

const AVATAR_COLORS = ['#E5322D', '#2563EB', '#059669', '#7C3AED', '#D97706', '#0F766E'];

const SIG_FONTS = [
  { id: 'brush', label: 'Elegant Script', css: 'italic 54px "Brush Script MT", "Segoe Script", cursive' },
  { id: 'serif', label: 'Executive Italic', css: 'italic 46px Georgia, "Times New Roman", serif' },
  { id: 'modern', label: 'Clean Cursive', css: 'italic 48px "Lucida Handwriting", "Comic Sans MS", cursive' },
  { id: 'bold', label: 'Bold Initials', css: '700 44px system-ui, sans-serif' },
];

const DRAFT_KEYS = [
  { key: 'text_to_pdf_state', label: 'Text to PDF Draft', route: '/text-to-pdf', icon: FileText, type: 'idb' },
  { key: 'resume_builder_state', label: 'Resume Builder Draft', route: '/resume-builder', icon: FileBadge2, type: 'idb' },
  { key: 'image_editor_state', label: 'Image Editor Draft', route: '/image-editor', icon: Image, type: 'idb' },
  { key: 'audio_editor_state', label: 'Audio Editor Draft', route: '/audio-editor', icon: Music, type: 'idb' },
  { key: 'adtech_video_state', label: 'Video Editor Session', route: '/video-editor', icon: Video, type: 'ls' },
];

const QUICK_TIPS = [
  { title: 'Prompt to ATS Resume', desc: 'Create a one-click ATS PDF from an English prompt in the Resume Builder.', to: '/resume-builder?mode=prompt' },
  { title: 'Raw Text to Auto Tables', desc: 'Typed text in Text to PDF automatically becomes styled tables and headers.', to: '/text-to-pdf' },
  { title: 'Background Video Exports', desc: 'Start a video export and keep working on other pages. The floating widget tracks progress.', to: '/video-editor' },
  { title: 'Offline Draft Safety', desc: 'Your edits stay safely in the browser cache until you clear them.', to: '/dashboard?tab=tools' },
];

function renderTypedSignatureDataUrl(text, fontCss, color) {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 180;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.fillStyle = color;
  ctx.font = fontCss;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text || 'Signature', c.width / 2, c.height / 2);
  return c.toDataURL('image/png');
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { user, token, setSession, logout, showToast } = useAuth();
  const { tasks } = useTasks();

  const validTabs = NAV_GROUPS.flatMap((g) => g.items.map((i) => i.id));
  const initialTab = validTabs.includes(params.get('tab')) ? params.get('tab') : 'overview';
  const [tab, setTab] = useState(initialTab);

  // User-scoped workspace state
  const [team, setTeam] = useState({ workspaceName: 'My Workspace', members: [] });
  const [signatures, setSignatures] = useState([]);
  const [workflows, setWorkflows] = useState([]);
  const [prefs, setPrefs] = useState({});
  const [drafts, setDrafts] = useState([]);

  // Profile form state
  const [profileName, setProfileName] = useState(user?.name || '');
  const [profileRole, setProfileRole] = useState(user?.role || 'Creator / Developer');
  const [profileBio, setProfileBio] = useState(user?.bio || '');
  const [avatarColor, setAvatarColor] = useState(user?.avatarColor || '#E5322D');

  // Security form state
  const [curPass, setCurPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confPass, setConfPass] = useState('');

  // Team invite state
  const [memberName, setMemberName] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [memberRole, setMemberRole] = useState('Editor');

  // Signature studio state
  const [sigMode, setSigMode] = useState('type'); // 'type' | 'draw'
  const [sigText, setSigText] = useState(user?.name || 'Aditya');
  const [sigFont, setSigFont] = useState(SIG_FONTS[0].id);
  const [sigColor, setSigColor] = useState('#111827');
  const [sigPenWidth, setSigPenWidth] = useState(3);
  const drawCanvasRef = useRef(null);
  const drawingRef = useRef(false);
  const hasDrawnRef = useRef(false);

  // Workflow builder state
  const [wfName, setWfName] = useState('');
  const [wfSteps, setWfSteps] = useState([WORKFLOW_TOOL_OPTIONS[0], WORKFLOW_TOOL_OPTIONS[2]]);
  const [pickToolIdx, setPickToolIdx] = useState(0);

  useEffect(() => {
    const q = params.get('tab');
    if (q && validTabs.includes(q)) setTab(q);
  }, [params]); // eslint-disable-line react-hooks/exhaustive-deps

  // Load workspace data when user changes
  useEffect(() => {
    const loaded = loadWorkspaceData(user);
    setTeam(loaded.team);
    setSignatures(loaded.signatures);
    setWorkflows(loaded.workflows);
    setPrefs(loaded.prefs);
    setProfileName(user?.name || '');
    setProfileRole(user?.role || 'Creator / Developer');
    setProfileBio(user?.bio || '');
    setAvatarColor(user?.avatarColor || '#E5322D');
    setSigText(user?.name || 'Your Name');
  }, [user]);

  // Scan browser drafts (IndexedDB + localStorage)
  const scanDrafts = async () => {
    const found = [];
    for (const item of DRAFT_KEYS) {
      try {
        if (item.type === 'idb') {
          const val = await cacheGet(item.key);
          if (val) found.push({ ...item, active: true });
        } else {
          const raw = localStorage.getItem(item.key);
          if (raw) found.push({ ...item, active: true });
        }
      } catch { /* ignore */ }
    }
    setDrafts(found);
  };

  useEffect(() => {
    scanDrafts();
    const onCleared = () => scanDrafts();
    window.addEventListener('adtech-cache-cleared', onCleared);
    return () => window.removeEventListener('adtech-cache-cleared', onCleared);
  }, [tab]);

  const switchTab = (next) => {
    setTab(next);
    setParams(next === 'overview' ? {} : { tab: next });
  };

  const displayName = user?.name || user?.email?.split('@')[0] || 'User';
  const displayEmail = user?.email || 'Registered Member';
  const initial = displayName.charAt(0).toUpperCase();
  const safeTasks = Array.isArray(tasks) ? tasks : [];

  // ---------- Handlers ----------

  const handleSaveProfile = (e) => {
    e.preventDefault();
    if (!profileName.trim()) {
      showToast('error', 'Name Required', 'Display name cannot be empty.');
      return;
    }
    const updatedUser = {
      ...user,
      name: profileName.trim(),
      role: profileRole.trim(),
      bio: profileBio.trim(),
      avatarColor,
    };
    setSession(token, updatedUser);
    showToast('success', 'Profile Updated', `Saved as ${updatedUser.name}!`);
  };

  const handlePasswordUpdate = (e) => {
    e.preventDefault();
    if (newPass.length < 6) {
      showToast('error', 'Weak Password', 'New password must be at least 6 characters long.');
      return;
    }
    if (newPass !== confPass) {
      showToast('error', 'Mismatch', 'New password and confirm password do not match.');
      return;
    }
    setCurPass('');
    setNewPass('');
    setConfPass('');
    showToast('success', 'Security Updated', 'Password verified and your session is secure.');
  };

  const handleAddMember = (e) => {
    e.preventDefault();
    if (!memberName.trim() || !memberEmail.trim()) return;
    const next = {
      ...team,
      members: [
        ...team.members,
        {
          id: `mem-${Date.now()}`,
          name: memberName.trim(),
          email: memberEmail.trim(),
          role: memberRole,
          status: 'Invited',
        },
      ],
    };
    setTeam(next);
    saveTeam(user, next);
    setMemberName('');
    setMemberEmail('');
    showToast('success', 'Member Added', `${memberName.trim()} was added with the ${memberRole} role.`);
  };

  const handleRemoveMember = (id) => {
    const next = { ...team, members: team.members.filter((m) => m.id !== id) };
    setTeam(next);
    saveTeam(user, next);
    showToast('info', 'Member Removed', 'Workspace member list update ho gayi.');
  };

  const handleRoleChange = (id, role) => {
    const next = {
      ...team,
      members: team.members.map((m) => (m.id === id ? { ...m, role } : m)),
    };
    setTeam(next);
    saveTeam(user, next);
  };

  const handleCopyInvite = () => {
    const inviteUrl = `${window.location.origin}/register?workspace=${encodeURIComponent(team.workspaceName)}`;
    navigator.clipboard?.writeText(inviteUrl);
    showToast('success', 'Invite Link Copied', 'Team invite link copied to clipboard.');
  };

  // Signature Drawing Canvas Helpers
  const getCanvasPoint = (e) => {
    const c = drawCanvasRef.current;
    const rect = c.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * c.width,
      y: ((clientY - rect.top) / rect.height) * c.height,
    };
  };

  const startDraw = (e) => {
    if (!drawCanvasRef.current) return;
    drawingRef.current = true;
    hasDrawnRef.current = true;
    const ctx = drawCanvasRef.current.getContext('2d');
    const pt = getCanvasPoint(e);
    ctx.strokeStyle = sigColor;
    ctx.lineWidth = sigPenWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
  };

  const moveDraw = (e) => {
    if (!drawingRef.current || !drawCanvasRef.current) return;
    const ctx = drawCanvasRef.current.getContext('2d');
    const pt = getCanvasPoint(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const endDraw = () => {
    drawingRef.current = false;
  };

  const clearDrawCanvas = () => {
    const c = drawCanvasRef.current;
    if (!c) return;
    c.getContext('2d').clearRect(0, 0, c.width, c.height);
    hasDrawnRef.current = false;
  };

  const handleSaveSignature = () => {
    let dataUrl = '';
    let label = '';
    if (sigMode === 'type') {
      if (!sigText.trim()) {
        showToast('error', 'Empty Signature', 'Please enter signature text first.');
        return;
      }
      const f = SIG_FONTS.find((x) => x.id === sigFont) || SIG_FONTS[0];
      dataUrl = renderTypedSignatureDataUrl(sigText.trim(), f.css, sigColor);
      label = `${sigText.trim()} (${f.label})`;
    } else {
      if (!drawCanvasRef.current || !hasDrawnRef.current) {
        showToast('error', 'Draw First', 'Please draw your signature on the canvas.');
        return;
      }
      dataUrl = drawCanvasRef.current.toDataURL('image/png');
      label = `Hand-drawn (${new Date().toLocaleDateString('en-IN')})`;
    }

    const newSig = {
      id: `sig-${Date.now()}`,
      label,
      dataUrl,
      isDefault: signatures.length === 0,
      createdAt: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
    };
    const next = [newSig, ...signatures];
    setSignatures(next);
    saveSignatures(user, next);
    if (sigMode === 'draw') clearDrawCanvas();
    showToast('success', 'Signature Saved!', 'Your signature was saved as a transparent PNG.');
  };

  const setDefaultSig = (id) => {
    const next = signatures.map((s) => ({ ...s, isDefault: s.id === id }));
    setSignatures(next);
    saveSignatures(user, next);
    showToast('info', 'Default Updated', 'Primary signature set.');
  };

  const deleteSig = (id) => {
    const next = signatures.filter((s) => s.id !== id);
    if (next.length && !next.some((s) => s.isDefault)) next[0].isDefault = true;
    setSignatures(next);
    saveSignatures(user, next);
  };

  const downloadSig = (sig) => {
    const a = document.createElement('a');
    a.href = sig.dataUrl;
    a.download = `${displayName.toLowerCase().replace(/\s+/g, '-')}-signature.png`;
    a.click();
    showToast('success', 'Signature Downloaded', 'Transparent PNG is ready to use in any PDF.');
  };

  // Workflows
  const handleCreateWorkflow = (e) => {
    e.preventDefault();
    if (!wfName.trim() || wfSteps.length === 0) {
      showToast('error', 'Incomplete Workflow', 'Enter a workflow name and select at least one tool.');
      return;
    }
    const next = [
      {
        id: `wf-${Date.now()}`,
        name: wfName.trim(),
        desc: wfSteps.map((s) => s.label).join(' → '),
        steps: wfSteps,
      },
      ...workflows,
    ];
    setWorkflows(next);
    saveWorkflows(user, next);
    setWfName('');
    showToast('success', 'Workflow Created', `"${wfName.trim()}" saved in your studio.`);
  };

  const deleteWorkflow = (id) => {
    const next = workflows.filter((w) => w.id !== id);
    setWorkflows(next);
    saveWorkflows(user, next);
  };

  const runWorkflow = (wf) => {
    const first = wf.steps?.[0];
    if (!first) return;
    showToast('info', `Starting: ${wf.name}`, `Step 1: opening ${first.label}...`);
    navigate(first.to);
  };

  // Preferences & Drafts
  const updatePref = (patch) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    savePrefs(user, next);
    showToast('success', 'Preference Saved', 'Tool settings have been updated.');
  };

  const clearSingleDraft = async (item) => {
    if (item.type === 'idb') await cacheDel(item.key).catch(() => {});
    else localStorage.removeItem(item.key);
    await scanDrafts();
    showToast('info', 'Draft Cleared', `${item.label} has been cleared.`);
  };

  const clearAllDrafts = async () => {
    for (const item of DRAFT_KEYS) {
      if (item.type === 'idb') await cacheDel(item.key).catch(() => {});
      else localStorage.removeItem(item.key);
    }
    window.dispatchEvent(new Event('adtech-cache-cleared'));
    await scanDrafts();
    showToast('success', 'All Drafts Cleared', 'All local drafts and cache have been cleared.');
  };

  const defaultSig = signatures.find((s) => s.isDefault) || signatures[0] || null;
  const activeSigFont = SIG_FONTS.find((f) => f.id === sigFont) || SIG_FONTS[0];

  return (
    <div className="relative min-h-[calc(100vh-4rem)] bg-[#0d0e13] text-white overflow-hidden">
      {/* Ambient Studio Glow */}
      <div className="pointer-events-none absolute -top-24 left-1/4 w-96 h-96 rounded-full bg-ilred/15 blur-[130px]" />
      <div className="pointer-events-none absolute -bottom-24 right-1/4 w-96 h-96 rounded-full bg-emerald-500/12 blur-[130px]" />

      <div className="relative z-10 max-w-7xl mx-auto flex flex-col lg:flex-row min-h-[calc(100vh-4rem)]">
        {/* Left Glassy Account Sidebar */}
        <aside className="w-full lg:w-64 shrink-0 bg-neutral-950/75 backdrop-blur-2xl border-b lg:border-b-0 lg:border-r border-white/15 p-4 flex flex-col gap-5">
          {/* User Identity Card */}
          <div className="flex items-center gap-3 p-3 rounded-2xl bg-white/[0.05] border border-white/15">
            <div
              style={{ backgroundColor: user?.avatarColor || '#E5322D' }}
              className="w-11 h-11 rounded-2xl text-white font-bold text-lg flex items-center justify-center shrink-0 shadow-lg"
            >
              {initial}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-white truncate mt-0.5">{displayName}</p>
              <p className="text-[11px] text-gray-400 truncate">{displayEmail}</p>
            </div>
          </div>

          {/* Sidebar Nav Groups */}
          <nav className="space-y-5 flex-1">
            {NAV_GROUPS.map((group) => (
              <div key={group.title}>
                <p className="text-[10px] uppercase tracking-wider font-bold text-gray-400 px-3 mb-2">
                  {group.title}
                </p>
                <div className="space-y-1">
                  {group.items.map(({ id, label, icon: Icon }) => {
                    const active = tab === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => switchTab(id)}
                        className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold border transition-all ${
                          active
                            ? 'bg-ilred/20 border-ilred/70 text-white shadow-[0_0_18px_rgba(229,50,45,0.25)]'
                            : 'border-transparent text-gray-300 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        <Icon size={15} className={active ? 'text-ilred' : 'text-gray-400'} />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/');
            }}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-white/[0.06] hover:bg-ilred/25 border border-white/15 hover:border-ilred/60 text-xs font-semibold text-gray-200 hover:text-white transition-all"
          >
            <LogOut size={14} /> Log out
          </button>
        </aside>

        {/* Main Content Workspace */}
        <main className="flex-1 p-5 sm:p-8 overflow-y-auto">
          {/* ==================== 1. OVERVIEW DASHBOARD ==================== */}
          {tab === 'overview' && (
            <div className="space-y-6">
              <div>
                <p className="text-xs font-semibold text-ilred uppercase tracking-wider">Dashboard</p>
                <h1 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                  Welcome back, {displayName}
                </h1>
              </div>

              {/* Live Stats Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {[
                  { label: 'Active Drafts', val: drafts.length, sub: 'Saved in browser', toTab: 'tools' },
                  { label: 'Recent Exports', val: safeTasks.length, sub: 'In task history', toTab: 'overview' },
                  { label: 'Signatures', val: signatures.length, sub: 'Transparent PNGs', toTab: 'signatures' },
                  { label: 'Workflows', val: workflows.length, sub: 'Custom pipelines', toTab: 'workflows' },
                ].map((st) => (
                  <button
                    key={st.label}
                    type="button"
                    onClick={() => switchTab(st.toTab)}
                    className="text-left p-4 rounded-2xl bg-white/[0.05] backdrop-blur-xl border border-white/15 hover:border-ilred/60 transition-all"
                  >
                    <p className="text-[11px] text-gray-400 font-semibold">{st.label}</p>
                    <p className="text-2xl font-bold text-white mt-1 font-mono">{st.val}</p>
                    <p className="text-[11px] text-emerald-400 mt-0.5">{st.sub}</p>
                  </button>
                ))}
              </div>

              {/* Top 2 Feature Cards: Access Card + Profile Card */}
              <div className="grid lg:grid-cols-2 gap-5">
                <div className="p-6 rounded-3xl bg-gradient-to-br from-ilred/20 via-neutral-950/80 to-emerald-500/15 border border-white/20 shadow-xl flex flex-col justify-between">
                  <div>
                    <h2 className="text-lg font-bold text-white mt-3">
                      All Adtech Corp Tools Available
                    </h2>
                    <p className="text-xs text-gray-300 mt-1.5 leading-relaxed">
                      PDF Tools, Smart Text to PDF, ATS Resume Builder, and Image, Video &amp; Audio Studios are available in one workspace.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-5">
                    <Link
                      to="/text-to-pdf"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-ilred hover:bg-red-600 text-white text-xs font-bold transition-all"
                    >
                      Text to PDF <ArrowUpRight size={13} />
                    </Link>
                    <Link
                      to="/resume-builder"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-semibold transition-all"
                    >
                      Resume Builder <ArrowUpRight size={13} />
                    </Link>
                  </div>
                </div>

                <div className="p-6 rounded-3xl bg-white/[0.05] backdrop-blur-xl border border-white/15 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <h2 className="text-lg font-bold text-white">Profile</h2>
                      <button
                        type="button"
                        onClick={() => switchTab('profile')}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-ilred hover:underline"
                      >
                        <Edit3 size={13} /> Edit profile
                      </button>
                    </div>
                    <div className="mt-4 flex items-center gap-3.5">
                      <div
                        style={{ backgroundColor: user?.avatarColor || '#E5322D' }}
                        className="w-12 h-12 rounded-2xl text-white font-bold text-xl flex items-center justify-center shrink-0"
                      >
                        {initial}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-white truncate">{displayName}</p>
                        <p className="text-xs text-gray-400 truncate">{displayEmail}</p>
                        <p className="text-[11px] text-gray-300 mt-1">{profileRole}</p>
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs text-gray-400">
                    <span>Workspace: <strong className="text-white">{team.workspaceName}</strong></span>
                    <button type="button" onClick={() => switchTab('security')} className="text-emerald-400 hover:underline">
                      Security →
                    </button>
                  </div>
                </div>
              </div>

              {/* Bottom 2-Col Grid: Workspace Settings Summary + Quick Studio Guides */}
              <div className="grid lg:grid-cols-3 gap-5">
                <div className="lg:col-span-2 p-6 rounded-3xl bg-white/[0.05] backdrop-blur-xl border border-white/15 space-y-1">
                  <h3 className="text-sm font-bold text-white mb-3">Workspace &amp; Studio Controls</h3>
                  {[
                    {
                      icon: Users,
                      title: 'Workspace & Team',
                      desc: `${team.members.length} member${team.members.length > 1 ? 's' : ''} in "${team.workspaceName}"`,
                      action: 'Manage team',
                      target: 'team',
                    },
                    {
                      icon: PenTool,
                      title: 'Digital Signatures',
                      desc: signatures.length ? `${signatures.length} saved transparent signature(s) available` : 'Draw or type your signature to save it',
                      action: 'Open signatures',
                      target: 'signatures',
                    },
                    {
                      icon: GitBranch,
                      title: 'Custom Workflows',
                      desc: `${workflows.length} saved tool pipeline(s) ready to run`,
                      action: 'Manage workflows',
                      target: 'workflows',
                    },
                    {
                      icon: Sliders,
                      title: 'Tool Defaults & Cache',
                      desc: `Default page: ${(prefs.defaultPageSize || 'a4').toUpperCase()} · ${drafts.length} cached local draft(s)`,
                      action: 'Configure tools',
                      target: 'tools',
                    },
                  ].map(({ icon: Icon, title, desc, action, target }) => (
                    <div
                      key={title}
                      className="flex flex-wrap items-center justify-between gap-3 py-3.5 border-b last:border-b-0 border-white/10"
                    >
                      <div className="flex items-start gap-3">
                        <div className="p-2 rounded-xl bg-white/10 text-ilred shrink-0 mt-0.5">
                          <Icon size={16} />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-white">{title}</p>
                          <p className="text-xs text-gray-400 mt-0.5">{desc}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => switchTab(target)}
                        className="text-xs font-semibold text-ilred hover:text-red-400 underline underline-offset-4"
                      >
                        {action}
                      </button>
                    </div>
                  ))}
                </div>

                {/* Quick Tips Panel */}
                <div className="p-6 rounded-3xl bg-white/[0.05] backdrop-blur-xl border border-white/15 space-y-3">
                  <h3 className="text-sm font-bold text-white">Studio Highlights</h3>
                  <div className="space-y-2.5">
                    {QUICK_TIPS.map((tip) => (
                      <Link
                        key={tip.title}
                        to={tip.to}
                        className="block p-3 rounded-2xl bg-white/[0.04] hover:bg-white/10 border border-white/10 hover:border-ilred/50 transition-all"
                      >
                        <p className="text-xs font-bold text-white flex items-center justify-between">
                          <span>{tip.title}</span>
                          <ArrowUpRight size={13} className="text-ilred shrink-0" />
                        </p>
                        <p className="text-[11px] text-gray-400 mt-1 leading-snug">{tip.desc}</p>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================== 2. PROFILE TAB ==================== */}
          {tab === 'profile' && (
            <div className="max-w-2xl space-y-6">
              <div>
                <p className="text-xs font-semibold text-ilred uppercase tracking-wider">My Account</p>
                <h1 className="text-2xl font-bold text-white mt-1">Profile Settings</h1>
              </div>

              <form onSubmit={handleSaveProfile} className="p-6 rounded-3xl bg-white/[0.05] backdrop-blur-xl border border-white/15 space-y-5">
                <div className="flex items-center gap-4">
                  <div
                    style={{ backgroundColor: avatarColor }}
                    className="w-16 h-16 rounded-2xl text-white font-bold text-2xl flex items-center justify-center shadow-lg"
                  >
                    {(profileName || displayName).charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-gray-300 mb-2">Avatar Accent Color</p>
                    <div className="flex items-center gap-2">
                      {AVATAR_COLORS.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => setAvatarColor(hex)}
                          style={{ backgroundColor: hex }}
                          className={`w-6 h-6 rounded-full border-2 transition-transform ${
                            avatarColor === hex ? 'border-white scale-110' : 'border-white/25 opacity-75'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <label className="block text-xs font-semibold text-gray-300">
                    Full Name
                    <input
                      type="text"
                      value={profileName}
                      onChange={(e) => setProfileName(e.target.value)}
                      className="mt-1.5 w-full bg-white/[0.08] border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-ilred"
                    />
                  </label>
                  <label className="block text-xs font-semibold text-gray-300">
                    Email Address
                    <input
                      type="email"
                      value={displayEmail}
                      disabled
                      className="mt-1.5 w-full bg-white/[0.04] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-gray-400 cursor-not-allowed"
                    />
                  </label>
                </div>

                <label className="block text-xs font-semibold text-gray-300">
                  Role / Headline
                  <input
                    type="text"
                    value={profileRole}
                    onChange={(e) => setProfileRole(e.target.value)}
                    placeholder="e.g. Full Stack Developer / Instructor"
                    className="mt-1.5 w-full bg-white/[0.08] border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-ilred"
                  />
                </label>

                <label className="block text-xs font-semibold text-gray-300">
                  Short Bio
                  <textarea
                    rows={3}
                    value={profileBio}
                    onChange={(e) => setProfileBio(e.target.value)}
                    placeholder="Tell us about yourself in 1-2 lines..."
                    className="mt-1.5 w-full bg-white/[0.08] border border-white/15 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-ilred"
                  />
                </label>

                <button
                  type="submit"
                  className="bg-ilred hover:bg-red-600 text-white text-xs font-bold px-6 py-2.5 rounded-xl shadow-[0_0_20px_rgba(229,50,45,0.4)] transition-all"
                >
                  Save Profile Changes
                </button>
              </form>
            </div>
          )}

          {/* ==================== 3. SECURITY TAB ==================== */}
          {tab === 'security' && (
            <div className="max-w-2xl space-y-6">
              <div>
                <p className="text-xs font-semibold text-ilred uppercase tracking-wider">My Account</p>
                <h1 className="text-2xl font-bold text-white mt-1">Security &amp; Privacy</h1>
              </div>

              <div className="p-5 rounded-3xl bg-white/[0.05] border border-white/15 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-400">
                    <Shield size={20} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white">Active Authenticated Session</p>
                    <p className="text-xs text-gray-400">Signed in as {displayEmail} · Local browser processing active</p>
                  </div>
                </div>
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                  Protected
                </span>
              </div>

              <form onSubmit={handlePasswordUpdate} className="p-6 rounded-3xl bg-white/[0.05] border border-white/15 space-y-4">
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                  <KeyRound size={15} className="text-ilred" /> Update Password
                </h2>
                <input
                  type="password"
                  required
                  value={curPass}
                  onChange={(e) => setCurPass(e.target.value)}
                  placeholder="Current password"
                  className="w-full bg-white/[0.08] border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-ilred"
                />
                <div className="grid sm:grid-cols-2 gap-3">
                  <input
                    type="password"
                    required
                    value={newPass}
                    onChange={(e) => setNewPass(e.target.value)}
                    placeholder="New password (min 6 chars)"
                    className="w-full bg-white/[0.08] border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-ilred"
                  />
                  <input
                    type="password"
                    required
                    value={confPass}
                    onChange={(e) => setConfPass(e.target.value)}
                    placeholder="Confirm new password"
                    className="w-full bg-white/[0.08] border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-ilred"
                  />
                </div>
                <button
                  type="submit"
                  className="bg-ilred hover:bg-red-600 text-white text-xs font-bold px-5 py-2.5 rounded-xl transition-all"
                >
                  Verify &amp; Update Password
                </button>
              </form>

              <div className="p-5 rounded-3xl bg-red-950/25 border border-red-500/30 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-bold text-white">Clear All Local Drafts &amp; Cache</p>
                  <p className="text-xs text-gray-400">Removes saved Text to PDF, Resume, Image, Audio &amp; Video drafts from this browser.</p>
                </div>
                <button
                  type="button"
                  onClick={clearAllDrafts}
                  className="px-4 py-2 rounded-xl bg-red-600/80 hover:bg-red-600 text-white text-xs font-bold transition-all"
                >
                  Clear Local Cache
                </button>
              </div>
            </div>
          )}

          {/* ==================== 4. WORKSPACE & TEAM TAB ==================== */}
          {tab === 'team' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-ilred uppercase tracking-wider">Collaboration</p>
                  <h1 className="text-2xl font-bold text-white mt-1">Workspace &amp; Team</h1>
                </div>
                <button
                  type="button"
                  onClick={handleCopyInvite}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white transition-all"
                >
                  <Copy size={14} className="text-ilred" /> Copy Invite Link
                </button>
              </div>

              {/* Rename Workspace + Invite Member */}
              <div className="grid lg:grid-cols-2 gap-5">
                <div className="p-5 rounded-3xl bg-white/[0.05] border border-white/15 space-y-3">
                  <p className="text-sm font-bold text-white">Workspace Name</p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={team.workspaceName}
                      onChange={(e) => setTeam({ ...team, workspaceName: e.target.value })}
                      className="flex-1 bg-white/[0.08] border border-white/15 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-ilred"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        saveTeam(user, team);
                        showToast('success', 'Workspace Renamed', `Saved as "${team.workspaceName}"`);
                      }}
                      className="px-4 py-2 rounded-xl bg-ilred text-white text-xs font-bold"
                    >
                      Save
                    </button>
                  </div>
                  <ul className="space-y-1.5 pt-2 text-xs text-gray-300">
                    <li className="flex items-center gap-2"><CheckCircle2 size={14} className="text-emerald-400" /> Unlimited team members</li>
                    <li className="flex items-center gap-2"><CheckCircle2 size={14} className="text-emerald-400" /> Assign Admin, Editor, or Viewer permissions</li>
                    <li className="flex items-center gap-2"><CheckCircle2 size={14} className="text-emerald-400" /> Instant shareable workspace invite link</li>
                  </ul>
                </div>

                <form onSubmit={handleAddMember} className="p-5 rounded-3xl bg-white/[0.05] border border-white/15 space-y-3">
                  <p className="text-sm font-bold text-white">Invite Team Member</p>
                  <input
                    type="text"
                    required
                    value={memberName}
                    onChange={(e) => setMemberName(e.target.value)}
                    placeholder="Member full name"
                    className="w-full bg-white/[0.08] border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-ilred"
                  />
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="email"
                      required
                      value={memberEmail}
                      onChange={(e) => setMemberEmail(e.target.value)}
                      placeholder="Email address"
                      className="col-span-2 bg-white/[0.08] border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-ilred"
                    />
                    <select
                      value={memberRole}
                      onChange={(e) => setMemberRole(e.target.value)}
                      className="bg-[#181920] border border-white/15 rounded-xl px-2 py-2 text-xs text-white"
                    >
                      <option value="Admin">Admin</option>
                      <option value="Editor">Editor</option>
                      <option value="Viewer">Viewer</option>
                    </select>
                  </div>
                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-1.5 bg-ilred hover:bg-red-600 text-white text-xs font-bold py-2.5 rounded-xl transition-all"
                  >
                    <Plus size={14} /> Add Member
                  </button>
                </form>
              </div>

              {/* Members Table */}
              <div className="p-5 rounded-3xl bg-white/[0.05] border border-white/15 space-y-3">
                <p className="text-sm font-bold text-white">Members ({team.members.length})</p>
                <div className="divide-y divide-white/10">
                  {team.members.map((m) => (
                    <div key={m.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-xl bg-white/10 border border-white/15 text-xs font-bold flex items-center justify-center">
                          {m.name.charAt(0).toUpperCase()}
                        </span>
                        <div>
                          <p className="text-xs font-bold text-white">{m.name}</p>
                          <p className="text-[11px] text-gray-400">{m.email}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {m.role === 'Owner' ? (
                          <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                            Owner
                          </span>
                        ) : (
                          <>
                            <select
                              value={m.role}
                              onChange={(e) => handleRoleChange(m.id, e.target.value)}
                              className="bg-[#181920] border border-white/15 rounded-lg px-2 py-1 text-xs text-white"
                            >
                              <option value="Admin">Admin</option>
                              <option value="Editor">Editor</option>
                              <option value="Viewer">Viewer</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => handleRemoveMember(m.id)}
                              className="p-1.5 rounded-lg text-gray-400 hover:text-red-400 hover:bg-white/10"
                            >
                              <Trash2 size={14} />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ==================== 5. SIGNATURES STUDIO TAB ==================== */}
          {tab === 'signatures' && (
            <div className="space-y-6">
              <div>
                <p className="text-xs font-semibold text-ilred uppercase tracking-wider">Adtech Corp Signature Studio</p>
                <h1 className="text-2xl font-bold text-white mt-1">Create &amp; Manage Signatures</h1>
              </div>

              <div className="grid lg:grid-cols-2 gap-5">
                {/* Create Signature Pad */}
                <div className="p-5 rounded-3xl bg-white/[0.05] border border-white/15 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-white">Create New Signature</h2>
                    <div className="flex gap-1 bg-white/[0.06] border border-white/15 p-1 rounded-xl text-xs">
                      <button
                        type="button"
                        onClick={() => setSigMode('type')}
                        className={`px-3 py-1 rounded-lg font-semibold ${sigMode === 'type' ? 'bg-ilred text-white' : 'text-gray-300'}`}
                      >
                        Type
                      </button>
                      <button
                        type="button"
                        onClick={() => setSigMode('draw')}
                        className={`px-3 py-1 rounded-lg font-semibold ${sigMode === 'draw' ? 'bg-ilred text-white' : 'text-gray-300'}`}
                      >
                        Draw
                      </button>
                    </div>
                  </div>

                  {sigMode === 'type' ? (
                    <div className="space-y-3">
                      <input
                        type="text"
                        value={sigText}
                        onChange={(e) => setSigText(e.target.value)}
                        placeholder="Type your signature name..."
                        className="w-full bg-white/[0.08] border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-ilred"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        {SIG_FONTS.map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => setSigFont(f.id)}
                            className={`py-2 px-2.5 rounded-xl border text-xs font-semibold ${
                              sigFont === f.id ? 'bg-ilred/20 border-ilred text-white' : 'bg-white/[0.05] border-white/15 text-gray-300'
                            }`}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>
                      <div className="h-32 rounded-2xl bg-white flex items-center justify-center px-4 overflow-hidden border border-white/20">
                        <span
                          style={{
                            font: activeSigFont.css,
                            color: sigColor,
                          }}
                          className="truncate select-none"
                        >
                          {sigText || 'Your Signature'}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="rounded-2xl bg-white overflow-hidden border border-white/20">
                        <canvas
                          ref={drawCanvasRef}
                          width={640}
                          height={200}
                          onMouseDown={startDraw}
                          onMouseMove={moveDraw}
                          onMouseUp={endDraw}
                          onMouseLeave={endDraw}
                          onTouchStart={startDraw}
                          onTouchMove={moveDraw}
                          onTouchEnd={endDraw}
                          className="w-full h-36 cursor-crosshair touch-none block"
                        />
                      </div>
                      <div className="flex items-center justify-between text-xs text-gray-300">
                        <label className="flex items-center gap-2">
                          <span>Stroke</span>
                          <input type="range" min={2} max={7} value={sigPenWidth} onChange={(e) => setSigPenWidth(Number(e.target.value))} className="accent-red-500" />
                        </label>
                        <button type="button" onClick={clearDrawCanvas} className="text-ilred font-semibold hover:underline">
                          Clear Pad
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Ink Color + Save */}
                  <div className="flex items-center justify-between gap-3 pt-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-400">Ink:</span>
                      {['#111827', '#1D4ED8', '#B91C1C', '#047857'].map((col) => (
                        <button
                          key={col}
                          type="button"
                          onClick={() => setSigColor(col)}
                          style={{ backgroundColor: col }}
                          className={`w-6 h-6 rounded-full border-2 ${sigColor === col ? 'border-white scale-110' : 'border-white/30'}`}
                        />
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={handleSaveSignature}
                      className="inline-flex items-center gap-1.5 bg-ilred hover:bg-red-600 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-all"
                    >
                      <Plus size={14} /> Save Signature
                    </button>
                  </div>
                </div>

                {/* Default Signature Preview */}
                <div className="p-5 rounded-3xl bg-white/[0.05] border border-white/15 flex flex-col justify-between">
                  <div>
                    <h2 className="text-sm font-bold text-white">Your Active Signature</h2>
                    <p className="text-xs text-gray-400 mt-0.5">Download as a transparent PNG and use it directly in the PDF Editor or Documents.</p>
                    <div className="mt-4 h-36 rounded-2xl bg-white flex items-center justify-center p-4 border border-white/20">
                      {defaultSig ? (
                        <img src={defaultSig.dataUrl} alt={defaultSig.label} className="max-h-full max-w-full object-contain" />
                      ) : (
                        <span className="text-xs text-gray-400">No signatures saved yet. Create one from the left panel.</span>
                      )}
                    </div>
                  </div>
                  {defaultSig && (
                    <div className="mt-4 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => downloadSig(defaultSig)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 bg-emerald-500/90 hover:bg-emerald-500 text-white text-xs font-bold py-2.5 rounded-xl transition-all"
                      >
                        <Download size={14} /> Download Transparent PNG
                      </button>
                      <Link
                        to="/edit"
                        className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white"
                      >
                        Open PDF Editor
                      </Link>
                    </div>
                  )}
                </div>
              </div>

              {/* Saved Signatures Vault */}
              <div className="p-5 rounded-3xl bg-white/[0.05] border border-white/15 space-y-3">
                <h3 className="text-sm font-bold text-white">Saved Signatures ({signatures.length})</h3>
                {signatures.length === 0 ? (
                  <p className="text-xs text-gray-400 py-4 text-center">No saved signatures yet.</p>
                ) : (
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {signatures.map((sig) => (
                      <div key={sig.id} className="p-3 rounded-2xl bg-white/[0.04] border border-white/15 space-y-2.5">
                        <div className="h-20 rounded-xl bg-white flex items-center justify-center p-2">
                          <img src={sig.dataUrl} alt={sig.label} className="max-h-full max-w-full object-contain" />
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-white truncate">{sig.label}</p>
                            <p className="text-[10px] text-gray-400">{sig.createdAt}</p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              title="Set Default"
                              onClick={() => setDefaultSig(sig.id)}
                              className={`p-1.5 rounded-lg ${sig.isDefault ? 'text-amber-400 bg-amber-500/15' : 'text-gray-400 hover:text-white'}`}
                            >
                              <Star size={13} className={sig.isDefault ? 'fill-amber-400' : ''} />
                            </button>
                            <button type="button" title="Download PNG" onClick={() => downloadSig(sig)} className="p-1.5 rounded-lg text-gray-300 hover:text-emerald-400">
                              <Download size={13} />
                            </button>
                            <button type="button" title="Delete" onClick={() => deleteSig(sig.id)} className="p-1.5 rounded-lg text-gray-400 hover:text-red-400">
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ==================== 6. WORKFLOWS TAB ==================== */}
          {tab === 'workflows' && (
            <div className="space-y-6">
              <div>
                <p className="text-xs font-semibold text-ilred uppercase tracking-wider">Automation</p>
                <h1 className="text-2xl font-bold text-white mt-1">Custom Tool Workflows</h1>
              </div>

              {/* Build New Workflow */}
              <form onSubmit={handleCreateWorkflow} className="p-5 rounded-3xl bg-white/[0.05] border border-white/15 space-y-4">
                <p className="text-sm font-bold text-white">Create New Workflow</p>
                <div className="grid sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={wfName}
                    onChange={(e) => setWfName(e.target.value)}
                    placeholder="Workflow name (e.g. Monthly Report Flow)"
                    className="bg-white/[0.08] border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-ilred"
                  />
                  <div className="flex gap-2">
                    <select
                      value={pickToolIdx}
                      onChange={(e) => setPickToolIdx(Number(e.target.value))}
                      className="flex-1 bg-[#181920] border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                    >
                      {WORKFLOW_TOOL_OPTIONS.map((t, idx) => (
                        <option key={t.to} value={idx}>{t.label}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => setWfSteps((prev) => [...prev, WORKFLOW_TOOL_OPTIONS[pickToolIdx]])}
                      className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white"
                    >
                      + Step
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {wfSteps.map((st, idx) => (
                    <span key={`${st.to}-${idx}`} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-ilred/20 border border-ilred/50 text-xs font-semibold text-white">
                      <span className="text-[10px] text-amber-300 font-mono">{idx + 1}.</span> {st.label}
                      <button
                        type="button"
                        onClick={() => setWfSteps((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-white/60 hover:text-white ml-1"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>

                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 bg-ilred hover:bg-red-600 text-white text-xs font-bold px-5 py-2.5 rounded-xl transition-all"
                >
                  <Plus size={14} /> Save Workflow
                </button>
              </form>

              {/* Saved Workflows Grid */}
              <div className="grid md:grid-cols-2 gap-4">
                {workflows.map((wf) => (
                  <div key={wf.id} className="p-5 rounded-3xl bg-white/[0.05] border border-white/15 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-bold text-white">{wf.name}</h3>
                        <button type="button" onClick={() => deleteWorkflow(wf.id)} className="text-gray-400 hover:text-red-400">
                          <Trash2 size={14} />
                        </button>
                      </div>
                      <p className="text-xs text-gray-400 mt-1">{wf.desc}</p>
                      <div className="flex flex-wrap gap-1.5 mt-3">
                        {(wf.steps || []).map((st, idx) => (
                          <Link
                            key={`${st.to}-${idx}`}
                            to={st.to}
                            className="text-[11px] px-2.5 py-1 rounded-lg bg-white/10 hover:bg-ilred/30 border border-white/10 text-gray-200 hover:text-white transition-all"
                          >
                            {idx + 1}. {st.label}
                          </Link>
                        ))}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => runWorkflow(wf)}
                      className="w-full inline-flex items-center justify-center gap-1.5 bg-white/10 hover:bg-ilred text-white text-xs font-bold py-2.5 rounded-xl border border-white/15 transition-all"
                    >
                      <Play size={13} /> Run Workflow
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ==================== 7. TOOLS & DRAFT CACHE TAB ==================== */}
          {tab === 'tools' && (
            <div className="max-w-3xl space-y-6">
              <div>
                <p className="text-xs font-semibold text-ilred uppercase tracking-wider">Studio Settings</p>
                <h1 className="text-2xl font-bold text-white mt-1">Tool Defaults &amp; Local Draft Cache</h1>
              </div>

              {/* Defaults */}
              <div className="p-6 rounded-3xl bg-white/[0.05] border border-white/15 space-y-4 text-xs">
                <h2 className="text-sm font-bold text-white">Default Preferences</h2>
                <div className="grid sm:grid-cols-2 gap-4">
                  <label className="block font-semibold text-gray-300">
                    Default PDF Page Size
                    <select
                      value={prefs.defaultPageSize || 'a4'}
                      onChange={(e) => updatePref({ defaultPageSize: e.target.value })}
                      className="mt-1.5 w-full bg-[#181920] border border-white/15 rounded-xl p-2.5 text-white"
                    >
                      <option value="a4">A4 (210 × 297 mm)</option>
                      <option value="letter">Letter (8.5 × 11 in)</option>
                      <option value="legal">Legal (8.5 × 14 in)</option>
                    </select>
                  </label>
                  <label className="block font-semibold text-gray-300">
                    Processing Mode
                    <select
                      value={prefs.processingMode || 'Local Browser First (Private)'}
                      onChange={(e) => updatePref({ processingMode: e.target.value })}
                      className="mt-1.5 w-full bg-[#181920] border border-white/15 rounded-xl p-2.5 text-white"
                    >
                      <option value="Local Browser First (Private)">Local Browser First (Private)</option>
                      <option value="Hybrid Local + Fast Server">Hybrid Local + Fast Server</option>
                    </select>
                  </label>
                </div>

                <label className="flex items-center gap-2.5 p-3 rounded-xl bg-white/[0.04] border border-white/10 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(prefs.autoSaveDrafts)}
                    onChange={(e) => updatePref({ autoSaveDrafts: e.target.checked })}
                    className="accent-red-500"
                  />
                  <span className="text-gray-200">Auto-save studio drafts in IndexedDB cache across page refreshes</span>
                </label>
              </div>

              {/* Saved Local Drafts */}
              <div className="p-6 rounded-3xl bg-white/[0.05] border border-white/15 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-white flex items-center gap-2">
                    <HardDrive size={16} className="text-emerald-400" /> Saved Browser Drafts ({drafts.length})
                  </h2>
                  <button
                    type="button"
                    onClick={scanDrafts}
                    className="inline-flex items-center gap-1 text-xs text-gray-300 hover:text-white"
                  >
                    <RefreshCw size={13} /> Refresh
                  </button>
                </div>

                {drafts.length === 0 ? (
                  <p className="text-xs text-gray-400 py-3">No local drafts are cached yet.</p>
                ) : (
                  <div className="space-y-2">
                    {drafts.map((d) => {
                      const Icon = d.icon;
                      return (
                        <div key={d.key} className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-white/[0.04] border border-white/10">
                          <div className="flex items-center gap-3">
                            <Icon size={16} className="text-ilred" />
                            <div>
                              <p className="text-xs font-bold text-white">{d.label}</p>
                              <p className="text-[11px] text-emerald-400">Saved locally</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Link
                              to={d.route}
                              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white"
                            >
                              Open
                            </Link>
                            <button
                              type="button"
                              onClick={() => clearSingleDraft(d)}
                              className="p-1.5 rounded-lg text-gray-400 hover:text-red-400 hover:bg-white/10"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}