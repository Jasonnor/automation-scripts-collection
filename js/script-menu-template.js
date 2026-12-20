// ==UserScript==
// @name         Script Name
// @namespace    http://tampermonkey.net/
// @version      2026.12.20.2
// @description  What the script does
// @author       Jasonnor
// @match        https://example.com/*
// @require      https://raw.githubusercontent.com/Jasonnor/automation-scripts-collection/master/js/userscript-kit.js
// @downloadURL  https://raw.githubusercontent.com/Jasonnor/automation-scripts-collection/master/js/script-name.js
// @updateURL    https://raw.githubusercontent.com/Jasonnor/automation-scripts-collection/master/js/script-name.js
// @grant        none
// ==/UserScript==

(function () {
  'use strict';
  const { createMenu } = UserscriptKit;

  const menu = createMenu();
  const input = menu.addInput('Input');
  menu.addButton('Run', () => {
    const value = input.value;
    // Put your code here
  });
})();
