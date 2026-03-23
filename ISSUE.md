## Bug: Dev mode fails on Windows + Vite 8 — virtual module paths resolve to absolute filesystem URLs

### Describe the bug

When running `npm run dev` on **Windows** with **Vite 8** (Rolldown), the MF virtual modules in `node_modules/__mf__virtual/` resolve to absolute Windows filesystem paths in the browser, resulting in 404s. The remote module never loads.

**Build + preview mode works correctly** — this is a dev-only issue.

### Reproduction

Minimal repro (vanilla TS, no frameworks):
👉 https://github.com/BernhardtDT/mf-windows-dev-repro

```bash
git clone https://github.com/BernhardtDT/mf-windows-dev-repro.git
cd mf-windows-dev-repro

# Terminal 1
cd remote && npm install && npm run dev

# Terminal 2
cd host && npm install && npm run dev
```

Open http://localhost:5173

### Expected behavior

The host loads the remote module and displays "Hello from the remote module!".

### Actual behavior

Browser console shows:

```
Failed to load resource: host_app_H_A_I_hos_oInit_H_A_I_.js (404)

Uncaught TypeError: Failed to fetch dynamically imported module:
  http://localhost:5173/Repositories/mf-windows-dev-repro/host/node_modules/__mf__virtual/host_app_H_A_...
```

The URL contains the absolute Windows filesystem path (`/Repositories/.../node_modules/__mf__virtual/...`) instead of the expected root-relative path (`/node_modules/__mf__virtual/...`). The drive letter (`D:\`) is stripped, producing an invalid URL.

### Analysis

I traced this to two issues in the plugin source:

**1. `writeRuntimeInitStatus()` ignores `isRolldown`**

This function always generates CJS (`module.exports`) in dev mode, even when Rolldown is the bundler. Compare with `generateRemotes()` which correctly checks `isRolldown`:

```js
// src/virtualModules/virtualRuntimeInitStatus.ts — always CJS in dev
function writeRuntimeInitStatus(command) {
  const exportStatement = command === "build"
    ? `export { initPromise, initResolve, initReject };`
    : `module.exports = globalThis[globalKey];`;  // ← ignores isRolldown
}

// src/virtualModules/virtualRemotes.ts — correctly checks isRolldown
function generateRemotes(id, command, isRolldown) {
  const useESM = command === "build" || isRolldown;  // ← correct
}
```

**2. Virtual module path resolution**

Virtual module bare specifiers (e.g. `__mf__virtual/host_app__H_A_I__hostAutoInit__H_A_I__.js`) resolve to absolute Windows paths under Vite 8's dev server, which then leak into browser URLs as 404-causing paths.

### Environment

| Dependency | Version |
|---|---|
| `@module-federation/vite` | 1.13.2 |
| `vite` | 8.0.1 |
| `typescript` | 5.8.x |
| `node` | 22.x |
| **OS** | **Windows 11** |

### Additional context

- Works fine on macOS (confirmed by a contributor on a related repo)
- Build + preview mode works on all platforms
- No frameworks involved — repro uses vanilla TypeScript
