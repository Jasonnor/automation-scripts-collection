// ==UserScript==
// @name         iHerb Helper
// @namespace    http://tampermonkey.net/
// @version      2026.12.20.2
// @description  try to take over the world!
// @author       Jasonnor
// @match        *://*.iherb.com/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=iherb.com
// @require      https://raw.githubusercontent.com/Jasonnor/automation-scripts-collection/master/js/userscript-kit.js
// @downloadURL  https://raw.githubusercontent.com/Jasonnor/automation-scripts-collection/master/js/iherb-helper.js
// @updateURL    https://raw.githubusercontent.com/Jasonnor/automation-scripts-collection/master/js/iherb-helper.js
// @grant        none
// ==/UserScript==

(function () {
  'use strict';

  const { createMenu } = UserscriptKit;
  const COPY_LABEL = 'Copy Markdown';

  const button = createMenu().addButton(COPY_LABEL, () => {
    button.disabled = true;
    button.textContent = 'Running…';
    runScript()
      .catch((error) => {
        alert(`Copy Markdown failed: ${error.message}`);
        throw error;
      })
      .finally(() => {
        button.disabled = false;
        button.textContent = COPY_LABEL;
      });
  });

  async function getUSDToTWDRate() {
    const response = await fetch('https://api.exchangerate-api.com/v4/latest/USD');
    if (!response.ok) throw new Error(`exchange rate request returned HTTP ${response.status}`);
    const rate = (await response.json()).rates?.TWD;
    if (!rate) throw new Error('exchange rate response has no TWD rate');
    return rate;
  }

  async function runScript() {
    const nameEl = document.querySelector('#name');
    const name = nameEl ? nameEl.textContent.trim() : '';
    const url = window.location.href;
    const priceText =
      document.querySelector('.list-price-per-unit')?.textContent ||
      document.querySelector('.price-per-unit')?.textContent ||
      '';
    const priceMatch = priceText.match(/[\d.,]+/);
    const unit_price = priceMatch ? priceMatch[0] : '';
    const unitEl = document.querySelector('div > table > tbody > tr:nth-child(2) > td');
    let unit = '';
    if (unitEl) {
      const txt = unitEl.textContent.trim();
      const idx = txt.indexOf('：');
      unit = idx >= 0 ? txt.slice(idx + 1).trim() : txt;
    }

    // Get exchange rate and convert USD to TWD
    let md = '';
    if (unit_price) {
      const exchangeRate = await getUSDToTWDRate();
      const twdPrice = (parseFloat(unit_price) * exchangeRate).toFixed(2);
      console.info(`Exchange Rate: ${exchangeRate}`);
      console.info(`Unit Price: ${unit_price}`);
      // Calculate price per unit
      let ppuText = '';
      try {
        // Helper functions for parsing
        const parseUnit = (unitStr) => {
          const normalized = unitStr.toLowerCase();
          const parenMatch = normalized.match(/(?:[\(（])([\d.]+)\s*([a-z\u4e00-\u9fa5\s]+)(?:[\)）])/);
          if (parenMatch) return { val: parseFloat(parenMatch[1]), unit: parenMatch[2].trim() };
          const match = normalized.match(/^(\d+(?:\.\d+)?)\s*([a-z\u4e00-\u9fa5\s]+)/);
          if (match) return { val: parseFloat(match[1]), unit: match[2].trim() };
          return null;
        };

        const parsed = parseUnit(unit);
        if (parsed) {
          let { val, unit: u } = parsed;
          const conversions = {
            kg: { to: 'g', factor: 1000 },
            lb: { to: 'g', factor: 453.592 },
            lbs: { to: 'g', factor: 453.592 },
            克: { to: 'g', factor: 1 },
            g: { to: 'g', factor: 1 },
            mg: { to: 'g', factor: 0.001 },
            l: { to: 'ml', factor: 1000 },
            liter: { to: 'ml', factor: 1000 },
            ml: { to: 'ml', factor: 1 },
            'fl oz': { to: 'ml', factor: 29.5735 },
          };

          if (conversions[u]) {
            val = val * conversions[u].factor;
            u = conversions[u].to;
          }

          if (val > 0) {
            const ppu = parseFloat(twdPrice) / val;
            const ppuStr = ppu < 0.01 ? ppu.toPrecision(3) : ppu.toFixed(2);
            ppuText = `\n    - NT$ ${ppuStr} / ${u}`;
          }
        }
      } catch (e) {
        console.error('Error calculating price per unit', e);
      }
      md = `\n- [${name}](${url})\n    - NT$ ${twdPrice} / ${unit}${ppuText}`;
    } else {
      md = `\n- [${name}](${url})\n    - Price not available / ${unit}`;
    }

    // Copy to clipboard (with fallback)
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(md)
        .then(() => console.log('Copied to clipboard:\n' + md))
        .catch((err) => console.error('Clipboard write failed', err));
    } else {
      const ta = document.createElement('textarea');
      ta.value = md;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      console.log('Copied to clipboard:\n' + md);
    }
  }
})();
