// ==UserScript==
// @name         YouTube Shortcut
// @namespace    http://tampermonkey.net/
// @version      2026.12.20.2
// @description  Press "p" to hide/display video control panel, Shift+1 to toggle 1.5x speed, Shift+2 to toggle 2x speed
// @author       Jasonnor
// @match        https://www.youtube.com/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=www.youtube.com
// @downloadURL  https://raw.githubusercontent.com/Jasonnor/automation-scripts-collection/master/js/youtube-shortcut.js
// @updateURL    https://raw.githubusercontent.com/Jasonnor/automation-scripts-collection/master/js/youtube-shortcut.js
// @grant        none
// ==/UserScript==

(function () {
  'use strict';

  const SHORTCUT_KEY = 'p';
  const TOGGLE_CLASS = 'yt-controls-hidden';
  // event.code, not event.key: Shift+1 gives "!" on a US layout and other characters elsewhere.
  const SPEED_SHORTCUTS = {
    Digit1: 1.5,
    Digit2: 2
  };
  const SPEED_LABEL_CLASS = 'yt-shortcut-speed-label';
  const SPEED_LABEL_VISIBLE_CLASS = 'yt-shortcut-speed-label-visible';
  const SPEED_LABEL_DURATION_MS = 1000;
  const SELECTORS = [
    '.ytp-chrome-bottom',
    '.ytp-gradient-top',
    '.ytp-chrome-top',
    '.ytp-gradient-bottom',
    '.ytp-overlays-container',
    '.ytp-fullscreen-grid',
    '.annotation',
    '.ytp-bezel-container',
    '.ytp-bezel',
    '.ytp-doubletap-ui-container',
    '.ytp-bezel-text-wrapper'
  ];

  // Inject CSS for performance and to handle dynamic elements
  const style = document.createElement('style');
  style.textContent = `
    body.${TOGGLE_CLASS} ${SELECTORS.join(`, body.${TOGGLE_CLASS} `)} {
      display: none !important;
    }
    .${SPEED_LABEL_CLASS} {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      z-index: 100;
      padding: 8px 16px;
      border-radius: 8px;
      background: rgba(0, 0, 0, 0.6);
      color: #fff;
      font-size: 24px;
      pointer-events: none;
      opacity: 0;
      transition: opacity 0.3s;
    }
    .${SPEED_LABEL_CLASS}.${SPEED_LABEL_VISIBLE_CLASS} {
      opacity: 1;
    }
  `;
  document.head.appendChild(style);

  function isTyping(event) {
    const { tagName } = event.target;
    return (
      tagName === 'INPUT' ||
      tagName === 'TEXTAREA' ||
      event.target.isContentEditable
    );
  }

  let speedLabel;
  let speedLabelTimer;

  function showSpeedLabel(player, speed) {
    if (!speedLabel) {
      speedLabel = document.createElement('div');
      speedLabel.className = SPEED_LABEL_CLASS;
    }
    if (speedLabel.parentElement !== player) player.appendChild(speedLabel);
    speedLabel.textContent = `${speed}x`;
    speedLabel.classList.add(SPEED_LABEL_VISIBLE_CLASS);
    clearTimeout(speedLabelTimer);
    speedLabelTimer = setTimeout(() => {
      speedLabel.classList.remove(SPEED_LABEL_VISIBLE_CLASS);
    }, SPEED_LABEL_DURATION_MS);
  }

  document.addEventListener('keydown', (event) => {
    // Prevent trigger when typing in input fields
    if (isTyping(event)) return;

    if (event.key === SHORTCUT_KEY) {
      const isHidden = document.body.classList.toggle(TOGGLE_CLASS);
      console.info(isHidden ? 'Hide video controls.' : 'Display video controls.');
      return;
    }

    const shortcutSpeed = SPEED_SHORTCUTS[event.code];
    if (event.shiftKey && !event.ctrlKey && !event.altKey && !event.metaKey && shortcutSpeed) {
      const video = document.querySelector('video.html5-main-video');
      if (!video) return;
      const speed = video.playbackRate === shortcutSpeed ? 1 : shortcutSpeed;
      video.playbackRate = speed;
      showSpeedLabel(video.closest('.html5-video-player'), speed);
      console.info(`Set playback speed to ${speed}x.`);
    }
  }, false);
})();
