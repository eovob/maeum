(() => {
  "use strict";

  const STORAGE_KEY = "maeumgyeol_library_v1";
  const RECENT_KEY = "maeumgyeol_recent_v2";
  const COMMUNITY_KEY = "maeumgyeol_community_v1";
  const COMMUNITY_LIKES_KEY = "maeumgyeol_community_likes_v1";
  const COMMUNITY_COOLDOWN_KEY = "maeumgyeol_community_last_post_v1";
  const COMMUNITY_COOLDOWN_MS = 60 * 1000;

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
    community: document.getElementById("screen-community"),
    tabCommunity: document.getElementById("tab-community"),
  };

  const SEED_POSTS = [
    {
      id: "seed-1",
      mood: "peaceful",
      quoteText: "날마다 좋은 날이로다.",
      source: "『벽암록』 제6칙",
      note: "거창한 일 없어도 차 한 잔 마시는 시간이 제일 고요하네요.",
      author: "산길객",
      likes: 7,
      createdAt: Date.now() - 3600 * 1000 * 5,
      isSeed: true,
    },
    {
      id: "seed-2",
      mood: "anxious",
      quoteText: "바람이 움직이는 것도 아니요 깃발이 움직이는 것도 아니며, 그대들의 마음이 움직이는 것이니라.",
      source: "『육조단경』",
      note: "내일 걱정 대신 오늘 호흡 세 번만 세어 보려 합니다.",
      author: "연잎소리",
      likes: 12,
      createdAt: Date.now() - 3600 * 1000 * 2,
      isSeed: true,
    },
  ];

  let selectedMood = null;
  let currentQuote = null;
  let currentQuoteKey = null;

  let selectedSutraCat = "전체";
  let currentSutra = null;
  let currentSutraMode = "original";

  let selectedCommunityMood = "all";
  let communityCache = null;

  function loadLibrary() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  function saveLibrary(list) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); } catch {}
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
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(-12))); } catch {}
  }
  function quoteKey(q) { return q.mood + "::" + q.text.slice(0, 16); }
  function moodLabel(id) {
    const m = typeof MOODS !== "undefined" && Array.isArray(MOODS)
      ? MOODS.find((item) => item.id === id)
      : null;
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

  function loadCommunityPosts() {
    try {
      const saved = JSON.parse(localStorage.getItem(COMMUNITY_KEY));
      if (Array.isArray(saved) && saved.length > 0) return saved;
    } catch {}
    return SEED_POSTS.slice();
  }
  function saveCommunityPosts(posts) {
    try { localStorage.setItem(COMMUNITY_KEY, JSON.stringify(posts)); } catch {}
  }
  function loadLikedIds() {
    try {
      const ids = JSON.parse(localStorage.getItem(COMMUNITY_LIKES_KEY));
      return Array.isArray(ids) ? ids : [];
    } catch {
      return [];
    }
  }
  function saveLikedIds(ids) {
    try { localStorage.setItem(COMMUNITY_LIKES_KEY, JSON.stringify(ids)); } catch {}
  }
  function formatRelativeTime(ts) {
    const diffMin = Math.max(1, Math.floor((Date.now() - ts) / 60000));
    if (diffMin < 60) return `${diffMin}분 전`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}시간 전`;
    return `${Math.floor(diffHr / 24)}일 전`;
  }

  function mergePostsWithFallback(remotePosts) {
    const localPosts = loadCommunityPosts().filter((p) => !p.isSeed);
    if (!Array.isArray(remotePosts) || remotePosts.length === 0) {
      return loadCommunityPosts();
    }
    const remoteIds = new Set(remotePosts.map((p) => p.id));
    const extras = localPosts.filter((p) => !remoteIds.has(p.id));
    return [...remotePosts, ...extras];
  }

  async function refreshCommunityPosts() {
    if (window.MaeumgyeolFirebase && typeof window.MaeumgyeolFirebase.fetchPosts === "function") {
      try {
        const remote = await window.MaeumgyeolFirebase.fetchPosts(30);
        communityCache = mergePostsWithFallback(remote);
        saveCommunityPosts(communityCache);
        return communityCache;
      } catch {
        // 오프라인·규칙 대기 시 로컬 캐시/시드로 폴백
      }
    }
    communityCache = loadCommunityPosts();
    return communityCache;
  }

  function renderMoodGrid() {
    if (!els.moodGrid || typeof MOODS === "undefined" || !Array.isArray(MOODS)) return;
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

  function pickQuote(moodId) {
    if (typeof QUOTES === "undefined" || !Array.isArray(QUOTES)) return null;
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
    if (els.quoteMoodTag) els.quoteMoodTag.textContent = moodLabel(q.mood);
    if (els.quoteText) els.quoteText.textContent = `“${q.text}”`;
    if (els.quoteSource) els.quoteSource.textContent = q.source;
    if (els.quoteMeaning) {
      els.quoteMeaning.textContent = q.meaning || "";
      els.quoteMeaning.hidden = !q.meaning;
    }
    if (els.reflectText) els.reflectText.textContent = q.reflect;
    if (els.journalInput) els.journalInput.value = "";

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
    if (els.btnSave) els.btnSave.classList.toggle("saved", saved);
    if (els.saveLabel) els.saveLabel.textContent = saved ? "서재에 저장됨" : "서재에 저장";
    if (saved && item && item.journal && els.journalInput) {
      els.journalInput.value = item.journal;
    }
  }

  function hideAllScreens() {
    if (els.home) els.home.hidden = true;
    if (els.reveal) els.reveal.hidden = true;
    if (els.library) els.library.hidden = true;
    if (els.sutras) els.sutras.hidden = true;
    if (els.community) els.community.hidden = true;
  }
  function goHome() {
    hideAllScreens();
    if (els.home) els.home.hidden = false;
    if (els.tabbar) els.tabbar.hidden = false;
    setActiveTab("home");
    window.scrollTo({ top: 0 });
  }
  function goReveal() {
    hideAllScreens();
    if (els.reveal) els.reveal.hidden = false;
    window.scrollTo({ top: 0 });
  }
  function goLibrary() {
    hideAllScreens();
    if (els.library) els.library.hidden = false;
    if (els.tabbar) els.tabbar.hidden = false;
    setActiveTab("library");
    renderLibrary();
    window.scrollTo({ top: 0 });
  }
  function goSutras() {
    hideAllScreens();
    if (els.sutras) els.sutras.hidden = false;
    if (els.sutrasListView) els.sutrasListView.hidden = false;
    if (els.sutrasDetailView) els.sutrasDetailView.hidden = true;
    if (els.tabbar) els.tabbar.hidden = false;
    setActiveTab("sutras");
    renderSutraCats();
    renderSutraList();
    window.scrollTo({ top: 0 });
  }
  async function goCommunity() {
    hideAllScreens();
    if (els.community) els.community.hidden = false;
    if (els.tabbar) els.tabbar.hidden = false;
    setActiveTab("community");
    renderCommunityFilters();
    renderCommunityList();
    window.scrollTo({ top: 0 });
    await refreshCommunityPosts();
    renderCommunityList();
  }
  function setActiveTab(name) {
    if (els.tabHome) els.tabHome.classList.toggle("tab--active", name === "home");
    if (els.tabLibraryNav) els.tabLibraryNav.classList.toggle("tab--active", name === "library");
    if (els.tabSutras) els.tabSutras.classList.toggle("tab--active", name === "sutras");
    if (els.tabCommunity) els.tabCommunity.classList.toggle("tab--active", name === "community");
  }

  function renderLibrary() {
    if (!els.libraryList || !els.libraryEmpty) return;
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
    const filtered = selectedSutraCat === "전체"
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
    if (els.sutraDetailTitle) els.sutraDetailTitle.textContent = sutra.title;
    if (els.sutraDetailHanja) els.sutraDetailHanja.textContent = sutra.hanja;
    if (els.sutraDetailSummary) els.sutraDetailSummary.textContent = sutra.summary;
    if (els.sutrasListView) els.sutrasListView.hidden = true;
    if (els.sutrasDetailView) els.sutrasDetailView.hidden = false;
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
      if (v.label) html += `<p class="sutra-verse__label">${escapeHtml(v.label)}</p>`;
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

  function renderCommunityFilters() {
    const wrap = document.getElementById("community-filters");
    if (!wrap || typeof MOODS === "undefined") return;
    const filters = [{ id: "all", label: "전체" }, ...MOODS];
    wrap.innerHTML = "";
    filters.forEach((f) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sutra-cat-btn" + (selectedCommunityMood === f.id ? " active" : "");
      btn.textContent = f.label;
      btn.addEventListener("click", () => {
        selectedCommunityMood = f.id;
        renderCommunityFilters();
        renderCommunityList();
      });
      wrap.appendChild(btn);
    });
  }

  function renderCommunityList() {
    const listEl = document.getElementById("community-list");
    if (!listEl) return;
    const likedIds = loadLikedIds();
    const sourcePosts = Array.isArray(communityCache) ? communityCache : loadCommunityPosts();
    const posts = sourcePosts.filter(
      (p) => selectedCommunityMood === "all" || p.mood === selectedCommunityMood
    );

    listEl.innerHTML = "";
    if (posts.length === 0) {
      listEl.innerHTML = `<div class="empty-state"><p>이 감정의 나눔이 아직 없어요.</p></div>`;
      return;
    }

    posts.forEach((p) => {
      const isLiked = likedIds.includes(p.id);
      const article = document.createElement("article");
      article.className = "community-card";
      article.innerHTML = `
        <div class="community-card__meta">
          <span class="library-item__tag">${escapeHtml(moodLabel(p.mood))}</span>
          <span class="community-card__time">${escapeHtml(p.author || "도반")} · ${formatRelativeTime(p.createdAt)}</span>
        </div>
        ${p.quoteText ? `<p class="community-card__quote">“${escapeHtml(p.quoteText)}” <small>${escapeHtml(p.source || "")}</small></p>` : ""}
        <p class="community-card__note">${escapeHtml(p.note)}</p>
        <div class="community-card__actions">
          <button type="button" class="chip-btn community-like ${isLiked ? "is-liked" : ""}" data-id="${escapeHtml(p.id)}" aria-pressed="${isLiked}">
            <svg class="community-like__icon" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
              <path d="M12 3.5c.8 0 1.5.6 1.8 1.5l1.6 5.2 2.9 3.6c1.2 1.5 1.1 3.7-.2 5.1L16.5 21H7.5l-1.6-1.1c-1.3-1.4-1.4-3.6-.2-5.1l2.9-3.6 1.6-5.2c.3-.9 1-1.5 1.8-1.5z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
              <path d="M12 3.8V19.5" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/>
              <path d="M9.6 12.2L12 14.4l2.4-2.2" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            <span>합장·공감 ${Number(p.likes || 0)}</span>
          </button>
          ${!p.isSeed ? `<button type="button" class="community-delete" data-del="${escapeHtml(p.id)}">삭제</button>` : ""}
        </div>
      `;

      article.querySelector(".community-like").addEventListener("click", () => {
        const all = Array.isArray(communityCache) ? communityCache.slice() : loadCommunityPosts();
        const target = all.find((item) => item.id === p.id);
        if (!target) return;
        const nextLiked = loadLikedIds();
        const idx = nextLiked.indexOf(p.id);
        if (idx >= 0) {
          nextLiked.splice(idx, 1);
          target.likes = Math.max(0, Number(target.likes || 0) - 1);
        } else {
          nextLiked.push(p.id);
          target.likes = Number(target.likes || 0) + 1;
        }
        saveLikedIds(nextLiked);
        communityCache = all;
        saveCommunityPosts(all);
        renderCommunityList();
      });

      const delBtn = article.querySelector(".community-delete");
      if (delBtn) {
        delBtn.addEventListener("click", () => {
          const base = Array.isArray(communityCache) ? communityCache : loadCommunityPosts();
          const next = base.filter((item) => item.id !== p.id);
          communityCache = next;
          saveCommunityPosts(next);
          renderCommunityList();
          showToast("나눔 글을 지웠어요");
        });
      }

      listEl.appendChild(article);
    });
  }

  async function shareQuoteText(q) {
    if (!q) {
      showToast("먼저 구절을 하나 뽑아보세요");
      return;
    }
    const text = `“${q.text}” — ${q.source}\n#마음결 #계룡산대원사`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "마음결", text });
        return;
      } catch {}
    }
    try {
      await navigator.clipboard.writeText(text);
      showToast("구절을 복사했어요");
    } catch {
      showToast("복사를 지원하지 않는 환경이에요");
    }
  }

  function bindCommunityEvents() {
    const btnBack = document.getElementById("btn-community-back");
    const input = document.getElementById("community-input");
    const countEl = document.getElementById("community-count");
    const btnFill = document.getElementById("btn-fill-current-quote");
    const btnShare = document.getElementById("btn-share-current-quote");
    const btnPost = document.getElementById("btn-community-post");

    if (els.tabCommunity) els.tabCommunity.addEventListener("click", goCommunity);
    if (btnBack) btnBack.addEventListener("click", goHome);

    if (input && countEl) {
      input.addEventListener("input", () => {
        countEl.textContent = `${input.value.length} / 140`;
      });
    }

    if (btnFill) {
      btnFill.addEventListener("click", () => {
        if (!currentQuote) {
          showToast("오늘 화면에서 구절을 먼저 받아보세요");
          return;
        }
        if (input && !input.value.trim()) {
          input.value = `“${currentQuote.text.slice(0, 48)}” 마음에 남네요.`;
          if (countEl) countEl.textContent = `${input.value.length} / 140`;
        }
        showToast("현재 구절 기준으로 나눔을 준비했어요");
      });
    }

    if (btnShare) {
      btnShare.addEventListener("click", () => shareQuoteText(currentQuote));
    }

    if (btnPost && input) {
      btnPost.addEventListener("click", async () => {
        const note = input.value.trim();
        if (!note) {
          showToast("짧은 감상을 한 줄 적어주세요");
          return;
        }
        const lastTs = Number(localStorage.getItem(COMMUNITY_COOLDOWN_KEY) || 0);
        const remainSec = Math.ceil((COMMUNITY_COOLDOWN_MS - (Date.now() - lastTs)) / 1000);
        if (remainSec > 0) {
          showToast(`${remainSec}초 뒤에 다시 올릴 수 있어요`);
          return;
        }

        btnPost.disabled = true;
        const draft = {
          id: "post-" + Date.now(),
          mood: (currentQuote && currentQuote.mood) || selectedMood || "peaceful",
          quoteText: currentQuote ? currentQuote.text : "",
          source: currentQuote ? currentQuote.source : "",
          note,
          author: "나의 나눔",
          likes: 0,
          createdAt: Date.now(),
          isSeed: false,
        };

        let savedEntry = draft;
        if (window.MaeumgyeolFirebase && typeof window.MaeumgyeolFirebase.createPost === "function") {
          try {
            savedEntry = await window.MaeumgyeolFirebase.createPost(draft);
          } catch {
            showToast("연결이 불안정해 내 기기에 먼저 저장했어요");
          }
        }

        try { localStorage.setItem(COMMUNITY_COOLDOWN_KEY, String(Date.now())); } catch {}

        const base = Array.isArray(communityCache) ? communityCache.slice() : loadCommunityPosts();
        base.unshift(savedEntry);
        communityCache = base;
        saveCommunityPosts(base);

        input.value = "";
        if (countEl) countEl.textContent = "0 / 140";
        selectedCommunityMood = "all";
        renderCommunityFilters();
        renderCommunityList();
        btnPost.disabled = false;
        showToast("한 줄 나눔을 올렸어요");
      });
    }
  }

  if (els.btnDraw) {
    els.btnDraw.addEventListener("click", () => {
      if (!selectedMood) return;
      const q = pickQuote(selectedMood);
      if (!q) { showToast("아직 준비된 구절이 없어요"); return; }
      showQuote(q);
      goReveal();
    });
  }

  if (els.btnBack) els.btnBack.addEventListener("click", goHome);
  if (els.btnLibraryBack) els.btnLibraryBack.addEventListener("click", goHome);
  if (els.btnLibrary) els.btnLibrary.addEventListener("click", goLibrary);
  if (els.tabHome) els.tabHome.addEventListener("click", goHome);
  if (els.tabLibraryNav) els.tabLibraryNav.addEventListener("click", goLibrary);
  if (els.tabSutras) els.tabSutras.addEventListener("click", goSutras);
  if (els.btnSutrasBack) els.btnSutrasBack.addEventListener("click", goHome);
  if (els.btnSutraDetailBack) {
    els.btnSutraDetailBack.addEventListener("click", () => {
      if (els.sutrasDetailView) els.sutrasDetailView.hidden = true;
      if (els.sutrasListView) els.sutrasListView.hidden = false;
      window.scrollTo({ top: 0 });
    });
  }

  document.querySelectorAll(".sutra-mode-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      currentSutraMode = btn.dataset.mode;
      updateSutraModeTabs();
      renderSutraVerses();
    });
  });

  if (els.btnAgain) {
    els.btnAgain.addEventListener("click", () => {
      const mood = selectedMood || (currentQuote && currentQuote.mood);
      if (!mood) return;
      const q = pickQuote(mood);
      if (!q) return;
      showQuote(q);
    });
  }

  if (els.btnSave) {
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
          journal: els.journalInput ? els.journalInput.value.trim() : "",
          savedAt: Date.now(),
        };
        lib.push(entry);
        saveLibrary(lib);
        setSavedState(true, entry);
        showToast("서재에 저장했어요");
      }
    });
  }

  if (els.journalInput) {
    els.journalInput.addEventListener("blur", () => {
      if (!currentQuoteKey) return;
      const lib = loadLibrary();
      const idx = lib.findIndex((i) => i.key === currentQuoteKey);
      if (idx >= 0) {
        lib[idx].journal = els.journalInput.value.trim();
        saveLibrary(lib);
        if (els.library && !els.library.hidden) renderLibrary();
      }
    });
  }

  document.querySelectorAll(".tab--soon").forEach((btn) => {
    btn.addEventListener("click", () => {
      showToast(`${btn.dataset.soon}은(는) 곧 만나볼 수 있어요`);
    });
  });

  renderMoodGrid();
  bindCommunityEvents();

  const isKakaoInApp = /KAKAOTALK/i.test(navigator.userAgent || "");
  if ("serviceWorker" in navigator && !isKakaoInApp) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    });
  }
})();
