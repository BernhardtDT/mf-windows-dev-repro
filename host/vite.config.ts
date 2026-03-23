import { defineConfig } from "vite";
import { federation } from "@module-federation/vite";

export default defineConfig({
  plugins: [
    federation({
      name: "host_app",
      filename: "remoteEntry.js",
      remotes: {
        remote_app: {
          type: "module",
          name: "remote_app",
          entry: "http://localhost:3001/remoteEntry.js",
        },
      },
      shared: {},
      dts: false,
    }),
  ],
  server: {
    port: 5173,
    strictPort: true,
  },
  preview: {
    port: 5173,
  },
  build: {
    target: "esnext",
  },
});
