export const RESUME_TEMPLATES = [
  { id: 'executive', label: 'Modern Executive', desc: 'Tinted header card, skill pills & clean hierarchy' },
  { id: 'ats', label: 'ATS Classic', desc: 'Single-column minimalist layout built for ATS bots' },
  { id: 'split', label: 'Split Pro (2-Col)', desc: 'Sidebar for contact & skills + main work column' },
];

export const RESUME_ACCENTS = [
  { id: 'crimson', hex: '#E5322D', label: 'Crimson' },
  { id: 'blue', hex: '#2563EB', label: 'Royal Blue' },
  { id: 'emerald', hex: '#059669', label: 'Emerald' },
  { id: 'slate', hex: '#1E293B', label: 'Executive Slate' },
  { id: 'purple', hex: '#7C3AED', label: 'Violet' },
  { id: 'teal', hex: '#0F766E', label: 'Deep Teal' },
];

export const RESUME_FONTS = {
  sans: { pdfReg: 'Helvetica', pdfBold: 'Helvetica-Bold', css: 'Helvetica, Arial, sans-serif', label: 'Modern Sans' },
  serif: { pdfReg: 'Times-Roman', pdfBold: 'Times-Bold', css: 'Georgia, "Times New Roman", serif', label: 'Classic Serif' },
};

export const RESUME_SIZES = {
  a4: { w: 595.28, h: 841.89, label: 'A4' },
  letter: { w: 612, h: 792, label: 'Letter' },
};

export const EMPTY_RESUME = {
  fullName: '',
  role: '',
  email: '',
  phone: '',
  location: '',
  linkedin: '',
  github: '',
  website: '',
  summary: '',
  skills: [],
  experience: [],
  projects: [],
  education: [],
  certifications: [],
  languages: [],
};

export const PROMPT_EXAMPLES = [
  {
    id: 'fullstack',
    label: 'Fresher Full Stack Prompt',
    prompt: `My name is Aarav Sharma, Full Stack Developer from Chandigarh, India. Email: aarav.sharma@gmail.com, Phone: +91 9876543210, GitHub: github.com/aaravdev, LinkedIn: linkedin.com/in/aaravsharma.
Skills: React, Node.js, Express, Python, Django, Tailwind CSS, MongoDB, SQL, Git, Docker, REST APIs.
Education: BCA from Panjab University (2023 - 2026), 8.6 CGPA.
Experience: Web Development Intern at TechNova Solutions (Jan 2026 - Jun 2026) - Built 12+ reusable React components improving page load speed by 32%; Integrated Razorpay and JWT auth for 500+ active users.
Projects:
- ShopSphere E-Commerce (React, Node.js, MongoDB): Built full-stack shopping platform with cart, Stripe checkout, and admin analytics dashboard.
- TaskFlow AI Manager (Python, FastAPI, React): Created real-time kanban tracker reducing team reporting time by 40%.
Certifications: Meta Front-End Developer Certificate, AWS Cloud Practitioner Essentials.
Languages: English, French.`,
  },
  {
    id: 'python',
    label: 'Python & Data Analyst Prompt',
    prompt: `I am Priya Verma, Python & Data Analyst based in Bengaluru. priya.verma@outlook.com | 9812345678 | linkedin.com/in/priyaverma | github.com/priyadata.
Tech stack: Python, Pandas, NumPy, SQL, Power BI, Excel, FastAPI, Scikit-learn, Git.
Education: B.Sc Computer Science, Bangalore University, 2021-2024, 84%.
Experience: Junior Data Analyst at FinMetrics Analytics (Jul 2024 - Present) - Automated 15 weekly SQL & Python reporting pipelines saving 10 hours/week; Built interactive Power BI sales dashboards for 4 regional teams.
Projects:
- Customer Churn Predictor (Python, Scikit-learn): Trained classification model achieving 89% accuracy on 50k telecom records.
- Expense Tracker API (FastAPI, SQLite): Designed REST API with automated monthly CSV report exports.
Certifications: Google Data Analytics Professional Certificate.`,
  },
  {
    id: 'short',
    label: 'Short Prompt',
    prompt: `My name is Jordan Lee and I am a Software Developer based in Austin, Texas. Email jordan.lee@gmail.com, phone +1 512 555 0147, github.com/jordanlee.
I know React, JavaScript, Python, SQL, Tailwind CSS, Node.js, and Git.
I completed a B.Sc. in Computer Science from State University in 2025 with a CGPA of 8.2.
Interned at WebCraft Studio for 6 months, where I built 3 client websites and REST APIs.
Project: Adtech Corp web app (React, Node.js, Express) - built an all-in-one PDF and media toolkit with browser-based tools.`,
  },
];

export const RESUME_DEMOS = [
  {
    id: 'dev',
    label: 'Full Stack Developer',
    data: {
      fullName: 'Aarav Sharma',
      role: 'Full Stack Web Developer',
      email: 'aarav.sharma@gmail.com',
      phone: '+91 98765 43210',
      location: 'Chandigarh, India',
      linkedin: 'linkedin.com/in/aaravsharma',
      github: 'github.com/aaravdev',
      website: 'aaravdev.in',
      summary:
        'Results-driven Full Stack Developer specializing in React, Node.js, and Python with hands-on experience shipping scalable web applications, RESTful APIs, and responsive dark-mode interfaces. Focused on clean architecture, performance optimization, and user-centric engineering.',
      skills: [
        'React', 'JavaScript (ES6+)', 'Node.js', 'Express.js', 'Python', 'Django',
        'Tailwind CSS', 'MongoDB', 'SQL', 'REST APIs', 'JWT Auth', 'Git & GitHub',
      ],
      experience: [
        {
          id: 'exp-1',
          role: 'Full Stack Developer Intern',
          company: 'TechNova Solutions',
          location: 'Mohali, India',
          duration: 'Jan 2026 - Jul 2026',
          bullets: [
            'Engineered 14+ reusable React and Tailwind CSS modules, reducing UI build time by 35%.',
            'Designed secure Express & JWT authentication APIs serving 1,200+ active student accounts.',
            'Integrated Razorpay & Stripe webhook workflows with automated order confirmation emails.',
          ],
        },
        {
          id: 'exp-2',
          role: 'Python Programming Mentor',
          company: 'CodeBridge Institute',
          location: 'Chandigarh, India',
          duration: 'Aug 2025 - Dec 2025',
          bullets: [
            'Mentored 60+ undergraduate students in Python fundamentals, DSA problem-solving, and debugging.',
            'Created structured hands-on mini-projects improving batch project completion rate to 92%.',
          ],
        },
      ],
      projects: [
        {
          id: 'prj-1',
          name: 'Adtech Corp Media Studio',
          tech: 'React, Vite, Node.js, FFmpeg, Web Audio API',
          link: 'github.com/aaravdev/adtech-media-studio',
          bullets: [
            'Built a document and media suite supporting PDF editing, image grading, and video trimming.',
            'Implemented IndexedDB draft caching and background export job tracking with live progress toasts.',
          ],
        },
        {
          id: 'prj-2',
          name: 'BookStore3D Commerce Platform',
          tech: 'ASP.NET Core MVC, SQL Server, Three.js, Stripe',
          link: 'github.com/aaravdev/bookstore3d',
          bullets: [
            'Developed an interactive 3D book catalog with cart management, instant reorder, and refund workflows.',
            'Optimized SQL queries and asset loading to achieve sub-1.5s first contentful paint.',
          ],
        },
      ],
      education: [
        {
          id: 'edu-1',
          degree: 'Bachelor of Computer Applications (BCA)',
          institution: 'Panjab University, Chandigarh',
          duration: '2023 - 2026',
          score: '8.6 CGPA',
        },
      ],
      certifications: [
        'Meta Front-End Developer Professional Certificate (2025)',
        'Industrial Training in Full Stack Web Development (6 Months)',
      ],
      languages: ['English (Fluent)', 'French (Intermediate)'],
    },
  },
  {
    id: 'analyst',
    label: 'Python & Data Analyst',
    data: {
      fullName: 'Priya Verma',
      role: 'Python & Data Analyst',
      email: 'priya.verma@outlook.com',
      phone: '+91 98123 45678',
      location: 'Bengaluru, India',
      linkedin: 'linkedin.com/in/priyaverma',
      github: 'github.com/priyadata',
      website: '',
      summary:
        'Detail-oriented Data Analyst skilled in Python, SQL, and Power BI with a track record of transforming raw operational datasets into executive dashboards and automated reporting workflows that cut manual effort by 60%.',
      skills: [
        'Python', 'Pandas', 'NumPy', 'SQL (PostgreSQL)', 'Power BI',
        'Advanced Excel', 'Scikit-learn', 'FastAPI', 'Data Visualization', 'ETL Pipelines',
      ],
      experience: [
        {
          id: 'exp-a1',
          role: 'Junior Data Analyst',
          company: 'FinMetrics Analytics Pvt. Ltd.',
          location: 'Bengaluru, India',
          duration: 'Jul 2024 - Present',
          bullets: [
            'Automated 15 weekly KPI reporting pipelines using Python and SQL, saving 10+ hours every week.',
            'Built regional revenue and churn dashboards in Power BI adopted by 4 business leadership teams.',
            'Cleaned and validated 250k+ transaction rows, eliminating 98% of duplicate billing records.',
          ],
        },
      ],
      projects: [
        {
          id: 'prj-a1',
          name: 'Telecom Customer Churn Predictor',
          tech: 'Python, Scikit-learn, Pandas, Streamlit',
          link: 'github.com/priyadata/churn-ml',
          bullets: [
            'Trained and tuned Random Forest & XGBoost classifiers reaching 89.4% ROC-AUC on 50k customer records.',
            'Deployed interactive Streamlit risk-scoring dashboard for retention analysts.',
          ],
        },
      ],
      education: [
        {
          id: 'edu-a1',
          degree: 'B.Sc. in Computer Science & Statistics',
          institution: 'Bangalore University',
          duration: '2021 - 2024',
          score: '84.5%',
        },
      ],
      certifications: [
        'Google Data Analytics Professional Certificate',
        'Microsoft Power BI Data Analyst Associate (PL-300)',
      ],
      languages: ['English', 'French'],
    },
  },
];

