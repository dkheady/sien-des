# sien.des — portfolio site

Plain HTML/CSS/JS, no build step. Three.js, Motion (from the Framer Motion team) and Lenis load from a CDN.

## Preview
Double-click `preview.bat`, it opens http://localhost:5173. (Opening `index.html` directly won't work: browsers block JS modules from `file://`.)

## Edit content
- Projects, titles, tags and WhatsApp number: `js/projects.js`
- Text (hero, about, FAQ): `index.html`
- Colours and fonts: top of `styles.css`

## Add a new video
Put the web version in `media/full/<slug>.mp4`, a 6-second muted loop in `media/loop/<slug>.mp4`, a still in `media/poster/<slug>.jpg`, then add a line to `js/projects.js`.
For a YouTube video, just add `youtube: "<video id>"` instead of files.

## Files
- `media/` holds compressed copies. Your original videos one folder up are untouched.
