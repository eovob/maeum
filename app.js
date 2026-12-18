(() => {
  "use strict";

  const STORAGE_KEY = "maeumgyeol_library_v1";
  const RECENT_KEY = "maeumgyeol_recent_v2";

  const els = {
    home: document.getElementById("screen-home"),
    reveal: document.getElementById("screen-reveal"),
    library: document.getElementById("screen-library"),
    sutras: document.getElementById("screen-sutras"),
    sutrasListView: document.getElementById("sutras-list-view"),
    sutrasDetailView: document.getElementById("sutras-detail-view"),
    sutraCats: document.getElementById("sutra-cats"),
    sutraList: document.getElementById("sutra-list"),
    btnSutrasBack: document.getElementById("btn-sutras-back"),
    btnSutraDetailBack: document.getElementById("btn-sutra-detail-back"),
    sutraDetailTitle: document.getElementById("sutra-detail-title"),
    sutraDetailHanja: document.getElementById("sutra-detail-hanja"),
    sutraDetailSummary: document.getElementById("sutra-detail-summary"),
    sutraVerses: document.getElementById("sutra-verses"),
    moodGrid: document.getElementById("mood-grid"),
    btnDraw: document.getElementById("btn-draw"),
    btnBack: document.getElementById("btn-back"),
    btnAgain: document.getElementById("btn-again"),
    btnSave: document.getElementById("btn-save"),
    saveLabel: document.getElementById("save-label"),
    btnLibrary: document.getElementById("btn-library"),
    btnLibraryBack: document.getElementById("btn-library-back"),
    tabHome: document.getElementById("tab-home"),
    tabLibraryNav: document.getElementById("tab-library-nav"),
    tabSutras: document.getElementById("tab-sutras"),
    quoteMoodTag: document.getElementById("quote-mood-tag"),
    quoteText: document.getElementById("quote-text"),
    quoteSource: document.getElementById("quote-source"),
    quoteMeaning: document.getElementById("quote-meaning"),
    reflectText: document.getElementById("reflect-text"),
    journalInput: document.getElementById("journal-input"),
    ensoWrap: document.getElementById("enso-wrap"),
    ensoSvg: document.getElementById("enso-svg"),
    libraryList: document.getElementById("library-list"),
    libraryEmpty: document.getElementById("library-empty"),
    toast: document.getElementById("toast"),
    tabbar: document.getElementById("tabbar"),
  };

  let selectedMood = null;
  let currentQuote = null;
  let currentQuoteKey = null;

  // 경전 상태
  let selectedSutraCat = "전체";
  let currentSutra = null;
  let currentSutraMode = "original"; // "original" | "korean" | "both"

  // ---------- 유틸 ----------
  function loadLibrary() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  function saveLibrary(list) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  }
  function loadRecent() {
    try {
      const parsed = JSON.parse(localStorage.getItem(RECENT_KEY));
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  function saveRecent(list) {
    localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(-12)));
  }
  function quoteKey(q) {
    return q.mood + "::" + q.text.slice(0, 16);
  }
  function moodLabel(id) {
    const m = Array.isArray(MOODS) ? MOODS.find((item) => item.id === id) : null;
    return m ? m.label : id;
  }
  function escapeHtml(s) {
    const d = document.createElement("div");
    d.textContent = s == null ? "" : String(s);
    return d.innerHTML;
  }
  function showToast(msg) {
    if (!els.toast) return;
    els.toast.textContent = msg;
    els.toast.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => els.toast.classList.remove("show"), 1800);
  }

  // ---------- 기분 그리드 렌더 ----------
  function renderMoodGrid() {
    if (!els.moodGrid || !Array.isArray(MOODS)) return;
    els.moodGrid.innerHTML = "";
    MOODS.forEach((m) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "mood-chip";
      btn.setAttribute("role", "listitem");
      btn.dataset.mood = m.id;
      btn.innerHTML = `<span class="mood-chip__icon">${escapeHtml(m.icon)}</span><span>${escapeHtml(m.label)}</span>`;
      btn.addEventListener("click", () => selectMood(m.id));
      els.moodGrid.appendChild(btn);
    });
  }

  function selectMood(id) {
    selectedMood = id;
    [...els.moodGrid.children].forEach((c) => {
      c.classList.toggle("selected", c.dataset.mood === id);
    });
    if (els.btnDraw) els.btnDraw.disabled = false;
  }

  // ---------- 추천 엔진 ----------
  function pickQuote(moodId) {
    if (!Array.isArray(QUOTES)) return null;
    const pool = QUOTES.filter((q) => q.mood === moodId);
    if (pool.length === 0) return null;
    const recent = loadRecent();
    let candidates = pool.filter((q) => !recent.includes(quoteKey(q)));
    if (candidates.length === 0) {
      candidates = pool.filter((q) => quoteKey(q) !== currentQuoteKey);
      if (candidates.length === 0) candidates = pool;
    }
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    const key = quoteKey(pick);
    const r = loadRecent();
    r.push(key);
    saveRecent(r);
    return pick;
  }

  function showQuote(q) {
    currentQuote = q;
    currentQuoteKey = quoteKey(q);
    els.quoteMoodTag.textContent = moodLabel(q.mood);
    els.quoteText.textContent = `“${q.text}”`;
    els.quoteSource.textContent = q.source;

    if (els.quoteMeaning) {
      els.quoteMeaning.textContent = q.meaning || "";
      els.quoteMeaning.hidden = !q.meaning;
    }

    els.reflectText.textContent = q.reflect;
    els.journalInput.value = "";

    const lib = loadLibrary();
    const savedItem = lib.find((item) => item.key === currentQuoteKey);
    setSavedState(Boolean(savedItem), savedItem);

    if (els.ensoSvg && els.ensoSvg.parentNode) {
      const oldSvg = els.ensoSvg;
      const newSvg = oldSvg.cloneNode(true);
      oldSvg.parentNode.replaceChild(newSvg, oldSvg);
      els.ensoSvg = newSvg;
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function setSavedState(saved, item) {
    els.btnSave.classList.toggle("saved", saved);
    els.saveLabel.textContent = saved ? "서재에 저장됨" : "서재에 저장";
    if (saved && item && item.journal) {
      els.journalInput.value = item.journal;
    }
  }

  // ---------- 화면 전환 ----------
  function hideAllScreens() {
    els.home.hidden = true;
    els.reveal.hidden = true;
    els.library.hidden = true;
    els.sutras.hidden = true;
  }
  function goHome() {
    hideAllScreens();
    els.home.hidden = false;
    els.tabbar.hidden = false;
    setActiveTab("home");
    window.scrollTo({ top: 0 });
  }
  function goReveal() {
    hideAllScreens();
    els.reveal.hidden = false;
    window.scrollTo({ top: 0 });
  }
  function goLibrary() {
    hideAllScreens();
    els.library.hidden = false;
    els.tabbar.hidden = false;
    setActiveTab("library");
    renderLibrary();
    window.scrollTo({ top: 0 });
  }
  function goSutras() {
    hideAllScreens();
    els.sutras.hidden = false;
    els.sutrasListView.hidden = false;
    els.sutrasDetailView.hidden = true;
    els.tabbar.hidden = false;
    setActiveTab("sutras");
    renderSutraCats();
    renderSutraList();
    window.scrollTo({ top: 0 });
  }
  function setActiveTab(name) {
    els.tabHome.classList.toggle("tab--active", name === "home");
    els.tabLibraryNav.classList.toggle("tab--active", name === "library");
    els.tabSutras.classList.toggle("tab--active", name === "sutras");
  }

  // ---------- 서재 렌더 ----------
  function renderLibrary() {
    const lib = loadLibrary().slice().reverse();
    els.libraryList.innerHTML = "";
    els.libraryEmpty.hidden = lib.length > 0;
    lib.forEach((item) => {
      const div = document.createElement("div");
      div.className = "library-item";
      div.innerHTML = `
        <p class="library-item__tag">${escapeHtml(moodLabel(item.mood))}</p>
        <p class="library-item__text">“${escapeHtml(item.text)}”</p>
        <p class="library-item__source">${escapeHtml(item.source)}</p>
        ${item.meaning ? `<p class="library-item__meaning">${escapeHtml(item.meaning)}</p>` : ""}
        ${item.journal ? `<p class="library-item__journal">${escapeHtml(item.journal)}</p>` : ""}
        <button type="button" class="library-item__remove" aria-label="삭제">×</button>
      `;
      div.querySelector(".library-item__remove").addEventListener("click", () => {
        removeFromLibrary(item.key);
      });
      els.libraryList.appendChild(div);
    });
  }
  function removeFromLibrary(key) {
    const lib = loadLibrary().filter((i) => i.key !== key);
    saveLibrary(lib);
    renderLibrary();
    if (currentQuoteKey === key) setSavedState(false);
  }

  // ---------- 경전 렌더 ----------
  function renderSutraCats() {
    if (typeof SUTRA_CATEGORIES === "undefined" || !els.sutraCats) return;
    els.sutraCats.innerHTML = "";
    SUTRA_CATEGORIES.forEach((cat) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sutra-cat-btn" + (cat === selectedSutraCat ? " active" : "");
      btn.textContent = cat;
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", String(cat === selectedSutraCat));
      btn.addEventListener("click", () => {
        selectedSutraCat = cat;
        renderSutraCats();
        renderSutraList();
      });
      els.sutraCats.appendChild(btn);
    });
  }

  function renderSutraList() {
    if (typeof SUTRAS === "undefined" || !els.sutraList) return;
    const filtered =
      selectedSutraCat === "전체"
        ? SUTRAS
        : SUTRAS.filter((s) => s.category === selectedSutraCat);
    els.sutraList.innerHTML = "";
    filtered.forEach((s) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sutra-card";
      btn.innerHTML = `
        <div class="sutra-card__top">
          <p class="sutra-card__title">${escapeHtml(s.title)}</p>
          <span class="sutra-card__badge">${escapeHtml(s.badge || s.category)}</span>
        </div>
        <p class="sutra-card__hanja">${escapeHtml(s.hanja)}</p>
        <p class="sutra-card__summary">${escapeHtml(s.summary)}</p>
      `;
      btn.addEventListener("click", () => openSutra(s));
      els.sutraList.appendChild(btn);
    });
  }

  function openSutra(sutra) {
    currentSutra = sutra;
    els.sutraDetailTitle.textContent = sutra.title;
    els.sutraDetailHanja.textContent = sutra.hanja;
    els.sutraDetailSummary.textContent = sutra.summary;
    els.sutrasListView.hidden = true;
    els.sutrasDetailView.hidden = false;
    updateSutraModeTabs();
    renderSutraVerses();
    window.scrollTo({ top: 0 });
  }

  function updateSutraModeTabs() {
    document.querySelectorAll(".sutra-mode-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.mode === currentSutraMode);
    });
  }

  function renderSutraVerses() {
    if (!currentSutra || !els.sutraVerses) return;
    els.sutraVerses.innerHTML = "";
    currentSutra.verses.forEach((v) => {
      const card = document.createElement("article");
      card.className = "sutra-verse";
      let html = "";
      if (v.label) {
        html += `<p class="sutra-verse__label">${escapeHtml(v.label)}</p>`;
      }
      if (currentSutraMode === "original" || currentSutraMode === "both") {
        html += `<div class="sutra-pairs">`;
        v.pairs.forEach(([reading, hanja]) => {
          html += `
            <span class="sutra-pair">
              <span class="sutra-pair__reading">${escapeHtml(reading)}</span>
              <span class="sutra-pair__hanja">${escapeHtml(hanja)}</span>
            </span>
          `;
        });
        html += `</div>`;
      }
      if (currentSutraMode === "korean" || currentSutraMode === "both") {
        html += `<p class="sutra-korean">${escapeHtml(v.korean)}</p>`;
      }
      card.innerHTML = html;
      els.sutraVerses.appendChild(card);
    });
  }

  // ---------- 이벤트 ----------
  els.btnDraw.addEventListener("click", () => {
    if (!selectedMood) return;
    const q = pickQuote(selectedMood);
    if (!q) {
      showToast("아직 준비된 구절이 없어요");
      return;
    }
    showQuote(q);
    goReveal();
  });

  els.btnBack.addEventListener("click", goHome);
  els.btnLibraryBack.addEventListener("click", goHome);
  els.btnLibrary.addEventListener("click", goLibrary);
  els.tabHome.addEventListener("click", goHome);
  els.tabLibraryNav.addEventListener("click", goLibrary);
  els.tabSutras.addEventListener("click", goSutras);
  els.btnSutrasBack.addEventListener("click", goHome);
  els.btnSutraDetailBack.addEventListener("click", () => {
    els.sutrasDetailView.hidden = true;
    els.sutrasListView.hidden = false;
    window.scrollTo({ top: 0 });
  });

  document.querySelectorAll(".sutra-mode-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      currentSutraMode = btn.dataset.mode;
      updateSutraModeTabs();
      renderSutraVerses();
    });
  });

  els.btnAgain.addEventListener("click", () => {
    const mood = selectedMood || (currentQuote && currentQuote.mood);
    if (!mood) return;
    const q = pickQuote(mood);
    if (!q) return;
    showQuote(q);
  });

  els.btnSave.addEventListener("click", () => {
    if (!currentQuote || !currentQuoteKey) return;
    const lib = loadLibrary();
    const idx = lib.findIndex((i) => i.key === currentQuoteKey);
    if (idx >= 0) {
      lib.splice(idx, 1);
      saveLibrary(lib);
      setSavedState(false);
      showToast("서재에서 지웠어요");
    } else {
      const entry = {
        key: currentQuoteKey,
        mood: currentQuote.mood,
        text: currentQuote.text,
        source: currentQuote.source,
        meaning: currentQuote.meaning || "",
        reflect: currentQuote.reflect,
        journal: els.journalInput.value.trim(),
        savedAt: Date.now(),
      };
      lib.push(entry);
      saveLibrary(lib);
      setSavedState(true, entry);
      showToast("서재에 저장했어요");
    }
  });

  els.journalInput.addEventListener("blur", () => {
    if (!currentQuoteKey) return;
    const lib = loadLibrary();
    const idx = lib.findIndex((i) => i.key === currentQuoteKey);
    if (idx >= 0) {
      lib[idx].journal = els.journalInput.value.trim();
      saveLibrary(lib);
      if (!els.library.hidden) renderLibrary();
    }
  });

  document.querySelectorAll(".tab--soon").forEach((btn) => {
    btn.addEventListener("click", () => {
      showToast(`${btn.dataset.soon}은(는) 곧 만나볼 수 있어요`);
    });
  });

  // ---------- 초기화 ----------
  renderMoodGrid();

  // ---------- 서비스워커 (오프라인 지원) ----------
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    });
  }
})();
```[cite: 1]

---

### 2. `index.html`

```html
<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<meta name="theme-color" content="#12151A">
<title>마음결 · 오늘의 한 구절</title>
<meta name="description" content="오늘의 기분과 상황에 맞는 불교 경전의 한 구절을 만나보세요.">
<link rel="manifest" href="manifest.json">
<link rel="icon" href="icons/icon-192.png">
<link rel="apple-touch-icon" href="icons/icon-192.png">
<link rel="preconnect" href="https://cdn.jsdelivr.net">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.css">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Serif+KR:wght@400;500;600;700&display=swap">
<link rel="stylesheet" href="style.css">
</head>
<body>

