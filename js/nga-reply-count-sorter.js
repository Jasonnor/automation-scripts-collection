// ==UserScript==
// @name         NGA Reply Count Sorter
// @namespace    http://tampermonkey.net/
// @version      2026.12.20.1
// @description  Click to sort article by reply count
// @author       Jasonnor
// @match        *://bbs.nga.cn/thread.php*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=https://bbs.nga.cn
// @require      https://raw.githubusercontent.com/Jasonnor/automation-scripts-collection/master/js/userscript-kit.js
// @downloadURL  https://raw.githubusercontent.com/Jasonnor/automation-scripts-collection/master/js/nga-reply-count-sorter.js
// @updateURL    https://raw.githubusercontent.com/Jasonnor/automation-scripts-collection/master/js/nga-reply-count-sorter.js
// @grant        none
// ==/UserScript==

(function () {
  'use strict';
  const { createMenu, sortRows } = UserscriptKit;

  const menu = createMenu();
  menu.addButton('Sort by Reply Count', () => {
    const entries = Array.from(document.querySelectorAll('a.replies'), (e) => [e.parentNode.parentNode.parentNode, parseInt(e.textContent)]);
    sortRows(entries, '#topicrows');
    document.querySelectorAll('th').forEach((e) => {
      if (e.id.includes('continuepage')) e.parentNode.parentNode.remove();
    });
  });
})();
