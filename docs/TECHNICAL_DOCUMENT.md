# Technical Document — 3D Product Viewer (MERN + Three.js)

## 1. System Architecture

```mermaid
flowchart LR
  subgraph Client["Frontend (React 19 + Vite + Three.js)"]
    UI["Control Panel & Viewport UI"]
    Hooks["State & Sync Hooks\n(useViewerSync, useSavedConfigs)"]
    Engine["ViewerEngine (Three.js)\nGLTFLoader · OrbitControls · PMREM · CSS2D"]
    API_Client["REST + XHR Upload Client"]
    UI --> Hooks
    Hooks --> Engine
    Hooks --> API_Client
  end

  subgraph Server["Backend (Node.js + Express)"]
    Routes["Express Routes\n/api/models · /api/settings · /api/health"]
    Val["Validation Layer\nMulter · glTF Inspector · Zod"]
    Storage["Storage Abstraction\nLocal Disk | MongoDB GridFS"]
    Routes --> Val --> Storage
  end

  subgraph DB["Database"]
    Mongo[("MongoDB\nmodels · viewersettings · GridFS")]
  end

  API_Client -- "HTTP JSON / Multipart" --> Routes
  Routes -- "Mongoose ODM" --> Mongo
  Storage --> Mongo
```

## 2. Tech Stack

| Layer | Technology | Rationale |
| --- | --- | --- |
| **Frontend UI** | React 19, Vite 8, Vanilla CSS | Fast HMR, zero CSS-framework bloat, strict semantic accessibility (`<details>`, ARIA, keyboard shortcuts). |
| **3D Rendering** | Three.js (`GLTFLoader`, `DRACOLoader`, `MeshoptDecoder`, `OrbitControls`, `HDRLoader`, `RoomEnvironment`, `CSS2DRenderer`) | Direct imperative control over WebGL lifecycle, GPU memory disposal, PMREM prefiltering, and raycasted hotspots without wrapper overhead. |
| **Backend API** | Node.js (ESM), Express 4, Multer, Zod | Lightweight REST API with strict runtime schema validation, rate limiting, Helmet security headers, and compression. |
| **Database** | MongoDB + Mongoose 8 | Document model naturally fits nested viewer configurations (camera vectors, material overrides, hotspots array) and references uploaded models. |
| **Testing** | Node built-in test runner (`node:test`) + Supertest | Zero-config integration suite covering 17 test cases across health, model validation/streaming, and settings CRUD. |

## 3. Important Architectural & Engineering Decisions

1. **Decoupled Imperative Three.js Engine (`ViewerEngine`)**
   - Keeping Three.js in a framework-agnostic class (`client/src/three/ViewerEngine.js`) prevents React re-renders from triggering WebGL scene rebuilds. React pushes declarative state changes through a scoped `useViewerSync` hook, and `ViewerEngine.dispose()` guarantees deterministic cleanup of geometries, materials, textures, PMREM targets, and event listeners.
2. **Automatic Model Normalization**
   - Real-world `.glb` assets vary wildly in scale (millimeters vs. meters) and pivot origin. `normalizeModel()` centers every loaded model at `(0, 0, 0)` and scales its largest dimension to `2` world units. This guarantees consistent camera framing, shadow frustum coverage, and stable hotspot coordinates across reloads.
3. **Instant Local Preview + Parallel Server Upload**
   - When a user selects or drops a `.glb`/`.gltf` file, the viewer immediately renders it via `URL.createObjectURL(file)` while uploading to `POST /api/models` via `XMLHttpRequest` (for upload progress). Even if the backend is temporarily unreachable, local inspection still works seamlessly.
4. **Content-Level File Validation (`gltfInspector`)**
   - Instead of trusting file extensions alone, uploads are buffered in memory first and inspected: `.glb` files must have a valid 12-byte `glTF` v2 binary header, and `.gltf` files must be valid glTF 2.0 JSON with no external `.bin`/image URIs that would break single-file streaming.
5. **Pluggable Storage Driver (`local` vs. `gridfs`)**
   - Local filesystem storage (`STORAGE_DRIVER=local`) satisfies local development and the assignment requirement out of the box. Switching `STORAGE_DRIVER=gridfs` stores binaries in MongoDB GridFS so uploads survive container restarts on ephemeral PaaS hosts like Render Free Tier, with a clean 3-method interface (`save`, `createReadStream`, `remove`) ready for AWS S3.
6. **Raycasted 3D Hotspots with Occlusion**
   - Clicking a mesh in placement mode raycasts onto the geometry and offsets the point `0.02` units along the world-space surface normal to avoid z-fighting. `CSS2DRenderer` projects crisp DOM markers, and a throttled (`120 ms`) camera-to-hotspot raycast dims markers occluded behind the product.

## 4. Folder Structure

```text
3d-product-viewer/
├── client/
│   ├── public/
│   │   ├── hdri/                  # 1K studio, sunset, esplanade .hdr maps
│   │   └── models/                # Bundled SheenChair.glb sample asset
│   └── src/
│       ├── api/client.js          # Fetch + XHR progress API client
│       ├── components/
│       │   ├── Header.jsx         # Branding + live API health indicator
│       │   ├── Viewport.jsx       # WebGL canvas host, overlays, toolbar
│       │   ├── panel/             # Model, Scene, Material, Hotspots, Configs
│       │   └── ui/                # Reusable Icon, Toggle, Slider, ColorField, Section, Toasts
│       ├── hooks/                 # useViewerSync, useSavedConfigs, useApiHealth, useKeyboardShortcuts
│       ├── lib/format.js          # Byte, number, date, ID helpers
│       └── three/
│           ├── ViewerEngine.js    # Self-contained Three.js scene & render loop
│           └── utils.js           # GPU disposal, bounding-box normalization, mesh stats
├── server/
│   ├── src/
│   │   ├── config/                # env.js (validated config), db.js (Mongoose)
│   │   ├── controllers/           # model.controller.js, settings.controller.js
│   │   ├── middleware/            # upload.js (Multer), validate.js (Zod), errorHandler.js
│   │   ├── models/                # Model3D.js, ViewerSetting.js
│   │   ├── routes/                # /api/models, /api/settings, /api/health
│   │   ├── services/              # model.service.js, storage/{local,gridfs}
│   │   └── utils/                 # ApiError, asyncHandler, gltfInspector, publicUrl
│   └── tests/api.test.js          # 17 integration tests (node:test + supertest)
├── docs/                          # Technical Document (Markdown + PDF)
└── render.yaml                    # Render Blueprint for one-click deployment
```

## 5. Deployment Instructions

### Option A: Single-Service Deployment on Render (Recommended)
1. Create a free MongoDB Atlas cluster and copy its connection string (`MONGODB_URI`).
2. Push this repository to GitHub and create a new **Blueprint** on Render pointing to `render.yaml`.
3. Set `MONGODB_URI` in Render's environment variables. `SERVE_CLIENT=true` and `STORAGE_DRIVER=gridfs` are preconfigured so both the React SPA and Express API run from one origin with persistent uploads.

### Option B: Split Deployment (Vercel Frontend + Render Backend)
1. **Backend (Render)**: Deploy `server/` with `MONGODB_URI`, `STORAGE_DRIVER=gridfs`, and `CORS_ORIGIN=https://<your-vercel-app>.vercel.app`.
2. **Frontend (Vercel)**: Import the repo with Root Directory `client`, set `VITE_API_URL=https://<your-render-api>.onrender.com`, and deploy (`client/vercel.json` handles SPA rewrites and static asset caching).