<div class="app" id="app">

  <!-- 홈 화면 -->
  <section class="screen screen--home" id="screen-home">
    <header class="header">
      <div class="wordmark">
        <span class="wordmark__glyph">◯</span>
        <div class="wordmark__text">
          <h1>마음결</h1>
          <p>오늘, 마음에 닿는 한 구절</p>
        </div>
      </div>
      <button type="button" class="icon-btn" id="btn-library" aria-label="저장한 구절 보기">
        <svg viewBox="0 0 24 24" width="22" height="22"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>
      </button>
    </header>

    <p class="prompt">지금, 어떤 마음이신가요?</p>

    <div class="mood-grid" id="mood-grid" role="list"></div>

    <button type="button" class="cta" id="btn-draw" disabled>
      <span class="cta__label">구절 받기</span>
    </button>

    <p class="hint">마음을 하나 골라주세요</p>
  </section>

  <!-- 구절 화면 -->
  <section class="screen screen--reveal" id="screen-reveal" hidden>
    <button type="button" class="icon-btn icon-btn--back" id="btn-back" aria-label="뒤로가기">
      <svg viewBox="0 0 24 24" width="22" height="22"><path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
    </button>

    <div class="enso-wrap" id="enso-wrap">
      <svg class="enso" id="enso-svg" viewBox="0 0 200 200">
        <path id="enso-path" d="M 100 24
          A 76 76 0 1 1 40 60"
          fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>
      </svg>
    </div>

    <div class="quote-card" id="quote-card">
      <p class="quote-mood-tag" id="quote-mood-tag"></p>
      <p class="quote-text" id="quote-text"></p>
      <p class="quote-source" id="quote-source"></p>
      <p class="quote-meaning" id="quote-meaning" hidden></p>

      <div class="divider"></div>

      <p class="reflect-label">생각해보기</p>
      <p class="reflect-text" id="reflect-text"></p>

      <textarea class="journal-input" id="journal-input" placeholder="오늘 이 구절에 대한 내 생각을 적어보세요 (선택)" rows="3"></textarea>

      <div class="action-row">
        <button type="button" class="chip-btn" id="btn-save">
          <svg viewBox="0 0 24 24" width="18" height="18"><path id="heart-path" d="M12 20s-7-4.35-9.5-8.5C.6 8.1 2.3 4.5 6 4.5c2 0 3.4 1.1 4 2.3.6-1.2 2-2.3 4-2.3 3.7 0 5.4 3.6 3.5 7-2.5 4.15-9.5 8.5-9.5 8.5z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>
          <span id="save-label">서재에 저장</span>
        </button>
        <button type="button" class="chip-btn" id="btn-again">
          <svg viewBox="0 0 24 24" width="18" height="18"><path d="M4 12a8 8 0 1 1 2.3 5.6M4 12V6m0 6h6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
          <span>다른 구절</span>
        </button>
      </div>
    </div>
  </section>

  <!-- 서재 화면 -->
  <section class="screen screen--library" id="screen-library" hidden>
    <header class="header header--sub">
      <button type="button" class="icon-btn" id="btn-library-back" aria-label="뒤로가기">
        <svg viewBox="0 0 24 24" width="22" height="22"><path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </button>
      <h2>나의 서재</h2>
      <span class="header-spacer"></span>
    </header>
    <div class="library-list" id="library-list"></div>
    <div class="empty-state" id="library-empty" hidden>
      <p>아직 저장한 구절이 없어요.</p>
      <p class="empty-state__sub">마음에 닿는 구절을 만나면 하트를 눌러보세요.</p>
    </div>
  </section>

  <!-- 경전 화면 -->
  <section class="screen screen--sutras" id="screen-sutras" hidden>
    <!-- 경전 목록 뷰 -->
    <div id="sutras-list-view">
      <header class="header header--sub">
        <button type="button" class="icon-btn" id="btn-sutras-back" aria-label="홈으로 돌아가기">
          <svg viewBox="0 0 24 24" width="22" height="22"><path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </button>
        <h2>경전</h2>
        <span class="header-spacer"></span>
      </header>

      <div class="sutra-cats" id="sutra-cats" role="tablist" aria-label="경전 분류"></div>
      <div class="sutra-list" id="sutra-list"></div>

      <p class="sutra-archive-wrap">
        <a
          class="sutra-archive-link"
          href="https://kabc.dongguk.edu/m/content/list?itemId=ABC_IT&cate=bookName"
          target="_blank"
          rel="noopener noreferrer"
        >전체 원문 보기 · 동국대 불교학술원 아카이브 ↗</a>
      </p>
    </div>

    <!-- 경전 상세 읽기 뷰 -->
    <div id="sutras-detail-view" hidden>
      <header class="header header--sub">
        <button type="button" class="icon-btn" id="btn-sutra-detail-back" aria-label="경전 목록으로">
          <svg viewBox="0 0 24 24" width="22" height="22"><path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </button>
        <div class="sutra-detail-head">
          <h2 id="sutra-detail-title"></h2>
          <p class="sutra-detail-hanja" id="sutra-detail-hanja"></p>
        </div>
      </header>

      <p class="sutra-detail-summary" id="sutra-detail-summary"></p>

      <div class="sutra-mode-tabs" role="tablist" aria-label="보기 방식">
        <button type="button" class="sutra-mode-btn active" data-mode="original">원문 (음·한자)</button>
        <button type="button" class="sutra-mode-btn" data-mode="korean">한글</button>
        <button type="button" class="sutra-mode-btn" data-mode="both">함께 보기</button>
      </div>

      <div class="sutra-verses" id="sutra-verses"></div>

      <p class="sutra-archive-wrap">
        <a
          class="sutra-archive-link"
          href="https://kabc.dongguk.edu/m/content/list?itemId=ABC_IT&cate=bookName"
          target="_blank"
          rel="noopener noreferrer"
        >전체 원문 보기 · 동국대 불교학술원 아카이브 ↗</a>
      </p>
    </div>
  </section>

  <!-- 제작자 표기 및 유튜브 링크 -->
  <footer class="app-footer">
    <p class="app-footer__creator">계룡산 대원사</p>
    <a
      class="app-footer__youtube"
      href="https://youtube.com/channel/UCAy0RWT52de79PP_Hmafcqg?si=FYS16uffc6k7rJT_"
      target="_blank"
      rel="noopener noreferrer"
    >
      <svg class="app-footer__yt-icon" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
        <defs>
          <mask id="yt-play-cut">
            <rect width="24" height="24" fill="#fff"/>
            <polygon points="10,8.8 15.8,12 10,15.2" fill="#000"/>
          </mask>
        </defs>
        <rect x="2" y="5" width="20" height="14" rx="4" ry="4" fill="currentColor" mask="url(#yt-play-cut)"/>
      </svg>
      <span>Youtube(유튜브)</span>
    </a>
  </footer>

  <!-- 하단 네비게이션 -->
  <nav class="tabbar" id="tabbar" aria-label="주요 메뉴">
    <button type="button" class="tab tab--active" id="tab-home">
      <svg viewBox="0 0 24 24" width="20" height="20"><path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1v-9z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>
      <span>오늘</span>
    </button>
    <button type="button" class="tab" id="tab-library-nav">
      <svg viewBox="0 0 24 24" width="20" height="20"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>
      <span>서재</span>
    </button>
    <button type="button" class="tab" id="tab-sutras">
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">
        <path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H10a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4.5A2.5 2.5 0 0 0 2 19.5z"/>
        <path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H14a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h5.5A2.5 2.5 0 0 1 22 19.5z"/>
      </svg>
      <span>경전</span>
    </button>
    <button type="button" class="tab tab--soon" data-soon="커뮤니티">
      <svg viewBox="0 0 24 24" width="20" height="20"><circle cx="9" cy="8" r="3" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="17" cy="7" r="2.4" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M15.5 12.5c2.6.3 4.5 2.3 4.5 5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>
      <span>커뮤니티</span>
    </button>
  </nav>

  <div class="toast" id="toast" role="status" aria-live="polite"></div>