// ---------- 1. Smart Rule-Based Prompt -> Structured Resume Parser (No AI API Required) ----------

const SKILL_DICTIONARY = [
  'React', 'React Native', 'Next.js', 'Angular', 'Vue.js', 'JavaScript', 'TypeScript', 'HTML5', 'CSS3',
  'Tailwind CSS', 'Bootstrap', 'Node.js', 'Express.js', 'Express', 'Python', 'Django', 'FastAPI', 'Flask',
  'C#', 'ASP.NET Core', '.NET', 'Java', 'Spring Boot', 'C++', 'C', 'Go', 'PHP', 'Laravel',
  'SQL', 'MySQL', 'PostgreSQL', 'SQL Server', 'SQLite', 'MongoDB', 'Redis', 'Firebase',
  'REST APIs', 'GraphQL', 'JWT', 'OAuth', 'Docker', 'Kubernetes', 'AWS', 'Azure', 'Linux', 'CI/CD',
  'Git', 'GitHub', 'Figma', 'Three.js', 'OpenCV', 'YOLOv8', 'TensorFlow', 'PyTorch', 'Scikit-learn',
  'Pandas', 'NumPy', 'Power BI', 'Tableau', 'Excel', 'Machine Learning', 'Data Science', 'DSA',
  'Cyber Security', 'DevOps', 'Digital Marketing', 'SEO', 'Stripe', 'Razorpay', 'WebRTC', 'FFmpeg',
];

const ROLE_PATTERNS = [
  'Full Stack Web Developer', 'Full Stack Developer', 'MERN Stack Developer', 'Python Developer',
  'Frontend Developer', 'Front-End Developer', 'Backend Developer', 'Back-End Developer',
  'Software Engineer', 'Software Developer', 'Web Developer', 'Mobile App Developer',
  'React Developer', 'Data Analyst', 'Data Scientist', 'Machine Learning Engineer', 'AI/ML Engineer',
  'DevOps Engineer', 'Cloud Engineer', 'Cyber Security Analyst', 'UI/UX Designer',
  'Digital Marketer', 'Digital Marketing Specialist', 'QA Engineer', 'Business Analyst',
];

const ACTION_VERBS = [
  'Built', 'Developed', 'Designed', 'Engineered', 'Created', 'Implemented', 'Led', 'Managed',
  'Optimized', 'Automated', 'Delivered', 'Improved', 'Reduced', 'Increased', 'Integrated',
  'Launched', 'Architected', 'Analyzed', 'Mentored', 'Trained', 'Streamlined', 'Collaborated',
];

function polishBullet(raw) {
  let s = String(raw || '').replace(/^[-*•▪\d.)\s]+/, '').trim();
  if (!s) return '';
  s = s.charAt(0).toUpperCase() + s.slice(1);
  if (!/[.!?]$/.test(s)) s += '.';
  return s;
}

function uniqueCaseInsensitive(arr) {
  const seen = new Set();
  const out = [];
  for (const item of arr) {
    const clean = String(item || '').trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(clean);
    }
  }
  return out;
}

