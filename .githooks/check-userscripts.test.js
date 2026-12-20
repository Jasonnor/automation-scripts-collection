const test = require('node:test');
const assert = require('node:assert/strict');
const { problems } = require('./check-userscripts.js');

const URL_BASE = 'https://raw.githubusercontent.com/Jasonnor/automation-scripts-collection/master/';
const KIT = 'https://raw.githubusercontent.com/Jasonnor/automation-scripts-collection/master/js/userscript-kit.js';
const PATH = 'js/example.js';
const OWN_URL = URL_BASE + PATH;

const script = ({ version = '2026.12.20.1', urls = true, kit = false, body = 'run();' } = {}) =>
  [
    '// ==UserScript==',
    '// @name         Example',
    ...(version ? [`// @version      ${version}`] : []),
    ...(kit ? [`// @require      ${KIT}`] : []),
    ...(urls ? [`// @downloadURL  ${OWN_URL}`, `// @updateURL    ${OWN_URL}`] : []),
    '// @grant        none',
    '// ==/UserScript==',
    '',
    body,
  ].join('\n');

const rules = (args) => problems({ path: PATH, urlBase: URL_BASE, ...args }).map((p) => p.rule).sort();

test('version rules', () => {
  const cases = [
    ['an unchanged file passes', { staged: script(), head: script() }, []],
    ['a new file passes', { staged: script(), head: null }, []],
    ['a change with a higher version passes', { staged: script({ version: '2026.12.20.2', body: 'b();' }), head: script({ body: 'a();' }) }, []],
    ['a dated version is higher than an old semantic one', { staged: script({ body: 'b();' }), head: script({ version: '0.9', body: 'a();' }) }, []],
    ['a change that keeps the version warns', { staged: script({ body: 'b();' }), head: script({ body: 'a();' }) }, ['version-not-raised']],
    ['a change that lowers the version warns', { staged: script({ version: '2026.12.19.9', body: 'b();' }), head: script({ body: 'a();' }) }, ['version-not-raised']],
    ['a version outside YYYY.M.D.N warns', { staged: script({ version: '2026-09-22' }), head: null }, ['version-format']],
    ['a missing version warns', { staged: script({ version: null }), head: null }, ['version-missing']],
  ];
  for (const [name, args, expected] of cases) assert.deepEqual(rules(args), expected, name);
});

test('update URLs must point at the file itself when a URL base is given', () => {
  assert.deepEqual(rules({ staged: script({ urls: false }), head: null }), ['update-url', 'update-url']);
  const otherFile = script().replaceAll(OWN_URL, `${URL_BASE}js/other.js`);
  assert.deepEqual(rules({ staged: otherFile, head: null }), ['update-url', 'update-url']);
  assert.deepEqual(problems({ path: PATH, staged: script({ urls: false }), head: null, urlBase: null }), []);
});

test('a script that uses the kit needs its @require line', () => {
  const body = 'const { createMenu } = UserscriptKit;';
  assert.deepEqual(rules({ staged: script({ body }), head: null }), ['kit-require']);
  assert.deepEqual(rules({ staged: script({ body, kit: true }), head: null }), []);
});

test('files without a userscript header and the template are skipped', () => {
  assert.deepEqual(rules({ staged: 'const UserscriptKit = {};', head: null }), []);
  assert.deepEqual(problems({ path: 'js/script-menu-template.js', staged: script({ version: '0.1', urls: false }), head: null, urlBase: URL_BASE }), []);
});