</div>

<script src="data.js"></script>
<script src="sutras.js"></script>
<script src="app.js"></script>
</body>
</html>
```[cite: 3]

---

### 3. `style.css`

```css
:root {
  /* ---- 색: 먹빛 밤, 놋쇠, 비취 ---- */
  --ink: #12151A;
  --surface: #1C2029;
  --surface-2: #232833;
  --line: rgba(233, 228, 216, 0.10);
  --moonlight: #ECE7DA;
  --moonlight-dim: rgba(236, 231, 218, 0.58);
  --brass: #C9A24B;
  --brass-strong: #E0BA66;
  --jade: #6E9484;
  --jade-dim: rgba(110, 148, 132, 0.85);
  --ember: #BD5B3E;

  --serif: "Noto Serif KR", serif;
  --sans: "Pretendard", -apple-system, "Malgun Gothic", "Apple SD Gothic Neo", sans-serif;

  --radius: 20px;
  --safe-top: env(safe-area-inset-top, 0px);
  --safe-bottom: env(safe-area-inset-bottom, 0px);
}

* { box-sizing: border-box; }

html, body {
  margin: 0;
  padding: 0;
  background: var(--ink);
  color: var(--moonlight);
  font-family: var(--sans);
  -webkit-tap-highlight-color: transparent;
  overscroll-behavior-y: none;
}

