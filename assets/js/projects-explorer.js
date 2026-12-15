/**
 * PHYSICS SIMULATIONS FOLDER EXPLORER — /projects/
 * Loads /assets/data/simulations.json and renders an interactive,
 * mobile-responsive chapter folder & subfolder explorer with live search.
 */
(function () {
  'use strict';

  const rootEl = document.getElementById('physics-explorer-root');
  if (!rootEl) return;

  const dataUrl = rootEl.getAttribute('data-source') || '/assets/data/simulations.json';
  const searchInput = document.getElementById('explorer-search-input');
  const searchClearBtn = document.getElementById('explorer-search-clear');
  const viewButtons = document.querySelectorAll('.explorer-seg-btn[data-view]');

  const state = {
    data: null,
    viewMode: 'folders', // 'folders' | 'expanded'
    activeChapterId: null,
    activeSubfolderId: 'all',
    query: ''
  };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function countChapterSims(ch) {
    return ch.subfolders.reduce((sum, s) => sum + s.items.length, 0);
  }

  function parseHash() {
    const hash = window.location.hash.replace(/^#/, '');
    if (!hash) {
      state.activeChapterId = null;
      state.activeSubfolderId = 'all';
      return;
    }
    const params = new URLSearchParams(hash);
    const chId = params.get('chapter');
    const subId = params.get('sub') || 'all';
    if (chId && state.data && state.data.chapters.some(c => c.id === chId)) {
      state.activeChapterId = chId;
      state.activeSubfolderId = subId;
      state.viewMode = 'folders';
    } else {
      state.activeChapterId = null;
      state.activeSubfolderId = 'all';
    }
  }

  function updateHash(chapterId, subId) {
    if (!chapterId) {
      if (window.location.hash) {
        history.pushState(null, '', window.location.pathname + window.location.search);
      }
      return;
    }
    const params = new URLSearchParams();
    params.set('chapter', chapterId);
    if (subId && subId !== 'all') params.set('sub', subId);
    history.pushState(null, '', '#' + params.toString());
  }

  function syncViewButtons() {
    viewButtons.forEach(btn => {
      const active = btn.getAttribute('data-view') === state.viewMode;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function renderSimCard(item) {
    const topicsHtml = (item.topics || []).map(t =>
      `<span class="sim-topic-chip">#${escapeHtml(t)}</span>`
    ).join('');

    const liveDot = item.liveUrl
      ? `<span class="sim-live-dot">Live</span>`
      : '';

    const actionsHtml = item.liveUrl
      ? `
        <a href="${escapeHtml(item.liveUrl)}" class="sim-btn-live" target="_blank" rel="noopener noreferrer">
          <i class="fas fa-play"></i> Launch Sim
        </a>
        ${item.repoUrl
          ? `<a href="${escapeHtml(item.repoUrl)}" class="sim-btn-code" target="_blank" rel="noopener noreferrer" aria-label="View source code for ${escapeHtml(item.title)}">
              <i class="fab fa-github"></i> Code
            </a>`
          : `<span class="sim-private-badge" title="Private repository"><i class="fas fa-lock"></i> Private</span>`
        }
      `
      : (item.repoUrl
          ? `<a href="${escapeHtml(item.repoUrl)}" class="sim-btn-code full" target="_blank" rel="noopener noreferrer">
              <i class="fab fa-github"></i> View Repository
            </a>`
          : `<span class="sim-private-badge"><i class="fas fa-lock"></i> Private</span>`
        );

    return `
      <article class="sim-card">
        <div class="sim-card-meta">
          <span class="sim-lang-pill">${escapeHtml(item.language || 'TypeScript')}</span>
          ${liveDot}
        </div>
        <h4 class="sim-card-title">${escapeHtml(item.title)}</h4>
        <p class="sim-card-desc">${escapeHtml(item.description)}</p>
        ${topicsHtml ? `<div class="sim-topics">${topicsHtml}</div>` : ''}
        <div class="sim-card-actions">${actionsHtml}</div>
      </article>
    `;
  }

  function renderSubfolderPanel(sub, accent) {
    const countLabel = sub.items.length === 1 ? '1 simulation' : `${sub.items.length} simulations`;
    return `
      <section class="subfolder-panel" style="--folder-accent: ${escapeHtml(accent)};">
        <div class="subfolder-header">
          <div class="subfolder-title-group">
            <span class="subfolder-folder-icon" aria-hidden="true">
              <i class="fas ${escapeHtml(sub.icon || 'fa-folder-open')}"></i>
            </span>
            <h3 class="subfolder-title">${escapeHtml(sub.title)}</h3>
          </div>
          <span class="subfolder-badge">${countLabel}</span>
        </div>
        <div class="sim-cards-grid">
          ${sub.items.map(renderSimCard).join('')}
        </div>
      </section>
    `;
  }

  function renderRootFolders() {
    const chapters = state.data.chapters;
    const cardsHtml = chapters.map(ch => {
      const total = countChapterSims(ch);
      const subPreview = ch.subfolders.map(sub => `
        <div class="subfolder-preview-row">
          <span class="subfolder-preview-name">
            <i class="fas fa-folder"></i>
            <span>${escapeHtml(sub.title)}</span>
          </span>
          <span class="subfolder-preview-count">${sub.items.length}</span>
        </div>
      `).join('');

      return `
        <button type="button" class="chapter-folder-card" data-open-chapter="${escapeHtml(ch.id)}" style="--folder-accent: ${escapeHtml(ch.accent)};">
          <div class="folder-card-top">
            <div class="folder-icon-box" aria-hidden="true">
              <i class="fas ${escapeHtml(ch.icon)}"></i>
            </div>
            <div class="folder-meta-badges">
              <span class="folder-chapter-num">CH ${escapeHtml(ch.number)}</span>
              <span class="folder-count-badge">${total} sims</span>
            </div>
          </div>
          <h3 class="folder-card-title">${escapeHtml(ch.title)}</h3>
          <p class="folder-card-summary">${escapeHtml(ch.summary)}</p>
          <div class="folder-subfolders-preview">
            ${subPreview}
          </div>
          <div class="folder-card-footer">
            <span>Open Chapter Folder</span>
            <i class="fas fa-arrow-right"></i>
          </div>
        </button>
      `;
    }).join('');

    rootEl.innerHTML = `
      <div class="folder-section-header">
        <h2 class="folder-section-title">
          <i class="fas fa-folder-tree"></i> Physics Chapter Folders
        </h2>
        <span class="folder-section-hint">Select any chapter folder to browse its subfolders &amp; live simulations</span>
      </div>
      <div class="chapters-folder-grid">
        ${cardsHtml}
      </div>
    `;
  }

  function renderChapterDetail(chapter) {
    const total = countChapterSims(chapter);

    const quickStripHtml = state.data.chapters.map(c => `
      <button type="button"
        class="chapter-pill-btn ${c.id === chapter.id ? 'active' : ''}"
        data-open-chapter="${escapeHtml(c.id)}"
        style="--pill-accent: ${escapeHtml(c.accent)};">
        <span class="chapter-pill-num">${escapeHtml(c.number)}</span>
        <span>${escapeHtml(c.shortTitle)}</span>
      </button>
    `).join('');

    const subTabsHtml = `
      <button type="button" class="subfolder-tab-btn ${state.activeSubfolderId === 'all' ? 'active' : ''}" data-select-sub="all">
        <i class="fas fa-folder-open"></i> All Subfolders
        <span class="subfolder-tab-count">${total}</span>
      </button>
      ${chapter.subfolders.map(sub => `
        <button type="button" class="subfolder-tab-btn ${state.activeSubfolderId === sub.id ? 'active' : ''}" data-select-sub="${escapeHtml(sub.id)}">
          <i class="fas fa-folder"></i> ${escapeHtml(sub.title)}
          <span class="subfolder-tab-count">${sub.items.length}</span>
        </button>
      `).join('')}
    `;

    const visibleSubs = state.activeSubfolderId === 'all'
      ? chapter.subfolders
      : chapter.subfolders.filter(s => s.id === state.activeSubfolderId);

    rootEl.innerHTML = `
      <div class="folder-nav-bar">
        <button type="button" class="folder-back-btn" data-back-root="true">
          <i class="fas fa-arrow-left"></i> All Chapters
        </button>
        <nav class="folder-breadcrumb" aria-label="Folder Breadcrumb">
          <button type="button" data-back-root="true">Physics Chapters</button>
          <span aria-hidden="true">/</span>
          <span class="crumb-current">Ch. ${escapeHtml(chapter.number)} &mdash; ${escapeHtml(chapter.title)}</span>
        </nav>
      </div>

      <div class="chapter-quick-strip" role="navigation" aria-label="Jump to Physics Chapter">
        ${quickStripHtml}
      </div>

      <div class="active-chapter-banner" style="--folder-accent: ${escapeHtml(chapter.accent)};">
        <div class="active-chapter-head">
          <div class="folder-icon-box" aria-hidden="true">
            <i class="fas ${escapeHtml(chapter.icon)}"></i>
          </div>
          <div>
            <span class="folder-chapter-num" style="display:inline-block;margin-bottom:0.4rem;">CHAPTER ${escapeHtml(chapter.number)}</span>
            <h2 class="active-chapter-title">${escapeHtml(chapter.title)}</h2>
            <p class="active-chapter-desc">${escapeHtml(chapter.summary)}</p>
          </div>
        </div>
        <span class="folder-count-badge">${chapter.subfolders.length} subfolders &middot; ${total} simulations</span>
      </div>

      <div class="subfolder-tabs" role="tablist" aria-label="Subfolders">
        ${subTabsHtml}
      </div>

      <div class="subfolders-container">
        ${visibleSubs.map(sub => renderSubfolderPanel(sub, chapter.accent)).join('')}
      </div>
    `;
  }

  function renderExpandedAll() {
    const accordionsHtml = state.data.chapters.map((ch, idx) => {
      const total = countChapterSims(ch);
      const isOpen = idx === 0 ? ' open' : '';
      return `
        <details class="chapter-accordion"${isOpen} style="--folder-accent: ${escapeHtml(ch.accent)};">
          <summary class="chapter-accordion-summary">
            <div class="accordion-left">
              <div class="folder-icon-box" aria-hidden="true">
                <i class="fas ${escapeHtml(ch.icon)}"></i>
              </div>
              <div>
                <div class="folder-meta-badges" style="justify-content:flex-start;margin-bottom:0.25rem;">
                  <span class="folder-chapter-num">CH ${escapeHtml(ch.number)}</span>
                  <span class="folder-count-badge">${ch.subfolders.length} subfolders &middot; ${total} sims</span>
                </div>
                <h3 class="folder-card-title" style="margin:0;">${escapeHtml(ch.title)}</h3>
              </div>
            </div>
            <i class="fas fa-chevron-down accordion-chevron" aria-hidden="true"></i>
          </summary>
          <div class="chapter-accordion-body">
            ${ch.subfolders.map(sub => renderSubfolderPanel(sub, ch.accent)).join('')}
          </div>
        </details>
      `;
    }).join('');

    rootEl.innerHTML = `
      <div class="folder-section-header">
        <h2 class="folder-section-title">
          <i class="fas fa-layer-group"></i> All Physics Chapters &amp; Subfolders
        </h2>
        <span class="folder-section-hint">Click any chapter header to expand or collapse</span>
      </div>
      ${accordionsHtml}
    `;
  }

  function renderSearchResults(query) {
    const q = query.trim().toLowerCase();
    const matchedChapters = [];
    let matchCount = 0;

    state.data.chapters.forEach(ch => {
      const matchedSubs = [];
      ch.subfolders.forEach(sub => {
        const items = sub.items.filter(item => {
          const hay = [
            item.title,
            item.description,
            item.repo,
            item.language,
            ch.title,
            sub.title,
            ...(item.topics || [])
          ].join(' ').toLowerCase();
          return hay.includes(q);
        });
        if (items.length > 0) {
          matchCount += items.length;
          matchedSubs.push({ ...sub, items });
        }
      });
      if (matchedSubs.length > 0) {
        matchedChapters.push({ ...ch, subfolders: matchedSubs });
      }
    });

    if (matchCount === 0) {
      rootEl.innerHTML = `
        <div class="explorer-empty">
          <i class="fas fa-search"></i>
          <h3>No matching simulations found</h3>
          <p>No physics simulation matched "<strong>${escapeHtml(query)}</strong>". Try searching for topics like <em>pendulum</em>, <em>gravitation</em>, <em>waves</em>, <em>viscosity</em>, or <em>gas</em>.</p>
          <button type="button" class="folder-back-btn" data-clear-search="true">
            <i class="fas fa-times"></i> Clear Search
          </button>
        </div>
      `;
      return;
    }

    const resultsHtml = matchedChapters.map(ch => `
      <details class="chapter-accordion" open style="--folder-accent: ${escapeHtml(ch.accent)};">
        <summary class="chapter-accordion-summary">
          <div class="accordion-left">
            <div class="folder-icon-box" aria-hidden="true">
              <i class="fas ${escapeHtml(ch.icon)}"></i>
            </div>
            <div>
              <span class="folder-chapter-num">CH ${escapeHtml(ch.number)}</span>
              <h3 class="folder-card-title" style="margin:0.2rem 0 0;">${escapeHtml(ch.title)}</h3>
            </div>
          </div>
          <i class="fas fa-chevron-down accordion-chevron" aria-hidden="true"></i>
        </summary>
        <div class="chapter-accordion-body">
          ${ch.subfolders.map(sub => renderSubfolderPanel(sub, ch.accent)).join('')}
        </div>
      </details>
    `).join('');

    rootEl.innerHTML = `
      <div class="search-status-bar">
        <span>Showing <strong>${matchCount}</strong> of ${state.data.totalSimulations} simulations matching "<strong>${escapeHtml(query)}</strong>"</span>
        <button type="button" class="folder-back-btn" data-clear-search="true">
          <i class="fas fa-times"></i> Clear Search
        </button>
      </div>
      ${resultsHtml}
    `;
  }

  function render() {
    if (!state.data) return;
    syncViewButtons();

    if (state.query.trim()) {
      renderSearchResults(state.query);
      return;
    }

    if (state.viewMode === 'expanded') {
      renderExpandedAll();
      return;
    }

    if (state.activeChapterId) {
      const ch = state.data.chapters.find(c => c.id === state.activeChapterId);
      if (ch) {
        renderChapterDetail(ch);
        return;
      }
    }

    renderRootFolders();
  }

  function updateHeroStats(data) {
    const map = {
      'stat-chapters': data.totalChapters,
      'stat-subfolders': data.totalSubfolders,
      'stat-simulations': data.totalSimulations,
      'stat-live': data.totalLiveDemos
    };
    Object.keys(map).forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = map[id];
    });
  }

  // Event delegation on explorer root
  rootEl.addEventListener('click', (e) => {
    const openBtn = e.target.closest('[data-open-chapter]');
    if (openBtn) {
      const chId = openBtn.getAttribute('data-open-chapter');
      state.activeChapterId = chId;
      state.activeSubfolderId = 'all';
      state.viewMode = 'folders';
      updateHash(chId, 'all');
      render();
      rootEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    const backBtn = e.target.closest('[data-back-root]');
    if (backBtn) {
      state.activeChapterId = null;
      state.activeSubfolderId = 'all';
      updateHash(null);
      render();
      return;
    }

    const subBtn = e.target.closest('[data-select-sub]');
    if (subBtn) {
      const subId = subBtn.getAttribute('data-select-sub');
      state.activeSubfolderId = subId;
      updateHash(state.activeChapterId, subId);
      render();
      return;
    }

    const clearBtn = e.target.closest('[data-clear-search]');
    if (clearBtn) {
      state.query = '';
      if (searchInput) searchInput.value = '';
      if (searchClearBtn) searchClearBtn.classList.remove('visible');
      render();
    }
  });

  // View toggle buttons
  viewButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const nextView = btn.getAttribute('data-view');
      state.viewMode = nextView;
      if (nextView === 'expanded') {
        state.activeChapterId = null;
        updateHash(null);
      }
      render();
    });
  });

  // Search input handlers
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      state.query = e.target.value;
      if (searchClearBtn) {
        searchClearBtn.classList.toggle('visible', state.query.length > 0);
      }
      render();
    });

    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && state.query) {
        state.query = '';
        searchInput.value = '';
        if (searchClearBtn) searchClearBtn.classList.remove('visible');
        render();
      }
    });
  }

  if (searchClearBtn) {
    searchClearBtn.addEventListener('click', () => {
      state.query = '';
      if (searchInput) {
        searchInput.value = '';
        searchInput.focus();
      }
      searchClearBtn.classList.remove('visible');
      render();
    });
  }

  // Press '/' to jump to search
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && searchInput && document.activeElement !== searchInput && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) {
      e.preventDefault();
      searchInput.focus();
    }
  });

  window.addEventListener('hashchange', () => {
    parseHash();
    render();
  });

  // Load JSON catalog
  fetch(dataUrl)
    .then(res => {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    })
    .then(data => {
      state.data = data;
      updateHeroStats(data);
      parseHash();
      render();
    })
    .catch(() => {
      rootEl.innerHTML = `
        <div class="explorer-empty">
          <i class="fas fa-triangle-exclamation"></i>
          <h3>Unable to load simulations catalog</h3>
          <p>Please refresh the page or visit <a href="https://github.com/piashoverflow" target="_blank" rel="noopener noreferrer">github.com/piashoverflow</a> directly.</p>
        </div>
      `;
    });
})();
