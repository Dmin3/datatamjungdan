// 데이터탐정단 로컬 개발 서버 — 의존성 없는 정적 서버.
// 사용법: npm start   (기본 http://localhost:4173)
//         PORT=3000 npm start
// Vercel cleanUrls와 같은 동작: /detector -> detector.html, / -> index.html
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const PORT = Number(process.env.PORT) || 4173;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

const server = http.createServer((req, res) => {
  let urlPath;
  try {
    urlPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch (e) {
    res.writeHead(400); res.end('Bad Request'); return;
  }
  if (urlPath === '/') urlPath = '/index.html';
  // 키 파일은 절대 서빙하지 않는다.
  if (/(^|\/)\.env/.test(urlPath)) { res.writeHead(404); res.end('Not Found'); return; }

  let filePath = path.join(ROOT, urlPath);
  if (!filePath.startsWith(ROOT)) { res.writeHead(403); res.end('Forbidden'); return; }
  if (!fs.existsSync(filePath) && !path.extname(filePath)) {
    const withHtml = filePath + '.html';
    if (fs.existsSync(withHtml)) filePath = withHtml;
  }
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end('<h1>404</h1><p>없는 페이지입니다. <a href="/">홈으로</a></p>');
      console.log(`404 ${urlPath}`);
      return;
    }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    res.end(data);
    console.log(`200 ${urlPath}`);
  });
});

server.listen(PORT, () => {
  console.log(`데이터탐정단 로컬 서버: http://localhost:${PORT}/`);
  console.log(`  소멸 지수  http://localhost:${PORT}/detector`);
  console.log(`  수돗물 지수 http://localhost:${PORT}/project-water`);
});
