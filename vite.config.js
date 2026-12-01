import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// CSP: 배포 빌드에만 meta로 넣습니다(개발 서버는 인라인 스크립트를 주입하므로 제외).
// jsdelivr는 OCR 엔진·언어 데이터, Google Fonts는 글꼴 용도입니다.
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval' https://cdn.jsdelivr.net",
  "worker-src 'self' blob:",
  "connect-src 'self' https://cdn.jsdelivr.net",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src https://fonts.gstatic.com",
  "img-src 'self' data: blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

const cspPlugin = () => ({
  name: 'inject-csp',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler: (html) =>
      html.replace(
        '<head>',
        `<head>\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`
      ),
  },
});

// 서비스 워커: src/sw.js를 원본으로, 빌드가 끝난 dist의 파일 목록과 버전을 채워 dist/sw.js를 만듭니다.
// 버전은 파일 이름·내용으로 정하므로 코드가 바뀐 배포에서만 바뀝니다(그때 "새 버전이 있어요" 안내가 뜹니다).
const swPlugin = () => {
  let outDir = 'dist';
  let root = process.cwd();
  const listFiles = (dir, base = '') =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory() ? listFiles(join(dir, e.name), `${base}${e.name}/`) : [`${base}${e.name}`]
    );
  return {
    name: 'emit-sw',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir;
      root = config.root;
    },
    closeBundle() {
      const dist = join(root, outDir);
      const files = listFiles(dist).filter((f) => f !== 'sw.js' && !f.endsWith('.map')).sort();
      const template = readFileSync(join(root, 'src/sw.js'), 'utf8');
      const hash = createHash('sha256').update(template); // 서비스 워커 원본이 바뀌어도 새 버전이 되게 포함합니다.
      for (const f of files) hash.update(f).update(readFileSync(join(dist, f)));
      const version = hash.digest('hex').slice(0, 12);
      const precache = ['./', ...files]; // './'는 첫 화면 주소입니다.
      const source = template
        .replace('__VERSION__', version)
        .replace('__PRECACHE__', JSON.stringify(precache));
      writeFileSync(join(dist, 'sw.js'), source);
    },
  };
};

// base './' : GitHub Pages(저장소 하위 경로)에서도 자산 경로가 깨지지 않도록 상대 경로 사용
export default defineConfig({
  base: './',
  plugins: [react(), cspPlugin(), swPlugin()],
});