body {
  min-height: 100vh;
  background-image:
    radial-gradient(ellipse 700px 420px at 50% -8%, rgba(201,162,75,0.10), transparent 60%),
    radial-gradient(ellipse 500px 500px at 90% 100%, rgba(110,148,132,0.07), transparent 55%);
}

button {
  font-family: inherit;
  border: none;
  background: none;
  color: inherit;
  cursor: pointer;
}

textarea { font-family: inherit; }

.app {
  max-width: 480px;
  margin: 0 auto;
  min-height: 100vh;
  position: relative;
  padding-bottom: calc(72px + var(--safe-bottom));
  display: flex;
  flex-direction: column;
}

.screen {
  padding: calc(20px + var(--safe-top)) 22px 32px;
  animation: fade-up 0.42s ease both;
  flex: 1 0 auto;
}

@keyframes fade-up {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

/* ---------- 헤더 ---------- */
.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 28px;
}

.header--sub { justify-content: flex-start; gap: 12px; }
.header--sub h2 { font-family: var(--serif); font-weight: 600; font-size: 19px; margin: 0; }
.header-spacer { width: 22px; }

.wordmark { display: flex; align-items: center; gap: 12px; }

.wordmark__glyph {
  font-size: 26px;
  color: var(--brass);
  line-height: 1;
  font-weight: 300;
}

