import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base를 상대 경로로 두면 GitHub Pages(/저장소명/)와 Cloudflare Pages(/) 어디에 올려도 그대로 동작합니다.
export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    proxy: { '/api/': 'http://127.0.0.1:8000' },
  },
})
