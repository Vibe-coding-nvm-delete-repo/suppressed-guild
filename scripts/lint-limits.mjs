import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

const MAX_LOC = 499;
const MAX_CC = 12;
const MAX_BORDER_PX = 3;

const SKIP_DIRS = new Set(['.git', 'node_modules', 'dist', 'data']);
const TARGET_EXTS = new Set(['.js', '.mjs', '.css', '.html']);
const JS_EXTS = new Set(['.js', '.mjs']);

const REGEX_PREV_KEYWORDS = new Set([
  'return', 'throw', 'case', 'in', 'of', 'typeof', 'void', 'delete', 'await', 'yield', 'else', 'do',
]);
const REGEX_PREV_PUNCT = new Set(['(', '[', '{', '}', ';', ',', '${']);
const NON_REGEX_OPS = new Set(['++', '--']);
const NON_METHOD_KEYWORDS = new Set([
  'if', 'for', 'while', 'switch', 'catch', 'with', 'return', 'throw', 'await', 'typeof', 'delete', 'void', 'new', 'else',
]);
const CC_KEYWORDS = new Set(['if', 'for', 'while', 'case', 'catch']);
const CC_OPS = new Set(['&&', '||', '??', '?']);
const TWO_CHAR_OPS = new Set(['=>', '&&', '||', '??', '?.', '==', '!=', '<=', '>=', '++', '--', '+=', '-=']);
const THREE_CHAR_OPS = new Set(['===', '!==', '>>>']);

async function collectFiles(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    const relPath = path.relative(ROOT_DIR, fullPath).replace(/\\/g, '/');
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name) && relPath !== 'public/hyjal' && relPath !== 'hyjal-src') {
        files.push(...(await collectFiles(fullPath)));
      }
    } else if (entry.isFile() && TARGET_EXTS.has(path.extname(entry.name).toLowerCase())) {
      files.push(fullPath);
    }
  }
  return files;
}

function readBalancedString(src, start, quote) {
  let i = start + 1;
  while (i < src.length) {
    if (src[i] === '\\') {
      i += 2;
      continue;
    }
    if (src[i] === quote) return i + 1;
    i += 1;
  }
  return i;
}

function readRegexLiteral(src, start) {
  let i = start + 1;
  let inClass = false;
  while (i < src.length) {
    const ch = src[i];
    if (ch === '\\') {
      i += 2;
      continue;
    }
    if (ch === '[') inClass = true;
    else if (ch === ']') inClass = false;
    else if (ch === '/' && !inClass) {
      i += 1;
      while (i < src.length && /[a-z]/i.test(src[i])) i += 1;
      return i;
    } else if (ch === '\n') {
      return start + 1;
    }
    i += 1;
  }
  return i;
}

function canStartRegex(prevTok) {
  if (!prevTok) return true;
  if (prevTok.type === 'word') return REGEX_PREV_KEYWORDS.has(prevTok.value);
  if (prevTok.type === 'punct') return REGEX_PREV_PUNCT.has(prevTok.value);
  if (prevTok.type === 'op') return !NON_REGEX_OPS.has(prevTok.value);
  return false;
}

function readOperator(src, i) {
  const three = src.slice(i, i + 3);
  if (THREE_CHAR_OPS.has(three)) return { value: three, next: i + 3 };
  const two = src.slice(i, i + 2);
  if (TWO_CHAR_OPS.has(two)) return { value: two, next: i + 2 };
  return { value: src[i], next: i + 1 };
}

function countNewlines(src, from, to) {
  let count = 0;
  for (let k = from; k < to; k += 1) {
    if (src[k] === '\n') count += 1;
  }
  return count;
}

function skipComment(src, i) {
  if (src[i] !== '/') return null;
  if (src[i + 1] === '/') {
    const end = src.indexOf('\n', i);
    return { next: end === -1 ? src.length : end, lines: 0 };
  }
  if (src[i + 1] === '*') {
    const end = src.indexOf('*/', i + 2);
    const next = end === -1 ? src.length : end + 2;
    return { next, lines: countNewlines(src, i, next) };
  }
  return null;
}

function readTemplateBodyChar(src, i, tplStack, pushTok) {
  const ch = src[i];
  if (ch === '\\') return { next: i + 2, lines: src[i + 1] === '\n' ? 1 : 0 };
  if (ch === '$' && src[i + 1] === '{') {
    tplStack[tplStack.length - 1] = 1;
    pushTok('punct', '${');
    return { next: i + 2, lines: 0 };
  }
  if (ch === '`') tplStack.pop();
  return { next: i + 1, lines: ch === '\n' ? 1 : 0 };
}

