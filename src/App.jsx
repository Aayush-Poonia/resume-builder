import { useEffect, useRef, useState } from 'react';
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

const SECTION_LABELS = {
  education: 'Education',
  experience: 'Experience',
  projects: 'Projects',
  achievements: 'Achievements',
};

function TextInput({ label, value, onChange, placeholder }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input type="text" value={value} placeholder={placeholder || ''} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function TextArea({ label, value, onChange, rows = 3 }) {
  return (
    <label className="field">
      <span>{label}</span>
      <textarea value={value} rows={rows} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function EntryCard({ title, children, onRemove, onUp, onDown, canUp, canDown }) {
  return (
    <div className="entry">
      <div className="entry-head">
        <strong>{title}</strong>
        <span className="entry-actions">
          <button type="button" onClick={onUp} disabled={!canUp} title="Move up">↑</button>
          <button type="button" onClick={onDown} disabled={!canDown} title="Move down">↓</button>
          <button type="button" className="danger" onClick={onRemove}>Remove</button>
        </span>
      </div>
      {children}
    </div>
  );
}

function Preview({ resume, layout }) {
  const { personal } = resume;
  const contact = [personal.location, personal.email, personal.linkedin, personal.github].filter(Boolean);
  return (
    <div className={`sheet ${layout === 'two' ? 'sheet-two' : ''}`} data-testid="preview">
      <header className="sheet-header">
        <h1>{personal.name || 'Your Name'}</h1>
        <p className="sheet-headline">{personal.headline}</p>
        <p className="sheet-contact">{contact.join('  ·  ')}</p>
      </header>

      {resume.summary && (
        <section>
          <h2>Summary</h2>
          <p>{resume.summary}</p>
        </section>
      )}

      {resume.experience.length > 0 && (
        <section>
          <h2>Experience</h2>
          {resume.experience.map((e) => (
            <div className="item" key={e.id}>
              <div className="item-top">
                <strong>{e.role || 'Role'}</strong>
                <span>{[e.start, e.end].filter(Boolean).join(' – ')}</span>
              </div>
              <div className="item-sub">{e.org}</div>
              {e.detail && <p>{e.detail}</p>}
            </div>
          ))}
        </section>
      )}

      {resume.projects.length > 0 && (
        <section>
          <h2>Projects</h2>
          {resume.projects.map((p) => (
            <div className="item" key={p.id}>
              <strong>{p.name || 'Project name'}</strong>
              {p.description && <p>{p.description}</p>}
            </div>
          ))}
        </section>
      )}

      {resume.education.length > 0 && (
        <section>
          <h2>Education</h2>
          {resume.education.map((e) => (
            <div className="item" key={e.id}>
              <div className="item-top">
                <strong>{e.school || 'School'}</strong>
                <span>{[e.start, e.end].filter(Boolean).join(' – ')}</span>
              </div>
              <div className="item-sub">{e.degree}</div>
              {e.detail && <p>{e.detail}</p>}
            </div>
          ))}
        </section>
      )}

      {resume.skills.length > 0 && (
        <section>
          <h2>Skills</h2>
          <p className="skills-line">{resume.skills.join(', ')}</p>
        </section>
      )}

      {resume.achievements.length > 0 && (
        <section>
          <h2>Achievements</h2>
          {resume.achievements.map((a) => (
            <div className="item" key={a.id}>
              <strong>{a.title}</strong>
              {a.detail && <p>{a.detail}</p>}
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

export default function App() {
  const [resume, setResume] = useState(() => {
    try {
      return loadFromStorage(localStorage) || defaultResume();
    } catch {
      return defaultResume();
    }
  });
  const [layout, setLayout] = useState('single');
  const [status, setStatus] = useState('');
  const fileRef = useRef(null);

  // Auto-save on every change.
  useEffect(() => {
    try {
      saveToStorage(resume, localStorage);
    } catch {
      /* storage unavailable */
    }
  }, [resume]);

  const setPersonal = (field, value) =>
    setResume((r) => ({ ...r, personal: { ...r.personal, [field]: value } }));

  const handleExport = () => {
    const blob = new Blob([exportJSON(resume)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'resume.json';
    a.click();
    URL.revokeObjectURL(url);
    setStatus('Exported resume.json');
  };

  const handleImportFile = (file) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        setResume(importJSON(String(reader.result)));
        setStatus('Imported resume from JSON');
      } catch {
        setStatus('That file is not a valid resume JSON');
      }
    };
    reader.readAsText(file);
  };

  const renderSection = (section) => {
    const fields = {
      education: [
        ['school', 'School / College'],
        ['degree', 'Degree'],
        ['start', 'Start year'],
        ['end', 'End year'],
        ['detail', 'Details'],
      ],
      experience: [
        ['role', 'Role'],
        ['org', 'Organisation'],
        ['start', 'Start'],
        ['end', 'End'],
        ['detail', 'Details'],
      ],
      projects: [
        ['name', 'Project name'],
        ['description', 'Description'],
      ],
      achievements: [
        ['title', 'Title'],
        ['detail', 'Details'],
      ],
    }[section];

    return (
      <div className="section-block" key={section}>
        <h2>{SECTION_LABELS[section]}</h2>
        {resume[section].map((entry, i) => (
          <EntryCard
            key={entry.id}
            title={entry.name || entry.title || entry.role || entry.school || 'New entry'}
            onRemove={() => setResume((r) => removeEntry(r, section, entry.id))}
            onUp={() => setResume((r) => moveEntry(r, section, entry.id, -1))}
            onDown={() => setResume((r) => moveEntry(r, section, entry.id, 1))}
            canUp={i > 0}
            canDown={i < resume[section].length - 1}
          >
            {fields.map(([field, label]) =>
              field === 'detail' || field === 'description' ? (
                <TextArea
                  key={field}
                  label={label}
                  value={entry[field] || ''}
                  onChange={(v) => setResume((r) => updateEntry(r, section, entry.id, field, v))}
                />
              ) : (
                <TextInput
                  key={field}
                  label={label}
                  value={entry[field] || ''}
                  onChange={(v) => setResume((r) => updateEntry(r, section, entry.id, field, v))}
                />
              ),
            )}
          </EntryCard>
        ))}
        <button type="button" onClick={() => setResume((r) => addEntry(r, section))}>
          + Add {SECTION_LABELS[section].slice(0, -1).toLowerCase() || 'entry'}
        </button>
      </div>
    );
  };

  return (
    <div className="app">
      <header className="topbar">
        <div>
          <h1 className="app-title">Resume Builder</h1>
          <p className="app-sub">Type on the left, see it live on the right. Everything stays in your browser.</p>
        </div>
        <div className="top-actions">
          <label className="layout-picker">
            Layout
            <select value={layout} onChange={(e) => setLayout(e.target.value)}>
              <option value="single">Single column</option>
              <option value="two">Two column</option>
            </select>
          </label>
          <button type="button" onClick={() => window.print()}>Print / Save as PDF</button>
          <button type="button" onClick={handleExport}>Export JSON</button>
          <button type="button" onClick={() => fileRef.current && fileRef.current.click()}>Import JSON</button>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={(e) => {
              if (e.target.files && e.target.files[0]) handleImportFile(e.target.files[0]);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            className="danger-outline"
            onClick={() => {
              setResume(defaultResume());
              setStatus('Reset to the sample resume');
            }}
          >
            Reset
          </button>
        </div>
      </header>
      {status && <p className="status" role="status">{status}</p>}

      <main className="workspace">
        <div className="editor">
          <div className="section-block">
            <h2>Personal info</h2>
            <TextInput label="Full name" value={resume.personal.name} onChange={(v) => setPersonal('name', v)} />
            <TextInput label="Headline" value={resume.personal.headline} onChange={(v) => setPersonal('headline', v)} />
            <TextInput label="Location" value={resume.personal.location} onChange={(v) => setPersonal('location', v)} />
            <TextInput label="Email" value={resume.personal.email} onChange={(v) => setPersonal('email', v)} />
            <TextInput label="LinkedIn" value={resume.personal.linkedin} onChange={(v) => setPersonal('linkedin', v)} />
            <TextInput label="GitHub" value={resume.personal.github} onChange={(v) => setPersonal('github', v)} />
          </div>

          <div className="section-block">
            <h2>Summary</h2>
            <TextArea label="Summary" value={resume.summary} rows={4} onChange={(v) => setResume((r) => ({ ...r, summary: v }))} />
          </div>

          {renderSection('experience')}
          {renderSection('projects')}
          {renderSection('education')}

          <div className="section-block">
            <h2>Skills</h2>
            <TextInput
              label="Skills (comma separated)"
              value={skillsToText(resume.skills)}
              onChange={(v) => setResume((r) => ({ ...r, skills: textToSkills(v) }))}
            />
          </div>

          {renderSection('achievements')}
        </div>

        <div className="preview-pane">
          <Preview resume={resume} layout={layout} />
        </div>
      </main>

      <footer className="footnote">
        Saved automatically in this browser (localStorage). Export JSON to keep a backup.
      </footer>
    </div>
  );
}
