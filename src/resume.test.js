import { describe, it, expect } from 'vitest';
import {
  defaultResume,
  addEntry,
  removeEntry,
  moveEntry,
  updateEntry,
  skillsToText,
  textToSkills,
  saveToStorage,
  loadFromStorage,
  exportJSON,
  importJSON,
} from './resume.js';

function memoryStorage() {
  const store = {};
  return {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => {
      store[k] = String(v);
    },
  };
}

describe('default resume (prefilled profile)', () => {
  it('has the real name, headline and links', () => {
    const r = defaultResume();
    expect(r.personal.name).toBe('Aayush Poonia');
    expect(r.personal.headline).toContain('Web Developer');
    expect(r.personal.headline).toContain('Ethical Hacker');
    expect(r.personal.location).toContain('Meerut');
    expect(r.personal.linkedin).toBe('linkedin.com/in/aayush-poonia10');
    expect(r.personal.github).toBe('github.com/Aayush-Poonia');
  });

  it('has education, internship, hackathons and projects', () => {
    const r = defaultResume();
    expect(r.education[0].school).toContain('Vidya Knowledge Park');
    expect(r.education[0].start).toBe('2023');
    expect(r.education[0].end).toBe('2027');
    expect(r.experience[0].org).toBe('Cognifyz');
    const names = r.projects.map((p) => p.name);
    expect(names).toContain('Password Strength Checker');
    expect(names).toContain('Phishing Detection System');
    expect(names).toContain('DefenSight');
    expect(names).toContain('Truth Seeker');
    const ach = r.achievements.map((a) => a.title).join(' ');
    expect(ach).toContain('Rajasthan Police Hackathon 2026');
    expect(ach).toContain('FinTech Innovation Hackathon 2026');
    expect(ach).toContain('Google Cybersecurity Certificate');
    expect(r.skills.length).toBeGreaterThan(3);
  });
});

describe('entry add / remove / move / update', () => {
  it('adds a blank project entry', () => {
    const r = addEntry(defaultResume(), 'projects');
    expect(r.projects.length).toBe(defaultResume().projects.length + 1);
    expect(r.projects.at(-1).name).toBe('');
  });

  it('removes an entry by id', () => {
    const base = defaultResume();
    const id = base.projects[0].id;
    const r = removeEntry(base, 'projects', id);
    expect(r.projects.length).toBe(base.projects.length - 1);
    expect(r.projects.find((p) => p.id === id)).toBeUndefined();
  });

  it('moves an entry up and down, and does nothing at the ends', () => {
    const base = defaultResume();
    const first = base.projects[0].id;
    const second = base.projects[1].id;
    const moved = moveEntry(base, 'projects', second, -1);
    expect(moved.projects[0].id).toBe(second);
    expect(moved.projects[1].id).toBe(first);
    const stuck = moveEntry(base, 'projects', first, -1);
    expect(stuck.projects[0].id).toBe(first);
    const back = moveEntry(moved, 'projects', second, 1);
    expect(back.projects[0].id).toBe(first);
  });

  it('updates a single field of one entry', () => {
    const base = defaultResume();
    const id = base.education[0].id;
    const r = updateEntry(base, 'education', id, 'degree', 'B.Tech, CSE');
    expect(r.education[0].degree).toBe('B.Tech, CSE');
    expect(r.education[0].school).toBe(base.education[0].school);
  });

  it('skills text round-trips through comma editing', () => {
    expect(skillsToText(['HTML', 'CSS'])).toBe('HTML, CSS');
    expect(textToSkills('HTML, CSS ,, React ')).toEqual(['HTML', 'CSS', 'React']);
    expect(textToSkills('')).toEqual([]);
  });
});

describe('localStorage round-trip', () => {
  it('saves and loads the same resume', () => {
    const storage = memoryStorage();
    const r = defaultResume();
    r.personal.name = 'Test Name';
    saveToStorage(r, storage);
    const loaded = loadFromStorage(storage);
    expect(loaded.personal.name).toBe('Test Name');
    expect(loaded.projects.length).toBe(r.projects.length);
  });

  it('returns null when nothing is saved or data is corrupt', () => {
    const storage = memoryStorage();
    expect(loadFromStorage(storage)).toBeNull();
    storage.setItem('resume-builder-data-v1', '{not json');
    expect(loadFromStorage(storage)).toBeNull();
    storage.setItem('resume-builder-data-v1', '{"foo":1}');
    expect(loadFromStorage(storage)).toBeNull();
  });
});

describe('JSON export / import', () => {
  it('exports and re-imports identically', () => {
    const r = defaultResume();
    const back = importJSON(exportJSON(r));
    expect(back.personal.name).toBe(r.personal.name);
    expect(back.projects).toEqual(r.projects);
    expect(back.skills).toEqual(r.skills);
  });

  it('rejects invalid JSON and non-resume objects', () => {
    expect(() => importJSON('not json')).toThrow();
    expect(() => importJSON('{"foo": 1}')).toThrow();
    expect(() => importJSON('[1,2]')).toThrow();
  });

  it('fills missing sections with defaults on import', () => {
    const back = importJSON(JSON.stringify({ personal: { name: 'X' } }));
    expect(back.personal.name).toBe('X');
    expect(back.projects.length).toBeGreaterThan(0);
    expect(back.skills.length).toBeGreaterThan(0);
  });
});
