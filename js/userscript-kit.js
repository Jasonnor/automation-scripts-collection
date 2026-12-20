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

  function createMenu() {
    const body = document.createElement('div');
    body.id = 'script-body';
    Object.assign(body.style, {
      zIndex: '999999',
      position: 'fixed',
      top: '0',
      right: '0',
      padding: '2px',
      margin: '2px',
      fontSize: '1em',
      textAlign: 'right',
    });
    const toggle = document.createElement('div');
    toggle.id = 'script-display';
    toggle.style.cursor = 'pointer';
    toggle.style.display = 'block';
    toggle.innerText = '🐳';
    const form = document.createElement('div');
    form.id = 'script-form';
    form.style.display = 'none';
    toggle.onclick = () => {
      form.style.display = form.style.display === 'block' ? 'none' : 'block';
    };
    body.append(toggle, form);
    document.body.append(body);
    document.head.appendChild(document.createElement('style')).textContent = '#script-form > * { margin: 5px; display: block; }';
    return {
      form,
      addButton(label, onClick) {
        const button = document.createElement('button');
        button.innerText = label;
        button.onclick = onClick;
        form.append(button);
        return button;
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
    const input = document.createElement('input');
    input.type = 'number';
    input.min = '1';
    input.value = '10';
    input.title = 'Pages to load after the last one shown';
    menu.form.append(input);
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