function readWordOrNumber(src, i, pushTok) {
  const ch = src[i];
  if (/[A-Za-z_$]/.test(ch)) {
    let end = i + 1;
    while (end < src.length && /[A-Za-z0-9_$]/.test(src[end])) end += 1;
    pushTok('word', src.slice(i, end));
    return end;
  }
  if (/[0-9]/.test(ch)) {
    let end = i + 1;
    while (end < src.length && /[0-9a-zA-Z._]/.test(src[end])) end += 1;
    pushTok('num', src.slice(i, end));
    return end;
  }
  return null;
}

function updateTemplateBraces(ch, tplStack, pushTok) {
  const top = tplStack.length - 1;
  if (top < 0 || tplStack[top] <= 0) return false;
  if (ch === '{') {
    tplStack[top] += 1;
    return false;
  }
  if (ch === '}') {
    tplStack[top] -= 1;
    if (tplStack[top] === 0) {
      pushTok('punct', '}');
      return true;
    }
  }
  return false;
}

function stepTokenize(src, i, state) {
  const { tplStack, pushTok } = state;
  if (tplStack.length > 0 && tplStack[tplStack.length - 1] === 0) {
    return readTemplateBodyChar(src, i, tplStack, pushTok);
  }
  const ch = src[i];
  if (/\s/.test(ch)) return { next: i + 1, lines: ch === '\n' ? 1 : 0 };
  const comment = skipComment(src, i);
  if (comment) return comment;
  if (ch === "'" || ch === '"') {
    const next = readBalancedString(src, i, ch);
    pushTok('str', ch);
    return { next, lines: countNewlines(src, i, next) };
  }
  if (ch === '`') {
    tplStack.push(0);
    pushTok('str', '`');
    return { next: i + 1, lines: 0 };
  }
  return null;
}

function tokenizeJs(src) {
  const tokens = [];
  let i = 0;
  let line = 1;
  const tplStack = [];
  const pushTok = (type, value) => tokens.push({ type, value, line });
  const state = { tplStack, pushTok };

  while (i < src.length) {
    const step = stepTokenize(src, i, state);
    if (step) {
      line += step.lines;
      i = step.next;
      continue;
    }
    const ch = src[i];
    if (ch === '/' && canStartRegex(tokens[tokens.length - 1])) {
      i = readRegexLiteral(src, i);
      pushTok('regex', '/re/');
      continue;
    }
    const identEnd = readWordOrNumber(src, i, pushTok);
    if (identEnd !== null) {
      i = identEnd;
      continue;
    }
    if (updateTemplateBraces(ch, tplStack, pushTok)) {
      i += 1;
      continue;
    }
    const op = readOperator(src, i);
    pushTok('{}()[];,.'.includes(op.value) ? 'punct' : 'op', op.value);
    i = op.next;
  }
  return tokens;
}

