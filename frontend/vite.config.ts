import { defineConfig } from "vite";

// While developing, the page comes from Vite and everything else from the backend
const backend = "http://localhost:" + (process.env.PORT ?? "3000");

export default defineConfig({
    root: import.meta.dirname,
    server: {
        proxy: {
            "/ws": { target: backend, ws: true },
            "/api": backend,
            "/images": backend,
        },
    },
    build: { outDir: "dist", emptyOutDir: true },
});
