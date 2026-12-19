import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `npm run build`          → 일반 배포용 빌드 (dist/)
// `npm run build:preview`  → 하나의 HTML 파일로 묶은 미리보기 빌드 (dist-preview/)
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: mode === 'preview' || mode === 'standalone' ? [react(), viteSingleFile()] : [react()],
  build: {
    outDir: mode === 'preview' ? 'dist-preview' : mode === 'standalone' ? 'dist-standalone' : 'dist',
  },
}));
