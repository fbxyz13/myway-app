import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
export default defineConfig({
  base: process.env.GITHUB_PAGES === "true" ? "/myway-app/" : "/",
  plugins: [react(), tailwindcss()],
  server: { watch: { ignored: ["**/.toolchain/**", "**/android/**"] } },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          react: ["react", "react-dom"],
          supabase: ["@supabase/supabase-js"],
        },
      },
    },
  },
});
