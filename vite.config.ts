import { defineConfig } from "vite";

// Keep bundled fonts on the same origin under the local content policy.
export default defineConfig({ build: { assetsInlineLimit: 0 } });
