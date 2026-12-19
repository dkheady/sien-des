# sien.des — portfolio site

Plain HTML/CSS/JS, no build step. Three.js, Motion (from the Framer Motion team) and Lenis load from a CDN.

## Preview
Run `python -m http.server 5173` in this folder and open http://localhost:5173. (Opening `index.html` directly won't work: browsers block JS modules from `file://`.)

## Edit content
- Projects, titles, tags and WhatsApp number: `js/projects.js`
- Text (hero, about, FAQ): `index.html`
- Colours and fonts: top of `styles.css`

## Add a new video
Put the web version in `media/full/<slug>.mp4`, a 6-second muted loop in `media/loop/<slug>.mp4`, a still in `media/poster/<slug>.jpg`, then add a line to `js/projects.js`.
For a YouTube video, just add `youtube: "<video id>"` instead of files.

## Files
- `media/` holds compressed copies. Your original videos one folder up are untouched.

## Live site
https://dkheady.github.io/sien-des/ (GitHub Pages, branch `main`). Every push to `main` updates it within a minute or two.
