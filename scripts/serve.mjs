import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DEFAULT_PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const DEFAULT_SRC_DIR = path.join(ROOT_DIR, 'src');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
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

function resolvePublicRel(decoded) {
  if (decoded === '/') return 'index.html';
  if (decoded === '/raids/hyjal' || decoded === '/raids/hyjal/') return 'raids/hyjal/index.html';
  return decoded.replace(/^\/+/, '');
}

function resolveSafePath(rawUrl, publicDir, srcDir) {
  const decoded = decodeSafePath(rawUrl);
  if (!decoded) return null;
  if (decoded === '/hyjal' || decoded === '/hyjal/') return { redirectTo: '/raids/hyjal' };

  if (decoded.startsWith('/src/')) {
    const targetPath = resolveInsideDir(srcDir, decoded.slice('/src/'.length));
    return targetPath ? { targetPath, isCleanSpaRoute: false } : null;
  }

  const targetPath = resolveInsideDir(publicDir, resolvePublicRel(decoded));
  if (!targetPath) return null;
  const isHyjal = decoded.startsWith('/hyjal/') || decoded.startsWith('/raids/hyjal');
  return { targetPath, isCleanSpaRoute: !isHyjal && (/^\/[^/.]+\/?$/.test(decoded) || /^\/raids\/analysis\/?$/.test(decoded)) };
}

async function resolveTargetFile(resolved, publicDir) {
  let stat = await fs.stat(resolved.targetPath).catch(() => null);
  if (stat?.isFile()) return resolved.targetPath;
  if (!resolved.isCleanSpaRoute) return null;
  const fallback = path.join(publicDir, 'index.html');
  stat = await fs.stat(fallback).catch(() => null);
  return stat?.isFile() ? fallback : null;
}

function sendText(res, status, text) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(text);
}

async function handleRequest(req, res, publicDir, srcDir) {
  const resolved = resolveSafePath(req.url || '/', publicDir, srcDir);
  if (!resolved) return sendText(res, 403, 'Forbidden');
  if (resolved.redirectTo) {
    res.writeHead(301, { Location: resolved.redirectTo, 'Cache-Control': 'no-cache' });
    res.end();
    return;
  }

  const filePath = await resolveTargetFile(resolved, publicDir);
  if (!filePath) return sendText(res, 404, 'Not Found');

  const ext = path.extname(filePath).toLowerCase();
  const content = await fs.readFile(filePath);
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
  res.end(content);
}

export function createServer({ publicDir = DEFAULT_PUBLIC_DIR, srcDir = DEFAULT_SRC_DIR } = {}) {
  return http.createServer((req, res) => {
    handleRequest(req, res, publicDir, srcDir).catch((err) => sendText(res, 500, `Server Error: ${err.message}`));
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
