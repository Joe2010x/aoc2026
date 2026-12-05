import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

/**
 * GitHub Pages serves project sites from https://<owner>.github.io/<repo>/,
 * so the asset base has to match the repo name. Actions exports
 * GITHUB_REPOSITORY=owner/repo, which keeps this correct without hardcoding.
 */
function basePath(): string {
  const repo = process.env.GITHUB_REPOSITORY;
  if (!repo) return "/";
  const name = repo.split("/")[1];
  return name.endsWith(".github.io") ? "/" : `/${name}/`;
}

export default defineConfig({
  base: basePath(),
  plugins: [react()],
  build: {
    outDir: "dist",
    sourcemap: true,
  },
});
