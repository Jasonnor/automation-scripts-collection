// Warns about userscript header problems in staged files; the rules are in js/README.md, "Header".
// Usage: node check-userscripts.js [--url-base <raw URL prefix>] <repo-relative path>...
// It reads each file from the index and from HEAD, so it checks what the commit will hold.
// It only warns while its precision on real commits is unknown, so it always exits 0.
const { execFileSync } = require('node:child_process');

const KIT_REQUIRE = 'https://raw.githubusercontent.com/Jasonnor/automation-scripts-collection/master/js/userscript-kit.js';
const DATED_VERSION = /^\d{4}\.\d{1,2}\.\d{1,2}\.\d+$/;
// The template's header holds placeholders, not a real script's values.
const SKIPPED = new Set(['js/script-menu-template.js']);

function parseHeader(text) {
  const match = text.replace(/\r\n/g, '\n').match(/^\/\/ ==UserScript==\n([\s\S]*?)\n\/\/ ==\/UserScript==/m);
  if (!match) return null;
  const values = {};
  for (const line of match[1].split('\n')) {
    const field = line.match(/^\/\/ @(\S+)\s+(.*?)\s*$/);
    if (field) (values[field[1]] ??= []).push(field[2]);
  }
  return values;
}

// Managers compare dot-separated parts as numbers, so 2026.12.20.1 is higher than 0.9.
function isHigher(version, previous) {
  const parts = (v) => v.split('.').map((part) => parseInt(part, 10) || 0);
  const [a, b] = [parts(version), parts(previous)];
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0);
  }
  return false;
}

// head is null for a file HEAD does not have.
function problems({ path, staged, head, urlBase }) {
  if (SKIPPED.has(path)) return [];
  const header = parseHeader(staged);
  if (!header) return [];
  const found = [];
  const version = header.version?.[0];
  if (!version) {
    found.push({ rule: 'version-missing', message: 'has no @version, so installed copies never update' });
  } else {
    if (!DATED_VERSION.test(version)) found.push({ rule: 'version-format', message: `@version ${version} is not YYYY.M.D.N` });
    const headVersion = head === null ? null : parseHeader(head)?.version?.[0];
    if (headVersion && head !== staged && !isHigher(version, headVersion)) {
      found.push({ rule: 'version-not-raised', message: `changed, but @version ${version} is not higher than ${headVersion}, so installed copies will not update` });
    }
  }
  if (urlBase) {
    const url = urlBase + path;
    for (const key of ['downloadURL', 'updateURL']) {
      if (header[key]?.[0] !== url) found.push({ rule: 'update-url', message: `@${key} should be ${url}` });
    }
  }
  if (staged.includes('UserscriptKit') && !(header.require ?? []).includes(KIT_REQUIRE)) {
    found.push({ rule: 'kit-require', message: `uses UserscriptKit without @require ${KIT_REQUIRE}` });
  }
  return found;
}

function gitShow(spec) {
  try {
    return execFileSync('git', ['show', spec], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  } catch (error) {
    // git exits 128 when the path is not in that tree, as for a new or deleted file.
    if (error.status === 128) return null;
    throw error;
  }
}

function main(argv) {
  let urlBase = null;
  const paths = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--url-base') urlBase = argv[++i];
    else paths.push(argv[i]);
  }
  for (const path of paths) {
    const staged = gitShow(`:${path}`);
    if (staged === null) continue;
    for (const { message } of problems({ path, staged, head: gitShow(`HEAD:${path}`), urlBase })) {
      console.error(`warning: ${path}: ${message} (see js/README.md in automation-scripts-collection, "Header")`);
    }
  }
}

if (require.main === module) main(process.argv.slice(2));

module.exports = { problems, isHigher };
