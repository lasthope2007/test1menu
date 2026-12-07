/* ═══════════════════════════════════════════════════════════════
   منوی دیجیتال کافه — JavaScript خالص (بدون وابستگی)
   داده‌ها از JSON خوانده می‌شوند؛ هیچ دیتابیسی در کار نیست.
   ═══════════════════════════════════════════════════════════════ */
(() => {
  'use strict';

  /* ─── ابزارها ─── */
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const faFmt = new Intl.NumberFormat('fa-IR');
  const faNum = (n) => faFmt.format(Number(n) || 0);
  const faTime = (t) => String(t || '').replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const normalize = (s) => String(s || '')
    .toLowerCase()
    .replace(/\u200c|\u200f|\u200e/g, ' ')
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/\s+/g, ' ')
    .trim();
  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ─── آیکون‌ها (SVG درون‌خطی) ─── */
  const ICON_PATHS = {
    'coffee-hot': ['M5 11h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z', 'M16 12h1.5a3 3 0 0 1 0 6H16', 'M8 4c0 1.5-1.5 2-1.5 3.5', 'M12 4c0 1.5-1.5 2-1.5 3.5'],
    'coffee-cold': ['M7 8h10l-1 12a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2z', 'M14 8l3-6', 'M9.5 12.5h3v3h-3z'],
    'cup-hot': ['M5 10h12v5a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5z', 'M17 11h1.5a2.5 2.5 0 0 1 0 5H17', 'M9 3c0 1.5-1 2-1 3.5', 'M13 3c0 1.5-1 2-1 3.5'],
    'cup-cold': ['M7 4h10l-1.2 15a2 2 0 0 1-2 1.8h-3.6a2 2 0 0 1-2-1.8z', 'M10.5 10h.01', 'M13.5 13h.01', 'M11 15.5h.01'],
    'cake': ['M5 19h14', 'M6 19v-5c0-3.3 2.7-6 6-6s6 2.7 6 6v5', 'M12 8V5.5', 'M12 4h.01'],
    'breakfast': ['M12 4.5c4.5 0 8 2.7 8 6.8 0 4.6-3.5 8.7-8 8.7s-8-4.1-8-8.7c0-4.1 3.5-6.8 8-6.8z', 'M15 11.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0z'],
    'snack': ['M8 12V7', 'M12 12V5', 'M16 12V7', 'M5.5 12h13L17 20H7z'],
    'star': ['M12 3.5l2.5 5.2 5.7.7-4.2 4 1.1 5.6L12 16.2 6.9 19l1.1-5.6-4.2-4 5.7-.7z'],
    'plus': ['M12 5v14', 'M5 12h14']
  };
  const icon = (name, extra = '') => {
    const paths = ICON_PATHS[name] || ICON_PATHS['cup-hot'];
    return `<svg class="icon ${extra}" viewBox="0 0 24 24" aria-hidden="true">${paths.map((d) => `<path d="${d}"/>`).join('')}</svg>`;
  };

  /* ─── جایگزین تصویر ─── */
  const IMG_FALLBACK = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#F4ECDD"/><g fill="none" stroke="#B5793C" stroke-width="9" stroke-linecap="round"><path d="M150 130h100v45a35 35 0 0 1-35 35h-30a35 35 0 0 1-35-35z"/><path d="M250 140h18a22 22 0 0 1 0 44h-18"/><path d="M175 100c0-13 11-13 11-26"/><path d="M214 100c0-13 11-13 11-26"/></g></svg>'
  );

  /* ─── وضعیت سراسری ─── */
  const state = { settings: {}, categories: [], products: [], term: '' };
  const catById = new Map();
  const el = {
    hero: $('.hero'), heroName: $('#heroName'), heroTagline: $('#heroTagline'), heroLogo: $('#heroLogo'),
    openBadge: $('#openBadge'), metaHours: $('#metaHours'), metaPhone: $('#metaPhone'),
    chips: $('#chips'), menu: $('#menu'), skeleton: $('#skeleton'),
    errorState: $('#errorState'), retryBtn: $('#retryBtn'),
    emptyState: $('#emptyState'), emptyClear: $('#emptyClear'),
    searchInput: $('#searchInput'), searchClear: $('#searchClear'),
    footName: $('#footName'), footTagline: $('#footTagline'), footLogo: $('#footLogo'),
    footPhone: $('#footPhone'), footInstagram: $('#footInstagram'), footAddress: $('#footAddress'),
    footHours: $('#footHours'), footWifi: $('#footWifi'), footNote: $('#footNote'), footYear: $('#footYear'),
    toTop: $('#toTop'),
    modal: $('#modal'), modalSheet: $('.modal-sheet'), modalClose: $('#modalClose'),
    modalImage: $('#modalImage'), modalBadges: $('#modalBadges'), modalName: $('#modalName'),
    modalDesc: $('#modalDesc'), modalCat: $('#modalCat'), modalPrice: $('#modalPrice'), modalShare: $('#modalShare')
  };

  /* ═══ بارگذاری داده‌ها ═══ */
  async function loadJSON(path) {
    const res = await fetch(path, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`${path} → HTTP ${res.status}`);
    return res.json();
  }

  async function loadAll() {
    const [s, c, p] = await Promise.all([
      loadJSON('data/settings.json'),
      loadJSON('data/categories.json'),
      loadJSON('data/products.json')
    ]);
    state.settings = s || {};
    state.categories = (c.categories || []).slice().sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
    const list = Array.isArray(p) ? p : (p.products || []);
    state.products = list.slice().sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));
    catById.clear();
    state.categories.forEach((cat) => catById.set(cat.id, cat));
    state.products.forEach((pr) => {
      const catName = catById.get(pr.category)?.name || '';
      pr.__search = normalize(`${pr.name} ${pr.description || ''} ${catName}`);
    });
  }

  /* ═══ پر کردن بخش‌های عمومی از settings ═══ */
  function applySettings() {
    const s = state.settings;
    const name = s.cafeName || 'منوی کافه';
    document.title = `منوی دیجیتال | ${name}`;
    el.heroName.textContent = name;
    el.footName.textContent = name;
    if (s.tagline) { el.heroTagline.textContent = s.tagline; el.footTagline.textContent = s.tagline; }
    if (s.logo) { el.heroLogo.src = s.logo; el.footLogo.src = s.logo; }
    if (s.heroImage) el.hero.style.setProperty('--hero-image', `url('${s.heroImage}')`);

    if (s.phone) {
      el.metaPhone.href = `tel:${String(s.phone).replace(/\s+/g, '')}`;
      el.footPhone.href = el.metaPhone.href;
      el.metaPhone.querySelector('span').textContent = faTime(s.phone);
      el.footPhone.querySelector('span').textContent = faTime(s.phone);
    } else { el.metaPhone.hidden = true; }

    if (s.address) el.footAddress.querySelector('span').textContent = s.address;
    if (s.instagram) { el.footInstagram.href = s.instagram; } else { el.footInstagram.hidden = true; }

    const h = s.hours || {};
    if (h.openTime && h.closeTime) {
      const text = `${faTime(h.openTime)} تا ${faTime(h.closeTime)}`;
      el.metaHours.textContent = `${h.note ? h.note + ' • ' : ''}${text}`;
      el.footHours.querySelector('span').textContent = `${h.note ? h.note + '، ' : ''}ساعت ${text}`;
    } else { el.metaHours.hidden = true; }

    if (s.wifi) el.footWifi.querySelector('span').textContent = `وای‌فای رایگان: ${s.wifi}`; else el.footWifi.hidden = true;
    if (s.footerNote) el.footNote.textContent = s.footerNote; else el.footNote.hidden = true;
    el.footYear.textContent = new Intl.DateTimeFormat('fa-IR', { year: 'numeric' }).format(new Date());

    updateOpenBadge();
    setInterval(updateOpenBadge, 60000);
  }

  function toMinutes(t) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(String(t || '').trim());
    if (!m) return null;
    const h = +m[1], min = +m[2];
    if (h > 23 || min > 59) return null;
    return h * 60 + min;
  }

  function updateOpenBadge() {
    const h = state.settings.hours || {};
    const open = toMinutes(h.openTime), close = toMinutes(h.closeTime);
    const now = new Date();
    const cur = now.getHours() * 60 + now.getMinutes();
    let isOpen = null;
    if (open !== null && close !== null) {
      isOpen = open <= close ? (cur >= open && cur < close) : (cur >= open || cur < close);
    }
    el.openBadge.classList.remove('open', 'closed');
    if (isOpen === true) {
      el.openBadge.classList.add('open');
      el.openBadge.innerHTML = `<span class="dot"></span>اکنون باز است${close !== null ? ' • تا ' + faTime(h.closeTime) : ''}`;
    } else if (isOpen === false) {
      el.openBadge.classList.add('closed');
      el.openBadge.innerHTML = `<span class="dot"></span>اکنون بسته است${open !== null ? ' • از ' + faTime(h.openTime) : ''}`;
    } else {
      el.openBadge.innerHTML = `<span class="dot"></span>${h.note || 'ساعت کاری'}`;
    }
  }

  /* ═══ رندر چیپ‌های دسته‌بندی ═══ */
  function renderChips() {
    el.chips.innerHTML = state.categories.map((cat) => `
      <button class="chip" type="button" data-target="sec-${esc(cat.id)}" aria-label="رفتن به بخش ${esc(cat.name)}">
        ${icon(cat.icon || 'cup-hot')}<span>${esc(cat.name)}</span>
      </button>`).join('');
    $$('.chip', el.chips).forEach((chip) => {
      chip.addEventListener('click', () => {
        if (state.term) clearSearch();
        const target = document.getElementById(chip.dataset.target);
        if (target) target.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' });
      });
    });
  }

  /* ═══ رندر منو ═══ */
  function renderMenu() {
    el.skeleton.remove();
    $$('.menu-section', el.menu).forEach((sec) => sec.remove());

    const frag = document.createDocumentFragment();
    state.categories.forEach((cat) => {
      const items = state.products.filter((p) => p.category === cat.id);
      if (!items.length) return;

      const sec = document.createElement('section');
      sec.className = 'menu-section';
      sec.id = `sec-${cat.id}`;
      sec.style.scrollMarginTop = '6rem';
      sec.setAttribute('aria-label', cat.name);

      const bestCount = items.filter((p) => p.bestseller).length;
      sec.innerHTML = `
        <div class="section-head">
          <span class="section-ico">${icon(cat.icon || 'cup-hot')}</span>
          <div class="section-titles">
            <h2 class="section-title">${esc(cat.name)}</h2>
            <p class="section-desc">${esc(cat.description || '')}</p>
          </div>
          <span class="section-count">${faNum(items.length)} مورد${bestCount ? ' • ' + faNum(bestCount) + ' پرفروش' : ''}</span>
        </div>
        <div class="grid"></div>`;

      const grid = $('.grid', sec);
      items.forEach((p) => grid.appendChild(buildCard(p)));
      frag.appendChild(sec);
    });

    el.emptyState.before(frag);
  }

  function buildCard(p) {
    const card = document.createElement('article');
    card.className = 'card' + (p.available === false ? ' soldout' : '');
    card.dataset.id = p.id || '';
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-haspopup', 'dialog');
    card.setAttribute('aria-label', `${p.name} — ${faNum(p.price)} تومان`);

    const img = document.createElement('img');
    img.loading = 'lazy';
    img.decoding = 'async';
    img.width = 640; img.height = 480;
    img.src = p.image || IMG_FALLBACK;
    img.alt = p.name || '';
    const markLoaded = () => img.classList.add('loaded');
    if (img.complete && img.naturalWidth > 0) markLoaded();
    img.addEventListener('load', markLoaded);
    img.addEventListener('error', () => { img.src = IMG_FALLBACK; markLoaded(); }, { once: true });

    const media = document.createElement('div');
    media.className = 'card-media';
    media.appendChild(img);
    if (p.bestseller) {
      media.insertAdjacentHTML('beforeend', `<span class="badge badge-bestseller">${icon('star')}پرفروش</span>`);
    }
    if (p.available === false) {
      media.insertAdjacentHTML('beforeend', `<span class="badge badge-soldout">ناموجود</span>`);
    }

    card.appendChild(media);
    card.insertAdjacentHTML('beforeend', `
      <div class="card-body">
        <h3 class="card-name">${esc(p.name)}</h3>
        <p class="card-desc">${esc(p.description || '')}</p>
        <div class="card-foot">
          <span class="price">${faNum(p.price)}<small>تومان</small></span>
          <span class="card-hint">جزئیات ${icon('plus')}</span>
        </div>
      </div>`);

    card.addEventListener('click', () => openModal(p));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openModal(p); }
    });
    return card;
  }

  /* ═══ انیمیشن ورود کارت‌ها ═══ */
  function initReveal() {
    const cards = $$('.card', el.menu);
    if (REDUCED || !('IntersectionObserver' in window)) {
      document.body.classList.add('no-reveal');
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en, i) => {
        if (en.isIntersecting) {
          en.target.style.transitionDelay = `${Math.min(i * 45, 220)}ms`;
          en.target.classList.add('in');
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
    cards.forEach((c) => io.observe(c));
  }

  /* ═══ اسکرول‌اسپای چیپ‌ها ═══ */
  function initScrollSpy() {
    if (!('IntersectionObserver' in window)) return;
    const chipsMap = new Map();
    $$('.chip', el.chips).forEach((chip) => chipsMap.set(chip.dataset.target, chip));
    const io = new IntersectionObserver((entries) => {
      if (state.term) return;
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        $$('.chip', el.chips).forEach((c) => c.classList.remove('active'));
        const chip = chipsMap.get(en.target.id);
        if (chip) {
          chip.classList.add('active');
          const parent = chip.parentElement;
          parent.scrollTo({ left: chip.offsetLeft - parent.clientWidth / 2 + chip.clientWidth / 2, behavior: REDUCED ? 'auto' : 'smooth' });
        }
      });
    }, { rootMargin: '-35% 0px -55% 0px', threshold: 0 });
    $$('.menu-section', el.menu).forEach((sec) => io.observe(sec));
  }

  /* ═══ جست‌وجو ═══ */
  function applySearch() {
    const term = normalize(state.term);
    let visible = 0;
    $$('.menu-section', el.menu).forEach((sec) => {
      let inSection = 0;
      $$('.card', sec).forEach((card) => {
        const p = state.products.find((x) => x.id === card.dataset.id);
        const show = !term || (p && p.__search.includes(term));
        card.hidden = !show;
        if (show) { inSection++; visible++; }
      });
      sec.hidden = inSection === 0;
    });
    el.emptyState.hidden = visible !== 0;
    el.searchClear.hidden = !state.term;
  }

  const onSearch = debounce((val) => {
    state.term = val.trim();
    applySearch();
    if (state.term) {
      const rect = el.menu.getBoundingClientRect();
      if (rect.top > 120) el.menu.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' });
    }
  }, 160);

  function clearSearch() {
    el.searchInput.value = '';
    state.term = '';
    el.searchClear.hidden = true;
    applySearch();
  }

  /* ═══ مودال محصول ═══ */
  let lastFocus = null;

  function openModal(p) {
    lastFocus = document.activeElement;
    const cat = catById.get(p.category);
    el.modalImage.src = p.image || IMG_FALLBACK;
    el.modalImage.alt = p.name || '';
    el.modalName.textContent = p.name || '';
    el.modalDesc.textContent = p.description || '';
    el.modalDesc.hidden = !p.description;
    el.modalCat.textContent = cat ? cat.name : '';
    el.modalCat.hidden = !cat;
    el.modalPrice.innerHTML = `${faNum(p.price)}<small>تومان</small>`;
    el.modalBadges.innerHTML =
      (p.bestseller ? `<span class="badge badge-bestseller">${icon('star')}پرفروش</span>` : '') +
      (p.available === false ? `<span class="badge badge-unavailable">ناموجود</span>` : '');
    el.modalBadges.hidden = !p.bestseller && p.available !== false;
    setupShare(p);
    el.modal.hidden = false;
    requestAnimationFrame(() => el.modal.classList.add('open'));
    document.body.style.overflow = 'hidden';
    el.modalClose.focus();
  }

  function closeModal() {
    el.modal.classList.remove('open');
    document.body.style.overflow = '';
    setTimeout(() => { el.modal.hidden = true; }, REDUCED ? 0 : 280);
    if (lastFocus && lastFocus.isConnected) lastFocus.focus();
  }

  function setupShare(p) {
    const text = `${p.name} — ${faNum(p.price)} تومان (${state.settings.cafeName || ''})`;
    const canShare = 'share' in navigator;
    el.modalShare.hidden = !(canShare || ('clipboard' in navigator));
    el.modalShare.onclick = async () => {
      try {
        if (canShare) { await navigator.share({ title: state.settings.cafeName || '', text }); return; }
        await navigator.clipboard.writeText(text);
        const label = el.modalShare.querySelector('span');
        label.textContent = 'کپی شد';
        setTimeout(() => { label.textContent = 'اشتراک‌گذاری'; }, 1600);
      } catch (_) { /* کاربر لغو کرد */ }
    };
  }

  /* ═══ رویدادهای سراسری ═══ */
  function bindEvents() {
    el.searchInput.addEventListener('input', (e) => onSearch(e.target.value));
    el.searchInput.addEventListener('keydown', (e) => { if (e.key === 'Escape') { clearSearch(); el.searchInput.blur(); } });
    el.searchClear.addEventListener('click', () => { clearSearch(); el.searchInput.focus(); });
    el.emptyClear.addEventListener('click', () => clearSearch());
    el.retryBtn.addEventListener('click', () => window.location.reload());
    el.modalClose.addEventListener('click', closeModal);
    $('.modal-backdrop', el.modal).addEventListener('click', closeModal);
    el.modal.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); closeModal(); return; }
      if (e.key === 'Tab') {
        const focusables = $$('button, [href], input, [tabindex]:not([tabindex="-1"])', el.modalSheet).filter((x) => !x.hidden && x.offsetParent !== null);
        if (!focusables.length) return;
        const first = focusables[0], last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    el.toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' }));
    let ticking = false;
    window.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => { el.toTop.hidden = window.scrollY < 600; ticking = false; });
    }, { passive: true });
  }

  /* ═══ اسکلت لودینگ ═══ */
  function showSkeleton() {
    el.skeleton.innerHTML = Array.from({ length: 6 }, () => `
      <div class="skel-card">
        <div class="skel-media skel"></div>
        <div class="skel-line skel w40"></div>
        <div class="skel-line skel w60"></div>
      </div>`).join('');
  }

  /* ═══ شروع ═══ */
  async function init() {
    showSkeleton();
    bindEvents();
    try {
      await loadAll();
    } catch (err) {
      console.error('خطا در بارگذاری داده‌ها:', err);
      el.skeleton.remove();
      el.errorState.hidden = false;
      return;
    }
    applySettings();
    renderChips();
    renderMenu();
    initReveal();
    initScrollSpy();
    applySearch();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
