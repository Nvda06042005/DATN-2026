#!/usr/bin/env node
/**
 * Máy chủ tĩnh tối giản phục vụ bản build Expo Web (frontend/dist) với SPA fallback cho Chặng 2 (Playwright UI).
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const DIST_DIR = path.resolve(process.argv[2] || path.join(process.cwd(), 'frontend', 'dist'));
const PORT = Number(process.env.WEB_PORT || 4181);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
};

function resolveFile(urlPath) {
  const clean = decodeURIComponent(urlPath.split('?')[0]).replace(/^\/+/, '');
  const candidates = [];
  if (!clean) {
    candidates.push(path.join(DIST_DIR, 'index.html'));
  } else {
    candidates.push(
      path.join(DIST_DIR, clean),
      path.join(DIST_DIR, `${clean}.html`),
      path.join(DIST_DIR, clean, 'index.html'),
      path.join(DIST_DIR, 'index.html')
    );
  }
  for (const fp of candidates) {
    const resolved = path.resolve(fp);
    if (!resolved.startsWith(DIST_DIR)) continue;
    if (fs.existsSync(resolved) && fs.statSync(resolved).isFile()) return resolved;
  }
  return null;
}

const server = http.createServer((req, res) => {
  const fp = resolveFile(req.url || '/');
  if (!fp) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  const ext = path.extname(fp).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(fp).pipe(res);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[serve-spa] Phục vụ ${DIST_DIR} tại http://127.0.0.1:${PORT}`);
});
