import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // 노션 문항 데이터는 따로 묶어 앱 코드가 바뀌어도 브라우저 캐시를 다시 쓰게 한다
  build: { rollupOptions: { output: { manualChunks: (id) => (id.includes('notionItems') ? 'notion-items' : undefined) } } },
  test: { environment: 'node', exclude: ['**/node_modules/**', '.claude/**', 'design/**', 'dist/**'] },
});
