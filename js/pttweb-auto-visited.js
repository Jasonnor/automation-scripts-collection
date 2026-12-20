// ==UserScript==
// @name         PTTWeb Auto-Visited
// @namespace    http://tampermonkey.net/
// @version      1.1.0
// @description  Automatically background-open and close scrolled-past PTTWeb posts to native-mark them as visited.
// @author       Jasonnor
// @match        https://www.pttweb.cc/*
// @exclude      https://www.pttweb.cc/bbs/*/search/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=pttweb.cc
// @downloadURL  https://raw.githubusercontent.com/Jasonnor/automation-scripts-collection/master/js/pttweb-auto-visited.js
// @updateURL    https://raw.githubusercontent.com/Jasonnor/automation-scripts-collection/master/js/pttweb-auto-visited.js
// @grant        GM_openInTab
// @run-at       document-idle
// ==/UserScript==

(function () {
  'use strict';

  const queue = [];
  const processedUrls = new Set(); // Tracks queued or processed URLs in this session
  let activeTabCount = 0;
  let isThrottling = false; // Prevents launching tabs concurrently without throttle delay

  // Timings for background tab handling
  const MAX_CONCURRENT_TABS = 3;
  const TAB_WAIT_MS = 600;     // Wait time after opening the tab before closing it
  const TAB_THROTTLE_MS = 200; // Delay before opening the next queued tab

  async function processQueue() {
    if (activeTabCount >= MAX_CONCURRENT_TABS || queue.length === 0 || isThrottling) return;

    isThrottling = true;
    const url = queue.shift();

    // Start processing this tab asynchronously
    openAndCloseTab(url);

    // Throttle before the next tab can be opened
    await new Promise((resolve) => setTimeout(resolve, TAB_THROTTLE_MS));
    isThrottling = false;

    // Trigger processQueue again to process next items
    processQueue();
  }

  async function openAndCloseTab(url) {
    activeTabCount++;
    try {
      // Open the URL in the background to trigger browser history recording.
      // insert: false prevents disrupting the user's immediate active tab order
      const tab = GM_openInTab(url, {active: false, insert: false});

      // Let the browser have enough time to request and register URL history
      await new Promise((resolve) => setTimeout(resolve, TAB_WAIT_MS));

      if (tab && typeof tab.close === 'function') {
        tab.close();
      }
    } catch (e) {
      console.error('[PTTWeb Auto-Visited] Error handling tab:', e);
    } finally {
      activeTabCount--;
      // Process next item since a concurrency slot has opened
      processQueue();
    }
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        // If element is completely out of the viewport
        if (!entry.isIntersecting) {
          const el = entry.target;
          const bounding = entry.boundingClientRect;

          // If bounds are negative, it has left via the top of the viewport (user scrolled past it)
          if (bounding.top < 0 && !el.dataset.pttwebVisited) {
            el.dataset.pttwebVisited = 'true';
            if (!processedUrls.has(el.href)) {
              processedUrls.add(el.href);
              queue.push(el.href);
              processQueue();
            }
          }
        }
      }
    },
    {threshold: 0} // Trigger as soon as visibility drops to 0%
  );

  function observeNewArticles() {
    // Select unobserved post-links
    const posts = document.querySelectorAll('a.e7-article-default:not([data-pttweb-observed])');
    for (const post of posts) {
      post.dataset.pttwebObserved = '1';
      observer.observe(post);
    }
  }

  // Handle items injected by infinite scroll
  const mutationObserver = new MutationObserver(() => {
    observeNewArticles();
  });

  function start() {
    observeNewArticles();
    mutationObserver.observe(document.body, {childList: true, subtree: true});
  }

  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    start();
  } else {
    globalThis.addEventListener('DOMContentLoaded', start, {once: true});
  }
})();
