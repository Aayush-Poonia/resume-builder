// Resume data model + storage helpers. Pure functions, no DOM access
// except through the storage object passed in, so they are unit-testable.

export const STORAGE_KEY = 'resume-builder-data-v1';

let uidCounter = 0;
export function newId() {
  uidCounter += 1;
  return `entry-${Date.now().toString(36)}-${uidCounter}`;
}

export function defaultResume() {
  return {
    personal: {
      name: 'Aayush Poonia',
      headline: 'Web Developer | AI Builder | Ethical Hacker | CTF Player',
      location: 'Meerut, Uttar Pradesh, India',
      email: 'aayushpoonia10@gmail.com',
      linkedin: 'linkedin.com/in/aayush-poonia10',
      github: 'github.com/Aayush-Poonia',
    },
    summary:
      'Computer Science student and web developer building real, working projects — from security tools to full web apps. Team leader at hackathons, CTF player, and currently pursuing the Google Cybersecurity Certificate.',
    education: [
      {
        id: 'edu-1',
        school: 'Vidya Knowledge Park, Meerut',
        degree: 'B.Tech, Computer Science',
        start: '2023',
        end: '2027',
        detail: 'Currently pursuing. Focus on web development and cybersecurity.',
      },
    ],
    experience: [
      {
        id: 'exp-1',
        role: 'Python Development Intern',
        org: 'Cognifyz',
        start: 'May 2026',
        end: 'May 2026',
        detail: 'Completed a Python development internship. Certificate issued May 2026.',
      },
    ],
    projects: [
      {
        id: 'proj-1',
        name: 'Password Strength Checker',
        description: 'Checks password strength and explains what makes a password weak.',
      },
      {
        id: 'proj-2',
        name: 'Phishing Detection System',
        description: 'Flags suspicious URLs and messages before they can do damage.',
      },
      {
        id: 'proj-3',
        name: 'AI Threat Intelligence',
        description: 'Aggregates threat signals and presents them in a readable dashboard.',
      },
      {
        id: 'proj-4',
        name: 'DefenSight',
        description: 'Hackathon project — finalist at CodeZen India 2026, 52nd at the Geeks2Code final.',
      },
      {
        id: 'proj-5',
        name: 'BrandProof-ai',
        description: 'Checks brand assets and content for authenticity signals.',
      },
      {
        id: 'proj-6',
        name: 'Truth Seeker',
        description: 'Verifies claims and sources to cut through misinformation.',
      },
    ],
    skills: [
      'HTML',
      'CSS',
      'JavaScript',
      'React',
      'Python',
      'PHP',
      'Web Security',
      'CTF',
      'Git',
      'GitHub',
    ],
    achievements: [
      {
        id: 'ach-1',
        title: 'Team Leader — Rajasthan Police Hackathon 2026',
        detail: 'Led the team through the hackathon.',
      },
      {
        id: 'ach-2',
        title: 'Participant — FinTech Innovation Hackathon 2026',
        detail: 'Built and presented a fintech solution.',
      },
      {
        id: 'ach-3',
        title: 'Google Cybersecurity Certificate',
        detail: 'In progress.',
      },
    ],
  };
}

export function blankEntry(section) {
  if (section === 'education') {
    return { id: newId(), school: '', degree: '', start: '', end: '', detail: '' };
  }
  if (section === 'experience') {
    return { id: newId(), role: '', org: '', start: '', end: '', detail: '' };
  }
  if (section === 'projects') {
    return { id: newId(), name: '', description: '' };
  }
  if (section === 'achievements') {
    return { id: newId(), title: '', detail: '' };
  }
  throw new Error(`Unknown section: ${section}`);
}

export function addEntry(resume, section) {
  return { ...resume, [section]: [...resume[section], blankEntry(section)] };
}

export function removeEntry(resume, section, id) {
  return { ...resume, [section]: resume[section].filter((e) => e.id !== id) };
}

export function moveEntry(resume, section, id, direction) {
  const list = [...resume[section]];
  const i = list.findIndex((e) => e.id === id);
  const j = i + direction;
  if (i < 0 || j < 0 || j >= list.length) return resume;
  [list[i], list[j]] = [list[j], list[i]];
  return { ...resume, [section]: list };
}

export function updateEntry(resume, section, id, field, value) {
  return {
    ...resume,
    [section]: resume[section].map((e) => (e.id === id ? { ...e, [field]: value } : e)),
  };
}

export function skillsToText(skills) {
  return skills.join(', ');
}

export function textToSkills(text) {
  return text
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function saveToStorage(resume, storage) {
  storage.setItem(STORAGE_KEY, JSON.stringify(resume));
}

export function loadFromStorage(storage) {
  const raw = storage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.personal) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function exportJSON(resume) {
  return JSON.stringify(resume, null, 2);
}

export function importJSON(text) {
  const parsed = JSON.parse(text);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Not a resume object');
  }
  if (!parsed.personal || typeof parsed.personal.name !== 'string') {
    throw new Error('Missing personal section');
  }
  const base = defaultResume();
  return {
    ...base,
    ...parsed,
    personal: { ...base.personal, ...(parsed.personal || {}) },
    education: Array.isArray(parsed.education) ? parsed.education : base.education,
    experience: Array.isArray(parsed.experience) ? parsed.experience : base.experience,
    projects: Array.isArray(parsed.projects) ? parsed.projects : base.projects,
    skills: Array.isArray(parsed.skills) ? parsed.skills : base.skills,
    achievements: Array.isArray(parsed.achievements) ? parsed.achievements : base.achievements,
  };
}
