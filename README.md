# Resume Builder

A browser-based resume / CV builder with a live preview. Type on the left,
see your resume update on the right. 100% client-side — nothing leaves your
browser.

## Features

- Editable sections: personal info, summary, education, experience, projects,
  skills, achievements
- Live preview that updates as you type
- Add, remove and reorder entries
- Two layouts: single column and two column
- Print / Save as PDF via the browser print dialog (print stylesheet included)
- Auto-save to localStorage, plus export / import as JSON
- Reset restores the sample resume

## Run it

```bash
npm install
npm run dev
```

## Build and test

```bash
npm run build
npm test            # vitest: data model, localStorage round-trip, JSON export/import
node screenshot.cjs # Playwright checks against the production build + screenshots
```

## Tech

React + Vite. No backend, no APIs, no external network requests.

## Live demo

https://resume-builder-smoky-chi-10.vercel.app

## Repo

https://github.com/Aayush-Poonia/resume-builder
