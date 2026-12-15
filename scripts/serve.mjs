import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const SRC_DIR = path.join(ROOT_DIR, 'src');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

function decodeSafePath(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const rawPath = rawUrl.split('?')[0].split('#')[0];
  if (rawPath.includes('\0') || rawPath.includes('\\')) return null;
  try {
    const decoded = decodeURIComponent(rawPath);
    if (decoded.includes('\0') || decoded.includes('\\')) return null;
    if (decoded.split('/').some((seg) => seg === '..')) return null;
    return decoded;
  } catch {
    return null;
  }
}

function resolveInsideDir(baseDir, rel) {
  if (!rel || path.isAbsolute(rel)) return null;
  const resolved = path.resolve(baseDir, rel);
  return resolved.startsWith(baseDir + path.sep) ? resolved : null;
}

function resolveSafePath(rawUrl) {
  const decoded = decodeSafePath(rawUrl);
  if (!decoded) return null;

  if (decoded.startsWith('/src/')) {
    const targetPath = resolveInsideDir(SRC_DIR, decoded.slice('/src/'.length));
    return targetPath ? { targetPath, isCleanSpaRoute: false } : null;
  }

  const rel = decoded === '/' ? 'index.html' : decoded.replace(/^\/+/, '');
  const targetPath = resolveInsideDir(PUBLIC_DIR, rel);
  if (!targetPath) return null;
  return { targetPath, isCleanSpaRoute: /^\/[^/.]+\/?$/.test(decoded) };
}

export function createServer() {
  return http.createServer(async (req, res) => {
    try {
      const resolved = resolveSafePath(req.url || '/');
      if (!resolved) {
        res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Forbidden');
        return;
      }

      let { targetPath, isCleanSpaRoute } = resolved;
      let stat = await fs.stat(targetPath).catch(() => null);
      if ((!stat || !stat.isFile()) && isCleanSpaRoute) {
        targetPath = path.join(PUBLIC_DIR, 'index.html');
        stat = await fs.stat(targetPath).catch(() => null);
      }

      if (!stat || !stat.isFile()) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not Found');
        return;
      }

      const ext = path.extname(targetPath).toLowerCase();
      const content = await fs.readFile(targetPath);
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      res.end(content);
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(`Server Error: ${err.message}`);
    }
  });
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const port = Number(process.env.PORT) || 4173;
  const host = '127.0.0.1';
  const server = createServer();
  server.listen(port, host, () => {
    console.log(`Suppressed Guild Raid Audit server running at http://${host}:${port}`);
  });
}
