import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import {htmlToImageBackground} from './src/lib/html-to-image-background-plugin';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  // Scientific workers load the frozen comparables only when needed.
  worker: { format: 'es' },
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
    historyApiFallback: true,
  },
  plugins: [htmlToImageBackground(), react(), mode === "development" && componentTagger()].filter(Boolean),
  optimizeDeps: {exclude:['html-to-image']},
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
    dedupe: ["react", "react-dom", "react/jsx-runtime", "react/jsx-dev-runtime", "@tanstack/react-query", "@tanstack/query-core"],
  },
}));