.wordmark__text h1 {
  font-family: var(--serif);
  font-size: 21px;
  font-weight: 600;
  margin: 0;
  letter-spacing: 0.01em;
}

.wordmark__text p {
  margin: 2px 0 0;
  font-size: 12.5px;
  color: var(--moonlight-dim);
  letter-spacing: 0.02em;
}

.icon-btn {
  width: 40px; height: 40px;
  display: flex; align-items: center; justify-content: center;
  color: var(--moonlight-dim);
  border-radius: 50%;
  transition: background 0.2s;
}
.icon-btn:active { background: var(--surface); }

/* ---------- 홈 ---------- */
.prompt {
  font-family: var(--serif);
  font-size: 19px;
  font-weight: 500;
  margin: 0 0 18px;
  color: var(--moonlight);
}

.mood-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
  margin-bottom: 28px;
}

.mood-chip {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 15px 14px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 16px;
  font-size: 15px;
  color: var(--moonlight-dim);
  transition: border-color 0.2s, background 0.2s, color 0.2s, transform 0.15s;
  text-align: left;
}

.mood-chip__icon { font-size: 17px; }

.mood-chip:active { transform: scale(0.97); }

.mood-chip.selected {
  background: rgba(110, 148, 132, 0.14);
  border-color: var(--jade);
  color: var(--moonlight);
}

