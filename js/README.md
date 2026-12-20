# Userscripts

Conventions for the userscripts in this folder. They run in Tampermonkey or Violentmonkey; a few headerless files, such as `forum-reply-count-sorter.js`, are snippets pasted into the browser console instead.

## Shared Kit

`userscript-kit.js` holds the helpers more than one script uses: the floating 🐳 menu (`createMenu`), the row sort with autopager cleanup (`sortRows`), duplicate removal (`removeDuplicateRows`), the age-weighted view count (`averageViewCount`) and the forum page loader (`addPageLoader`). A script loads it with this header line:

```js
// @require      https://raw.githubusercontent.com/Jasonnor/automation-scripts-collection/master/js/userscript-kit.js
```

A helper moves into the kit when a second script needs it, not before. Scripts in another, private repo load the kit too, so a change that breaks a caller updates every caller in the same change. The manager fetches the kit again when a script's `@version` rises, and otherwise on its own schedule (Tampermonkey's Externals update interval, weekly by default), so a kit change reaches a script by its next version bump at the latest.

The menu is one 🐳 button at the bottom left of the page, shared by every kit script running there. Each `createMenu()` call adds the script's own section, headed with its `@name`, which `addButton` and `addInput` fill; `addInput` returns the input, so a script needs no page-wide ids. The menu lives in a Shadow DOM, so page CSS does not restyle it and its CSS and ids do not reach the page, and clicks inside it do not reach the page's own click listeners. It sits at the bottom left because other floating buttons here, such as the foodpanda and iHerb cart combo finders', sit at the bottom right.

`script-menu-template.js` is the starting point for a new script.

## Header

* **Identity:** `@name` and `@namespace` stay as they are once a script is installed. The manager identifies an install by the pair, and a changed pair installs a second copy beside the old one.
* **Version:** `@version` is `YYYY.M.D.N`, the date of the change and a counter for that day, and it rises with every change to the file. The manager updates an installed copy only when the version rises, and it compares the dot-separated parts as numbers.
* **Update URLs:** each script sets `@downloadURL` and `@updateURL` to its own raw URL on `master`, so an installed copy updates itself. Scripts in a private repo set neither, since a private repo's raw URLs need a token; those are installed by pasting.
* **Grants:** `@grant none` unless the script calls a `GM_*` API. With `none` the script runs without a sandbox, and `window` is the page's own.

## Behavior

* **Single-page sites:** the manager runs a script only on a full page load, not when a single-page site changes its URL, so a script for such a site watches for URL changes itself, as `uber-eats-unit-price-sorter.js` does.
* **Tests:** logic worth a test is exported behind `if (typeof module !== 'undefined' && module.exports)` and tested with `node:test`. Run every test with `node --test js/*.test.js .githooks/*.test.js`.
* **Header check:** `.githooks/check-userscripts.js` runs at commit time and warns when a changed script keeps its `@version`, uses another version format, has wrong update URLs, or uses the kit without its `@require` line. It warns rather than refuses because its precision is unknown: run over this repo's history on 2026-12-20, it flagged 21 of 48 changes to existing scripts for an unraised version, and some no-bump changes are deliberate, such as header lines added to scripts that were about to be pasted again anyway. Turn the hook on once per clone with `git config core.hooksPath .githooks`.

## Decision: How Scripts Share Code

Chosen 2026-12-20 by the repo owner, after comparing userscript manager docs and userscript monorepos.

* **Chosen:** one kit file loaded with `@require` from `master`. One file to change, no build step, and installed scripts pick up a fix without being pasted again.
* **Build step with `vite-plugin-monkey`**, which bundles shared modules into each script: lost on cost, since it needs Node, a build before every commit and a committed build output, for about thirty small scripts.
* **`@require` pinned to a commit**, optionally with a `#sha256=` hash: lost on upkeep, since every kit change would mean editing the `@require` line in each script.
* **Copying the code into each script:** lost because a fix in one copy never reached the others.
