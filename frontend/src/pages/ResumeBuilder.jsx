import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  FileBadge2, Sparkles, Wand2, Download, Loader2, Plus, Trash2, User,
  Briefcase, FolderGit2, GraduationCap, Wrench, Award, CheckCircle2,
  AlertCircle, ShieldCheck, Upload, Save, Eye, PenLine, FileText,
} from 'lucide-react';
import {
  RESUME_TEMPLATES,
  RESUME_ACCENTS,
  RESUME_FONTS,
  RESUME_SIZES,
  EMPTY_RESUME,
  RESUME_DEMOS,
  PROMPT_EXAMPLES,
  parsePromptToResume,
  analyzeAtsScore,
  layoutResume,
  drawResumePage,
  generateResumePdfBlob,
} from '../lib/resumeEngine';
import { useTasks } from '../context/TaskContext';
import { cacheGet, cacheSet, cacheDel } from '../lib/cache';

const RESUME_CACHE_KEY = 'resume_builder_state';

const DEF_OPTS = {
  template: 'executive',
  accent: 'blue',
  font: 'sans',
  pageSize: 'a4',
  paper: 'white',
  density: 1,
};

const FORM_SECTIONS = [
  ['profile', 'Profile', User],
  ['experience', 'Work', Briefcase],
  ['projects', 'Projects', FolderGit2],
  ['education', 'Education', GraduationCap],
  ['skills', 'Skills', Wrench],
  ['extras', 'Extras', Award],
];

function ResumePageCanvas({ pageOps, layout, pageNumber, totalPages }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!ref.current) return;
    drawResumePage(ref.current, pageOps, layout, 1.35);
  }, [pageOps, layout]);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[11px] text-gray-400 px-1">
        <span className="font-mono">Page {pageNumber} of {totalPages}</span>
        <span>{Math.round(layout.W)} × {Math.round(layout.H)} pt</span>
      </div>
      <canvas
        ref={ref}
        className="w-full max-w-[590px] mx-auto block rounded-lg shadow-[0_22px_55px_rgba(0,0,0,0.75)] border border-white/15"
      />
    </div>
  );
}

function DarkInput({ label, value, onChange, placeholder = '' }) {
  return (
    <label className="block text-xs font-semibold text-gray-300">
      {label}
      <input
        type="text"
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="mt-1 w-full bg-white/[0.07] border border-white/15 rounded-xl px-3 py-2 text-white text-xs placeholder:text-gray-500 focus:outline-none focus:border-ilred"
      />
    </label>
  );
}

