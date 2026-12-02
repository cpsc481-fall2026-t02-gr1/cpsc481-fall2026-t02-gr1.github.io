/*
 * App: routing (the part of the address after #), clicks, forms, dialogs, the "saved" animation.
 * Screens are drawn by js/ui.js. Saved data is kept by js/store.js. Search is in js/search.js.
 */
(function () {
  'use strict';

  var D = window.WGW_DATA;
  var DEMO = window.WGW_DEMO;
  var CFG = window.WGW_CONFIG || {};
  var S = window.WGW_STORE;
  var Search = window.WGW_SEARCH;
  var UI = window.WGW_UI;

  var byId = {};
  D.ITEMS.forEach(function (it) { byId[it.id] = it; });

  var app = document.getElementById('app');
  var toastEl = document.getElementById('toast');
  var modalEl = document.getElementById('modal');

  var navCount = 0; // pages visited inside the app (so "Back" knows if history.back() is safe)
  var pendingFly = false; // run the "saved" animation after the next render
  var pendingChoice = {}; // option picked on an item that is not saved yet
  var toastTimer = null;
  var toastUndo = null;
  var lastFocus = null;
  var suggestTimer = null;

  // ---------- helpers ----------

  function ctx() {
    return {
      data: D,
      byId: byId,
      savedCount: S.getSaved().filter(function (e) { return byId[e.id]; }).length,
      autosave: S.getAutosave(),
      recent: S.getRecent(),
      storageOk: S.isPersistent(),
    };
  }

  function parseHash() {
    var h = location.hash.replace(/^#/, '') || '/';
    var qi = h.indexOf('?');
    var path = qi < 0 ? h : h.slice(0, qi);
    var params = {};
    (qi < 0 ? '' : h.slice(qi + 1)).split('&').forEach(function (pair) {
      if (!pair) return;
      var kv = pair.split('=');
      try {
        params[decodeURIComponent(kv[0])] = decodeURIComponent((kv[1] || '').replace(/\+/g, ' '));
      } catch (e) { /* ignore a broken piece */ }
    });
    return { path: path, params: params, parts: path.split('/').filter(Boolean) };
  }

  // "deliberate": the person chose to open this screen (a tap on an item, a search, a photo). Only then is an item saved
  // automatically. Going back, forward or reloading is not a choice, so it does not save (this stops an item that was just
  // removed from coming back). Link taps set it in the click handler below; route() reads it and clears it.
  var deliberate = false;

  function go(hash) {
    if (modalPushed) {
      // From inside a pop-up: the pop-up's history entry becomes the new screen, so Back does not need an extra press.
      closeModal('silent');
      try {
        history.replaceState(null, '', hash);
        navCount++;
        deliberate = true;
        route();
      } catch (e) {
        deliberate = true;
        location.hash = hash;
      }
      return;
    }
    deliberate = true;
    if (location.hash === hash) route(); // same address: the browser sends no event
    else location.hash = hash;
  }

  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  // ---------- toast ----------

  // actionFn: a button on the message (default label "Undo"); ms: how long it stays.
  function toast(message, actionFn, label, ms) {
    toastUndo = actionFn || null;
    toastEl.innerHTML = '<span>' + UI.esc(message) + '</span>' +
      (actionFn ? '<button type="button" class="toast-btn" data-action="toast-undo">' + UI.esc(label || 'Undo') + '</button>' : '');
    toastEl.hidden = false;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, ms || (actionFn ? 6000 : 3000));
  }

  function hideToast() {
    toastEl.classList.remove('is-on');
    toastEl.hidden = true;
    toastUndo = null;
  }

  // ---------- dialogs ----------

  // The Back button of the phone (or browser) closes an open pop-up instead of leaving the screen behind it.
  // How: opening a pop-up adds one entry to the browser history (pushState, same address). Back removes that entry
  // (popstate) and we close the pop-up. Closing it with the X also removes the entry (history.back()).
  var modalPushed = false;

  function pushModalState() {
    try {
      history.pushState({ wgwModal: true }, '', location.href);
      modalPushed = true;
    } catch (e) {
      modalPushed = false; // e.g. a browser that blocks it: the pop-up still works, only Back behaves as before
    }
  }

  function openModal(html) {
    if (modalEl.hidden) {
      lastFocus = document.activeElement; // remember where to return to
      pushModalState();
    }
    modalEl.innerHTML = html;
    modalEl.hidden = false;
    document.body.classList.add('has-modal');
    // A field marked data-autofocus first (forms); otherwise the first button (Close, the safe one).
    // Fields are not focused by default: on a phone that would pop up the keyboard over the map or calendar.
    var focusTarget = modalEl.querySelector('.dialog [data-autofocus]') || modalEl.querySelector('.dialog button');
    if (focusTarget) focusTarget.focus();
  }

  // mode: undefined = closed by the person (X, Escape, a button): also remove the history entry;
  //       'pop' = the Back button already removed it; 'silent' = we are going to another screen (the entry is replaced there).
  function closeModal(mode) {
    if (modalEl.hidden) return;
    modalEl.hidden = true;
    modalEl.innerHTML = '';
    document.body.classList.remove('has-modal');
    if (lastFocus && document.contains(lastFocus) && lastFocus.focus) lastFocus.focus();
    lastFocus = null;
    if (modalPushed && mode !== 'pop' && mode !== 'silent') history.back();
    modalPushed = false;
  }

  // ---------- routes ----------

  function savedRows() {
    return S.getSaved()
      .filter(function (e) { return byId[e.id]; })
      .map(function (e) { return { item: byId[e.id], entry: e }; });
  }

  function renderSearch(q, notFound) {
    var query = q.trim();
    var results = query ? Search.search(query, D.ITEMS) : [];
    var suggestion = query && !results.length ? Search.suggest(query, D.ITEMS) : null;
    // Two words with no match together: results for each word (only when there is no spelling suggestion).
    var relaxed = query && !results.length && !suggestion ? Search.searchEach(query, D.ITEMS) : null;
    if (results.length) S.addRecent(query);
    return UI.searchPage(ctx(), query, {
      results: results,
      relaxed: relaxed,
      suggestion: suggestion,
      closeMatches: suggestion ? Search.search(suggestion, D.ITEMS).slice(0, 5) : [],
      notFound: !!notFound,
      // "Next item" screen: the last items the person looked up
      recentItems: savedRows().slice(0, 5).map(function (r) { return r.item; }),
    });
  }

  // extra: see UI.itemPage (photo result or building guide)
  function renderItem(id, fresh, extra) {
    var item = byId[id];
    if (!item) return UI.notFoundPage(ctx(), 'Item not found');
    // Opening a one-answer item saves it (if "save items when I open them" is on).
    if (fresh && !item.options && S.getAutosave() && !S.isSaved(id)) {
      S.save(id, null);
      pendingFly = true;
    }
    return UI.itemPage(ctx(), item, S.getEntry(id), pendingChoice[id], extra);
  }

  function findAddress(id) {
    return DEMO.ADDRESSES.filter(function (a) { return a.id === id && a.known; })[0];
  }

  // #/building/<address>  or  #/building/<address>/<item>  or  #/building/unknown
  function renderBuilding(p, fresh) {
    var address = findAddress(p[1]);
    if (!address) return UI.buildingUnknownPage(ctx());
    if (!p[2]) return UI.buildingPage(ctx(), address);
    var b = address.items.filter(function (x) { return x.id === p[2]; })[0];
    if (!b) return UI.notFoundPage(ctx(), 'Item not found');
    return renderItem(p[2], fresh, { address: address, building: b });
  }

  var TITLES = { az: 'A–Z list', categories: 'Categories', saved: 'Saved' };

  function render(opts) {
    opts = opts || {};
    var r = parseHash();
    var p = r.parts;
    var html;
    var title = 'What Goes Where (prototype)';
    var fresh = !opts.keep && !!opts.deliberate; // a screen the person chose to open (see "deliberate")

    switch (p[0]) {
      case undefined:
        html = UI.home(ctx());
        break;
      case 'search':
        html = renderSearch(r.params.q || '', r.params.nf === '1');
        title = 'Search – ' + title;
        break;
      case 'item':
        html = renderItem(p[1], fresh);
        if (byId[p[1]]) title = byId[p[1]].name + ' – ' + title;
        break;
      case 'scan': // result of a (demo) photo search
        html = renderItem(p[1], fresh, { scan: true });
        title = 'Photo result – ' + title;
        break;
      case 'building':
        html = renderBuilding(p, fresh);
        title = 'Building waste guide – ' + title;
        break;
      case 'saved':
        html = UI.savedPage(ctx(), savedRows());
        title = 'Saved – ' + title;
        break;
      case 'az':
        html = UI.azPage(ctx());
        title = TITLES.az + ' – ' + title;
        break;
      case 'categories':
        html = UI.categoriesPage(ctx());
        title = TITLES.categories + ' – ' + title;
        break;
      case 'category':
        var cat = D.CATEGORIES.filter(function (c) { return c.id === p[1]; })[0];
        var inCat = cat ? D.ITEMS.filter(function (it) { return it.category === cat.id; }) : [];
        var sub = cat && p[2] ? (cat.subs || []).filter(function (s) { return s.id === p[2]; })[0] : null;
        if (!cat || (p[2] && !sub)) {
          html = UI.notFoundPage(ctx(), 'Category not found');
        } else if (sub) {
          // #/category/food-packaging/plastic
          html = UI.subCategoryPage(ctx(), cat, sub, inCat.filter(function (it) { return it.sub === sub.id; }));
          title = sub.name + ' – ' + cat.name + ' – ' + title;
        } else {
          html = UI.categoryPage(ctx(), cat, inCat);
          title = cat.name + ' – ' + title;
        }
        break;
      case 'bin':
        html = D.BINS[p[1]]
          ? UI.binPage(ctx(), p[1], D.ITEMS.filter(function (it) {
              return it.options
                ? it.options.some(function (o) { return o.bin === p[1]; })
                : it.bin === p[1];
            }))
          : UI.notFoundPage(ctx(), 'Cart not found');
        break;
      default:
        html = UI.notFoundPage(ctx());
    }

    app.innerHTML = html;
    document.title = title;
    if (!opts.keep) window.scrollTo(0, 0);
    afterRender(r, opts);
  }

  function route() {
    closeModal('silent');
    var d = deliberate;
    deliberate = false;
    render({ deliberate: d });
  }

  function afterRender(r, opts) {
    // New screen: start the keyboard at the top, so the next Tab is "Skip to content".
    // (Otherwise the browser keeps the old position, somewhere in the middle of the new screen.)
    if (!opts.keep) app.focus({ preventScroll: true });
    // Search page with nothing typed yet ("Next item"): ready to type.
    if (r.parts[0] === 'search' && !(r.params.q || '').trim()) {
      var q = document.getElementById('q');
      if (q && !opts.keep) q.focus({ preventScroll: true });
    }
    if (opts.focusAnswer) {
      var a = app.querySelector('[data-focus="answer"]');
      if (a) a.focus({ preventScroll: true });
    }
    if (pendingFly) {
      pendingFly = false;
      celebrateSave();
    }
  }

  // ---------- saved animation ----------

  function pulse(el) {
    if (!el) return;
    el.classList.remove('pulse');
    void el.offsetWidth; // restart the CSS animation
    el.classList.add('pulse');
  }

  // The first time an item is saved by itself, say why, once, with a button to turn it off.
  // (Auto-save is on by default; this stops it from being a surprise.)
  function explainAutosaveOnce() {
    if (S.getAutosaveNoteSeen() || !S.getAutosave()) return false;
    S.setAutosaveNoteSeen();
    toast('We save the items you open so you can sort them. You can turn this off in Saved.', function () {
      S.setAutosave(false);
      toast('Auto-save is off. Items are saved only when you press Save.');
    }, 'Turn off', 9000);
    return true;
  }

  function celebrateSave() {
    var chip = document.getElementById('save-chip');
    var target = document.getElementById('saved-link');
    if (!chip || !target) return;

    if (!CFG.SAVE_ANIMATION || prefersReducedMotion() || !chip.animate) {
      pulse(target);
      if (!explainAutosaveOnce()) toast('Saved. Find it under Saved.');
      return;
    }
    explainAutosaveOnce();
    var a = chip.getBoundingClientRect();
    var b = target.getBoundingClientRect();
    var sx = a.left + 24;
    var sy = a.top + a.height / 2;
    var dx = b.left + b.width / 2 - sx;
    var dy = b.top + b.height / 2 - sy;

    var dot = document.createElement('div');
    dot.className = 'fly';
    dot.innerHTML = UI.img('bookmark-filled-white.svg', 18);
    dot.style.left = sx - 16 + 'px';
    dot.style.top = sy - 16 + 'px';
    document.body.appendChild(dot);

    var anim = dot.animate(
      [
        { transform: 'translate(0, 0) scale(1)', opacity: 1 },
        { transform: 'translate(' + dx * 0.45 + 'px, ' + (dy * 0.45 + 40) + 'px) scale(1.25)', opacity: 1, offset: 0.45 },
        { transform: 'translate(' + dx + 'px, ' + dy + 'px) scale(0.6)', opacity: 0.9 },
      ],
      { duration: 750, easing: 'cubic-bezier(.4, 0, .2, 1)' }
    );
    var finished = false;
    function finish() {
      if (finished) return;
      finished = true;
      dot.remove();
      pulse(target);
    }
    anim.onfinish = finish;
    anim.oncancel = finish;
    setTimeout(finish, 1500); // safety net: never leave the dot behind (e.g. a background tab pauses animations)
  }

  function updateBadge() {
    var n = ctx().savedCount;
    var badge = document.getElementById('saved-count');
    var link = document.getElementById('saved-link');
    if (badge) {
      badge.textContent = n;
      badge.hidden = !n;
    }
    if (link) link.setAttribute('aria-label', 'Saved items, ' + n + ' saved');
  }

  S.onChange(updateBadge);

  // ---------- pop-up panels (calendar, map, help, language, building, camera) ----------

  var mapHidden = {}; // map filters that are switched off, e.g. { landfill: true }

  // Calendar pop-up: the month shown (0 = this month), the place typed, and the date tapped.
  var cal = { offset: 0, place: '', selected: null };

  function renderCalendar() {
    var body = document.getElementById('cal-body');
    if (body) body.innerHTML = UI.calendarBody(cal.place, cal.offset, cal.selected);
  }

  function openPanel(key, el) {
    switch (key) {
      case 'calendar':
        cal = { offset: 0, place: '', selected: null };
        openModal(UI.calendarDialog());
        break;
      case 'map':
        // "Find a drop-off near me" opens the map showing only that kind of site.
        var only = el && el.getAttribute('data-filter');
        mapHidden = {};
        if (only) DEMO.FILTERS.forEach(function (f) { if (f.type !== only) mapHidden[f.type] = true; });
        openModal(UI.mapDialog(DEMO, mapHidden));
        break;
      case 'help': openModal(UI.helpDialog('')); break;
      case 'language': openModal(UI.languageDialog(DEMO.LANGUAGES)); break;
      case 'building': openModal(UI.buildingDialog(DEMO.ADDRESSES)); break;
      case 'photo': openModal(UI.photoDialog()); break;
      default: openModal(UI.stubDialog(key));
    }
  }

  // "Find me!" and the place search in the calendar and map pop-ups (demo: no real lookup).
  function findPlace(text) {
    if (document.getElementById('cal-body')) {
      // demo: the schedule is the same for every place, only the title shows the place
      cal.place = text;
      renderCalendar();
      toast('Example schedule for ' + text + '.');
    } else {
      toast('Demo: showing example sites near ' + text + '.');
    }
  }

  function selectPin(el) {
    var site = DEMO.SITES.filter(function (s) { return s.id === el.getAttribute('data-id'); })[0];
    if (!site) return;
    Array.prototype.forEach.call(modalEl.querySelectorAll('.pin.is-selected'), function (p) {
      p.classList.remove('is-selected');
      p.removeAttribute('aria-pressed');
    });
    el.classList.add('is-selected');
    el.setAttribute('aria-pressed', 'true');
    var card = document.getElementById('pin-card');
    if (card) {
      card.innerHTML = UI.pinCard(site);
      card.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest' });
    }
  }

  function setMapFilter(type, on) {
    mapHidden[type] = !on;
    var map = modalEl.querySelector('.map');
    if (!map) return;
    map.setAttribute('data-hide', Object.keys(mapHidden).filter(function (k) { return mapHidden[k]; }).join(' '));
    var sel = map.querySelector('.pin.is-selected.pin-' + type);
    if (sel && !on) {
      sel.classList.remove('is-selected');
      document.getElementById('pin-card').innerHTML = '';
    }
  }

  function matchAddresses(value) {
    var v = value.trim().toLowerCase();
    return DEMO.ADDRESSES.filter(function (a) { return !v || a.label.toLowerCase().indexOf(v) >= 0; });
  }

  // ---------- actions ----------

  function onAction(e, el) {
    var action = el.getAttribute('data-action');
    var id = el.getAttribute('data-id');

    switch (action) {
      case 'back':
        e.preventDefault();
        if (navCount > 0) history.back();
        else go(el.getAttribute('data-fallback') || '#/');
        break;

      // "Skip to content": a link for keyboard users (mostly on desktop) to jump past the nav bar.
      // How it works:
      // 1. It is the first thing on every screen (frame() in ui.js), hidden off-screen until it gets
      //    the keyboard focus (.skip and .skip:focus in style.css). So the first Tab shows it.
      // 2. Enter runs this: find the nav bar (or the logo bar on Home) and focus the block right after
      //    it, usually the title. tabindex -1 lets a title take the focus without adding a Tab stop.
      // 3. The next Tab then goes to the first button or link of the content, not to "← back".
      // For step 1 to work on every screen, afterRender() puts the focus back at the top after each change.
      case 'skip':
        e.preventDefault(); // don't follow the link's href; it is only there so it counts as a link
        var main = document.getElementById('main');
        if (!main) break;
        var bar = main.querySelector('.navbar, .topbar');
        var target = bar && bar.nextElementSibling;
        if (target) {
          if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
          target.focus();
        } else {
          main.focus(); // a screen without a nav bar (the Saved panel): start at its top
        }
        break;

      case 'stub':
        openModal(UI.stubDialog(el.getAttribute('data-stub')));
        break;

      case 'menu':
        openModal(UI.menuDialog());
        break;

      case 'how-saving':
        openModal(UI.howSavingDialog());
        break;

      case 'photo':
        openModal(UI.photoDialog());
        break;

      case 'panel':
        openPanel(el.getAttribute('data-panel'), el);
        break;

      // Camera demo: taking a photo "finds" the pop can; browsing the device "fails".
      case 'photo-capture':
        go('#/scan/pop-can');
        break;

      case 'photo-browse':
        openModal(UI.scanFailedDialog());
        break;

      case 'report':
        openModal(UI.reportDialog(el.getAttribute('data-q') || '', '', '', el.getAttribute('data-photo') === '1'));
        break;

      case 'call':
        openModal(UI.callDialog());
        break;


      case 'find-me':
        findPlace('your location');
        break;

      case 'demo':
        toast(el.getAttribute('data-msg') || 'Demo only.');
        break;

      case 'map-pin':
        selectPin(el);
        break;

      case 'close-modal':
        closeModal();
        break;

      case 'choose':
        var choice = parseInt(el.getAttribute('data-choice'), 10);
        pendingChoice[id] = choice;
        if (S.getAutosave() || S.isSaved(id)) {
          var wasSaved = S.isSaved(id);
          S.save(id, choice);
          if (!wasSaved) pendingFly = true;
        }
        render({ keep: true, focusAnswer: true });
        break;

      case 'save':
        var it = byId[id];
        var c = it && it.options ? pendingChoice[id] : null;
        S.save(id, c == null ? null : c);
        pendingFly = true;
        render({ keep: true });
        break;

      case 'unsave':
        var removed = S.unsave(id);
        render({ keep: true });
        toast('Removed from Saved.', removed ? function () {
          S.restore(removed);
          render({ keep: true });
        } : null);
        break;

      case 'toast-undo':
        var fn = toastUndo;
        hideToast();
        if (fn) fn();
        break;

      case 'remove-sorted':
        var goneSorted = S.getSaved().filter(function (e) { return e.sorted; });
        var n = S.removeSorted();
        render({ keep: true });
        toast(n + (n === 1 ? ' item removed.' : ' items removed.'), n ? function () {
          goneSorted.forEach(function (e) { S.restore(e); });
          render({ keep: true });
        } : null);
        break;

      case 'clear-all':
        openModal(UI.confirmDialog('Remove everything?', 'This removes all ' + savedRows().length + ' saved items. You can undo it for a few seconds afterwards.', 'confirm-clear-all', 'Remove all'));
        break;

      case 'confirm-clear-all':
        var goneAll = S.getSaved();
        S.clearAll();
        closeModal();
        render({ keep: true });
        toast('Saved list is empty.', goneAll.length ? function () {
          goneAll.forEach(function (e) { S.restore(e); });
          render({ keep: true });
        } : null);
        break;

      // Calendar pop-up: previous / next month, and a tap on a date that has a collection.
      case 'cal-nav':
        cal.offset += parseInt(el.getAttribute('data-dir'), 10);
        cal.selected = null;
        renderCalendar();
        var arrow = modalEl.querySelector('[data-action="cal-nav"][data-dir="' + el.getAttribute('data-dir') + '"]');
        if (arrow) arrow.focus({ preventScroll: true });
        break;

      case 'cal-day':
        cal.selected = el.getAttribute('data-key');
        renderCalendar();
        var again2 = modalEl.querySelector('[data-key="' + cal.selected + '"]');
        if (again2) again2.focus({ preventScroll: true });
        break;

      // A-Z page: back to the top (the button appears after scrolling, see the scroll listener below).
      case 'to-top':
        window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
        break;

      case 'jump':
        var target = document.getElementById('az-' + el.getAttribute('data-letter'));
        if (target) target.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
        Array.prototype.forEach.call(app.querySelectorAll('.letter.is-on'), function (b) { b.classList.remove('is-on'); });
        el.classList.add('is-on');
        break;
    }
  }

  document.addEventListener('click', function (e) {
    // A link to another screen inside a pop-up: go there through go(), so the pop-up's history entry is replaced.
    var link = e.target.closest ? e.target.closest('#modal a[href^="#/"]') : null;
    if (link && modalPushed && !link.hasAttribute('data-action')) {
      e.preventDefault();
      go(link.getAttribute('href'));
      return;
    }
    // Opening an item, a photo result or a building item by tapping a link is a choice (it may save the item).
    var itemLink = e.target.closest ? e.target.closest('a[href^="#/item/"], a[href^="#/scan/"], a[href^="#/building/"]') : null;
    if (itemLink) {
      deliberate = true;
      setTimeout(function () { deliberate = false; }, 500); // the address change is handled within a few milliseconds
    }
    var el = e.target.closest ? e.target.closest('[data-action]') : null;
    if (!el) return;
    onAction(e, el);
  });

  document.addEventListener('change', function (e) {
    var el = e.target;
    var kind = el.getAttribute && el.getAttribute('data-change');
    if (kind === 'autosave') {
      S.setAutosave(el.checked);
      toast(el.checked ? 'Items will be saved when you open them.' : 'Items are saved only when you press Save.');
    } else if (kind === 'sorted') {
      S.setSorted(el.getAttribute('data-id'), el.checked);
      render({ keep: true });
      var again = app.querySelector('input[data-change="sorted"][data-id="' + el.getAttribute('data-id') + '"]');
      if (again) again.focus({ preventScroll: true });
    } else if (kind === 'map-filter') {
      setMapFilter(el.getAttribute('data-type'), el.checked);
    }
  });

  // The one item whose name (without the part in brackets) is exactly what was typed, or null.
  function exactItem(q) {
    var n = Search.normalize(q);
    if (!n) return null;
    var hits = D.ITEMS.filter(function (it) {
      return Search.normalize(it.name) === n || Search.normalize(it.name.replace(/\s*\(.*\)\s*/, ' ')) === n;
    });
    return hits.length === 1 ? hits[0] : null;
  }

  document.addEventListener('submit', function (e) {
    var form = e.target;
    var kind = form.getAttribute && form.getAttribute('data-form');
    if (!kind) return;
    e.preventDefault();

    if (kind === 'search') {
      var q = form.elements.q.value.trim();
      hideSuggest();
      // Shortcut for regular users: the exact name of one item ("pizza box") opens its answer directly.
      var exact = exactItem(q);
      // "recycling", "garbage", "compost" open the bin page (the crash course for that bin).
      var binWord = Search.binFor(q);
      go(exact ? '#/item/' + exact.id : binWord ? '#/bin/' + binWord : '#/search' + (q ? '?q=' + encodeURIComponent(q) : ''));
    } else if (kind === 'report') {
      // (the field is called "what" because form.elements.item is a built-in method, not our field)
      var what = form.elements.what.value.trim();
      if (!what) {
        openModal(UI.reportDialog('', 'Please type what you were looking for.', form.elements.note.value, form.elements.photo.value === '1', form.elements.email.value));
        return; // openModal puts the cursor in the field again
      }
      // Prototype: nothing is sent anywhere, and the email is not kept.
      openModal(UI.reportSentDialog(what.replace(/^item:\s*/i, ''), form.elements.email.value.trim()));
    } else if (kind === 'help') {
      var issue = form.elements.issue.value.trim();
      var details = form.elements.details.value.trim();
      if (!issue && !details) {
        openModal(UI.helpDialog('Please describe the issue.', form.elements.email.value));
        return;
      }
      // Prototype: nothing is sent anywhere, and the email is not kept.
      openModal(UI.helpSentDialog(form.elements.email.value.trim()));
    } else if (kind === 'place') {
      findPlace(form.elements.q.value.trim() || 'your address');
    } else if (kind === 'building') {
      var addr = form.elements.addr.value.trim();
      if (!addr) {
        toast('Type your street address, or pick one from the list.');
        form.elements.addr.focus();
        return;
      }
      var found = matchAddresses(addr).filter(function (a) { return a.known; })[0];
      go('#/building/' + (found ? found.id : 'unknown'));
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (!modalEl.hidden) { closeModal(); return; }
      hideSuggest();
      return;
    }
    // Keep Tab inside an open dialog.
    if (e.key === 'Tab' && !modalEl.hidden) {
      var nodes = modalEl.querySelectorAll('.dialog button, .dialog input:not([type=hidden]), .dialog select, .dialog textarea, .dialog a[href]');
      if (!nodes.length) return;
      var first = nodes[0];
      var last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
    // Arrow keys move through the suggestions.
    var list = document.getElementById('suggest');
    if (list && !list.hidden && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      var links = Array.prototype.slice.call(list.querySelectorAll('a'));
      var i = links.indexOf(document.activeElement);
      e.preventDefault();
      if (e.key === 'ArrowDown') (links[i + 1] || links[0]).focus();
      else if (i <= 0) document.getElementById('q').focus();
      else links[i - 1].focus();
    }
  });

  // ---------- search suggestions (as you type) ----------

  function hideSuggest() {
    var list = document.getElementById('suggest');
    var input = document.getElementById('q');
    if (list) { list.hidden = true; list.innerHTML = ''; }
    if (input) input.setAttribute('aria-expanded', 'false');
  }

  // A–Z page: the filter field hides the rows that do not match.
  function filterAz(value) {
    var words = Search.normalize ? Search.normalize(value) : value.trim().toLowerCase();
    var shown = 0;
    Array.prototype.forEach.call(app.querySelectorAll('.az-group'), function (group) {
      var any = false;
      Array.prototype.forEach.call(group.querySelectorAll('li[data-name]'), function (li) {
        var name = Search.normalize ? Search.normalize(li.getAttribute('data-name')) : li.getAttribute('data-name');
        var ok = !words || name.indexOf(words) >= 0;
        li.hidden = !ok;
        if (ok) { any = true; shown++; }
      });
      group.hidden = !any;
    });
    var none = document.getElementById('az-none');
    if (none) none.hidden = shown > 0;
  }

  // Help search: show only the tips whose question or answer has every word typed, and open them.
  function filterHelp(value) {
    var words = Search.normalize(value).split(' ').filter(Boolean);
    var shown = 0;
    Array.prototype.forEach.call(document.querySelectorAll('#faq .faq-item'), function (d) {
      var text = Search.normalize(d.textContent);
      var hit = words.every(function (w) { return text.indexOf(w) >= 0; });
      d.hidden = !hit;
      d.open = hit && words.length > 0;
      if (hit) shown++;
    });
    var none = document.getElementById('faq-none');
    if (none) none.hidden = shown > 0;
    // the block of tips is closed until the person searches
    var group = document.getElementById('faq-group');
    if (group) group.open = words.length > 0;
  }

  document.addEventListener('input', function (e) {
    if (e.target && e.target.id === 'az-filter') { filterAz(e.target.value); return; }
    if (e.target && e.target.id === 'help-q') { filterHelp(e.target.value); return; }
    if (e.target && e.target.id === 'addr') {
      var list = document.getElementById('addr-list');
      if (list) list.innerHTML = UI.addressList(matchAddresses(e.target.value));
      return;
    }
    if (!e.target || e.target.id !== 'q') return;
    var list = document.getElementById('suggest');
    if (!list) return;
    var value = e.target.value.trim();
    var matches = value.length >= 2 ? Search.search(value, D.ITEMS).slice(0, 5) : [];
    if (!matches.length) { hideSuggest(); return; }
    list.innerHTML = UI.suggestList(matches);
    list.hidden = false;
    e.target.setAttribute('aria-expanded', 'true');
  });

  document.addEventListener('focusout', function (e) {
    var list = document.getElementById('suggest');
    if (!list || list.hidden) return;
    clearTimeout(suggestTimer);
    suggestTimer = setTimeout(function () {
      var form = list.closest('form');
      if (form && !form.contains(document.activeElement)) hideSuggest();
    }, 150);
  });

  // ---------- start ----------

  window.addEventListener('hashchange', function () {
    navCount++;
    route();
  });

  // The Back button (or swipe) with a pop-up open: close the pop-up and stay on the screen behind it.
  window.addEventListener('popstate', function () {
    if (!modalEl.hidden) closeModal('pop');
  });

  // A-Z: "Back to top" shows once the person has scrolled down a little (the letters have scrolled away).
  window.addEventListener('scroll', function () {
    var b = document.getElementById('to-top');
    if (b) b.hidden = window.scrollY < 500;
  }, { passive: true });

  route();
})();
