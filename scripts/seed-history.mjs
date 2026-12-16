import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { extractAuditSnapshot, appendSnapshot } from '../src/history.mjs';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const HISTORY_PATH = path.join(ROOT_DIR, 'data', 'audit-history.json');
const AUDIT_REL_PATH = 'public/data/audit.json';

function isObj(v) {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function strOrNull(v) {
  return typeof v === 'string' && v !== '' ? v : null;
}

async function git(args) {
  const { stdout } = await execFileAsync('git', args, { cwd: ROOT_DIR, maxBuffer: 64 * 1024 * 1024 });
  return stdout;
}

function parseLog(text) {
  const entries = [];
  for (const line of text.split(/\r?\n/)) {
    if (line.trim() === '') continue;
    const parts = line.split('\t');
    const sha = strOrNull(parts[0]);
    if (sha === null) continue;
    entries.push({ sha, time: strOrNull(parts[1]) });
  }
  return entries;
}

async function tryShowAudit(sha) {
  try {
    const text = await git(['show', `${sha}:${AUDIT_REL_PATH}`]);
    const parsed = JSON.parse(text);
    return isObj(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function snapshotFor(entry, audit) {
  if (!isObj(audit)) return null;
  if (!Array.isArray(audit.players)) return null;
  if (!isObj(audit.summary)) return null;
  if (audit.summary?.verifiedCount !== audit.summary?.totalPlayers) return null;
  if (audit.summary?.impact?.cheap?.dpsMid == null) return null;
  return extractAuditSnapshot(audit, { timestamp: entry.time });
}

async function atomicWriteJson(targetPath, data) {
  await fs.mkdir(path.dirname(targetPath), { recursive: true });
  const tmpPath = `${targetPath}.tmp-${process.pid}`;
  await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tmpPath, targetPath);
}

function rangeLabel(history) {
  if (history.length === 0) return 'no snapshots';
  return `${history[0].timestamp} .. ${history[history.length - 1].timestamp}`;
}

async function main() {
  const logText = await git(['log', '--reverse', '--format=%H%x09%cI', '--', AUDIT_REL_PATH]);
  const entries = parseLog(logText);
  let history = [];
  let valid = 0;
  for (const entry of entries) {
    const audit = await tryShowAudit(entry.sha);
    const snapshot = snapshotFor(entry, audit);
    if (snapshot === null) continue;
    valid += 1;
    history = appendSnapshot(history, snapshot);
  }
  await atomicWriteJson(HISTORY_PATH, history);
  console.log(`Seeded ${history.length} snapshots from ${valid} valid of ${entries.length} commits of ${AUDIT_REL_PATH}`);
  console.log(`History range: ${rangeLabel(history)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
