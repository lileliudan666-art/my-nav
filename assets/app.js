/* ============================================================
   老王导航 — 纯静态前端
   数据来源：./data/nav-data.json（只需改这个文件即可增删网站/分类）
   ============================================================ */
(function () {
  'use strict';

  var DEFAULT_FAVICON = './assets/default-favicon.png';
  var ANIMATION_TYPES = ['slideUp', 'radial', 'fadeIn', 'slideLeft', 'slideRight', 'convergeIn', 'flipIn'];

  // 聚合搜索：与原站一致（Google / 百度 / Bing / github），外加「站内」实时搜索
  var SEARCH_ENGINES = [
    {
      name: 'google',
      label: 'Google',
      placeholder: 'Google 搜索...',
      url: function (q) { return 'https://www.google.com/search?q=' + encodeURIComponent(q); }
    },
    {
      name: 'baidu',
      label: '百度',
      placeholder: '百度搜索...',
      url: function (q) { return 'https://www.baidu.com/s?wd=' + encodeURIComponent(q); }
    },
    {
      name: 'bing',
      label: 'Bing',
      placeholder: 'Bing 搜索...',
      url: function (q) { return 'https://www.bing.com/search?q=' + encodeURIComponent(q); }
    },
    {
      name: 'github',
      label: 'github',
      placeholder: 'GitHub 搜索...',
      url: function (q) { return 'https://github.com/search?q=' + encodeURIComponent(q) + '&type=repositories'; }
    },
    {
      name: 'site',
      label: '站内',
      placeholder: '站内搜索...',
      url: function (q) { return './?q=' + encodeURIComponent(q); }
    }
  ];

  var state = {
    data: null,
    activeMenu: null,
    activeSubMenu: null,
    cards: [],
    query: '',
    engine: SEARCH_ENGINES[0],
    hoveredMenuId: null,
    hideTimer: null,
    animTimer: null
  };

  var els = {};

  function $(id) { return document.getElementById(id); }

  function isCoarsePointer() {
    try {
      return window.matchMedia('(hover: none), (pointer: coarse)').matches;
    } catch (e) {
      return false;
    }
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  /* ---------------- 启动 ---------------- */

  function init() {
    els.menuBar = $('menu-bar');
    els.engineSelect = $('search-engine-select');
    els.input = $('search-input');
    els.clearBtn = $('clear-btn');
    els.searchBtn = $('search-btn');
    els.hint = $('site-search-hint');
    els.grid = $('card-grid');
    els.errorBanner = $('error-banner');
    els.friendBtn = $('friend-link-btn');
    els.modal = $('friend-modal');
    els.modalClose = $('modal-close');
    els.friendGrid = $('friend-links-grid');

    bindEvents();

    fetch('./data/nav-data.json', { cache: 'no-cache' })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        state.data = data;
        if (data.site && data.site.title) document.title = data.site.title;
        renderMenus();
        renderFriends();
        var first = data.menus && data.menus[0];
        if (first) {
          selectMenu(first, null);
        }
      })
      .catch(function (err) {
        showError('导航数据加载失败（' + (err && err.message ? err.message : '未知错误') + '）。请确认 data/nav-data.json 存在，并通过 HTTP(S) 访问本页面。');
      });
  }

  function showError(msg) {
    els.errorBanner.textContent = msg;
    els.errorBanner.hidden = false;
  }

  /* ---------------- 事件绑定 ---------------- */

  function bindEvents() {
    els.input.addEventListener('input', onInput);
    els.input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.isComposing) {
        e.preventDefault();
        handleSearch();
      }
    });
    els.clearBtn.addEventListener('click', function () { clearSearch(); });
    els.searchBtn.addEventListener('click', function () { handleSearch(); });

    els.engineSelect.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('.engine-btn') : null;
      if (!btn) return;
      selectEngine(btn.dataset.engine);
    });

    els.friendBtn.addEventListener('click', function () { els.modal.hidden = false; });
    els.modalClose.addEventListener('click', function () { els.modal.hidden = true; });
    els.modal.addEventListener('click', function (e) {
      if (e.target === els.modal) els.modal.hidden = true;
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (!els.modal.hidden) els.modal.hidden = true;
        if (state.hoveredMenuId !== null) {
          state.hoveredMenuId = null;
          updateSubMenuVisibility();
        }
      }
    });

    // 触屏：点空白处收起子菜单
    document.addEventListener('click', function (e) {
      if (state.hoveredMenuId === null) return;
      var menuBar = els.menuBar;
      if (!menuBar.contains(e.target)) {
        state.hoveredMenuId = null;
        updateSubMenuVisibility();
      }
    });
  }

  /* ---------------- 菜单 ---------------- */

  function renderMenus() {
    els.menuBar.innerHTML = '';
    state.data.menus.forEach(function (menu) {
      var item = document.createElement('div');
      item.className = 'menu-item';
      item.dataset.menuId = String(menu.id);

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = menu.name;
      btn.dataset.menuId = String(menu.id);
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        selectMenu(menu, null);
        if (isCoarsePointer() && menu.subMenus && menu.subMenus.length) {
          state.hoveredMenuId = state.hoveredMenuId === menu.id ? null : menu.id;
          updateSubMenuVisibility();
        }
      });
      item.appendChild(btn);

      if (menu.subMenus && menu.subMenus.length > 0) {
        var sub = document.createElement('div');
        sub.className = 'sub-menu';
        menu.subMenus.forEach(function (subMenu) {
          var sb = document.createElement('button');
          sb.type = 'button';
          sb.className = 'sub-menu-item';
          sb.textContent = subMenu.name;
          sb.dataset.subMenuId = String(subMenu.id);
          sb.addEventListener('click', function (e) {
            e.stopPropagation();
            selectMenu(subMenu, menu);
            if (isCoarsePointer()) {
              state.hoveredMenuId = null;
            }
            updateSubMenuVisibility();
          });
          sub.appendChild(sb);
        });
        item.appendChild(sub);

        item.addEventListener('mouseenter', function () {
          if (isCoarsePointer()) return;
          clearTimeout(state.hideTimer);
          state.hoveredMenuId = menu.id;
          updateSubMenuVisibility();
        });
        item.addEventListener('mouseleave', function () {
          if (isCoarsePointer()) return;
          var id = menu.id;
          clearTimeout(state.hideTimer);
          state.hideTimer = setTimeout(function () {
            if (state.hoveredMenuId === id) {
              state.hoveredMenuId = null;
              updateSubMenuVisibility();
            }
          }, 100);
        });
      }

      els.menuBar.appendChild(item);
    });
  }

  function updateSubMenuVisibility() {
    var items = els.menuBar.querySelectorAll('.menu-item');
    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      var sub = item.querySelector('.sub-menu');
      if (!sub) continue;
      var show = Number(item.dataset.menuId) === state.hoveredMenuId;
      sub.classList.toggle('show', show);
    }
  }

  function selectMenu(menu, parentMenu) {
    if (parentMenu) {
      state.activeMenu = parentMenu;
      state.activeSubMenu = menu;
    } else {
      state.activeMenu = menu;
      state.activeSubMenu = null;
    }

    // 站内搜索时点分类：清空站内搜索，回到该分类
    if (state.engine.name === 'site' && state.query) {
      state.query = '';
      els.input.value = '';
      updateClearBtn();
    }

    state.cards = state.activeSubMenu ? state.activeSubMenu.cards : state.activeMenu.cards;
    updateActiveMenuClasses();
    renderGrid(true);
  }

  function updateActiveMenuClasses() {
    var items = els.menuBar.querySelectorAll('.menu-item');
    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      var menuId = Number(item.dataset.menuId);
      var mainBtn = item.querySelector(':scope > button');
      if (mainBtn) {
        mainBtn.classList.toggle('active', !!state.activeMenu && menuId === state.activeMenu.id);
      }
      var subBtns = item.querySelectorAll('.sub-menu-item');
      for (var j = 0; j < subBtns.length; j++) {
        var sb = subBtns[j];
        var isActive = !!state.activeSubMenu &&
          !!state.activeMenu &&
          menuId === state.activeMenu.id &&
          Number(sb.dataset.subMenuId) === state.activeSubMenu.id;
        sb.classList.toggle('active', isActive);
      }
    }
  }

  /* ---------------- 搜索 ---------------- */

  function selectEngine(name) {
    var engine = null;
    for (var i = 0; i < SEARCH_ENGINES.length; i++) {
      if (SEARCH_ENGINES[i].name === name) { engine = SEARCH_ENGINES[i]; break; }
    }
    if (!engine) return;
    state.engine = engine;
    var btns = els.engineSelect.querySelectorAll('.engine-btn');
    for (var j = 0; j < btns.length; j++) {
      btns[j].classList.toggle('active', btns[j].dataset.engine === name);
    }
    els.input.placeholder = engine.placeholder;
    renderGrid(false);
    els.input.focus();
  }

  function onInput() {
    state.query = els.input.value;
    updateClearBtn();
    renderGrid(false);
  }

  function updateClearBtn() {
    els.clearBtn.hidden = state.query.length === 0;
  }

  function clearSearch() {
    els.input.value = '';
    state.query = '';
    updateClearBtn();
    renderGrid(false);
    els.input.focus();
  }

  function handleSearch() {
    var q = state.query.trim();
    if (!q) {
      els.input.focus();
      return;
    }
    if (state.engine.name === 'site') {
      var cards = getDisplayCards();
      if (!cards.length) {
        updateSearchHint(0);
        return;
      }
      var firstEl = els.grid.querySelector('.link-item');
      if (firstEl) firstEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      window.open(state.engine.url(q), '_blank');
    }
  }

  function matchesCard(card, lower) {
    return (card.title || '').toLowerCase().indexOf(lower) !== -1 ||
      (card.url || '').toLowerCase().indexOf(lower) !== -1 ||
      (card.desc || '').toLowerCase().indexOf(lower) !== -1;
  }

  function getAllSiteMatches(lower) {
    var seen = {};
    var out = [];
    var menus = state.data.menus || [];
    function pushCard(c) {
      if (seen[c.id]) return;
      if (matchesCard(c, lower)) {
        seen[c.id] = true;
        out.push(c);
      }
    }
    for (var i = 0; i < menus.length; i++) {
      var menu = menus[i];
      (menu.cards || []).forEach(pushCard);
      (menu.subMenus || []).forEach(function (sub) {
        (sub.cards || []).forEach(pushCard);
      });
    }
    return out;
  }

  function getDisplayCards() {
    var q = state.query.trim();
    if (!q) return state.cards;
    var lower = q.toLowerCase();
    if (state.engine.name === 'site') {
      return getAllSiteMatches(lower);
    }
    return state.cards.filter(function (card) {
      return (card.title || '').toLowerCase().indexOf(lower) !== -1 ||
        (card.url || '').toLowerCase().indexOf(lower) !== -1;
    });
  }

  function updateSearchHint(count) {
    var q = state.query.trim();
    if (state.engine.name === 'site' && q) {
      els.hint.hidden = false;
      els.hint.textContent = count > 0 ? '全站匹配到 ' + count + ' 个结果' : '未找到相关内容';
    } else {
      els.hint.hidden = true;
      els.hint.textContent = '';
    }
  }

  /* ---------------- 卡片网格 ---------------- */

  function resolveLogo(card) {
    if (card.logo) return card.logo;
    try {
      return new URL(card.url).origin + '/favicon.ico';
    } catch (e) {
      return DEFAULT_FAVICON;
    }
  }

  function handleIconError(img, card) {
    if (img.dataset.fallback === '1') {
      var span = document.createElement('span');
      span.className = 'link-icon link-icon-letter';
      span.setAttribute('aria-hidden', 'true');
      var title = (card.title || '').trim();
      span.textContent = title ? Array.from(title)[0].toUpperCase() : '?';
      if (img.parentNode) img.parentNode.replaceChild(span, img);
    } else {
      img.dataset.fallback = '1';
      img.src = DEFAULT_FAVICON;
    }
  }

  function truncate(str) {
    if (!str) return '';
    return str.length > 20 ? str.slice(0, 20) + '...' : str;
  }

  function getTooltip(card) {
    var tip = '';
    if (card.desc) tip += card.desc + '\n';
    tip += card.url;
    return tip;
  }

  function createCardEl(card) {
    var item = document.createElement('div');
    item.className = 'link-item';
    item.dataset.cardId = String(card.id);

    var a = document.createElement('a');
    a.href = card.url;
    a.target = '_blank';
    a.rel = 'noopener';
    a.title = getTooltip(card);

    var img = document.createElement('img');
    img.className = 'link-icon';
    img.alt = '';
    img.loading = 'lazy';
    img.src = resolveLogo(card);
    img.addEventListener('error', function () { handleIconError(img, card); });

    var text = document.createElement('span');
    text.className = 'link-text';
    text.textContent = truncate(card.title);

    a.appendChild(img);
    a.appendChild(text);
    item.appendChild(a);
    return item;
  }

  function clearAnimationClasses() {
    var grid = els.grid;
    ANIMATION_TYPES.forEach(function (t) { grid.classList.remove('animate-' + t); });
    clearTimeout(state.animTimer);
  }

  function renderGrid(animate) {
    var cards = getDisplayCards();
    var grid = els.grid;
    clearAnimationClasses();
    grid.innerHTML = '';

    if (cards.length === 0) {
      if (state.query.trim() && state.engine.name === 'site') {
        var empty = document.createElement('div');
        empty.className = 'empty-state';
        empty.textContent = '未找到相关内容';
        grid.appendChild(empty);
      }
      updateSearchHint(0);
      return;
    }

    var frag = document.createDocumentFragment();
    for (var i = 0; i < cards.length; i++) {
      frag.appendChild(createCardEl(cards[i]));
    }
    grid.appendChild(frag);

    if (animate) triggerAnimation();
    updateSearchHint(cards.length);
  }

  function triggerAnimation() {
    var grid = els.grid;
    var type = ANIMATION_TYPES[Math.floor(Math.random() * ANIMATION_TYPES.length)];
    var cls = 'animate-' + type;
    clearAnimationClasses();
    void grid.offsetWidth; // 强制重排，确保动画重新播放
    grid.classList.add(cls);

    var items = grid.querySelectorAll('.link-item');
    for (var i = 0; i < items.length; i++) {
      items[i].style.animationDelay = getCardDelay(type, i);
    }

    state.animTimer = setTimeout(function () {
      grid.classList.remove(cls);
    }, 1200);
  }

  function getCardDelay(type, index) {
    if (window.innerWidth <= 480) return '0s';

    if (type === 'slideUp') return (index * 0.05) + 's';

    var cols = window.innerWidth <= 768 ? 3 : (window.innerWidth <= 1200 ? 4 : 6);
    var row = Math.floor(index / cols);
    var col = index % cols;

    if (type === 'radial') {
      var centerCol = Math.floor(cols / 2);
      var distance = Math.abs(col - centerCol) + row;
      return (distance * 0.08) + 's';
    }
    if (type === 'fadeIn') {
      return (Math.random() * 0.5) + 's';
    }
    if (type === 'slideLeft') {
      return (row * 0.1) + 's';
    }
    if (type === 'slideRight') {
      return ((row + (cols - col - 1) * 0.02) * 0.08) + 's';
    }
    if (type === 'convergeIn') {
      var mid = Math.floor(cols / 2);
      var dist = Math.abs(col - mid);
      return ((cols - dist - 1) * 0.08) + 's';
    }
    if (type === 'flipIn') {
      return ((row + col) * 0.06) + 's';
    }
    return '';
  }

  /* ---------------- 友情链接 ---------------- */

  function renderFriends() {
    els.friendGrid.innerHTML = '';
    (state.data.friends || []).forEach(function (friend) {
      var a = document.createElement('a');
      a.className = 'friend-link-card';
      a.href = friend.url;
      a.target = '_blank';
      a.rel = 'noopener';

      var logoBox = document.createElement('div');
      logoBox.className = 'friend-link-logo';

      var placeholder = document.createElement('div');
      placeholder.className = 'friend-link-placeholder';
      var title = (friend.title || '').trim();
      placeholder.textContent = title ? title.charAt(0) : '?';

      if (friend.logo) {
        placeholder.hidden = true;
        var img = document.createElement('img');
        img.src = friend.logo;
        img.alt = friend.title || '';
        img.loading = 'lazy';
        img.addEventListener('error', function () {
          img.style.display = 'none';
          placeholder.hidden = false;
        });
        logoBox.appendChild(img);
        logoBox.appendChild(placeholder);
      } else {
        logoBox.appendChild(placeholder);
      }

      var info = document.createElement('div');
      info.className = 'friend-link-info';
      var h4 = document.createElement('h4');
      h4.textContent = friend.title;
      info.appendChild(h4);

      a.appendChild(logoBox);
      a.appendChild(info);
      els.friendGrid.appendChild(a);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