.cta {
  width: 100%;
  padding: 16px;
  border-radius: 999px;
  background: linear-gradient(135deg, var(--brass-strong), var(--brass));
  color: #1A1508;
  font-size: 15.5px;
  font-weight: 600;
  letter-spacing: 0.02em;
  transition: opacity 0.2s, transform 0.15s;
}

.cta:active { transform: scale(0.98); }

.cta:disabled {
  opacity: 0.35;
  background: var(--surface-2);
  color: var(--moonlight-dim);
}

.hint {
  text-align: center;
  font-size: 12.5px;
  color: var(--moonlight-dim);
  margin-top: 12px;
}

/* ---------- 구절 화면 ---------- */
.screen--reveal { padding-top: calc(16px + var(--safe-top)); }

.icon-btn--back { margin-bottom: 8px; }

.enso-wrap {
  display: flex;
  justify-content: center;
  margin: 6px 0 -34px;
  pointer-events: none;
}

.enso {
  width: 168px;
  height: 168px;
  color: var(--brass);
  opacity: 0.9;
}

.enso path {
  stroke-dasharray: 340;
  stroke-dashoffset: 340;
  animation: draw-enso 1.1s cubic-bezier(.65,.05,.36,1) forwards;
}

@keyframes draw-enso {
  to { stroke-dashoffset: 0; }
}

.quote-card {
  position: relative;
  margin-top: 40px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  padding: 40px 24px 26px;
  animation: card-in 0.5s 0.35s cubic-bezier(.2,.7,.3,1) both;
}

@keyframes card-in {
  from { opacity: 0; transform: translateY(14px); }
  to { opacity: 1; transform: translateY(0); }
}

.quote-mood-tag {
  position: absolute;
  top: -13px;
  left: 24px;
  background: var(--jade);
  color: #0E1512;
  font-size: 12px;
  font-weight: 600;
  padding: 5px 12px;
  border-radius: 999px;
}

.quote-text {
  font-family: var(--serif);
  font-size: 19px;
  line-height: 1.72;
  font-weight: 500;
  margin: 4px 0 14px;
  letter-spacing: 0.005em;
  word-break: keep-all;
}

.quote-source {
  font-size: 12px;
  color: var(--moonlight-dim);
  letter-spacing: 0.04em;
  margin: 0;
}

.quote-source::before { content: "— "; }

.quote-meaning {
  margin: 14px 0 0;
  font-size: 13.5px;
  line-height: 1.68;
  color: rgba(236, 231, 218, 0.86);
  word-break: keep-all;
}

.divider {
  height: 1px;
  background: var(--line);
  margin: 22px 0 18px;
}

.reflect-label {
  font-size: 11.5px;
  color: var(--jade-dim);
  letter-spacing: 0.12em;
  font-weight: 600;
  margin: 0 0 8px;
}