function findMatchingParen(tokens, openIdx) {
  let depth = 0;
  for (let i = openIdx; i < tokens.length; i += 1) {
    if (tokens[i].value === '(') depth += 1;
    else if (tokens[i].value === ')') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

const METHOD_PREV_TOKENS = new Set(['{', '}', ';', 'async', 'static', 'get', 'set']);

function isMethodSignature(tokens, idx) {
  if (tokens[idx]?.type !== 'word' || NON_METHOD_KEYWORDS.has(tokens[idx].value)) return false;
  const prev = tokens[idx - 1];
  if (prev && !METHOD_PREV_TOKENS.has(prev.value)) return false;
  if (tokens[idx + 1]?.value !== '(') return false;
  const closeIdx = findMatchingParen(tokens, idx + 1);
  return closeIdx !== -1 && tokens[closeIdx + 1]?.value === '{';
}

function inferArrowName(tokens, arrowIdx) {
  let i = arrowIdx - 1;
  if (tokens[i]?.value === ')') {
    let depth = 1;
    i -= 1;
    while (i >= 0 && depth > 0) {
      if (tokens[i].value === ')') depth += 1;
      else if (tokens[i].value === '(') depth -= 1;
      i -= 1;
    }
  } else if (tokens[i]?.type === 'word') {
    i -= 1;
  }
  if (tokens[i]?.value === 'async') i -= 1;
  if ((tokens[i]?.value === '=' || tokens[i]?.value === ':') && tokens[i - 1]?.type === 'word') {
    return tokens[i - 1].value;
  }
  return '<arrow>';
}

function detectFunctionStart(tokens, idx) {
  const tok = tokens[idx];
  if (tok.type === 'word' && tok.value === 'function') {
    let cursor = tokens[idx + 1]?.value === '*' ? idx + 2 : idx + 1;
    const isNamed = tokens[cursor]?.type === 'word';
    const name = isNamed ? tokens[cursor].value : '<anon>';
    const parenIdx = isNamed ? cursor + 1 : cursor;
    const closeIdx = tokens[parenIdx]?.value === '(' ? findMatchingParen(tokens, parenIdx) : -1;
    if (closeIdx !== -1 && tokens[closeIdx + 1]?.value === '{') {
      return { name, line: tok.line, bodyOpenIdx: closeIdx + 1 };
    }
  }
  if (tok.value === '=>' && tokens[idx + 1]?.value === '{') {
    return { name: inferArrowName(tokens, idx), line: tok.line, bodyOpenIdx: idx + 1 };
  }
  if (isMethodSignature(tokens, idx)) {
    const closeIdx = findMatchingParen(tokens, idx + 1);
    return { name: tok.value, line: tok.line, bodyOpenIdx: closeIdx + 1 };
  }
  return null;
}

function isDecisionToken(tok) {
  if (tok.type === 'word') return CC_KEYWORDS.has(tok.value);
  if (tok.type === 'op') return CC_OPS.has(tok.value);
  return false;
}

function analyzeJsComplexity(src) {
  const tokens = tokenizeJs(src);
  const results = [];
  const stack = [];
  const pendingStarts = new Map();
  let braceDepth = 0;

  for (let i = 0; i < tokens.length; i += 1) {
    const start = detectFunctionStart(tokens, i);
    if (start && !pendingStarts.has(start.bodyOpenIdx)) pendingStarts.set(start.bodyOpenIdx, start);

    const tok = tokens[i];
    if (tok.value === '{' || tok.value === '${') {
      braceDepth += 1;
      if (pendingStarts.has(i)) {
        const fn = pendingStarts.get(i);
        stack.push({ name: fn.name, line: fn.line, depth: braceDepth, cc: 1 });
        pendingStarts.delete(i);
      }
    } else if (tok.value === '}') {
      const top = stack[stack.length - 1];
      if (top && top.depth === braceDepth) results.push(stack.pop());
      braceDepth = Math.max(0, braceDepth - 1);
    } else if (stack.length > 0 && isDecisionToken(tok)) {
      stack[stack.length - 1].cc += 1;
    }
  }
  return results;
}

function checkCssBorders(src) {
  const cleaned = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(["'])(?:\\.|(?!\1).)*\1/g, '');
  const violations = [];
  const lines = cleaned.split(/\r?\n/);
  const declRe = /(?:^|[;{\s])(border(?:-(?:top|right|bottom|left|inline|block)(?:-(?:start|end))?)?(?:-width)?|outline(?:-width)?)\s*:\s*([^;{}]+)/gi;

  lines.forEach((lineText, idx) => {
    let m;
    declRe.lastIndex = 0;
    while ((m = declRe.exec(lineText)) !== null) {
      const pxMatches = m[2].match(/(\d+(?:\.\d+)?)\s*px\b/gi) || [];
      for (const pxTok of pxMatches) {
        const num = parseFloat(pxTok);
        if (Number.isFinite(num) && num >= MAX_BORDER_PX) {
          violations.push({ line: idx + 1, prop: m[1], value: m[2].trim(), px: num });
        }
      }
    }
  });
  return violations;
}

async function main() {
  const files = (await collectFiles(ROOT_DIR)).sort();
  const failures = [];
  let maxLoc = { file: '-', lines: 0 };
  let maxCc = { file: '-', name: '-', line: 0, cc: 0 };
  let cssBorderCount = 0;

  for (const absPath of files) {
    const relPath = path.relative(ROOT_DIR, absPath).replace(/\\/g, '/');
    const ext = path.extname(absPath).toLowerCase();
    const content = await fs.readFile(absPath, 'utf8');
    const lines = content.split(/\r?\n/).length;

    if (lines > maxLoc.lines) maxLoc = { file: relPath, lines };
    if (lines > MAX_LOC) failures.push(`[LOC] ${relPath}: ${lines} lines (limit < 500)`);

    if (JS_EXTS.has(ext)) {
      for (const fn of analyzeJsComplexity(content)) {
        if (fn.cc > maxCc.cc) maxCc = { file: relPath, name: fn.name, line: fn.line, cc: fn.cc };
        if (fn.cc > MAX_CC) failures.push(`[CC] ${relPath}:${fn.line} ${fn.name} has CC=${fn.cc} (limit <= ${MAX_CC})`);
      }
    } else if (ext === '.css') {
      for (const v of checkCssBorders(content)) {
        cssBorderCount += 1;
        failures.push(`[CSS] ${relPath}:${v.line} ${v.prop}: ${v.value} (${v.px}px >= ${MAX_BORDER_PX}px)`);
      }
    }
  }

  console.log(
    `lint:limits checked ${files.length} files | max LOC: ${maxLoc.lines} (${maxLoc.file}) | ` +
      `max CC: ${maxCc.cc} (${maxCc.file}:${maxCc.line} ${maxCc.name}) | CSS borders>=3px: ${cssBorderCount}`
  );
  if (failures.length > 0) {
    for (const msg of failures) console.error(`FAIL ${msg}`);
    process.exit(1);
  }
  console.log('lint:limits PASS');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