export function parsePromptToResume(rawPrompt) {
  const text = String(rawPrompt || '').replace(/\r\n/g, '\n').trim();
  if (!text) return { ...EMPTY_RESUME };

  const out = {
    fullName: '',
    role: '',
    email: '',
    phone: '',
    location: '',
    linkedin: '',
    github: '',
    website: '',
    summary: '',
    skills: [],
    experience: [],
    projects: [],
    education: [],
    certifications: [],
    languages: [],
  };

  // 1. Contact Info Extraction
  const emailM = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  if (emailM) out.email = emailM[0];

  const phoneM = text.match(/(?:\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b|\+\d{1,3}[\s-]?\d{8,12}\b|\b\d{10}\b/);
  if (phoneM) out.phone = phoneM[0].trim();

  const ghM = text.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[A-Za-z0-9_.-]+/i);
  if (ghM) out.github = ghM[0].replace(/^https?:\/\/(www\.)?/i, '');

  const liM = text.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[A-Za-z0-9_.-]+/i);
  if (liM) out.linkedin = liM[0].replace(/^https?:\/\/(www\.)?/i, '');

  const webM = text.match(/(?:portfolio|website|site)[:\s]+((?:https?:\/\/)?[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(?:\/\S*)?)/i);
  if (webM) out.website = webM[1].replace(/^https?:\/\/(www\.)?/i, '');

  // 2. Name Extraction
  const namePatterns = [
    /(?:my name is|name\s*[:=-]|i am|i'm)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,2})/i,
    /^([A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,2})\s*(?:[,|–—-]|\n)/,
  ];
  for (const re of namePatterns) {
    const m = text.match(re);
    if (m) {
      const candidate = m[1].replace(/\b(from|based|a|an)\b/gi, '').trim();
      if (candidate.split(/\s+/).length >= 1 && candidate.length <= 36) {
        out.fullName = candidate
          .split(/\s+/)
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
          .join(' ');
        break;
      }
    }
  }

  // 3. Role / Title Extraction
  const explicitRole = text.match(/(?:role|title|position|headline|applying for)\s*[:=-]\s*([^\n,.|]+)/i);
  if (explicitRole) {
    out.role = explicitRole[1].trim();
  } else {
    for (const r of ROLE_PATTERNS) {
      if (new RegExp(`\\b${r.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(text)) {
        out.role = r;
        break;
      }
    }
  }

  // 4. Location Extraction
  const locM = text.match(
    /(?:from|based in|location\s*[:=-]|living in)\s+([A-Z][a-zA-Z]+(?:,\s*[A-Z][a-zA-Z]+)?)/i
  );
  if (locM) {
    out.location = locM[1].replace(/\b(India)\b/i, (m) => m).trim();
  } else {
    const locationMatch = text.match(/\b(Chandigarh|Mohali|Panchkula|Kangra|Shimla|Dharamshala|Delhi|New Delhi|Noida|Gurugram|Bengaluru|Bangalore|Mumbai|Pune|Hyderabad|Chennai|Kolkata|Jaipur|Amritsar|Jalandhar|Ludhiana)\b/i);
    if (locationMatch) out.location = `${locationMatch[1]}, India`;
  }

  // 5. Skills Extraction (Explicit section + Dictionary scan)
  const skillsFound = [];
  const skillSec = text.match(/(?:skills|tech stack|technologies|tools|mujhe)\s*[:=-]?\s*([^\n.]+)/i);
  if (skillSec) {
    const rawItems = skillSec[1]
      .replace(/\b(and|etc)\b/gi, ',')
      .split(/[,|•/]+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 1 && s.length <= 28);
    skillsFound.push(...rawItems);
  }
  for (const sk of SKILL_DICTIONARY) {
    const escaped = sk.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const boundary = /^[A-Za-z0-9]/.test(sk) ? `\\b${escaped}\\b` : escaped;
    if (new RegExp(boundary, 'i').test(text)) {
      skillsFound.push(sk);
    }
  }
  out.skills = uniqueCaseInsensitive(skillsFound).slice(0, 18);

  // 6. Section-Based Line Parsing (Education, Experience, Projects, Certifications, Languages, Summary)
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  let activeSec = '';
  const buckets = {
    summary: [],
    experience: [],
    projects: [],
    education: [],
    certifications: [],
    languages: [],
  };

  const secHeaderRe = /^(summary|about|objective|experience|work experience|internship|training|projects?|education|qualification|certifications?|certificates?|achievements?|languages?)\s*[:=-]?\s*(.*)$/i;

  for (const ln of lines) {
    const hm = ln.match(secHeaderRe);
    if (hm) {
      const k = hm[1].toLowerCase();
      if (k.startsWith('sum') || k.startsWith('about') || k.startsWith('obj')) activeSec = 'summary';
      else if (k.startsWith('exp') || k.startsWith('work') || k.startsWith('intern') || k.startsWith('train')) activeSec = 'experience';
      else if (k.startsWith('proj')) activeSec = 'projects';
      else if (k.startsWith('edu') || k.startsWith('qual')) activeSec = 'education';
      else if (k.startsWith('cert') || k.startsWith('achiev')) activeSec = 'certifications';
      else if (k.startsWith('lang')) activeSec = 'languages';

      if (hm[2] && hm[2].trim()) buckets[activeSec].push(hm[2].trim());
      continue;
    }

    if (activeSec) {
      buckets[activeSec].push(ln);
    } else {
      // Detect inline sentences when the user did not use section labels
      if (/\b(BCA|MCA|B\.?Tech|M\.?Tech|B\.?Sc|M\.?Sc|MBA|B\.?Com|Diploma)\b/i.test(ln) && !buckets.education.length) {
        buckets.education.push(ln);
      } else if (/\b(intern|training|worked at|working at|experience|mentor|teaching)\b/i.test(ln)) {
        buckets.experience.push(ln);
      } else if (/\b(project|built|developed|created)\b/i.test(ln) && !/my name|mera naam/i.test(ln)) {
        buckets.projects.push(ln);
      }
    }
  }

  // Parse Education
  buckets.education.forEach((ln, idx) => {
    const clean = ln.replace(/^[-*•▪\d.)\s]+/, '').trim();
    if (!clean) return;
    const yearM = clean.match(/\b(20\d{2}\s*[-–]\s*(?:20\d{2}|Present|Ongoing)|20\d{2})\b/i);
    const scoreM = clean.match(/\b(\d(?:\.\d{1,2})?\s*CGPA|\d{2,3}(?:\.\d)?%)\b/i);
    const degM = clean.match(/\b(Bachelor[^,|–-]*|Master[^,|–-]*|BCA|MCA|B\.?Tech[^,|–-]*|M\.?Tech[^,|–-]*|B\.?Sc[^,|–-]*|MBA|Diploma[^,|–-]*)\b/i);
    const instM = clean.match(/(?:from|at|,)\s+([A-Z][A-Za-z0-9 &.,'-]{3,55})/);

    let institution = instM ? instM[1].replace(/\s*\(?\d{4}.*$/, '').replace(/\b(in|with)\b.*$/i, '').trim() : '';
    if (!institution && clean.includes(',')) {
      institution = clean.split(',')[1]?.trim() || '';
    }
    out.education.push({
      id: `edu-${Date.now()}-${idx}`,
      degree: degM ? degM[0].trim() : clean.split(/[-,|]/)[0].trim(),
      institution: institution || 'University / College',
      duration: yearM ? yearM[0] : '',
      score: scoreM ? scoreM[0] : '',
    });
  });

  // Parse Experience
  buckets.experience.forEach((ln, idx) => {
    const clean = ln.replace(/^[-*•▪\d.)\s]+/, '').trim();
    if (!clean) return;
    const parts = clean.split(/\s+[-–—]\s+/);
    const header = parts[0];
    const restBullets = parts.slice(1).join(' - ').split(/[;]+/).map(polishBullet).filter(Boolean);

    const durM = header.match(/\(([^()]*\d{4}[^()]*)\)/) || clean.match(/\b((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}\s*[-–]\s*(?:Present|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4})|\d+\s+months?)\b/i);
    const stripped = header.replace(/\([^()]*\d{4}[^()]*\)/, '').trim();
    const atSplit = stripped.split(/\s+(?:at|@)\s+/i);

    out.experience.push({
      id: `exp-${Date.now()}-${idx}`,
      role: atSplit[0]?.trim() || out.role || 'Software Developer',
      company: atSplit[1]?.replace(/\b(where|in)\b.*$/i, '').trim() || 'Organization',
      location: out.location || '',
      duration: durM ? (durM[1] || durM[0]).trim() : '',
      bullets: restBullets.length ? restBullets : [polishBullet(clean)],
    });
  });

  // Parse Projects
  buckets.projects.forEach((ln, idx) => {
    const clean = ln.replace(/^[-*•▪\d.)\s]+/, '').trim();
    if (!clean) return;
    const sepMatch = clean.match(/^([^:–—-]+?)(?:\s*\(([^()]+)\))?\s*[:–—-]\s*(.+)$/);
    if (sepMatch) {
      const descBullets = sepMatch[3].split(/[;]+/).map(polishBullet).filter(Boolean);
      out.projects.push({
        id: `prj-${Date.now()}-${idx}`,
        name: sepMatch[1].trim(),
        tech: sepMatch[2]?.trim() || out.skills.slice(0, 3).join(', '),
        link: '',
        bullets: descBullets,
      });
    } else {
      out.projects.push({
        id: `prj-${Date.now()}-${idx}`,
        name: clean.slice(0, 42),
        tech: out.skills.slice(0, 3).join(', '),
        link: '',
        bullets: [polishBullet(clean)],
      });
    }
  });

  // Parse Certifications
  buckets.certifications.forEach((ln) => {
    ln.replace(/^[-*•▪\d.)\s]+/, '')
      .split(/[,;]+/)
      .map((c) => c.trim())
      .filter((c) => c.length > 2)
      .forEach((c) => out.certifications.push(c));
  });

  // Parse Languages
  buckets.languages.forEach((ln) => {
    ln.replace(/^[-*•▪\d.)\s]+/, '')
      .replace(/\.$/, '')
      .split(/[,;/]+/)
      .map((l) => l.trim())
      .filter((l) => l.length > 1)
      .forEach((l) => out.languages.push(l));
  });
  out.languages = uniqueCaseInsensitive(out.languages);

  // 7. Summary (Use explicit summary OR synthesize a polished ATS summary)
  if (buckets.summary.length) {
    out.summary = buckets.summary.join(' ');
  } else {
    const roleLabel = out.role || 'Software Developer';
    const topSkills = out.skills.slice(0, 5).join(', ');
    const degPart = out.education[0]?.degree ? ` with a background in ${out.education[0].degree}` : '';
    const skillPart = topSkills ? ` specializing in ${topSkills}` : '';
    out.summary = `Motivated ${roleLabel}${degPart}${skillPart}. Proven ability to build clean, reliable applications, solve complex technical problems, and deliver high-impact results in collaborative environments.`;
  }

  if (!out.fullName) out.fullName = 'Your Full Name';
  if (!out.role) out.role = 'Software Developer';

  return out;
}

// ---------- 2. Live ATS Readiness Score Analyzer ----------

export function analyzeAtsScore(data) {
  const checks = [];
  let score = 0;

  const hasContact = Boolean(data.fullName && data.email && data.phone);
  checks.push({ label: 'Name, Email & Phone', ok: hasContact, pts: 15 });
  if (hasContact) score += 15;

  const hasLinks = Boolean(data.linkedin || data.github || data.website);
  checks.push({ label: 'LinkedIn / GitHub Link', ok: hasLinks, pts: 10 });
  if (hasLinks) score += 10;

  const sumWords = (data.summary || '').trim().split(/\s+/).filter(Boolean).length;
  const hasGoodSummary = sumWords >= 18 && sumWords <= 75;
  checks.push({ label: 'Concise Summary (18-75 words)', ok: hasGoodSummary, pts: 15 });
  if (hasGoodSummary) score += 15;
  else if (sumWords >= 8) score += 8;

  const hasSkills = (data.skills || []).length >= 5;
  checks.push({ label: '5+ Core Skills', ok: hasSkills, pts: 15 });
  if (hasSkills) score += 15;
  else if ((data.skills || []).length > 0) score += 7;

  const allBullets = [
    ...(data.experience || []).flatMap((e) => e.bullets || []),
    ...(data.projects || []).flatMap((p) => p.bullets || []),
  ].filter((b) => String(b).trim());

  const hasWork = allBullets.length >= 3;
  checks.push({ label: 'Experience / Projects (3+ bullets)', ok: hasWork, pts: 20 });
  if (hasWork) score += 20;
  else if (allBullets.length > 0) score += 10;

  const hasMetrics = allBullets.some((b) => /\d+%|\d+\+|\b\d{2,}\b|₹|\$/i.test(b));
  checks.push({ label: 'Quantified Impact (%, numbers)', ok: hasMetrics, pts: 15 });
  if (hasMetrics) score += 15;

  const hasActionVerb = allBullets.some((b) =>
    ACTION_VERBS.some((v) => new RegExp(`^${v}\\b`, 'i').test(String(b).trim()))
  );
  checks.push({ label: 'Strong Action Verbs', ok: hasActionVerb, pts: 10 });
  if (hasActionVerb) score += 10;

  const grade = score >= 85 ? 'ATS Ready' : score >= 65 ? 'Good' : 'Needs Polish';
  return { score: Math.min(100, score), grade, checks };
}

// ---------- 3. Color & Text Wrapping Helpers ----------

function mixHex(hexA, hexB, weightA = 0.1) {
  const parse = (h) => {
    const c = String(h || '#000000').replace('#', '');
    const full = c.length === 3 ? c.split('').map((x) => x + x).join('') : c;
    const n = parseInt(full, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const [r1, g1, b1] = parse(hexA);
  const [r2, g2, b2] = parse(hexB);
  const w = Math.max(0, Math.min(1, weightA));
  const toHex = (v) => Math.round(v).toString(16).padStart(2, '0');
  return `#${toHex(r1 * w + r2 * (1 - w))}${toHex(g1 * w + g2 * (1 - w))}${toHex(b1 * w + b2 * (1 - w))}`;
}

function hexToRgb01(hex) {
  const clean = String(hex || '#111827').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = parseInt(full, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function createMeasurer(fontObj) {
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  return (str, size, bold = false) => {
    ctx.font = `${bold ? '700 ' : ''}${size}px ${fontObj.css}`;
    return ctx.measureText(String(str || '')).width;
  };
}

function wrapText(text, maxW, size, measure, bold = false) {
  const str = String(text || '').replace(/\s+/g, ' ').trim();
  if (!str) return [];
  const words = str.split(' ');
  const lines = [];
  let current = '';

  for (const w of words) {
    const candidate = current ? `${current} ${w}` : w;
    if (measure(candidate, size, bold) <= maxW) {
      current = candidate;
    } else if (!current) {
      // Break ultra-long URL/token cleanly
      let chunk = '';
      for (const ch of w) {
        if (measure(chunk + ch, size, bold) > maxW && chunk) {
          lines.push(chunk);
          chunk = ch;
        } else {
          chunk += ch;
        }
      }
      current = chunk;
    } else {
      lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines;
}

// ---------- 4. Multi-Template Multi-Page Resume Layout Engine ----------

export function layoutResume(data, opts) {
  const sizeObj = RESUME_SIZES[opts.pageSize] || RESUME_SIZES.a4;
  const W = sizeObj.w;
  const H = sizeObj.h;
  const fontObj = RESUME_FONTS[opts.font] || RESUME_FONTS.sans;
  const accent = RESUME_ACCENTS.find((a) => a.id === opts.accent)?.hex || '#2563EB';
  const template = opts.template || 'executive';
  const scale = Number(opts.density) || 1;

  const bg = opts.paper === 'cream' ? '#fdfaf3' : '#ffffff';
  const fg = '#0f172a';
  const muted = '#475569';
  const lightMuted = '#64748b';
  const border = '#e2e8f0';
  const accentSoft = mixHex(accent, bg, 0.08);
  const accentPill = mixHex(accent, bg, 0.13);
  const accentDark = mixHex(accent, '#0f172a', 0.65);

  const measure = createMeasurer(fontObj);
  const baseSize = 9.8 * scale;
  const lineH = baseSize * 1.48;
  const margin = 38;
  const maxW = W - margin * 2;
  const footerReserve = 24;
  const contentBottom = H - margin - footerReserve;

  const pages = [];
  const createPage = (isFirst) => {
    const ops = [];
    if (template === 'executive') {
      ops.push({ type: 'rect', x: 0, y: 0, w: W, h: isFirst ? 5 : 2.5, fill: accent });
    } else if (template === 'split') {
      const sideW = W * 0.32;
      ops.push({ type: 'rect', x: 0, y: 0, w: sideW, h: H, fill: accentSoft });
      ops.push({ type: 'line', x1: sideW, y1: 0, x2: sideW, y2: H, color: border, width: 0.8 });
      ops.push({ type: 'rect', x: 0, y: 0, w: W, h: isFirst ? 4 : 2, fill: accent });
    } else {
      ops.push({ type: 'rect', x: 0, y: 0, w: W, h: isFirst ? 3 : 1.5, fill: accent });
    }
    pages.push(ops);
    return ops;
  };

  const getPage = (idx) => {
    while (pages.length <= idx) createPage(pages.length === 0);
    return pages[idx];
  };

  const contactItems = [
    data.email,
    data.phone,
    data.location,
    data.linkedin,
    data.github,
    data.website,
  ].filter((x) => String(x || '').trim());

  // Helper to render skill pills wrapping across lines
  const drawSkillPills = (ops, skills, xStart, yStart, boxW, pillBg, pillText) => {
    const sz = baseSize * 0.86;
    const pillH = sz + 7;
    let x = xStart;
    let y = yStart;
    for (const sk of skills) {
      const label = String(sk).trim();
      if (!label) continue;
      const tw = measure(label, sz, true);
      const pw = Math.min(boxW, tw + 12);
      if (x > xStart && x + pw > xStart + boxW) {
        x = xStart;
        y += pillH + 4.5;
      }
      ops.push({ type: 'rect', x, y, w: pw, h: pillH, fill: pillBg, stroke: border, strokeWidth: 0.5 });
      ops.push({ type: 'text', x: x + 6, y: y + 3.2, text: label, size: sz, bold: true, color: pillText });
      x += pw + 5;
    }
    return y + pillH;
  };

  // ==================== TEMPLATE A: SPLIT PRO (2-COLUMN) ====================
  if (template === 'split') {
    const sideW = W * 0.32;
    const sidePad = 20;
    const sideContentW = sideW - sidePad * 2;
    const mainX = sideW + 22;
    const mainW = W - mainX - 28;

    let leftPage = 0;
    let yL = 28;
    let rightPage = 0;
    let yR = 28;

    const ensureLeft = (h) => {
      if (yL > 28 && yL + h > contentBottom) {
        leftPage += 1;
        yL = 26;
      }
      return getPage(leftPage);
    };

    const ensureRight = (h) => {
      if (yR > 28 && yR + h > contentBottom) {
        rightPage += 1;
        yR = 26;
      }
      return getPage(rightPage);
    };

    const drawSideHeading = (title) => {
      const ops = ensureLeft(26);
      const sz = baseSize * 0.9;
      ops.push({ type: 'text', x: sidePad, y: yL, text: title.toUpperCase(), size: sz, bold: true, color: accentDark });
      ops.push({ type: 'line', x1: sidePad, y1: yL + sz + 4, x2: sidePad + sideContentW, y2: yL + sz + 4, color: accent, width: 1.2 });
      yL += sz + 11;
    };

    const drawMainHeading = (title) => {
      const ops = ensureRight(28);
      const sz = baseSize * 1.02;
      ops.push({ type: 'rect', x: mainX, y: yR + 1, w: 3, h: sz + 1, fill: accent });
      ops.push({ type: 'text', x: mainX + 8, y: yR, text: title.toUpperCase(), size: sz, bold: true, color: accentDark });
      ops.push({ type: 'line', x1: mainX, y1: yR + sz + 5, x2: mainX + mainW, y2: yR + sz + 5, color: border, width: 0.7 });
      yR += sz + 12;
    };

    // Left Sidebar: Name + Role Header
    {
      const ops = getPage(0);
      const nameSz = 16.5 * scale;
      const nameLines = wrapText(data.fullName || 'Your Name', sideContentW, nameSz, measure, true);
      nameLines.forEach((ln) => {
        ops.push({ type: 'text', x: sidePad, y: yL, text: ln, size: nameSz, bold: true, color: fg });
        yL += nameSz * 1.22;
      });
      if (data.role) {
        yL += 2;
        const roleSz = baseSize * 0.98;
        wrapText(data.role, sideContentW, roleSz, measure, true).forEach((ln) => {
          ops.push({ type: 'text', x: sidePad, y: yL, text: ln, size: roleSz, bold: true, color: accent });
          yL += roleSz * 1.3;
        });
      }
      yL += 14;
    }

    // Left Sidebar: Contact
    if (contactItems.length) {
      drawSideHeading('Contact');
      const sz = baseSize * 0.86;
      const lh = sz * 1.42;
      for (const item of contactItems) {
        const lines = wrapText(item, sideContentW, sz, measure, false);
        const ops = ensureLeft(lines.length * lh + 4);
        lines.forEach((ln) => {
          ops.push({ type: 'text', x: sidePad, y: yL, text: ln, size: sz, bold: false, color: fg });
          yL += lh;
        });
        yL += 3;
      }
      yL += 10;
    }

    // Left Sidebar: Skills
    if (data.skills?.length) {
      drawSideHeading('Skills');
      const estRows = Math.ceil(data.skills.length / 2);
      const ops = ensureLeft(Math.min(estRows * 20, 120));
      yL = drawSkillPills(ops, data.skills, sidePad, yL, sideContentW, '#ffffff', accentDark) + 14;
    }

    // Left Sidebar: Education
    if (data.education?.length) {
      drawSideHeading('Education');
      const sz = baseSize * 0.88;
      const lh = sz * 1.38;
      for (const edu of data.education) {
        const dLines = wrapText(edu.degree, sideContentW, sz, measure, true);
        const iLines = wrapText(edu.institution, sideContentW, sz * 0.94, measure, false);
        const meta = [edu.duration, edu.score].filter(Boolean).join(' | ');
        const ops = ensureLeft((dLines.length + iLines.length + 1) * lh + 8);
        dLines.forEach((ln) => {
          ops.push({ type: 'text', x: sidePad, y: yL, text: ln, size: sz, bold: true, color: fg });
          yL += lh;
        });
        iLines.forEach((ln) => {
          ops.push({ type: 'text', x: sidePad, y: yL, text: ln, size: sz * 0.94, bold: false, color: muted });
          yL += lh;
        });
        if (meta) {
          ops.push({ type: 'text', x: sidePad, y: yL, text: meta, size: sz * 0.88, bold: true, color: accentDark });
          yL += lh;
        }
        yL += 7;
      }
      yL += 6;
    }

    // Left Sidebar: Certifications
    if (data.certifications?.length) {
      drawSideHeading('Certifications');
      const sz = baseSize * 0.85;
      const lh = sz * 1.4;
      for (const cert of data.certifications) {
        const lines = wrapText(cert, sideContentW - 8, sz, measure, false);
        const ops = ensureLeft(lines.length * lh + 4);
        ops.push({ type: 'rect', x: sidePad, y: yL + sz * 0.35, w: 3.5, h: 3.5, fill: accent });
        lines.forEach((ln) => {
          ops.push({ type: 'text', x: sidePad + 8, y: yL, text: ln, size: sz, bold: false, color: fg });
          yL += lh;
        });
        yL += 3;
      }
      yL += 8;
    }

    // Left Sidebar: Languages
    if (data.languages?.length) {
      drawSideHeading('Languages');
      const sz = baseSize * 0.86;
      const lines = wrapText(data.languages.join('  |  '), sideContentW, sz, measure, false);
      const ops = ensureLeft(lines.length * sz * 1.45);
      lines.forEach((ln) => {
        ops.push({ type: 'text', x: sidePad, y: yL, text: ln, size: sz, bold: false, color: fg });
        yL += sz * 1.45;
      });
    }

    // Right Main Column: Summary
    if (data.summary?.trim()) {
      drawMainHeading('Professional Summary');
      const lines = wrapText(data.summary, mainW, baseSize, measure, false);
      for (const ln of lines) {
        const ops = ensureRight(lineH);
        ops.push({ type: 'text', x: mainX, y: yR, text: ln, size: baseSize, bold: false, color: fg });
        yR += lineH;
      }
      yR += 12;
    }

    // Right Main Column: Experience
    if (data.experience?.length) {
      drawMainHeading('Experience');
      for (const exp of data.experience) {
        const ops = ensureRight(lineH * 3);
        const durW = exp.duration ? measure(exp.duration, baseSize * 0.86, true) : 0;
        const roleLines = wrapText(exp.role, mainW - durW - 10, baseSize * 1.04, measure, true);
        if (exp.duration) {
          ops.push({ type: 'text', x: mainX + mainW - durW, y: yR + 1, text: exp.duration, size: baseSize * 0.86, bold: true, color: accentDark });
        }
        roleLines.forEach((ln) => {
          ops.push({ type: 'text', x: mainX, y: yR, text: ln, size: baseSize * 1.04, bold: true, color: fg });
          yR += lineH * 0.96;
        });
        const sub = [exp.company, exp.location].filter(Boolean).join('  |  ');
        if (sub) {
          ops.push({ type: 'text', x: mainX, y: yR, text: sub, size: baseSize * 0.9, bold: false, color: muted });
          yR += lineH * 0.95;
        }
        yR += 2;
        for (const b of exp.bullets || []) {
          const bLines = wrapText(b, mainW - 12, baseSize * 0.95, measure, false);
          bLines.forEach((ln, bi) => {
            const bOps = ensureRight(lineH * 0.95);
            if (bi === 0) bOps.push({ type: 'rect', x: mainX + 2, y: yR + baseSize * 0.36, w: 3.6, h: 3.6, fill: accent });
            bOps.push({ type: 'text', x: mainX + 12, y: yR, text: ln, size: baseSize * 0.95, bold: false, color: fg });
            yR += lineH * 0.95;
          });
          yR += 2;
        }
        yR += 8;
      }
    }

    // Right Main Column: Projects
    if (data.projects?.length) {
      drawMainHeading('Key Projects');
      for (const prj of data.projects) {
        const ops = ensureRight(lineH * 3);
        const linkW = prj.link ? measure(prj.link, baseSize * 0.82, false) : 0;
        const nameLines = wrapText(prj.name, mainW - linkW - 10, baseSize * 1.04, measure, true);
        if (prj.link) {
          ops.push({ type: 'text', x: mainX + mainW - linkW, y: yR + 1, text: prj.link, size: baseSize * 0.82, bold: false, color: accent });
        }
        nameLines.forEach((ln) => {
          ops.push({ type: 'text', x: mainX, y: yR, text: ln, size: baseSize * 1.04, bold: true, color: fg });
          yR += lineH * 0.96;
        });
        if (prj.tech) {
          ops.push({ type: 'text', x: mainX, y: yR, text: `Tech: ${prj.tech}`, size: baseSize * 0.86, bold: true, color: muted });
          yR += lineH * 0.92;
        }
        yR += 2;
        for (const b of prj.bullets || []) {
          const bLines = wrapText(b, mainW - 12, baseSize * 0.95, measure, false);
          bLines.forEach((ln, bi) => {
            const bOps = ensureRight(lineH * 0.95);
            if (bi === 0) bOps.push({ type: 'rect', x: mainX + 2, y: yR + baseSize * 0.36, w: 3.6, h: 3.6, fill: accent });
            bOps.push({ type: 'text', x: mainX + 12, y: yR, text: ln, size: baseSize * 0.95, bold: false, color: fg });
            yR += lineH * 0.95;
          });
          yR += 2;
        }
        yR += 8;
      }
    }
  } else {
    // ==================== TEMPLATE B & C: EXECUTIVE & ATS CLASSIC (SINGLE COLUMN) ====================
    let curPage = 0;
    let y = template === 'executive' ? 26 : 30;

    const ensure = (h) => {
      if (y > 32 && y + h > contentBottom) {
        curPage += 1;
        y = 32;
      }
      return getPage(curPage);
    };

    const drawSectionHeader = (title) => {
      const ops = ensure(34);
      const sz = baseSize * 1.04;
      if (template === 'executive') {
        ops.push({ type: 'rect', x: margin, y: y + 1, w: 3.5, h: sz + 1, fill: accent });
        ops.push({ type: 'text', x: margin + 9, y, text: title.toUpperCase(), size: sz, bold: true, color: accentDark });
        ops.push({ type: 'line', x1: margin, y1: y + sz + 5, x2: W - margin, y2: y + sz + 5, color: border, width: 0.75 });
      } else {
        ops.push({ type: 'text', x: margin, y, text: title.toUpperCase(), size: sz, bold: true, color: fg });
        ops.push({ type: 'line', x1: margin, y1: y + sz + 4, x2: W - margin, y2: y + sz + 4, color: accent, width: 1.2 });
      }
      y += sz + 12;
    };

    // Header Block
    {
      const ops = getPage(0);
      const nameSz = 21 * scale;
      const roleSz = 11.2 * scale;
      const contactSz = baseSize * 0.88;
      const contactLine = contactItems.join('   |   ');
      const contactLines = wrapText(contactLine, maxW - (template === 'executive' ? 28 : 0), contactSz, measure, false);

      if (template === 'executive') {
        const padX = 16;
        const padY = 14;
        const cardH =
          padY * 2 +
          nameSz * 1.2 +
          (data.role ? roleSz * 1.35 : 0) +
          (contactLines.length ? contactLines.length * (contactSz * 1.45) + 6 : 0);

        ops.push({ type: 'rect', x: margin, y, w: maxW, h: cardH, fill: accentSoft, stroke: border, strokeWidth: 0.8 });
        ops.push({ type: 'rect', x: margin, y, w: 4.5, h: cardH, fill: accent });

        let cy = y + padY;
        ops.push({ type: 'text', x: margin + padX, y: cy, text: data.fullName || 'Your Name', size: nameSz, bold: true, color: fg });
        cy += nameSz * 1.2;

        if (data.role) {
          ops.push({ type: 'text', x: margin + padX, y: cy, text: data.role, size: roleSz, bold: true, color: accent });
          cy += roleSz * 1.35;
        }
        if (contactLines.length) {
          cy += 4;
          contactLines.forEach((ln) => {
            ops.push({ type: 'text', x: margin + padX, y: cy, text: ln, size: contactSz, bold: false, color: muted });
            cy += contactSz * 1.45;
          });
        }
        y += cardH + 16;
      } else {
        // ATS Classic centered header
        const nameW = measure(data.fullName || 'Your Name', nameSz, true);
        ops.push({ type: 'text', x: (W - nameW) / 2, y, text: data.fullName || 'Your Name', size: nameSz, bold: true, color: fg });
        y += nameSz * 1.22;

        if (data.role) {
          const rw = measure(data.role, roleSz, true);
          ops.push({ type: 'text', x: (W - rw) / 2, y, text: data.role, size: roleSz, bold: true, color: accentDark });
          y += roleSz * 1.38;
        }
        contactLines.forEach((ln) => {
          const cw = measure(ln, contactSz, false);
          ops.push({ type: 'text', x: (W - cw) / 2, y, text: ln, size: contactSz, bold: false, color: muted });
          y += contactSz * 1.45;
        });
        y += 6;
        ops.push({ type: 'line', x1: margin, y1: y, x2: W - margin, y2: y, color: border, width: 1 });
        y += 14;
      }
    }

    // Summary
    if (data.summary?.trim()) {
      drawSectionHeader('Professional Summary');
      const lines = wrapText(data.summary, maxW, baseSize, measure, false);
      for (const ln of lines) {
        const ops = ensure(lineH);
        ops.push({ type: 'text', x: margin, y, text: ln, size: baseSize, bold: false, color: fg });
        y += lineH;
      }
      y += 11;
    }

    // Skills
    if (data.skills?.length) {
      drawSectionHeader('Technical Skills');
      if (template === 'executive') {
        const ops = ensure(42);
        y = drawSkillPills(ops, data.skills, margin, y, maxW, accentPill, accentDark) + 14;
      } else {
        const lines = wrapText(data.skills.join('  •  '), maxW, baseSize, measure, false);
        for (const ln of lines) {
          const ops = ensure(lineH);
          ops.push({ type: 'text', x: margin, y, text: ln, size: baseSize, bold: false, color: fg });
          y += lineH;
        }
        y += 11;
      }
    }

    // Experience
    if (data.experience?.length) {
      drawSectionHeader('Experience');
      for (const exp of data.experience) {
        const ops = ensure(lineH * 3);
        const durW = exp.duration ? measure(exp.duration, baseSize * 0.9, true) : 0;
        const headText = exp.company ? `${exp.role}  —  ${exp.company}` : exp.role;
        const headLines = wrapText(headText, maxW - durW - 12, baseSize * 1.05, measure, true);

        if (exp.duration) {
          ops.push({ type: 'text', x: W - margin - durW, y: y + 1, text: exp.duration, size: baseSize * 0.9, bold: true, color: accentDark });
        }
        headLines.forEach((ln) => {
          ops.push({ type: 'text', x: margin, y, text: ln, size: baseSize * 1.05, bold: true, color: fg });
          y += lineH * 0.98;
        });

        if (exp.location) {
          ops.push({ type: 'text', x: margin, y, text: exp.location, size: baseSize * 0.88, bold: false, color: lightMuted });
          y += lineH * 0.9;
        }
        y += 2;

        for (const b of exp.bullets || []) {
          const bLines = wrapText(b, maxW - 14, baseSize, measure, false);
          bLines.forEach((ln, bi) => {
            const bOps = ensure(lineH);
            if (bi === 0) bOps.push({ type: 'rect', x: margin + 3, y: y + baseSize * 0.36, w: 3.8, h: 3.8, fill: accent });
            bOps.push({ type: 'text', x: margin + 14, y, text: ln, size: baseSize, bold: false, color: fg });
            y += lineH;
          });
          y += 2;
        }
        y += 8;
      }
    }

    // Projects
    if (data.projects?.length) {
      drawSectionHeader('Projects');
      for (const prj of data.projects) {
        const ops = ensure(lineH * 3);
        const linkW = prj.link ? measure(prj.link, baseSize * 0.86, false) : 0;
        const titleLines = wrapText(prj.name, maxW - linkW - 12, baseSize * 1.05, measure, true);

        if (prj.link) {
          ops.push({ type: 'text', x: W - margin - linkW, y: y + 1, text: prj.link, size: baseSize * 0.86, bold: false, color: accent });
        }
        titleLines.forEach((ln) => {
          ops.push({ type: 'text', x: margin, y, text: ln, size: baseSize * 1.05, bold: true, color: fg });
          y += lineH * 0.98;
        });

        if (prj.tech) {
          ops.push({ type: 'text', x: margin, y, text: `Stack: ${prj.tech}`, size: baseSize * 0.88, bold: true, color: muted });
          y += lineH * 0.92;
        }
        y += 2;

        for (const b of prj.bullets || []) {
          const bLines = wrapText(b, maxW - 14, baseSize, measure, false);
          bLines.forEach((ln, bi) => {
            const bOps = ensure(lineH);
            if (bi === 0) bOps.push({ type: 'rect', x: margin + 3, y: y + baseSize * 0.36, w: 3.8, h: 3.8, fill: accent });
            bOps.push({ type: 'text', x: margin + 14, y, text: ln, size: baseSize, bold: false, color: fg });
            y += lineH;
          });
          y += 2;
        }
        y += 8;
      }
    }

    // Education
    if (data.education?.length) {
      drawSectionHeader('Education');
      for (const edu of data.education) {
        const ops = ensure(lineH * 2.5);
        const rightMeta = [edu.duration, edu.score].filter(Boolean).join('  |  ');
        const rw = rightMeta ? measure(rightMeta, baseSize * 0.9, true) : 0;
        const degLines = wrapText(edu.degree, maxW - rw - 12, baseSize * 1.02, measure, true);

        if (rightMeta) {
          ops.push({ type: 'text', x: W - margin - rw, y: y + 1, text: rightMeta, size: baseSize * 0.9, bold: true, color: accentDark });
        }
        degLines.forEach((ln) => {
          ops.push({ type: 'text', x: margin, y, text: ln, size: baseSize * 1.02, bold: true, color: fg });
          y += lineH * 0.96;
        });
        if (edu.institution) {
          ops.push({ type: 'text', x: margin, y, text: edu.institution, size: baseSize * 0.94, bold: false, color: muted });
          y += lineH;
        }
        y += 6;
      }
    }

    // Certifications & Languages
    if (data.certifications?.length) {
      drawSectionHeader('Certifications & Achievements');
      for (const cert of data.certifications) {
        const lines = wrapText(cert, maxW - 14, baseSize, measure, false);
        lines.forEach((ln, bi) => {
          const ops = ensure(lineH);
          if (bi === 0) ops.push({ type: 'rect', x: margin + 3, y: y + baseSize * 0.36, w: 3.8, h: 3.8, fill: accent });
          ops.push({ type: 'text', x: margin + 14, y, text: ln, size: baseSize, bold: false, color: fg });
          y += lineH;
        });
        y += 2;
      }
      y += 8;
    }

    if (data.languages?.length) {
      drawSectionHeader('Languages');
      const lines = wrapText(data.languages.join('   |   '), maxW, baseSize, measure, false);
      lines.forEach((ln) => {
        const ops = ensure(lineH);
        ops.push({ type: 'text', x: margin, y, text: ln, size: baseSize, bold: false, color: fg });
        y += lineH;
      });
    }
  }

  // Footer Page Numbers when resume spans 2+ pages
  if (pages.length > 1) {
    pages.forEach((ops, idx) => {
      const label = `${data.fullName || 'Resume'}  |  Page ${idx + 1} of ${pages.length}`;
      const lw = measure(label, 8, false);
      ops.push({ type: 'text', x: W - margin - lw, y: H - 22, text: label, size: 8, bold: false, color: lightMuted });
    });
  }

  return { pages, W, H, fontObj, bg, accent };
}

// ---------- 5. Exact Canvas Preview Renderer ----------

export function drawResumePage(canvas, pageOps, layout, scale = 1.35) {
  const { W, H, fontObj, bg } = layout;
  canvas.width = Math.round(W * scale);
  canvas.height = Math.round(H * scale);
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(scale, scale);

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  for (const op of pageOps) {
    if (op.type === 'rect') {
      if (op.fill) {
        ctx.fillStyle = op.fill;
        ctx.fillRect(op.x, op.y, op.w, op.h);
      }
      if (op.stroke) {
        ctx.strokeStyle = op.stroke;
        ctx.lineWidth = op.strokeWidth || 0.7;
        ctx.strokeRect(op.x, op.y, op.w, op.h);
      }
    } else if (op.type === 'line') {
      ctx.strokeStyle = op.color || '#cbd5e1';
      ctx.lineWidth = op.width || 0.7;
      ctx.beginPath();
      ctx.moveTo(op.x1, op.y1);
      ctx.lineTo(op.x2, op.y2);
      ctx.stroke();
    } else if (op.type === 'text') {
      ctx.fillStyle = op.color || '#0f172a';
      ctx.font = `${op.bold ? '700 ' : ''}${op.size}px ${fontObj.css}`;
      ctx.textBaseline = 'top';
      ctx.textAlign = 'left';
      ctx.fillText(op.text, op.x, op.y);
    }
  }
  ctx.restore();
}

// ---------- 6. Pure JS ATS-Friendly Vector PDF 1.4 Writer ----------

class PdfBuilder {
  constructor() {
    this.parts = [];
    this.len = 0;
    this.offsets = [0];
    this.enc = new TextEncoder();
    this.str('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  }
  str(s) {
    const b = this.enc.encode(s);
    this.parts.push(b);
    this.len += b.length;
  }
  bytes(u8) {
    this.parts.push(u8);
    this.len += u8.length;
  }
  beginObj(id) {
    this.offsets[id] = this.len;
    this.str(`${id} 0 obj\n`);
  }
  endObj() {
    this.str('\nendobj\n');
  }
  finish(rootId, totalObjs) {
    const xrefPos = this.len;
    this.str(`xref\n0 ${totalObjs + 1}\n0000000000 65535 f \n`);
    for (let i = 1; i <= totalObjs; i++) {
      this.str(`${String(this.offsets[i]).padStart(10, '0')} 00000 n \n`);
    }
    this.str(`trailer\n<< /Size ${totalObjs + 1} /Root ${rootId} 0 R >>\nstartxref\n${xrefPos}\n%%EOF`);
    const out = new Uint8Array(this.len);
    let pos = 0;
    for (const p of this.parts) {
      out.set(p, pos);
      pos += p.length;
    }
    return new Blob([out], { type: 'application/pdf' });
  }
}

function normalizeAscii(s) {
  return String(s || '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2022/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u00A0/g, ' ');
}

function isPureAscii(str) {
  return !/[^\x09\x0A\x0D\x20-\x7E]/.test(str);
}

function pdfEscape(s) {
  return String(s).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function pdfColor(hex, stroke = false) {
  const [r, g, b] = hexToRgb01(hex);
  return `${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} ${stroke ? 'RG' : 'rg'}`;
}

function buildVectorResumePdf(layout) {
  const { pages, W, H, fontObj, bg } = layout;
  const pdf = new PdfBuilder();
  const enc = new TextEncoder();
  const pageIds = [];

  let nextId = 5;
  const entries = pages.map((ops) => {
    const contentId = nextId++;
    const pageId = nextId++;
    pageIds.push(pageId);
    return { ops, contentId, pageId };
  });

  pdf.beginObj(1);
  pdf.str('<< /Type /Catalog /Pages 2 0 R >>');
  pdf.endObj();

  pdf.beginObj(2);
  pdf.str(`<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>`);
  pdf.endObj();

  pdf.beginObj(3);
  pdf.str(`<< /Type /Font /Subtype /Type1 /BaseFont /${fontObj.pdfReg} /Encoding /WinAnsiEncoding >>`);
  pdf.endObj();

  pdf.beginObj(4);
  pdf.str(`<< /Type /Font /Subtype /Type1 /BaseFont /${fontObj.pdfBold} /Encoding /WinAnsiEncoding >>`);
  pdf.endObj();

  for (const { ops, contentId, pageId } of entries) {
    const cmds = [`${pdfColor(bg, false)} 0 0 ${W.toFixed(2)} ${H.toFixed(2)} re f`];
    for (const op of ops) {
      if (op.type === 'rect') {
        const py = H - op.y - op.h;
        if (op.fill) cmds.push(`${pdfColor(op.fill, false)} ${op.x.toFixed(2)} ${py.toFixed(2)} ${op.w.toFixed(2)} ${op.h.toFixed(2)} re f`);
        if (op.stroke) cmds.push(`${pdfColor(op.stroke, true)} ${(op.strokeWidth || 0.7).toFixed(2)} w ${op.x.toFixed(2)} ${py.toFixed(2)} ${op.w.toFixed(2)} ${op.h.toFixed(2)} re S`);
      } else if (op.type === 'line') {
        cmds.push(`${pdfColor(op.color, true)} ${(op.width || 0.7).toFixed(2)} w ${op.x1.toFixed(2)} ${(H - op.y1).toFixed(2)} m ${op.x2.toFixed(2)} ${(H - op.y2).toFixed(2)} l S`);
      } else if (op.type === 'text') {
        const fk = op.bold ? '/F2' : '/F1';
        const py = H - (op.y + op.size * 0.82);
        cmds.push(`${pdfColor(op.color, false)} BT ${fk} ${op.size.toFixed(2)} Tf 1 0 0 1 ${op.x.toFixed(2)} ${py.toFixed(2)} Tm (${pdfEscape(normalizeAscii(op.text))}) Tj ET`);
      }
    }
    const stream = enc.encode(cmds.join('\n'));
    pdf.beginObj(contentId);
    pdf.str(`<< /Length ${stream.length} >>\nstream\n`);
    pdf.bytes(stream);
    pdf.str('\nendstream');
    pdf.endObj();

    pdf.beginObj(pageId);
    pdf.str(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W.toFixed(2)} ${H.toFixed(2)}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>`);
    pdf.endObj();
  }

  return pdf.finish(1, nextId - 1);
}

function dataUrlToBytes(dataUrl) {
  const b64 = dataUrl.split(',')[1];
  const bin = atob(b64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return arr;
}

function buildUnicodeResumePdf(layout) {
  const { pages, W, H } = layout;
  const pdf = new PdfBuilder();
  const enc = new TextEncoder();
  const pageIds = [];
  let nextId = 3;
  const entries = pages.map((ops) => {
    const imgId = nextId++;
    const contentId = nextId++;
    const pageId = nextId++;
    pageIds.push(pageId);
    return { ops, imgId, contentId, pageId };
  });

  pdf.beginObj(1);
  pdf.str('<< /Type /Catalog /Pages 2 0 R >>');
  pdf.endObj();
  pdf.beginObj(2);
  pdf.str(`<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>`);
  pdf.endObj();

  const canvas = document.createElement('canvas');
  for (const { ops, imgId, contentId, pageId } of entries) {
    drawResumePage(canvas, ops, layout, 2.2);
    const jpg = dataUrlToBytes(canvas.toDataURL('image/jpeg', 0.94));
    pdf.beginObj(imgId);
    pdf.str(`<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`);
    pdf.bytes(jpg);
    pdf.str('\nendstream');
    pdf.endObj();

    const drawCmd = enc.encode(`q\n${W.toFixed(2)} 0 0 ${H.toFixed(2)} 0 0 cm\n/Im1 Do\nQ\n`);
    pdf.beginObj(contentId);
    pdf.str(`<< /Length ${drawCmd.length} >>\nstream\n`);
    pdf.bytes(drawCmd);
    pdf.str('\nendstream');
    pdf.endObj();

    pdf.beginObj(pageId);
    pdf.str(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W.toFixed(2)} ${H.toFixed(2)}] /Resources << /XObject << /Im1 ${imgId} 0 R >> >> /Contents ${contentId} 0 R >>`);
    pdf.endObj();
  }
  return pdf.finish(1, nextId - 1);
}

export function generateResumePdfBlob(data, opts) {
  const layout = layoutResume(data, opts);
  const allText = layout.pages
    .flatMap((ops) => ops.filter((o) => o.type === 'text').map((o) => normalizeAscii(o.text)))
    .join('\n');
  const useVector = isPureAscii(allText);
  const blob = useVector ? buildVectorResumePdf(layout) : buildUnicodeResumePdf(layout);
  return {
    blob,
    pageCount: layout.pages.length,
    mode: useVector ? 'ATS Vector PDF' : 'HD Unicode PDF',
  };
}