.reflect-text {
  font-size: 14.5px;
  line-height: 1.6;
  color: var(--moonlight);
  font-style: italic;
  margin: 0 0 18px;
  word-break: keep-all;
}

.journal-input {
  width: 100%;
  background: var(--surface-2);
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 12px 13px;
  color: var(--moonlight);
  font-size: 13.5px;
  line-height: 1.5;
  resize: none;
  margin-bottom: 16px;
}
.journal-input::placeholder { color: var(--moonlight-dim); }
.journal-input:focus { outline: none; border-color: var(--brass); }

.action-row {
  display: flex;
  gap: 10px;
}

.chip-btn {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: 12px;
  border-radius: 999px;
  background: var(--surface-2);
  border: 1px solid var(--line);
  font-size: 13.5px;
  color: var(--moonlight-dim);
  transition: all 0.2s;
}

.chip-btn:active { transform: scale(0.97); }

.chip-btn.saved {
  color: var(--ember);
  border-color: rgba(189, 91, 62, 0.5);
  background: rgba(189, 91, 62, 0.1);
}
.chip-btn.saved #heart-path { fill: var(--ember); stroke: var(--ember); }

/* ---------- 서재 ---------- */
.library-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.library-item {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 16px;
  padding: 18px 44px 14px 18px;
  position: relative;
}

.library-item__tag {
  font-size: 11px;
  color: var(--jade-dim);
  font-weight: 600;
  letter-spacing: 0.06em;
  margin: 0 0 8px;
}

.library-item__text {
  font-family: var(--serif);
  font-size: 15.5px;
  line-height: 1.6;
  margin: 0 0 8px;
  word-break: keep-all;
}

.library-item__source {
  font-size: 11.5px;
  color: var(--moonlight-dim);
  margin: 0;
}
.library-item__source::before { content: "— "; }

.library-item__meaning {
  margin: 10px 0 0;
  font-size: 12.8px;
  line-height: 1.58;
  color: rgba(236, 231, 218, 0.82);
  word-break: keep-all;
}

.library-item__journal {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px dashed var(--line);
  font-size: 13px;
  color: var(--moonlight-dim);
  font-style: italic;
  line-height: 1.5;
  word-break: keep-all;
}

.library-item__remove {
  position: absolute;
  top: 12px;
  right: 12px;
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--moonlight-dim);
  font-size: 18px;
  border-radius: 50%;
}
.library-item__remove:active { background: var(--surface-2); }

.empty-state {
  text-align: center;
  padding: 60px 20px;
  color: var(--moonlight-dim);
}
.empty-state p { margin: 0 0 6px; font-size: 14.5px; }
.empty-state__sub { font-size: 12.5px; opacity: 0.8; }

/* ---------- 탭바 ---------- */
.tabbar {
  position: fixed;
  bottom: 0; left: 50%;
  transform: translateX(-50%);
  width: 100%;
  max-width: 480px;
  display: flex;
  background: rgba(28, 32, 41, 0.92);
  backdrop-filter: blur(14px);
  border-top: 1px solid var(--line);
  padding: 9px 6px calc(9px + var(--safe-bottom));
  z-index: 20;
}

.tab {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 6px 2px;
  color: var(--moonlight-dim);
  font-size: 10.5px;
  border-radius: 12px;
  position: relative;
}

.tab--active { color: var(--brass-strong); }

.tab--soon { opacity: 0.42; }
.tab--soon::after {
  content: "곧";
  position: absolute;
  top: 0; right: 14px;
  font-size: 8.5px;
  background: var(--jade);
  color: #0E1512;
  padding: 1px 5px;
  border-radius: 999px;
  font-weight: 700;
}

/* ---------- 토스트 ---------- */
.toast {
  position: fixed;
  bottom: calc(90px + var(--safe-bottom));
  left: 50%;
  transform: translateX(-50%) translateY(10px);
  background: var(--surface-2);
  border: 1px solid var(--line);
  color: var(--moonlight);
  padding: 11px 20px;
  border-radius: 999px;
  font-size: 13px;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.25s, transform 0.25s;
  z-index: 30;
  white-space: nowrap;
}

.toast.show {
  opacity: 1;
  transform: translateX(-50%) translateY(0);
}

@media (prefers-reduced-motion: reduce) {
  * { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }
}

/* ---------- 하단 제작자 & 유튜브 ---------- */
.app-footer {
  margin-top: auto;
  padding: 12px 22px 22px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  text-align: center;
  font-family: var(--sans);
  font-size: 12.5px;
  color: var(--moonlight-dim);
  line-height: 1.25;
}

.app-footer__creator {
  margin: 0;
  font-family: var(--sans);
  font-size: 12.5px;
  font-weight: 400;
  color: var(--moonlight-dim);
  letter-spacing: 0;
}

.app-footer__youtube,
.app-footer__youtube:link,
.app-footer__youtube:visited {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  margin: 0;
  padding: 0;
  font-family: var(--sans);
  font-size: 12.5px;
  font-weight: 400;
  line-height: 1;
  color: var(--moonlight-dim);
  text-decoration: none;
  background: none;
  border: none;
  letter-spacing: 0;
  transition: color 0.2s, opacity 0.2s;
}

