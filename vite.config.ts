import path from "path"
import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: "firebase", test: /node_modules[\\/](firebase|@firebase)/ },
            { name: "charts", test: /node_modules[\\/](recharts|d3-)/ },
            { name: "motion", test: /node_modules[\\/](framer-motion|motion-)/ },
            { name: "markdown", test: /node_modules[\\/](react-markdown|remark-|rehype-|katex|unified|mdast-|hast-)/ },
          ],
        },
      },
    },
  },
})
