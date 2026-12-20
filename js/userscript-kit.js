// Shared helpers for userscripts. A script loads it with
// @require      https://raw.githubusercontent.com/Jasonnor/automation-scripts-collection/master/js/userscript-kit.js
// Userscript managers run @require files in the script's own scope, so the script reads UserscriptKit directly.
// Scripts outside this repo load it too, so a change that breaks a caller updates every caller in the same change.

const UserscriptKit = (() => {
  'use strict';

  const AUTOPAGER_ARTIFACT_SELECTORS = [
    'div.pagetual_pageBar',
    '#separatorline',
    'p.autopagerize_page_info',
    'hr.autopagerize_page_separator',
  ];
  const DAY_MS = 1000 * 60 * 60 * 24;
  const LOAD_PAGES_LABEL = 'Load Next Pages';
  const MENU_TAG = 'userscript-kit-menu';
  // Bottom-left, because other scripts' floating buttons sit at the bottom right and near the top right.
  const MENU_CSS = `
    :host {
      all: initial;
      position: fixed;
      left: 16px;
      bottom: 16px;
      z-index: 2147483000;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 8px;
      font: 13px/1.4 system-ui, -apple-system, 'Segoe UI', 'Noto Sans TC', sans-serif;
      color: #222;
    }
    #toggle {
      width: 44px;
      height: 44px;
      padding: 0;
      border: none;
      border-radius: 50%;
      background: #fff;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.18);
      font-size: 22px;
      line-height: 1;
      cursor: pointer;
      transition: transform 0.15s ease, box-shadow 0.15s ease;
    }
    #toggle:hover { transform: scale(1.06); box-shadow: 0 6px 16px rgba(0, 0, 0, 0.22); }
    #sections {
      display: flex;
      flex-direction: column;
      gap: 12px;
      box-sizing: border-box;
      width: 240px;
      max-height: calc(100vh - 92px);
      overflow-y: auto;
      padding: 12px;
      border: 1px solid rgba(0, 0, 0, 0.08);
      border-radius: 12px;
      background: #fff;
      box-shadow: 0 8px 28px rgba(0, 0, 0, 0.16);
    }
    #sections[hidden] { display: none; }
    section { display: flex; flex-direction: column; gap: 6px; }
    section + section { padding-top: 12px; border-top: 1px solid #eee; }
    h2 { margin: 0; font-size: 12px; font-weight: 600; color: #666; }
    label { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: #444; }
    input {
      box-sizing: border-box;
      width: 100%;
      padding: 6px 8px;
      border: 1px solid #ccc;
      border-radius: 6px;
      background: #fafafa;
      color: #222;
      font: inherit;
    }
    section button {
      padding: 7px 10px;
      border: 1px solid #ddd;
      border-radius: 6px;
      background: #f5f5f5;
      color: #222;
      font: inherit;
      text-align: left;
      cursor: pointer;
    }
    section button:hover:not(:disabled) { background: #ebebeb; }
    section button:disabled { opacity: 0.6; cursor: default; }
    button:focus-visible, input:focus-visible { outline: 2px solid #1a73e8; outline-offset: 2px; }
    @media (prefers-color-scheme: dark) {
      :host { color: #e8e8e8; }
      #toggle { background: #2b2b2b; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.5); }
      #sections { border-color: rgba(255, 255, 255, 0.1); background: #202020; box-shadow: 0 8px 28px rgba(0, 0, 0, 0.5); }
      section + section { border-top-color: #383838; }
      h2 { color: #aaa; }
      label { color: #ccc; }
      input { border-color: #484848; background: #2b2b2b; color: #e8e8e8; }
      section button { border-color: #444; background: #2e2e2e; color: #e8e8e8; }
      section button:hover:not(:disabled) { background: #3a3a3a; }
      button:focus-visible, input:focus-visible { outline-color: #8ab4f8; }
    }
  `;

  // Each script caches its own copy of the kit, so copies of different versions can share a page. They find one
  // another through the host tag and the #sections element in its shadow root, so both stay fixed across versions.
  function menuSections() {
    const existing = document.querySelector(MENU_TAG);
    if (existing) return existing.shadowRoot.getElementById('sections');
    const host = document.createElement(MENU_TAG);
    const root = host.attachShadow({ mode: 'open' });
    root.appendChild(document.createElement('style')).textContent = MENU_CSS;
    const sections = document.createElement('div');
    sections.id = 'sections';
    sections.hidden = true;
    const toggle = document.createElement('button');
    toggle.id = 'toggle';
    toggle.type = 'button';
    toggle.title = 'Userscript menu';
    toggle.textContent = '🐳';
    toggle.setAttribute('aria-expanded', 'false');
    toggle.addEventListener('click', () => {
      sections.hidden = !sections.hidden;
      toggle.setAttribute('aria-expanded', String(!sections.hidden));
    });
    root.append(sections, toggle);
    // Page-wide click listeners, such as one that scrolls on any click near the page's side edges, would otherwise act on menu clicks.
    host.addEventListener('click', (event) => event.stopPropagation());
    document.body.append(host);
    return sections;
  }

  // Adds this script's section to the page's one shared menu, headed with the script's @name.
  // Tampermonkey keeps GM_info under @grant none; it is undefined outside a userscript manager.
  function createMenu() {
    const form = document.createElement('section');
    if (typeof GM_info !== 'undefined') form.appendChild(document.createElement('h2')).textContent = GM_info.script.name;
    menuSections().append(form);
    return {
      form,
      addButton(label, onClick) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = label;
        button.onclick = onClick;
        form.append(button);
        return button;
      },
      // attributes are input properties such as type, value, placeholder, min and title; type defaults to text.
      addInput(label, attributes = {}) {
        const field = document.createElement('label');
        const input = Object.assign(document.createElement('input'), { type: 'text', ...attributes });
        field.append(label, input);
        form.append(field);
        return input;
      },
    };
  }

  function removeAutopagerArtifacts() {
    AUTOPAGER_ARTIFACT_SELECTORS.forEach((selector) => document.querySelectorAll(selector).forEach((e) => e.remove()));
  }

  // entries are [row, score] pairs; a row listed twice keeps its first position and its last score.
  function sortRows(entries, containerSelector) {
    const container = document.querySelector(containerSelector);
    Array.from(new Map(entries))
      .sort(([, a], [, b]) => b - a)
      .forEach(([row]) => container.appendChild(row));
    removeAutopagerArtifacts();
  }

  function removeDuplicateRows(rowSelector) {
    const seen = new Set();
    document.querySelectorAll(rowSelector).forEach((row) => {
      if (seen.has(row.id)) row.remove();
      else seen.add(row.id);
    });
  }

  function averageViewCount(viewCount, dateText, now = Date.now()) {
    const dayDiff = Math.ceil(Math.abs(now - Date.parse(dateText)) / DAY_MS);
    return viewCount / Math.min(Math.pow(dayDiff, 0.8), 30);
  }

  // rowSelector should match pinned rows too: some forums fill their first pages with pinned threads only,
  // and a page with no matching rows stops the load with an error.
  function addPageLoader(menu, { nextLinkSelector, rowSelector, containerSelector }) {
    const input = menu.addInput('Pages to load', { type: 'number', min: '1', value: '10', title: 'Pages to load after the last one shown' });
    const button = menu.addButton(LOAD_PAGES_LABEL, async () => {
      button.disabled = true;
      try {
        await loadNextPages(parseInt(input.value), { nextLinkSelector, rowSelector, containerSelector }, (page, pageCount) => {
          button.innerText = `Loading ${page} / ${pageCount}...`;
        });
      } catch (error) {
        alert(error.message);
        throw error;
      } finally {
        button.disabled = false;
        button.innerText = LOAD_PAGES_LABEL;
      }
    });
  }

  async function loadNextPages(pageCount, { nextLinkSelector, rowSelector, containerSelector }, onProgress) {
    const container = document.querySelector(containerSelector);
    // fetch().text() decodes as UTF-8; forums may serve GBK or Big5.
    const decoder = new TextDecoder(document.characterSet);
    const nextLinks = document.querySelectorAll(nextLinkSelector);
    let nextLink = nextLinks[nextLinks.length - 1];
    if (!nextLink) throw new Error(`No next-page link (${nextLinkSelector}) on this page`);
    let pageUrl = location.href;
    for (let page = 1; page <= pageCount && nextLink; page++) {
      onProgress(page, pageCount);
      pageUrl = new URL(nextLink.getAttribute('href'), pageUrl).href;
      const response = await fetch(pageUrl);
      if (!response.ok) throw new Error(`${pageUrl}: HTTP ${response.status}`);
      const doc = new DOMParser().parseFromString(decoder.decode(await response.arrayBuffer()), 'text/html');
      const rows = doc.querySelectorAll(rowSelector);
      if (rows.length === 0) throw new Error(`${pageUrl}: no thread rows found`);
      rows.forEach((row) => {
        if (!document.getElementById(row.id)) container.appendChild(document.adoptNode(row));
      });
      nextLink = doc.querySelector(nextLinkSelector);
    }
    removeDuplicateRows(rowSelector);
  }

  return { createMenu, removeAutopagerArtifacts, sortRows, removeDuplicateRows, averageViewCount, addPageLoader };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = UserscriptKit;