.app-footer__youtube span {
  display: inline-block;
  line-height: 1;
}

.app-footer__yt-icon {
  display: block;
  width: 15px;
  height: 15px;
  flex-shrink: 0;
  transform: translateY(0.5px);
}

.app-footer__youtube:hover,
.app-footer__youtube:active {
  color: var(--moonlight);
  opacity: 0.9;
}

/* ---------- 경전 ---------- */
.sutra-cats {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  padding-bottom: 4px;
  margin-bottom: 16px;
  scrollbar-width: none;
}
.sutra-cats::-webkit-scrollbar { display: none; }

.sutra-cat-btn {
  flex: 0 0 auto;
  padding: 7px 14px;
  border-radius: 999px;
  font-size: 13px;
  color: var(--moonlight-dim);
  background: var(--surface);
  border: 1px solid var(--line);
  transition: all 0.2s;
}
.sutra-cat-btn.active {
  background: rgba(201, 162, 75, 0.16);
  border-color: var(--brass);
  color: var(--brass-strong);
  font-weight: 600;
}

.sutra-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.sutra-card {
  width: 100%;
  text-align: left;
  padding: 16px 18px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 16px;
  transition: border-color 0.2s, transform 0.15s;
}
.sutra-card:active {
  transform: scale(0.985);
  border-color: var(--brass);
}

.sutra-card__top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 4px;
}
.sutra-card__title {
  font-family: var(--serif);
  font-size: 16.5px;
  font-weight: 600;
  color: var(--moonlight);
  margin: 0;
}
.sutra-card__badge {
  flex-shrink: 0;
  font-size: 10.5px;
  font-weight: 600;
  color: var(--jade-dim);
  background: rgba(110, 148, 132, 0.14);
  padding: 2px 8px;
  border-radius: 999px;
}
.sutra-card__hanja {
  font-family: var(--serif);
  font-size: 12px;
  color: var(--brass);
  margin: 0 0 8px;
  letter-spacing: 0.03em;
}
.sutra-card__summary {
  font-size: 13px;
  line-height: 1.5;
  color: var(--moonlight-dim);
  margin: 0;
  word-break: keep-all;
}

/* 상세 뷰 */
.sutra-detail-head {
  min-width: 0;
}
.sutra-detail-head h2 {
  font-family: var(--serif);
  font-size: 18px;
  font-weight: 600;
  margin: 0;
}
.sutra-detail-hanja {
  font-family: var(--serif);
  font-size: 11.5px;
  color: var(--brass);
  margin: 2px 0 0;
  letter-spacing: 0.03em;
}
.sutra-detail-summary {
  font-size: 13px;
  line-height: 1.55;
  color: var(--moonlight-dim);
  margin: -10px 0 18px;
  word-break: keep-all;
}

.sutra-mode-tabs {
  display: flex;
  gap: 6px;
  padding: 4px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 999px;
  margin-bottom: 18px;
}
.sutra-mode-btn {
  flex: 1;
  padding: 9px 6px;
  border-radius: 999px;
  font-size: 12.5px;
  color: var(--moonlight-dim);
  transition: all 0.2s;
}
.sutra-mode-btn.active {
  background: rgba(201, 162, 75, 0.2);
  color: var(--brass-strong);
  font-weight: 600;
}

.sutra-verses {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.sutra-verse {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 16px;
  padding: 18px 18px 16px;
}
.sutra-verse__label {
  font-size: 11px;
  font-weight: 600;
  color: var(--jade-dim);
  letter-spacing: 0.04em;
  margin: 0 0 12px;
}

/* 음 + 한자 짝 정렬 */
.sutra-pairs {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 14px;
  align-items: flex-start;
}
.sutra-pair {
  display: inline-flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 3px;
}
.sutra-pair__reading {
  font-family: var(--sans);
  font-size: 14px;
  font-weight: 500;
  color: var(--moonlight);
  line-height: 1.35;
}
.sutra-pair__hanja {
  font-family: var(--serif);
  font-size: 13.5px;
  color: var(--brass-strong);
  line-height: 1.35;
  letter-spacing: 0.02em;
}

.sutra-korean {
  font-family: var(--serif);
  font-size: 15.5px;
  line-height: 1.78;
  color: var(--moonlight);
  margin: 0;
  word-break: keep-all;
}
.sutra-pairs + .sutra-korean {
  margin-top: 14px;
  padding-top: 13px;
  border-top: 1px dashed var(--line);
  font-size: 14.2px;
  color: rgba(236, 231, 218, 0.88);
}

.sutra-archive-wrap {
  margin: 22px 0 4px;
  text-align: center;
}
.sutra-archive-link,
.sutra-archive-link:link,
.sutra-archive-link:visited {
  font-size: 11.5px;
  color: var(--moonlight-dim);
  text-decoration: none;
  border-bottom: 1px solid rgba(236, 231, 218, 0.25);
  padding-bottom: 1px;
}
.sutra-archive-link:hover,
.sutra-archive-link:active {
  color: var(--brass-strong);
  border-bottom-color: var(--brass-strong);
}
```[cite: 6]
