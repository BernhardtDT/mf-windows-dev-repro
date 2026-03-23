# Windows Dev Mode: Virtual Module 404s

Minimal reproduction for [`@module-federation/vite`](https://github.com/module-federation/vite) — dev mode (`npm run dev`) fails on Windows with Vite 8. Build + preview works fine.

## Environment

- **OS**: Windows 11
- **`@module-federation/vite`**: 1.13.2
- **`vite`**: 8.0.1
- **Node**: 22.x

## Setup

```bash
cd remote && npm install && cd ..
cd host && npm install && cd ..
```

## Reproduce the bug

```bash
# Terminal 1 — start the remote
cd remote && npm run dev

# Terminal 2 — start the host
cd host && npm run dev
```

Open http://localhost:5173. The browser console shows:

```
Failed to load resource: the server responded with a status of 404
  host_app_H_A_I_hos_oInit_H_A_I_.js

Uncaught TypeError: Failed to fetch dynamically imported module:
  http://localhost:5173/Repositories/.../node_modules/__mf__virtual/host_app_H...
```

The virtual module URL contains the **full Windows filesystem path** instead of a root-relative `/node_modules/__mf__virtual/...` path.

## Expected

The host should load the remote module without errors, displaying "Hello from the remote module!".

## Actual

Virtual modules in `node_modules/__mf__virtual/` resolve to absolute Windows filesystem paths that leak into browser URLs, causing 404s. The remote module never loads.

## Works in build + preview

```bash
# Terminal 1
cd remote && npm run build && npm run preview

# Terminal 2
cd host && npm run build && npm run preview
```

Open http://localhost:5173 — the remote module loads correctly.

## Root cause analysis

Two issues in the MF plugin's dev mode handling with Vite 8 (Rolldown):

1. **Path leak**: Virtual module bare specifiers (e.g., `__mf__virtual/host_app__H_A_I__hostAutoInit__H_A_I__.js`) resolve to absolute Windows paths in Vite 8's dev server. On macOS/Linux the paths may still work, but on Windows the drive letter (`D:\`) gets stripped, producing invalid URL paths like `/Repositories/...`.

2. **CJS in dev mode**: `writeRuntimeInitStatus()` always generates `module.exports` for dev mode, ignoring the `isRolldown` flag. In contrast, `generateRemotes()` correctly checks `isRolldown` and uses ESM exports when running under Rolldown. This inconsistency means the `runtimeInit` virtual module uses CJS even under Vite 8's Rolldown bundler.

   ```js
   // index.mjs:1077 — always CJS in dev, ignores isRolldown
   function writeRuntimeInitStatus(command) {
     const exportStatement = command === "build"
       ? `export { initPromise, initResolve, initReject };`
       : `module.exports = globalThis[globalKey];`;  // <-- always CJS
   }

   // index.mjs:1106 — correctly checks isRolldown
   function generateRemotes(id, command, isRolldown) {
     const useESM = command === "build" || isRolldown;  // <-- correct
   }
   ```
