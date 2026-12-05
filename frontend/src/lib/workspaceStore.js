    const keyFor = (user, suffix) => {
  const id = (user?.email || user?.name || 'guest').toLowerCase().replace(/[^a-z0-9]/g, '_');
  return `adtech_ws_${id}_${suffix}`;
};

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch { /* ignore quota */ }
}

export const DEFAULT_WORKFLOWS = [
  {
    id: 'wf-student-pack',
    name: 'Document Clean & Compress',
    desc: 'Merge files, compress size, then add page numbers.',
    steps: [
      { label: 'Merge PDF', to: '/merge' },
      { label: 'Compress PDF', to: '/compress' },
      { label: 'Page Numbers', to: '/page-numbers' },
    ],
  },
  {
    id: 'wf-resume-kit',
    name: 'Job Application Kit',
    desc: 'Build ATS resume and create a formatted cover letter PDF.',
    steps: [
      { label: 'Resume Builder', to: '/resume-builder?mode=prompt' },
      { label: 'Text to PDF', to: '/text-to-pdf' },
      { label: 'Merge PDF', to: '/merge' },
    ],
  },
  {
    id: 'wf-media-prep',
    name: 'Photo to PDF Portfolio',
    desc: 'Edit/crop images first, then compile into a single PDF.',
    steps: [
      { label: 'Image Editor', to: '/image-editor' },
      { label: 'JPG to PDF', to: '/jpg-to-pdf' },
    ],
  },
];

export const WORKFLOW_TOOL_OPTIONS = [
  { label: 'Merge PDF', to: '/merge' },
  { label: 'Split PDF', to: '/split' },
  { label: 'Compress PDF', to: '/compress' },
  { label: 'Text to PDF', to: '/text-to-pdf' },
  { label: 'Resume Builder', to: '/resume-builder' },
  { label: 'JPG to PDF', to: '/jpg-to-pdf' },
  { label: 'PDF to Word', to: '/convert-to-word' },
  { label: 'PDF to Excel', to: '/convert-to-excel' },
  { label: 'Edit PDF', to: '/edit' },
  { label: 'Watermark', to: '/watermark' },
  { label: 'Page Numbers', to: '/page-numbers' },
  { label: 'Image Editor', to: '/image-editor' },
  { label: 'Video Editor', to: '/video-editor' },
  { label: 'Audio Editor', to: '/audio-editor' },
];

export const DEFAULT_PREFS = {
  defaultPageSize: 'a4',
  defaultAccent: 'crimson',
  autoSaveDrafts: true,
  showSuccessToasts: true,
  processingMode: 'Local Browser First (Private)',
};

export function loadWorkspaceData(user) {
  const team = readJson(keyFor(user, 'team'), {
    workspaceName: `${user?.name || 'My'} Workspace`,
    members: [
      {
        id: 'owner-1',
        name: user?.name || 'You',
        email: user?.email || 'owner@adtech.local',
        role: 'Owner',
        status: 'Active',
      },
    ],
  });

  const signatures = readJson(keyFor(user, 'signatures'), []);
  const workflows = readJson(keyFor(user, 'workflows'), DEFAULT_WORKFLOWS);
  const prefs = { ...DEFAULT_PREFS, ...readJson(keyFor(user, 'prefs'), {}) };

  return { team, signatures, workflows, prefs };
}

export function saveTeam(user, team) {
  writeJson(keyFor(user, 'team'), team);
}

export function saveSignatures(user, signatures) {
  writeJson(keyFor(user, 'signatures'), signatures);
}

export function saveWorkflows(user, workflows) {
  writeJson(keyFor(user, 'workflows'), workflows);
}

export function savePrefs(user, prefs) {
  writeJson(keyFor(user, 'prefs'), prefs);
}