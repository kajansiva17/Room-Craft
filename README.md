# RoomCraft

RoomCraft is a responsive browser-based interior room-planning application developed with React, Konva, and JavaScript. It features interactive furniture placement, drag-and-drop editing, resizing, rotation, grid snapping, measurement tools, undo/redo, local project persistence, and PNG, PDF, and JSON export.

**Live demo:** https://USERNAME.github.io/roomcraft/ (replace `USERNAME` after deployment)

## Preview

![RoomCraft desktop editor with the Modern Living Room template](docs/roomcraft.png)

## Features

- Six editable templates and custom rooms from 2 to 20 metres per side, with measurements in metres or feet.
- 34 original furniture and fixture entries across Living Room, Bedroom, Dining, Office, Storage, Decor, and Doors & Windows.
- Canvas selection, drag, resize, rotate, pan, pinch zoom, and fit. The inspector also provides numeric editing, colours, opacity, locking, and layer order.
- Room rulers, configurable grid, edge and centre alignment, wall-mounted openings, and 50-step undo history.
- Multiple local projects, automatic saving, light and dark themes, and mobile drawers.

## Run locally

Use Node.js 20 or newer and a current browser with Canvas 2D, native dialogs, and localStorage.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

Open the server’s printed URL under `/roomcraft/`. The production output is in `dist/`.

## GitHub Pages

Create an empty GitHub repository named `roomcraft` and run these commands from the project folder. Substitute your GitHub username.

```sh
git init -b main
git add .
git commit -m "Build RoomCraft"
git remote add origin https://github.com/USERNAME/roomcraft.git
git push -u origin main
npm run deploy
```

In the repository’s **Settings → Pages**, select **Deploy from a branch**, choose `gh-pages`, and select `/ (root)`. The expected URL is `https://USERNAME.github.io/roomcraft/`. Vite prefixes assets with `/roomcraft/`, and the app uses internal state so refreshes work on static hosting. Rename the base path in `vite.config.js` if you choose a different repository name.

## Project storage and export

Projects, the last opened ID, theme, units preference, grid visibility, and snapping are stored under a versioned localStorage key. Autosave runs after edits, and **Continue Last Design** reopens the most recent project after refresh. Storage is specific to the browser and origin. Use **Export → JSON project backup** for a portable copy, then import it as a new project or confirm replacement of an open project.

PNG exports include standard and high-resolution output. PNG and PDF can include the grid and measurements. PDF adds room metadata and an optional grouped inventory.

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| Ctrl/⌘ + S | Save |
| Ctrl/⌘ + Z | Undo |
| Ctrl/⌘ + Shift + Z or Ctrl/⌘ + Y | Redo |
| Ctrl/⌘ + C / V / D | Copy / paste / duplicate |
| Delete / Backspace | Delete selected object |
| Esc | Deselect or close dialog |
| [ or ] | Cycle selection |
| Arrow keys / Shift + arrows | Move / move farther |
| + / − / 0 | Zoom in / zoom out / fit |

## Structure and stack

- `src/App.jsx` owns the active project, autosave, and editing actions.
- `src/components/` contains the React editor, Konva canvas, project views, and dialogs.
- `src/data/` contains furniture definitions and room templates.
- `src/utils/` contains geometry, history, persistence, JSON validation, and jsPDF export.
- `test/` contains Vitest and React Testing Library tests.
- `public/` contains original SVG artwork and static deployment assets.

Built with React, Vite, JavaScript, CSS, Konva, react-konva, Lucide, jsPDF, Vitest, React Testing Library, and gh-pages. No backend or account is required.

## Known limitations and future improvements

Rooms are rectangular and fixtures use simplified wall placement. Overlapping furniture is permitted so rugs and accessories can be layered. An inspector control adjusts openings numerically. History is session-local. Storage is limited to the current browser. Potential additions include irregular floor plans, multiple rooms, and user-defined furniture.

Furniture visuals and the welcome illustration are original code-drawn assets. Third-party packages and Lucide icons retain their respective licences. No third-party furniture images or paid assets are included.
