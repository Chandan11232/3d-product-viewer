# 3D Product Viewer (MERN + Three.js)

An interactive full-stack **3D Product Viewer** built with **MongoDB, Express, React, Node.js, and Three.js**. Upload `.glb`/`.gltf` models, inspect them with PBR + HDRI lighting, customize materials, place 3D product hotspots, and persist/reload viewer configurations in MongoDB.

## Features

### Mandatory Requirements
- **3D Viewer (Three.js)**: Loads `.glb` / `.gltf` models (including Draco & Meshopt compressed assets) with smooth **Rotate, Zoom, and Pan** (`OrbitControls` with damping and screen-space panning), auto-centering/normalization, and an **Ambient + Directional** shadow-casting light rig.
- **UI Controls**:
  - **Upload 3D Model**: Click-to-upload or drag-and-drop local `.glb` / `.gltf` files (instant local preview + parallel upload to the backend API with progress bar).
  - **Background Color Picker**: Native color picker, editable hex input, and curated studio swatches.
  - **Wireframe Mode Toggle**: Real-time wireframe toggle (`W` shortcut).
- **Backend REST API (Express + MongoDB)**:
  - **Model Upload API** (`POST /api/models`): Validates `.glb` magic bytes / self-contained `.gltf` JSON, stores locally (or in MongoDB GridFS for ephemeral cloud hosts), and returns a permanent streaming URL.
  - **Save Viewer Settings API** (`POST /api/settings`): Persists background color, wireframe mode, timestamp, environment, material overrides, camera pose, hotspots, and model reference in MongoDB.
  - **Fetch Viewer Settings API** (`GET /api/settings`, `GET /api/settings/latest`, `GET /api/settings/:id`): Retrieves saved configurations with pagination.

### Bonus Enhancements
- **Material & Texture Override**: Live PBR base color, metalness, roughness sliders, and custom image texture upload (`PNG`/`JPEG`/`WebP`).
- **HDRI Environment Lighting**: Procedural `RoomEnvironment` plus 3 prefiltered `.hdr` environments (Photo Studio, Venice Sunset, Royal Esplanade) with optional blurred environment backdrop.
- **Interactive 3D Hotspots / Annotations**: Click anywhere on the model surface (raycasting + normal offset) to place numbered 3D annotations with CSS2D labels and automatic occlusion dimming.
- **Quality-of-life**: Keyboard shortcuts (`W`, `A`, `R`, `H`, `S`, `F`), PNG screenshot export, fullscreen mode, auto-rotate, and model geometry stats (meshes, triangles, materials).

## Quick Start (Local Development)

### Prerequisites
- **Node.js** `>= 18.17`
- **MongoDB** running locally (`mongodb://127.0.0.1:27017/viewer3d`) or a **MongoDB Atlas** connection string

### 1. Install dependencies
```bash
npm run install:all
```

### 2. Configure environment variables
```bash
cp server/.env.example server/.env
# Edit server/.env if using MongoDB Atlas
```

### 3. Run backend and frontend
In two terminals:
```bash
# Terminal 1 — Express API on http://localhost:5000
npm run dev:server

# Terminal 2 — Vite React dev server on http://localhost:5173 (proxies /api to :5000)
npm run dev:client
```

### 4. Run API integration tests
```bash
npm test
```

## API Reference

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Health check (DB status, storage driver, uptime) |
| `POST` | `/api/models` | Upload `.glb`/`.gltf` (`multipart/form-data`, field `model`), returns file metadata & `url` |
| `GET` | `/api/models` | List uploaded models (newest first) |
| `GET` | `/api/models/:id/file` | Stream immutable model binary (`model/gltf-binary` / `model/gltf+json`) |
| `DELETE` | `/api/models/:id` | Delete model from storage and database |
| `POST` | `/api/settings` | Save viewer configuration (backgroundColor, wireframe, timestamp, etc.) |
| `GET` | `/api/settings` | Paginated list of saved configurations (`?page=1&limit=20`) |
| `GET` | `/api/settings/latest` | Fetch most recently saved configuration |
| `GET` | `/api/settings/:id` | Fetch a single configuration by ID |
| `PUT` | `/api/settings/:id` | Replace an existing configuration |
| `DELETE` | `/api/settings/:id` | Delete a configuration |

## Documentation
- Technical Document (PDF): [`docs/Technical-Document.pdf`](docs/Technical-Document.pdf)
- Technical Document (Markdown): [`docs/TECHNICAL_DOCUMENT.md`](docs/TECHNICAL_DOCUMENT.md)

## Deployment
- **Single-service on Render**: Connect the repo using the included `render.yaml` Blueprint, set `MONGODB_URI` to your MongoDB Atlas URI (`STORAGE_DRIVER=gridfs` and `SERVE_CLIENT=true` are preconfigured).
- **Split deployment (Vercel + Render)**: Deploy `client/` to Vercel (set `VITE_API_URL=https://<your-api>.onrender.com`) and `server/` to Render (set `CORS_ORIGIN=https://<your-app>.vercel.app`, `MONGODB_URI`, and `STORAGE_DRIVER=gridfs`).
