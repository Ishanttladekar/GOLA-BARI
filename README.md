# GOLA BAARI — 3D Multiplayer Christmas Snowball Arena

**Live Demo:** https://gola-bari.vercel.app/

A fast, browser-based 3D multiplayer snowball combat game built with **React**, **Three.js / React Three Fiber**, **Rapier Physics**, and **Node.js + Socket.IO** — featuring a festive **Netflix-inspired Red & White Christmas UI**, real rigged humanoid animations, ballistic crosshair aiming, and cross-platform desktop + mobile touch controls.

## Key Features
- **Real-Time Multiplayer (`1v1`, `2v2`, `4v4`):** Private rooms with 6-letter codes, public matchmaking queues, and optional dev-mode AI bots (`Fill Bots`) so judges can test solo anytime.
- **Authoritative Combat & Hitboxes:**
  - **40 snowballs** per player (resets to 40 on respawn).
  - **Leg hit:** `33.33` damage (3 hits to eliminate).
  - **Body hit:** `50` damage (2 hits to eliminate).
  - **Head hit:** `100` damage (**instant finish**).
- **PUBG-Style TPP Controller & Aiming:**
  - Over-the-shoulder right camera with wall-collision anti-clipping and crouch/prone camera drop.
  - Right-click **Scope / Aim** zoom with slow movement speed and high-accuracy sensitivity.
  - Live analytical **crosshair raycast** (enemies, obstacles, ground) + **exact quadratic ballistic gravity compensation** so snowballs hit dead-center on the crosshair.
- **Real Skeletal Animations + Upper-Body Masking:**
  - 15-clip **Mixamo** male pack (`Yuki` / `Ren`) including `Breathing_Idle`, `Walking`, `Happy_Walk_Backward`, `Running`, `Sprint`, `Jump`, `Crouching_Idle`, `Crouched_Walking`, `Crawling`, strafes, and `Goalie_Throw`.
  - 11-clip **Female Mannequin** GLB pack (`Hana` / `Sora`) including `Hit` reaction, `Death`, `Overhand throw`, `Jog`, `Sprint`, `Jump takeoff`, `Crouch walk`, and strafes.
  - **Upper-body throw masking:** keep running/sprinting seamlessly while throwing from the right-hand bone!
- **Procedural Snow Footstep Audio (Web Audio API):** Randomized 3-layer snow crunch & crystal crackle per step, plus ice-blade skating glides.
- **Optimized for Smooth 60–120 FPS:** Vertex-lit Lambert materials, zero `backdrop-filter` blurs over WebGL, procedural texture caching, transform-only GPU snow, and throttled UI re-renders.
- **Christmas Winter Valley Arena:** Snow-capped Mt. Fuji, rainbow arc, sakura trees, alpine cottages, Christmas gift boxes, ornament-lit pine trees, and skating shoes power-ups.

## Controls
| Action | Desktop | Mobile |
| :--- | :--- | :--- |
| Move | `W` `A` `S` `D` / Arrows | Left virtual joystick |
| Look / Aim | Mouse | Right-side drag |
| Throw Snowball | `Left Click` | `THROW` button |
| Scope / Slow Aim | `Right Click` (hold) | — |
| Sprint | `Shift` | — |
| Jump | `Space` | `JUMP` button |
| Crouch / Prone Crawl | `C` / `Z` | — |
| Collect Skating Shoes | `E` | Tap prompt |
| Pause | `Esc` | Pause button |

## Tech Stack
- **Frontend (`client/`):** React 18, Vite 6, Three.js, React Three Fiber, `@react-three/drei`, `@react-three/rapier`, Socket.IO Client, Lucide Icons
- **Backend (`server/`):** Node.js, Express, Socket.IO, Mongoose (optional — runs cleanly with in-memory match store when `MONGODB_URI` is empty)
- **Shared (`shared/`):** Constants, arena dimensions, obstacle colliders, and spawn coordinates shared across client & server

## Local Development
```bash
# Install dependencies for both client and server
npm run install:all

# Start BOTH backend (port 3001) and frontend (port 5173) in one command
npm run dev
```
Open `http://localhost:5173` on desktop (or `http://<your-laptop-ip>:5173` on mobile devices on the same Wi-Fi).

## Production Deployment
- **Backend (`server/`):** Deploy to **Render** using [`render.yaml`](./render.yaml) (set `CLIENT_ORIGIN` to your Vercel URL and `DEV_TEST_MODE=true` for bot testing).
- **Frontend (`client/`):** Deploy to **Vercel** (Root Directory: `client`, Build Command: `npm run build`, Output: `dist`, Env var: `VITE_SERVER_URL=https://<your-render-service>.onrender.com`).
