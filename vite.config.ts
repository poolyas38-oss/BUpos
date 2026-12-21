import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => ({
  base: mode === "capacitor" ? "./" : "/BUpos/",
  plugins: [react()],
  server: { host: "0.0.0.0" }
}));
