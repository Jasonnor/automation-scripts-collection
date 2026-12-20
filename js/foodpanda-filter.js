// ==UserScript==
// @name         Foodpanda Filter
// @namespace    http://tampermonkey.net/
// @version      2026.12.20.1
// @description  On foodpanda Taiwan, a floating panel hides vendors with fewer reviews than a minimum, vendors in excluded food types, and vendors without a matching discount keyword, and repeated tiles of the same vendor, and sorts vendors by rating. On shop pages it labels each product with its price per g, per ml or per piece, and sorts products cheapest first.
// @author       Jasonnor
// @match        https://www.foodpanda.com.tw/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=foodpanda.com.tw
// @require      https://raw.githubusercontent.com/Jasonnor/automation-scripts-collection/master/js/userscript-kit.js
// @downloadURL  https://raw.githubusercontent.com/Jasonnor/automation-scripts-collection/master/js/foodpanda-filter.js
// @updateURL    https://raw.githubusercontent.com/Jasonnor/automation-scripts-collection/master/js/foodpanda-filter.js
// @grant        none
// @run-at       document-idle
// @noframes
// ==/UserScript==

(function () {
  'use strict';
  const { createMenu } = UserscriptKit;
  const addCSS = (s) => (document.head.appendChild(document.createElement('style')).innerHTML = s);

  addCSS(`
    .fp-unit-price {
      font-size: 12px;
      color: #d70f64;
      font-weight: bold;
      margin-top: 4px;
      display: block;
    }
  `);

  const menu = createMenu();
  const keywordInput = menu.addInput('Discount Keywords (separated by commas)', { placeholder: 'e.g. 滿百折五十, 免運' });
  const ratingCountInput = menu.addInput('Minimum rating count', { type: 'number', value: '0' });
  const foodTypeInput = menu.addInput('Filtered Food Types (separated by commas)', { value: '飲料,甜點,咖啡', placeholder: 'e.g. 飲料,甜點,咖啡' });
  menu.addButton('▶ Run', runScript);
  menu.addButton('⏹ Stop', stopScript);
  menu.addButton('⇅ Sort by Rating', sortScript);
  menu.addButton('💰 Unit Price', displayUnitPrice);
  menu.addButton('⇅ Sort Unit Price', sortByUnitPrice);

  let intervalId = null;

  function runScript() {
    const scriptInputValue = keywordInput.value;
    const scriptTypeInputValue = foodTypeInput.value;
    const scriptRatingCountInputValue = parseInt(ratingCountInput.value);
    const filteredFoodTypes = scriptTypeInputValue.split(',').map(s => s.trim()).filter(s => s);
    const keepKeywords = scriptInputValue.split(',').map(s => s.trim()).filter(s => s);
    clearInterval(intervalId);
    document.querySelectorAll('[data-fp-filter-v2]').forEach((el) => el.removeAttribute('data-fp-filter-v2'));
    intervalId = window.setInterval(function () {
      // foodpanda's infinite scroll can append the same result page twice and renders both copies.
      const seenHrefs = new Set();
      document.querySelectorAll('.vendor-list-revamp>li, .vendor-list>li').forEach(function (vendor) {
        const href = vendor.querySelector('a')?.getAttribute('href');
        if (href) {
          if (seenHrefs.has(href)) {
            vendor.remove();
            return;
          }
          seenHrefs.add(href);
        }
        if (vendor.hasAttribute('data-fp-filter-v2')) return;

        // The fallback containers also hold the star rating and an sr-only label, so only the parenthesized count is read.
        const ratingCountEl = vendor.querySelector('.bds-c-rating__label-secondary, [data-testid="review-and-rating"], .bds-c-rating');
        const countMatch = ratingCountEl?.textContent.replace(/,/g, '').match(/\(\s*(\d+(?:\.\d+)?)\s*(k)?\s*\+?\s*\)/i);
        if (countMatch) {
          const ratingCount = parseFloat(countMatch[1]) * (countMatch[2] ? 1000 : 1);
          if (ratingCount < scriptRatingCountInputValue) {
            vendor.remove();
            return;
          }
        }

        if (keepKeywords.length > 0) {
          const tagText = Array.from(vendor.querySelectorAll('.bds-c-tag__label, .bds-c-vendor-tile__info-row-text')).map((el) => el.textContent).join(' ');
          if (!keepKeywords.some((keyword) => tagText.includes(keyword))) {
            vendor.remove();
            return;
          }
        }

        const categoryElements = Array.from(vendor.querySelectorAll('.sanitized-row-text, .vendor-info-row-text, .bds-c-vendor-tile__metadata-item, .bds-c-vendor-tile__info-row-text, [data-testid*="vendor-info-row-text"], [data-testid^="vendor-info-row-"], .sr-only'));
        const containFilteredFoodTypes = categoryElements.some((el) => {
          const text = el.textContent;
          return filteredFoodTypes.some(type => text.includes(type));
        });

        if (containFilteredFoodTypes) {
          vendor.remove();
          return;
        }

        // Only mark as processed if we found some metadata to ensure it was fully loaded
        if (categoryElements.length > 0) {
          vendor.setAttribute('data-fp-filter-v2', 'true');
        }
      });
    }, 1000);
  }

  function stopScript() {
    clearInterval(intervalId);
  }

  function sortScript() {
    const ulList = document.querySelector('ul.vendor-list-revamp') || document.querySelector('ul.vendor-list');
    if (!ulList) return;

    ulList.querySelectorAll('li').forEach((li) => {
      const ratingLabel = li.querySelector('.bds-c-rating__label-primary, [data-testid="review-and-rating"], .bds-c-rating');
      if (ratingLabel) {
        const ratingMatch = ratingLabel.textContent.match(/\d+\.\d+/);
        const ratingValue = ratingMatch ? ratingMatch[0] : ratingLabel.textContent.split('/')[0];
        li.setAttribute('rating', parseFloat(ratingValue) || 0);
      }
    });

    const itemsArray = Array.from(ulList.children).filter((el) => el.hasAttribute('rating'));
    const seenHrefs = new Set();
    const uniqueItems = [];

    itemsArray.forEach((item) => {
      const link = item.querySelector('a')?.getAttribute('href');
      if (link) {
        if (seenHrefs.has(link)) {
          item.remove(); // Remove duplicate from DOM
        } else {
          seenHrefs.add(link);
          uniqueItems.push(item);
        }
      } else {
        uniqueItems.push(item);
      }
    });

    // Sort by rating descending
    uniqueItems.sort((a, b) => {
      const rA = parseFloat(a.getAttribute('rating')) || 0;
      const rB = parseFloat(b.getAttribute('rating')) || 0;
      return rB - rA;
    });

    // Re-append sorted items
    uniqueItems.forEach((e) => ulList.appendChild(e));
  }

  function parseUnit(name) {
    const multRegex = /(\d+)\s*(?:入|pcs?|個|支)?\s*[x*]\s*(\d+(?:\.\d+)?)\s*(g|克|kg|公斤|ml|毫升|l|升|L)/i;
    const multMatch = name.match(multRegex);

    let val, unit;

    if (multMatch) {
      val = parseFloat(multMatch[1]) * parseFloat(multMatch[2]);
      unit = multMatch[3].toLowerCase();
    } else {
      const unitRegex = /(\d+(?:\.\d+)?)\s*(g|克|kg|公斤|ml|毫升|l|升|L|入|pc|pcs|片|袋|包|支|個|個裝)/i;
      const match = name.match(unitRegex);
      if (!match) return null;
      val = parseFloat(match[1]);
      unit = match[2].toLowerCase();
    }

    // Normalize to base units
    if (['kg', '公斤', 'l', '升', 'l'].includes(unit)) {
      val *= 1000;
      unit = (unit === 'l' || unit === '升' || unit === 'l') ? 'ml' : 'g';
    } else if (['g', '克'].includes(unit)) {
      unit = 'g';
    } else if (['ml', '毫升'].includes(unit)) {
      unit = 'ml';
    } else {
      unit = 'unit';
    }
    return { val, unit };
  }

  function displayUnitPrice() {
    const selectors = [
      '[data-testid="product-card"]',
      '[data-testid="inventory-item"]',
      '.product-card-container',
      'li[data-product-id]',
      'article[data-testid="inventory-item"]',
      '.groceries-product-card',
      '[data-testid*="groceries-product-card-"]',
    ];

    const products = document.querySelectorAll(selectors.join(','));
    products.forEach((p) => {
      const nameNode = p.querySelector(
        '[data-testid*="product-card-name"], .product-card-name, h3, .name'
      );
      const priceNode = p.querySelector(
        '[data-testid*="product-card-price"], .product-card-price, .price'
      );

      if (!nameNode || !priceNode) return;

      const name = nameNode.textContent;
      const price = parseFloat(priceNode.textContent.replace(/[^\d.]/g, ''));

      const unitData = parseUnit(name);
      if (unitData && price) {
        const unitPrice = price / unitData.val;
        p.setAttribute('data-unit-price', unitPrice);

        const oldLabel = p.querySelector('.fp-unit-price');
        if (oldLabel) oldLabel.remove();

        const label = document.createElement('div');
        label.className = 'fp-unit-price';
        label.textContent = `💰 NT$ ${unitPrice.toFixed(2)} / ${unitData.unit}`;
        nameNode.after(label);
      }
    });
  }

  function sortByUnitPrice() {
    displayUnitPrice();

    const productsWithPrice = Array.from(document.querySelectorAll('[data-unit-price]'));
    if (productsWithPrice.length === 0) {
      alert('No unit prices found to sort by. Make sure units (g, ml, etc.) are in product names.');
      return;
    }

    // Ensure unique elements
    const itemsToSort = Array.from(new Set(productsWithPrice.map((p) => p.closest('li') || p)));
    const container = itemsToSort[0].parentElement;

    // De-duplicate products by name
    const seenKeys = new Set();
    const uniqueItems = [];
    itemsToSort.forEach((item) => {
      const name =
        item.querySelector('[data-testid*="product-card-name"], .product-card-name, h3, .name')?.textContent || '';
      const unitPrice =
        item.getAttribute('data-unit-price') || item.querySelector('[data-unit-price]')?.getAttribute('data-unit-price');
      const key = `${name}-${unitPrice}`;

      if (seenKeys.has(key)) {
        item.remove();
      } else {
        seenKeys.add(key);
        uniqueItems.push(item);
      }
    });

    const sorted = uniqueItems.sort((a, b) => {
      const getVal = (el) => {
        const unitPriceEl = el.hasAttribute('data-unit-price') ? el : el.querySelector('[data-unit-price]');
        return parseFloat(unitPriceEl?.getAttribute('data-unit-price') || 999999);
      };
      return getVal(a) - getVal(b);
    });

    sorted.forEach((item) => container.appendChild(item));
  }
})();
