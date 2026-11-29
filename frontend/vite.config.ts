import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vitest/config";

const proxyTarget = process.env.VITE_PROXY_TARGET || "http://localhost:8000";

// https://vitejs.dev/config/
export default defineConfig(({ command }) => ({
  // Built assets are served by Django + WhiteNoise under /static/; the dev server under /
  base: command === "build" ? "/static/" : "/",
  // The React Router plugin builds the app and does not run under Vitest
  plugins: [tailwindcss(), !process.env.VITEST && reactRouter()],
  resolve: {
    tsconfigPaths: true,
  },
  server: {
    host: true,
    port: 5173,
    proxy: {
      "/api": {
        target: proxyTarget,
        changeOrigin: true,
      },
    },
  },
  build: {
    sourcemap: command !== "build",
  },
  test: {
    environment: "jsdom",
    include: ["src/**/__tests__/**/*.test.{ts,tsx}"],
    setupFiles: ["src/test/setup.ts"],
    // Fixed values, so the compose environment or a local .env can't change test results
    env: {
      VITE_API_BASE_URL: "http://api.test",
      VITE_SITE_URL: "https://puckhate.test",
    },
    clearMocks: true,
    restoreMocks: true,
  },
}));
