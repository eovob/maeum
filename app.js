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
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
    catch { return []; }
  }
  function saveLibrary(list) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  }
  function loadRecent() {
    try { return JSON.parse(localStorage.getItem(RECENT_KEY)) || []; }
    catch { return []; }
  }
  function saveRecent(list) {
    localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(-12)));
  }
  function quoteKey(q) { return q.mood + "::" + q.text.slice(0, 16); }
  function moodLabel(id) {
    const m = MOODS.find(m => m.id === id);
    return m ? m.label : id;
  }
  function escapeHtml(s) {
    const d = document.createElement("div");
    d.textContent = s == null ? "" : String(s);
    return d.innerHTML;
  }
  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => els.toast.classList.remove("show"), 1800);
  }

  // ---------- 기분 그리드 렌더 ----------
  function renderMoodGrid() {
    els.moodGrid.innerHTML = "";
    MOODS.forEach(m => {
      const btn = document.createElement("button");
      btn.className = "mood-chip";
      btn.setAttribute("role", "listitem");
      btn.dataset.mood = m.id;
      btn.innerHTML = `<span class="mood-chip__icon">${m.icon}</span><span>${m.label}</span>`;
      btn.addEventListener("click", () => selectMood(m.id));
      els.moodGrid.appendChild(btn);
    });
  }

  function selectMood(id) {
    selectedMood = id;
    [...els.moodGrid.children].forEach(c => {
      c.classList.toggle("selected", c.dataset.mood === id);
    });
    els.btnDraw.disabled = false;
  }

  // ---------- 추천 엔진 ----------
  function pickQuote(moodId) {
    const pool = QUOTES.filter(q => q.mood === moodId);
    if (pool.length === 0) return null;
    const recent = loadRecent();
    let candidates = pool.filter(q => !recent.includes(quoteKey(q)));
    if (candidates.length === 0) {
      candidates = pool.filter(q => quoteKey(q) !== currentQuoteKey);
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
    els.quoteMeaning.textContent = q.meaning || "";
    els.quoteMeaning.hidden = !q.meaning;
    els.reflectText.textContent = q.reflect;
    els.journalInput.value = "";

    const lib = loadLibrary();
    const saved = lib.some(item => item.key === currentQuoteKey);
    setSavedState(saved, lib.find(item => item.key === currentQuoteKey));

    const oldSvg = els.ensoSvg;
    const newSvg = oldSvg.cloneNode(true);
    oldSvg.parentNode.replaceChild(newSvg, oldSvg);
    els.ensoSvg = newSvg;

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
    lib.forEach(item => {
      const div = document.createElement("div");
      div.className = "library-item";
      div.innerHTML = `
        <p class="library-item__tag">${escapeHtml(moodLabel(item.mood))}</p>
        <p class="library-item__text">“${escapeHtml(item.text)}”</p>
        <p class="library-item__source">${escapeHtml(item.source)}</p>
        ${item.meaning ? `<p class="library-item__meaning">${escapeHtml(item.meaning)}</p>` : ""}
        ${item.journal ? `<p class="library-item__journal">${escapeHtml(item.journal)}</p>` : ""}
        <button class="library-item__remove" aria-label="삭제">×</button>
      `;
      div.querySelector(".library-item__remove").addEventListener("click", () => {
        removeFromLibrary(item.key);
      });
      els.libraryList.appendChild(div);
    });
  }
  function removeFromLibrary(key) {
    const lib = loadLibrary().filter(i => i.key !== key);
    saveLibrary(lib);
    renderLibrary();
    if (currentQuoteKey === key) setSavedState(false);
  }

  // ---------- 경전 렌더 ----------
  function renderSutraCats() {
    if (typeof SUTRA_CATEGORIES === "undefined") return;
    els.sutraCats.innerHTML = "";
    SUTRA_CATEGORIES.forEach(cat => {
      const btn = document.createElement("button");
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
    if (typeof SUTRAS === "undefined") return;
    const filtered = selectedSutraCat === "전체"
      ? SUTRAS
      : SUTRAS.filter(s => s.category === selectedSutraCat);
    els.sutraList.innerHTML = "";
    filtered.forEach(s => {
      const btn = document.createElement("button");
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
    document.querySelectorAll(".sutra-mode-btn").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.mode === currentSutraMode);
    });
  }

  function renderSutraVerses() {
    if (!currentSutra) return;
    els.sutraVerses.innerHTML = "";
    currentSutra.verses.forEach(v => {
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
    if (!q) { showToast("아직 준비된 구절이 없어요"); return; }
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

  document.querySelectorAll(".sutra-mode-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      currentSutraMode = btn.dataset.mode;
      updateSutraModeTabs();
      renderSutraVerses();
    });
  });

  els.btnAgain.addEventListener("click", () => {
    const q = pickQuote(selectedMood);
    if (!q) return;
    showQuote(q);
  });

  els.btnSave.addEventListener("click", () => {
    const lib = loadLibrary();
    const idx = lib.findIndex(i => i.key === currentQuoteKey);
    if (idx >= 0) {
      lib.splice(idx, 1);
      saveLibrary(lib);
      setSavedState(false);
      showToast("서재에서 지웠어요");
    } else {
      lib.push({
        key: currentQuoteKey,
        mood: currentQuote.mood,
        text: currentQuote.text,
        source: currentQuote.source,
        meaning: currentQuote.meaning || "",
        reflect: currentQuote.reflect,
        journal: els.journalInput.value.trim(),
        savedAt: Date.now(),
      });
      saveLibrary(lib);
      setSavedState(true, lib[lib.length - 1]);
      showToast("서재에 저장했어요");
    }
  });

  els.journalInput.addEventListener("blur", () => {
    if (!currentQuoteKey) return;
    const lib = loadLibrary();
    const idx = lib.findIndex(i => i.key === currentQuoteKey);
    if (idx >= 0) {
      lib[idx].journal = els.journalInput.value.trim();
      saveLibrary(lib);
      renderLibrary();
    }
  });

  document.querySelectorAll(".tab--soon").forEach(btn => {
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