export default function ResumeBuilder() {
  const { startTask, updateTask, finishTask, failTask } = useTasks();
  const [params] = useSearchParams();

  const [mode, setMode] = useState('prompt'); // 'prompt' | 'editor'
  const [sec, setSec] = useState('profile');
  const [view, setView] = useState('split'); // 'edit' | 'split' | 'preview'
  const [promptText, setPromptText] = useState('');
  const [data, setData] = useState(RESUME_DEMOS[0].data);
  const [opts, setOpts] = useState(DEF_OPTS);
  const [skillInput, setSkillInput] = useState('');
  const [certInput, setCertInput] = useState('');
  const [langInput, setLangInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');

  const restoredRef = useRef(false);
  const saveTimerRef = useRef(null);

  const updOpt = (patch) => setOpts((prev) => ({ ...prev, ...patch }));
  const updField = (key, val) => setData((prev) => ({ ...prev, [key]: val }));

  // URL query params (?mode=prompt&tpl=ats)
  useEffect(() => {
    const m = params.get('mode');
    const tpl = params.get('tpl');
    if (m === 'prompt' || m === 'editor') setMode(m);
    if (tpl && RESUME_TEMPLATES.some((t) => t.id === tpl)) {
      setOpts((prev) => ({ ...prev, template: tpl }));
    }
  }, [params]);

  // IndexedDB cache restore
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const saved = await cacheGet(RESUME_CACHE_KEY);
        if (active && saved) {
          if (saved.data) setData({ ...EMPTY_RESUME, ...saved.data });
          if (saved.opts) setOpts((prev) => ({ ...DEF_OPTS, ...saved.opts, template: params.get('tpl') || saved.opts.template || prev.template }));
          if (typeof saved.promptText === 'string') setPromptText(saved.promptText);
        }
      } catch { /* ignore */ }
      restoredRef.current = true;
    })();

    const onCleared = () => {
      setData(EMPTY_RESUME);
      setPromptText('');
      setStatusMsg('');
    };
    window.addEventListener('adtech-cache-cleared', onCleared);
    return () => {
      active = false;
      window.removeEventListener('adtech-cache-cleared', onCleared);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-save to IndexedDB cache
  useEffect(() => {
    if (!restoredRef.current) return;
    clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      cacheSet(RESUME_CACHE_KEY, { data, opts, promptText }).catch(() => {});
    }, 350);
    return () => clearTimeout(saveTimerRef.current);
  }, [data, opts, promptText]);

  const layout = useMemo(() => {
    try {
      return layoutResume(data, opts);
    } catch {
      return layoutResume(EMPTY_RESUME, opts);
    }
  }, [data, opts]);

  const ats = useMemo(() => analyzeAtsScore(data), [data]);

  const handleGenerateFromPrompt = () => {
    if (!promptText.trim()) {
      setError('Write a prompt or select a sample prompt above.');
      return;
    }
    const parsed = parsePromptToResume(promptText);
    setData(parsed);
    setError('');
    setStatusMsg('Your professional resume is ready! You can now fine-tune it in the Manual Editor.');
  };

  const handleClear = () => {
    setData(EMPTY_RESUME);
    setPromptText('');
    setStatusMsg('');
    setError('');
    cacheDel(RESUME_CACHE_KEY).catch(() => {});
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify({ data, opts }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(data.fullName || 'resume').replace(/\s+/g, '-').toLowerCase()}-backup.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  const handleImportJson = async (f) => {
    if (!f) return;
    try {
      const parsed = JSON.parse(await f.text());
      if (parsed.data) setData({ ...EMPTY_RESUME, ...parsed.data });
      if (parsed.opts) setOpts({ ...DEF_OPTS, ...parsed.opts });
      setMode('editor');
      setStatusMsg('JSON backup restored!');
      setError('');
    } catch {
      setError('Please select a valid resume JSON file.');
    }
  };

  const handleDownloadPdf = async () => {
    if (!data.fullName?.trim()) {
      setError('Please enter at least a full name.');
      return;
    }
    setBusy(true);
    setError('');
    const safeName =
      `${data.fullName || 'resume'}-${opts.template}`
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'resume';
    const outName = `${safeName}.pdf`;

    const taskId = startTask({
      title: `Building ${outName}`,
      type: 'pdf',
      route: '/resume-builder',
      locationLabel: 'Resume Builder',
      detail: 'Generating ATS-friendly vector PDF...',
    });

    setTimeout(async () => {
      try {
        updateTask(taskId, { progress: 50, detail: 'Rendering resume pages...' });
        const { blob, pageCount, mode: pdfMode } = generateResumePdfBlob(data, opts);
        const cacheKey = `task_out_${taskId}_0`;
        await cacheSet(cacheKey, blob);

        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = outName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 5000);

        const kb = Math.max(1, Math.round(blob.size / 1024));
        const info = `${outName} (${pageCount}p · ${kb} KB · ${pdfMode})`;
        setStatusMsg(info);
        finishTask(taskId, info, [{ name: outName, cacheKey }]);
      } catch (e) {
        const msg = 'PDF export fail: ' + e.message;
        setError(msg);
        failTask(taskId, msg);
      } finally {
        setBusy(false);
      }
    }, 30);
  };

  // Array section helpers
  const addExp = () =>
    updField('experience', [
      ...data.experience,
      { id: `exp-${Date.now()}`, role: '', company: '', location: '', duration: '', bullets: [''] },
    ]);

  const updateExp = (id, patch) =>
    updField('experience', data.experience.map((e) => (e.id === id ? { ...e, ...patch } : e)));

  const removeExp = (id) =>
    updField('experience', data.experience.filter((e) => e.id !== id));

  const addProject = () =>
    updField('projects', [
      ...data.projects,
      { id: `prj-${Date.now()}`, name: '', tech: '', link: '', bullets: [''] },
    ]);

  const updateProject = (id, patch) =>
    updField('projects', data.projects.map((p) => (p.id === id ? { ...p, ...patch } : p)));

  const removeProject = (id) =>
    updField('projects', data.projects.filter((p) => p.id !== id));

  const addEdu = () =>
    updField('education', [
      ...data.education,
      { id: `edu-${Date.now()}`, degree: '', institution: '', duration: '', score: '' },
    ]);

  const updateEdu = (id, patch) =>
    updField('education', data.education.map((e) => (e.id === id ? { ...e, ...patch } : e)));

  const removeEdu = (id) =>
    updField('education', data.education.filter((e) => e.id !== id));

  const addSkillsFromInput = () => {
    const items = skillInput.split(/[,|]+/).map((s) => s.trim()).filter(Boolean);
    if (!items.length) return;
    const merged = Array.from(new Set([...data.skills, ...items]));
    updField('skills', merged);
    setSkillInput('');
  };

  return (
    <div className="relative flex flex-col lg:flex-row min-h-[calc(100vh-4rem)] lg:h-[calc(100vh-4rem)] bg-[#0d0e13] text-white overflow-hidden">
      {/* Ambient Studio Glow */}
      <div className="pointer-events-none absolute -top-24 left-1/4 w-96 h-96 rounded-full bg-ilred/15 blur-[130px]" />
      <div className="pointer-events-none absolute -bottom-24 right-1/3 w-96 h-96 rounded-full bg-emerald-500/12 blur-[130px]" />

      {/* Left: Prompt / Manual Editor + Exact Multi-Page Preview */}
      <section className="relative z-10 flex-1 flex flex-col min-w-0">
        {/* Top Glass Bar */}
        <div className="flex flex-wrap items-center gap-2 bg-neutral-950/70 backdrop-blur-2xl border-b border-white/15 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <FileBadge2 className="text-ilred" size={18} />
            <span className="font-bold text-white tracking-tight">Resume Builder</span>
            <span className="text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded-full">
              ATS PRO
            </span>
          </div>

          {/* Primary Mode Switch: Prompt vs Manual Editor */}
          <div className="flex items-center gap-1 bg-white/[0.06] border border-white/15 rounded-xl p-1 text-xs">
            <button
              type="button"
              onClick={() => setMode('prompt')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg font-semibold transition-all ${
                mode === 'prompt' ? 'bg-ilred text-white shadow' : 'text-gray-300 hover:text-white'
              }`}
            >
              <Wand2 size={12} /> Prompt to Resume
            </button>
            <button
              type="button"
              onClick={() => setMode('editor')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg font-semibold transition-all ${
                mode === 'editor' ? 'bg-ilred text-white shadow' : 'text-gray-300 hover:text-white'
              }`}
            >
              <PenLine size={12} /> Manual Editor
            </button>
          </div>

          {/* View Switcher */}
          <div className="flex items-center gap-1 ml-auto bg-white/[0.06] border border-white/15 rounded-xl p-1 text-xs">
            {[
              ['edit', 'Edit', PenLine],
              ['split', 'Split', FileText],
              ['preview', 'Preview', Eye],
            ].map(([k, lbl, Icon]) => (
              <button
                key={k}
                type="button"
                onClick={() => setView(k)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold transition-all ${
                  view === k ? 'bg-white/20 text-white' : 'text-gray-300 hover:text-white'
                }`}
              >
                <Icon size={12} /> <span className="hidden sm:inline">{lbl}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportJson}
            title="Save JSON Backup"
            className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white transition-all"
          >
            <Save size={13} className="text-emerald-400" />
            <span className="hidden xl:inline">Save JSON</span>
          </button>

          <label
            title="Load JSON Backup"
            className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white cursor-pointer transition-all"
          >
            <Upload size={13} className="text-ilred" />
            <span className="hidden xl:inline">Load</span>
            <input type="file" accept=".json" hidden onChange={(e) => handleImportJson(e.target.files[0])} />
          </label>

          <button
            type="button"
            onClick={handleClear}
            title="Reset Resume"
            className="p-1.5 rounded-xl bg-white/5 hover:bg-ilred/30 border border-white/10 text-gray-300 hover:text-white transition-all"
          >
            <Trash2 size={15} />
          </button>
        </div>

        {/* Instant Demo Strip */}
        <div className="flex flex-wrap items-center gap-2 px-4 py-2 bg-white/[0.03] border-b border-white/10 text-xs">
          <span className="text-gray-400 inline-flex items-center gap-1 font-semibold">
            <Sparkles size={13} className="text-ilred" /> Ready Resumes:
          </span>
          {RESUME_DEMOS.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => { setData(d.data); setMode('editor'); setStatusMsg(`Loaded ${d.label} template.`); }}
              className="px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-ilred/25 border border-white/15 hover:border-ilred/60 text-gray-200 hover:text-white transition-all"
            >
              {d.label}
            </button>
          ))}
          <span className="ml-auto text-[11px] font-mono text-gray-300">
            ATS Score:{' '}
            <span className={ats.score >= 80 ? 'text-emerald-400 font-bold' : ats.score >= 60 ? 'text-amber-300 font-bold' : 'text-red-400 font-bold'}>
              {ats.score}% ({ats.grade})
            </span>{' '}
            · {layout.pages.length}p
          </span>
        </div>

        {/* Workspace: Input/Form + Exact WYSIWYG Preview */}
        <div
          className="flex-1 min-h-0 overflow-auto p-4 grid gap-4"
          style={{
            gridTemplateColumns: view === 'split' ? 'repeat(auto-fit, minmax(320px, 1fr))' : '1fr',
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.07) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        >
          {/* Left Pane: Prompt Mode OR Tabbed Manual Form */}
          {view !== 'preview' && (
            <div className="flex flex-col rounded-2xl bg-neutral-950/75 backdrop-blur-xl border border-white/15 overflow-hidden shadow-xl min-h-[440px]">
              {mode === 'prompt' ? (
                <div className="flex flex-col h-full p-4 space-y-3">
                  <div>
                    <h2 className="text-sm font-bold text-white flex items-center gap-1.5">
                      <Wand2 size={15} className="text-ilred" /> Describe yourself to get an instant resume
                    </h2>
                    <p className="text-[11px] text-gray-400 mt-0.5">
                      Write your name, role, phone, email, skills, education, projects &amp; experience in English.
                    </p>
                  </div>

                  {/* Quick Prompt Starters */}
                  <div className="flex flex-wrap gap-1.5">
                    {PROMPT_EXAMPLES.map((ex) => (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => {
                          setPromptText(ex.prompt);
                          setData(parsePromptToResume(ex.prompt));
                          setStatusMsg(`"${ex.label}" resume generated!`);
                        }}
                        className="text-[11px] px-2.5 py-1 rounded-lg bg-white/[0.07] hover:bg-ilred/25 border border-white/15 text-gray-200 hover:text-white transition-all"
                      >
                        Try: {ex.label}
                      </button>
                    ))}
                  </div>

                  <textarea
                    value={promptText}
                    onChange={(e) => { setPromptText(e.target.value); setError(''); }}
                    placeholder={`Example:\nMy name is Aarav Sharma, Full Stack Developer from Chandigarh.\nEmail: aarav@gmail.com, Phone: 9876543210, github.com/aaravdev\nSkills: React, Node.js, Python, SQL, Tailwind CSS, Git.\nEducation: BCA from Panjab University (2023 - 2026), 8.6 CGPA.\nExperience: Web Intern at TechNova (Jan 2026 - Jun 2026) - Built 10+ React modules; Improved speed by 30%.\nProjects:\n- Adtech Corp App (React, Node.js): Built free PDF & media studio.`}
                    className="flex-1 w-full min-h-[240px] p-3.5 rounded-xl bg-white/[0.05] border border-white/15 text-xs sm:text-sm text-gray-100 placeholder:text-gray-500 leading-relaxed resize-none focus:outline-none focus:border-ilred"
                  />

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleGenerateFromPrompt}
                      className="flex-1 inline-flex items-center justify-center gap-2 bg-ilred hover:bg-red-600 text-white text-xs font-bold py-2.5 rounded-xl border border-white/20 shadow-[0_0_20px_rgba(229,50,45,0.4)] transition-all"
                    >
                      <Wand2 size={14} /> Build Professional Resume
                    </button>
                    <button
                      type="button"
                      onClick={() => setMode('editor')}
                      className="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white transition-all"
                    >
                      Edit Fields →
                    </button>
                  </div>
                </div>
              ) : (
                /* STRUCTURED MANUAL EDITOR */
                <div className="flex flex-col h-full">
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-1 p-2.5 border-b border-white/15 bg-white/[0.03]">
                    {FORM_SECTIONS.map(([k, lbl, Icon]) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setSec(k)}
                        className={`flex flex-col items-center justify-center gap-1 py-2 rounded-xl text-[11px] font-semibold border transition-all ${
                          sec === k
                            ? 'bg-ilred text-white border-white/25 shadow'
                            : 'bg-white/[0.05] text-gray-300 border-white/10 hover:bg-white/15'
                        }`}
                      >
                        <Icon size={14} />
                        <span>{lbl}</span>
                      </button>
                    ))}
                  </div>

                  <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    {sec === 'profile' && (
                      <div className="space-y-3">
                        <div className="grid sm:grid-cols-2 gap-3">
                          <DarkInput label="Full Name" value={data.fullName} onChange={(v) => updField('fullName', v)} placeholder="Aarav Sharma" />
                          <DarkInput label="Target Role / Title" value={data.role} onChange={(v) => updField('role', v)} placeholder="Full Stack Developer" />
                          <DarkInput label="Email" value={data.email} onChange={(v) => updField('email', v)} placeholder="name@gmail.com" />
                          <DarkInput label="Phone" value={data.phone} onChange={(v) => updField('phone', v)} placeholder="+91 98765 43210" />
                          <DarkInput label="Location" value={data.location} onChange={(v) => updField('location', v)} placeholder="Chandigarh, India" />
                          <DarkInput label="LinkedIn" value={data.linkedin} onChange={(v) => updField('linkedin', v)} placeholder="linkedin.com/in/username" />
                          <DarkInput label="GitHub" value={data.github} onChange={(v) => updField('github', v)} placeholder="github.com/username" />
                          <DarkInput label="Portfolio / Website" value={data.website} onChange={(v) => updField('website', v)} placeholder="yourportfolio.in" />
                        </div>
                        <label className="block text-xs font-semibold text-gray-300">
                          Professional Summary
                          <textarea
                            rows={4}
                            value={data.summary}
                            onChange={(e) => updField('summary', e.target.value)}
                            placeholder="2-3 crisp lines highlighting your role, core skills, and key strengths..."
                            className="mt-1 w-full bg-white/[0.07] border border-white/15 rounded-xl p-3 text-white text-xs placeholder:text-gray-500 focus:outline-none focus:border-ilred"
                          />
                        </label>
                      </div>
                    )}

                    {sec === 'experience' && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-bold text-gray-200">Work Experience / Internships ({data.experience.length})</p>
                          <button type="button" onClick={addExp} className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-xl bg-ilred/25 border border-ilred text-white hover:bg-ilred">
                            <Plus size={13} /> Add Role
                          </button>
                        </div>
                        {data.experience.map((exp) => (
                          <div key={exp.id} className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/15 space-y-2.5">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-ilred">{exp.role || 'New Experience'}</span>
                              <button type="button" onClick={() => removeExp(exp.id)} className="text-gray-400 hover:text-red-400"><Trash2 size={14} /></button>
                            </div>
                            <div className="grid sm:grid-cols-2 gap-2.5">
                              <DarkInput label="Job Role" value={exp.role} onChange={(v) => updateExp(exp.id, { role: v })} />
                              <DarkInput label="Company / Institute" value={exp.company} onChange={(v) => updateExp(exp.id, { company: v })} />
                              <DarkInput label="Duration" value={exp.duration} onChange={(v) => updateExp(exp.id, { duration: v })} placeholder="Jan 2026 - Present" />
                              <DarkInput label="Location" value={exp.location} onChange={(v) => updateExp(exp.id, { location: v })} placeholder="Chandigarh" />
                            </div>
                            <label className="block text-xs font-semibold text-gray-300">
                              Key Achievements (1 bullet per line)
                              <textarea
                                rows={3}
                                value={(exp.bullets || []).join('\n')}
                                onChange={(e) => updateExp(exp.id, { bullets: e.target.value.split('\n') })}
                                placeholder="Built 10+ modules reducing load time by 30%."
                                className="mt-1 w-full bg-white/[0.07] border border-white/15 rounded-xl p-2.5 text-white text-xs focus:outline-none focus:border-ilred"
                              />
                            </label>
                          </div>
                        ))}
                      </div>
                    )}

                    {sec === 'projects' && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-bold text-gray-200">Projects ({data.projects.length})</p>
                          <button type="button" onClick={addProject} className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-xl bg-ilred/25 border border-ilred text-white hover:bg-ilred">
                            <Plus size={13} /> Add Project
                          </button>
                        </div>
                        {data.projects.map((prj) => (
                          <div key={prj.id} className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/15 space-y-2.5">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-ilred">{prj.name || 'New Project'}</span>
                              <button type="button" onClick={() => removeProject(prj.id)} className="text-gray-400 hover:text-red-400"><Trash2 size={14} /></button>
                            </div>
                            <div className="grid sm:grid-cols-2 gap-2.5">
                              <DarkInput label="Project Name" value={prj.name} onChange={(v) => updateProject(prj.id, { name: v })} />
                              <DarkInput label="Tech Stack" value={prj.tech} onChange={(v) => updateProject(prj.id, { tech: v })} placeholder="React, Node.js, MongoDB" />
                            </div>
                            <DarkInput label="Live / GitHub Link (optional)" value={prj.link} onChange={(v) => updateProject(prj.id, { link: v })} placeholder="github.com/user/project" />
                            <label className="block text-xs font-semibold text-gray-300">
                              Highlights (1 bullet per line)
                              <textarea
                                rows={3}
                                value={(prj.bullets || []).join('\n')}
                                onChange={(e) => updateProject(prj.id, { bullets: e.target.value.split('\n') })}
                                className="mt-1 w-full bg-white/[0.07] border border-white/15 rounded-xl p-2.5 text-white text-xs focus:outline-none focus:border-ilred"
                              />
                            </label>
                          </div>
                        ))}
                      </div>
                    )}

                    {sec === 'education' && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-bold text-gray-200">Education ({data.education.length})</p>
                          <button type="button" onClick={addEdu} className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-xl bg-ilred/25 border border-ilred text-white hover:bg-ilred">
                            <Plus size={13} /> Add Education
                          </button>
                        </div>
                        {data.education.map((edu) => (
                          <div key={edu.id} className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/15 space-y-2.5">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-ilred">{edu.degree || 'New Degree'}</span>
                              <button type="button" onClick={() => removeEdu(edu.id)} className="text-gray-400 hover:text-red-400"><Trash2 size={14} /></button>
                            </div>
                            <DarkInput label="Degree / Program" value={edu.degree} onChange={(v) => updateEdu(edu.id, { degree: v })} placeholder="Bachelor of Computer Applications (BCA)" />
                            <DarkInput label="University / College" value={edu.institution} onChange={(v) => updateEdu(edu.id, { institution: v })} />
                            <div className="grid grid-cols-2 gap-2.5">
                              <DarkInput label="Duration" value={edu.duration} onChange={(v) => updateEdu(edu.id, { duration: v })} placeholder="2023 - 2026" />
                              <DarkInput label="CGPA / %" value={edu.score} onChange={(v) => updateEdu(edu.id, { score: v })} placeholder="8.6 CGPA" />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {sec === 'skills' && (
                      <div className="space-y-3">
                        <p className="text-xs font-bold text-gray-200">Core Skills ({data.skills.length})</p>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={skillInput}
                            onChange={(e) => setSkillInput(e.target.value)}
                            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addSkillsFromInput(); } }}
                            placeholder="Type skills separated by commas (e.g. React, Python, SQL)"
                            className="flex-1 bg-white/[0.07] border border-white/15 rounded-xl px-3 py-2 text-white text-xs placeholder:text-gray-500 focus:outline-none focus:border-ilred"
                          />
                          <button type="button" onClick={addSkillsFromInput} className="px-3.5 py-2 rounded-xl bg-ilred text-white text-xs font-bold">
                            Add
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {data.skills.map((sk) => (
                            <span key={sk} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/10 border border-white/15 text-xs text-white">
                              {sk}
                              <button
                                type="button"
                                onClick={() => updField('skills', data.skills.filter((x) => x !== sk))}
                                className="text-gray-400 hover:text-red-400"
                              >
                                ×
                              </button>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {sec === 'extras' && (
                      <div className="space-y-5">
                        <div className="space-y-2">
                          <p className="text-xs font-bold text-gray-200">Certifications &amp; Achievements</p>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={certInput}
                              onChange={(e) => setCertInput(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' && certInput.trim()) {
                                  e.preventDefault();
                                  updField('certifications', [...data.certifications, certInput.trim()]);
                                  setCertInput('');
                                }
                              }}
                              placeholder="Add certificate or award..."
                              className="flex-1 bg-white/[0.07] border border-white/15 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-ilred"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                if (!certInput.trim()) return;
                                updField('certifications', [...data.certifications, certInput.trim()]);
                                setCertInput('');
                              }}
                              className="px-3.5 py-2 rounded-xl bg-ilred text-white text-xs font-bold"
                            >
                              Add
                            </button>
                          </div>
                          <ul className="space-y-1.5">
                            {data.certifications.map((c, idx) => (
                              <li key={idx} className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/[0.05] border border-white/10 text-xs">
                                <span>{c}</span>
                                <button type="button" onClick={() => updField('certifications', data.certifications.filter((_, i) => i !== idx))} className="text-gray-400 hover:text-red-400">
                                  <Trash2 size={13} />
                                </button>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="space-y-2">
                          <p className="text-xs font-bold text-gray-200">Languages</p>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={langInput}
                              onChange={(e) => setLangInput(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' && langInput.trim()) {
                                  e.preventDefault();
                                  updField('languages', [...data.languages, langInput.trim()]);
                                  setLangInput('');
                                }
                              }}
                              placeholder="e.g. English (Fluent)"
                              className="flex-1 bg-white/[0.07] border border-white/15 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-ilred"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                if (!langInput.trim()) return;
                                updField('languages', [...data.languages, langInput.trim()]);
                                setLangInput('');
                              }}
                              className="px-3.5 py-2 rounded-xl bg-ilred text-white text-xs font-bold"
                            >
                              Add
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {data.languages.map((lg, idx) => (
                              <span key={idx} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/10 border border-white/15 text-xs">
                                {lg}
                                <button type="button" onClick={() => updField('languages', data.languages.filter((_, i) => i !== idx))} className="text-gray-400 hover:text-red-400">×</button>
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Right Pane: Exact Multi-Page WYSIWYG Preview */}
          {view !== 'edit' && (
            <div className="rounded-2xl bg-black/45 border border-white/10 p-4 overflow-y-auto space-y-6 min-h-[440px]">
              {layout.pages.map((ops, idx) => (
                <ResumePageCanvas
                  key={idx}
                  pageOps={ops}
                  layout={layout}
                  pageNumber={idx + 1}
                  totalPages={layout.pages.length}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Right Glassy Design & ATS Sidebar */}
      <aside className="relative z-10 w-full lg:w-80 bg-neutral-950/75 backdrop-blur-2xl backdrop-saturate-150 border-t lg:border-t-0 lg:border-l border-white/15 flex flex-col">
        <div className="p-4 border-b border-white/15 bg-white/[0.04]">
          <p className="text-[11px] uppercase tracking-wider text-ilred font-bold">Resume Studio</p>
          <h3 className="text-sm font-bold text-white mt-0.5">Templates, Style &amp; ATS</h3>
        </div>

        <div className="p-4 space-y-4 flex-1 overflow-y-auto text-xs">
          {/* Template Selector */}
          <div className="space-y-1.5">
            <p className="font-semibold text-gray-300">Resume Template</p>
            <div className="space-y-1.5">
              {RESUME_TEMPLATES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => updOpt({ template: t.id })}
                  className={`w-full text-left p-2.5 rounded-xl border transition-all ${
                    opts.template === t.id
                      ? 'bg-ilred/20 border-ilred text-white shadow-[0_0_16px_rgba(229,50,45,0.25)]'
                      : 'bg-white/[0.04] border-white/10 text-gray-300 hover:bg-white/10'
                  }`}
                >
                  <p className="font-bold text-xs">{t.label}</p>
                  <p className="text-[10px] text-gray-400 mt-0.5">{t.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Accent Colors */}
          <div>
            <p className="font-semibold text-gray-300 mb-2">Accent Color</p>
            <div className="flex items-center gap-2">
              {RESUME_ACCENTS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  title={c.label}
                  onClick={() => updOpt({ accent: c.id })}
                  style={{ backgroundColor: c.hex }}
                  className={`w-7 h-7 rounded-full border-2 transition-transform ${
                    opts.accent === c.id ? 'border-white scale-110 shadow-lg' : 'border-white/25 opacity-75 hover:opacity-100'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Font, Size & Paper */}
          <div className="grid grid-cols-2 gap-2.5">
            <label className="block font-semibold text-gray-300">
              Font Style
              <select
                value={opts.font}
                onChange={(e) => updOpt({ font: e.target.value })}
                className="mt-1 w-full bg-[#181920] border border-white/15 rounded-xl p-2 text-white text-xs focus:outline-none focus:border-ilred"
              >
                {Object.entries(RESUME_FONTS).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
            </label>

            <label className="block font-semibold text-gray-300">
              Page Size
              <select
                value={opts.pageSize}
                onChange={(e) => updOpt({ pageSize: e.target.value })}
                className="mt-1 w-full bg-[#181920] border border-white/15 rounded-xl p-2 text-white text-xs focus:outline-none focus:border-ilred"
              >
                {Object.entries(RESUME_SIZES).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
            </label>
          </div>

          {/* Text Scale / Density Slider */}
          <label className="block space-y-1">
            <span className="flex justify-between font-semibold text-gray-200">
              <span>Text Density</span>
              <span className="font-mono px-2 py-0.5 rounded bg-white/10 text-white">{Math.round(opts.density * 100)}%</span>
            </span>
            <input
              type="range"
              min={0.85}
              max={1.15}
              step={0.05}
              value={opts.density}
              onChange={(e) => updOpt({ density: Number(e.target.value) })}
              className="w-full accent-red-500 cursor-pointer"
            />
          </label>

          {/* Live ATS Readiness Card */}
          <div className="p-3 rounded-2xl bg-white/[0.04] border border-white/15 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-white">ATS Score</span>
              <span className={`font-mono font-bold ${ats.score >= 80 ? 'text-emerald-400' : ats.score >= 60 ? 'text-amber-300' : 'text-red-400'}`}>
                {ats.score}/100 · {ats.grade}
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-white/15 overflow-hidden">
              <div
                style={{ width: `${ats.score}%` }}
                className={`h-full rounded-full transition-all ${ats.score >= 80 ? 'bg-emerald-400' : ats.score >= 60 ? 'bg-amber-400' : 'bg-red-500'}`}
              />
            </div>
            <div className="space-y-1 pt-1">
              {ats.checks.map((ck) => (
                <div key={ck.label} className="flex items-center gap-1.5 text-[11px]">
                  {ck.ok ? (
                    <CheckCircle2 size={12} className="text-emerald-400 shrink-0" />
                  ) : (
                    <AlertCircle size={12} className="text-amber-400 shrink-0" />
                  )}
                  <span className={ck.ok ? 'text-gray-300' : 'text-amber-200'}>{ck.label}</span>
                </div>
              ))}
            </div>
          </div>

          {error && <p className="text-xs text-red-400">{error}</p>}
          {statusMsg && (
            <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 text-[11px] leading-snug">
              {statusMsg}
            </div>
          )}
        </div>

        {/* Download Footer */}
        <div className="p-4 border-t border-white/15 bg-white/[0.03] space-y-2">
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={busy}
            className="w-full bg-ilred hover:bg-red-600 text-white font-bold py-3 rounded-xl border border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_0_22px_rgba(229,50,45,0.45)] disabled:opacity-50 flex items-center justify-center gap-2 transition-all"
          >
            {busy ? <Loader2 className="animate-spin" size={18} /> : <Download size={18} />}
            {busy ? 'Building PDF...' : `Download Resume PDF (${layout.pages.length}p)`}
          </button>
          <p className="text-[11px] text-gray-400 flex items-center justify-center gap-1">
            <ShieldCheck size={12} className="text-emerald-400" /> ATS Selectable Vector PDF · Auto-Cached
          </p>
        </div>
      </aside>
    </div>
  );
}