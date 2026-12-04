// vite.config.js
// Tells Vite's bundler (Rollup) that each of these HTML files is a page of its own.
import { defineConfig } from "vite";
import { resolve } from "path";

export default defineConfig({
    build: {
        rollupOptions: {
            input: {
                index: resolve(__dirname, "index.html"),
                login: resolve(__dirname, "login.html"),
                profile: resolve(__dirname, "profile.html"),
                apps: resolve(__dirname, "apps.html"),
                app_tutorial: resolve(__dirname, "app_tutorial.html"),
                search_bar: resolve(__dirname, "search_bar.html"),
                search_results: resolve(__dirname, "search_results.html"),
                write_database: resolve(__dirname, "write_database.html"),
            },
        },
    },
});
