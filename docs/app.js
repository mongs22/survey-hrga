(function () {
  const SURVEY_DATA = window.SURVEY_DATA;
  const API_URL = (window.SURVEY_API_URL || '').trim();
  const DRAFT_KEY = 'hrga_survey_draft_v5';

  const STEPS = [
    { id: 'intro', label: 'Identitas', short: 'Departemen', accent: '#1d4ed8', soft: '#eff6ff', border: '#bfdbfe' },
    { id: 'HR', label: 'Human Resource (HR)', short: 'HR', accent: SURVEY_DATA.sections.HR.accent, soft: SURVEY_DATA.sections.HR.accentSoft, border: SURVEY_DATA.sections.HR.accentBorder },
    { id: 'GS', label: 'General Service (GS)', short: 'GS', accent: SURVEY_DATA.sections.GS.accent, soft: SURVEY_DATA.sections.GS.accentSoft, border: SURVEY_DATA.sections.GS.accentBorder },
    { id: 'SEC', label: 'Security', short: 'Security', accent: SURVEY_DATA.sections.SEC.accent, soft: SURVEY_DATA.sections.SEC.accentSoft, border: SURVEY_DATA.sections.SEC.accentBorder },
    { id: 'feedback', label: 'Masukan Terbuka', short: 'Masukan', accent: '#0c2340', soft: '#f1f5f9', border: '#cbd5e1' }
  ];

  const ICONS = {
    HR: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    GS: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"/><path d="M5 21V7l8-4v18"/><path d="M19 21V11l-6-4"/><path d="M9 9v.01"/><path d="M9 12v.01"/><path d="M9 15v.01"/><path d="M9 18v.01"/></svg>',
    SEC: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>',
    feedback: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>'
  };

  const state = {
    stepIdx: 0,
    department: '',
    answers: {
      HR: { scores: new Array(SURVEY_DATA.sections.HR.questions.length).fill(null) },
      GS: { scores: new Array(SURVEY_DATA.sections.GS.questions.length).fill(null) },
      SEC: { scores: new Array(SURVEY_DATA.sections.SEC.questions.length).fill(null) }
    },
    feedback: {},
    isSubmitting: false,
    submitResult: null
  };

  SURVEY_DATA.openFeedback.questions.forEach(function (q) {
    state.feedback[q.id] = '';
  });

  loadDraft();

  function saveDraft() {
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify({
        stepIdx: state.stepIdx < 5 ? state.stepIdx : 0,
        department: state.department,
        answers: state.answers,
        feedback: state.feedback
      }));
    } catch (e) {}
  }

  function loadDraft() {
    try {
      const raw = sessionStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        if (parsed.department && SURVEY_DATA.departments.indexOf(parsed.department) !== -1) {
          state.department = parsed.department;
        }
        SURVEY_DATA.sectionOrder.forEach(function (k) {
          const len = SURVEY_DATA.sections[k].questions.length;
          if (parsed.answers && parsed.answers[k] && Array.isArray(parsed.answers[k].scores) && parsed.answers[k].scores.length === len) {
            state.answers[k].scores = parsed.answers[k].scores;
          }
        });
        if (parsed.feedback && typeof parsed.feedback === 'object') {
          SURVEY_DATA.openFeedback.questions.forEach(function (q) {
            if (typeof parsed.feedback[q.id] === 'string') {
              state.feedback[q.id] = parsed.feedback[q.id];
            }
          });
        }
      }
    } catch (e) {}
  }

  function clearDraft() {
    try { sessionStorage.removeItem(DRAFT_KEY); } catch (e) {}
  }

  function showToast(msg) {
    const box = document.getElementById('toastAlert');
    const txt = document.getElementById('toastText');
    if (!msg) {
      box.classList.remove('show');
      txt.textContent = '';
      return;
    }
    txt.textContent = msg;
    box.classList.add('show');
  }

  function getMood(val) {
    if (val === null || val === undefined) {
      return { text: 'Geser 1–10', cls: '', color: '#94a3b8' };
    }
    const n = Number(val);
    if (n <= 2) return { text: '😞 ' + n + '/10 • Sangat Kurang', cls: 's-low', color: '#dc2626' };
    if (n <= 4) return { text: '😕 ' + n + '/10 • Kurang', cls: 's-low', color: '#ea580c' };
    if (n <= 6) return { text: '😐 ' + n + '/10 • Cukup', cls: 's-mid', color: '#d97706' };
    if (n <= 8) return { text: '😊 ' + n + '/10 • Puas', cls: 's-good', color: '#2563eb' };
    return { text: '🤩 ' + n + '/10 • Sangat Puas', cls: 's-high', color: '#059669' };
  }

  function countSectionAnswered(secKey) {
    const scores = state.answers[secKey].scores;
    const filled = scores.filter(function (v) { return v !== null && v !== undefined; }).length;
    return { filled: filled, total: scores.length };
  }

  function isSectionComplete(secKey) {
    const c = countSectionAnswered(secKey);
    return c.filled === c.total;
  }

  function computeLocalAverages() {
    const out = {};
    SURVEY_DATA.sectionOrder.forEach(function (k) {
      const all = state.answers[k].scores.map(Number);
      const sum = all.reduce(function (acc, v) { return acc + v; }, 0);
      out[k] = Number((sum / all.length).toFixed(1));
    });
    return out;
  }

  function applyThemeForStep() {
    const step = STEPS[Math.min(state.stepIdx, STEPS.length - 1)];
    const root = document.documentElement;
    root.style.setProperty('--section-accent', step.accent);
    root.style.setProperty('--section-soft', step.soft);
    root.style.setProperty('--section-border', step.border);
  }

  function updateTopProgress() {
    const topBar = document.getElementById('topBar');
    if (state.stepIdx >= 5) {
      topBar.style.display = 'none';
      return;
    }
    topBar.style.display = 'block';

    const step = STEPS[state.stepIdx];
    document.getElementById('stepTitleText').textContent =
      'Langkah ' + (state.stepIdx + 1) + ' / ' + STEPS.length + ' • ' + step.label;

    const counterEl = document.getElementById('progressCounter');
    let currentPct = 100;

    if (step.id === 'intro') {
      const ready = !!state.department;
      counterEl.textContent = ready ? '✓ Siap mulai' : 'Pilih Departemen';
      counterEl.className = 'progress-counter' + (ready ? ' complete' : '');
      currentPct = ready ? 100 : 30;
    } else if (step.id === 'feedback') {
      counterEl.textContent = 'Opsional • Langkah Terakhir';
      counterEl.className = 'progress-counter complete';
      currentPct = 100;
    } else {
      const c = countSectionAnswered(step.id);
      const done = c.filled === c.total;
      counterEl.textContent = (done ? '✓ Lengkap ' : 'Terjawab ') + c.filled + '/' + c.total;
      counterEl.className = 'progress-counter' + (done ? ' complete' : '');
      currentPct = Math.round((c.filled / c.total) * 100);
    }

    const segHtml = STEPS.map(function (s, i) {
      if (i < state.stepIdx) {
        return '<div class="seg-track done"><div class="seg-fill" style="width:100%"></div></div>';
      }
      if (i === state.stepIdx) {
        return '<div class="seg-track"><div class="seg-fill" style="width:' + Math.max(12, currentPct) + '%"></div></div>';
      }
      return '<div class="seg-track"><div class="seg-fill" style="width:0%"></div></div>';
    }).join('');
    document.getElementById('progressSegments').innerHTML = segHtml;
  }

  function render() {
    showToast('');
    applyThemeForStep();
    updateTopProgress();

    const container = document.getElementById('viewContainer');
    const bottomBar = document.getElementById('bottomBar');
    const bottomInner = document.getElementById('bottomBarInner');

    if (state.stepIdx === 0) {
      bottomBar.classList.remove('hidden');
      renderIntro(container, bottomInner);
    } else if (state.stepIdx >= 1 && state.stepIdx <= 3) {
      bottomBar.classList.remove('hidden');
      renderSection(container, bottomInner, STEPS[state.stepIdx].id);
    } else if (state.stepIdx === 4) {
      bottomBar.classList.remove('hidden');
      renderFeedback(container, bottomInner);
    } else {
      bottomBar.classList.add('hidden');
      renderDone(container);
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderIntro(container, bottomInner) {
    const hrLen = SURVEY_DATA.sections.HR.questions.length;
    const gsLen = SURVEY_DATA.sections.GS.questions.length;
    const secLen = SURVEY_DATA.sections.SEC.questions.length;
    const hasDept = !!state.department;

    const triggerTextHtml = hasDept
      ? '<span class="dept-trigger-kicker">Departemen terpilih</span>' +
        '<span class="dept-trigger-value">' + escapeHtml(state.department) + '</span>'
      : '<span class="dept-trigger-placeholder">Ketuk untuk memilih departemen...</span>';

    container.innerHTML =
      '<div class="step-view">' +
        '<section class="hero-banner">' +
          '<div class="hero-kicker">' + escapeHtml(SURVEY_DATA.companyName) + '</div>' +
          '<h1 class="hero-title">' + escapeHtml(SURVEY_DATA.formTitle) + '</h1>' +
          '<p class="hero-desc">' + escapeHtml(SURVEY_DATA.formDescription[1]) + '</p>' +
          '<div class="hero-pills">' +
            '<span class="hero-pill">&#128274; 100% Anonim</span>' +
            '<span class="hero-pill">&#9201; ~3 Menit</span>' +
            '<span class="hero-pill">&#128203; 3 Section Wajib (Skala 1–10)</span>' +
          '</div>' +
        '</section>' +

        '<section class="card">' +
          '<h2 class="card-heading">Departemen Anda<span class="req-star">*</span></h2>' +
          '<p class="card-sub">Pilih departemen tempat Anda bekerja sebelum memulai penilaian.</p>' +
          '<button type="button" class="dept-trigger' + (hasDept ? ' has-value' : '') + '" id="deptTrigger" aria-haspopup="dialog" aria-expanded="false">' +
            '<span class="dept-trigger-left">' +
              '<span class="dept-trigger-icon">' +
                '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"/><path d="M5 21V7l8-4v18"/><path d="M19 21V11l-6-4"/><path d="M9 9v.01"/><path d="M9 12v.01"/><path d="M9 15v.01"/></svg>' +
              '</span>' +
              '<span class="dept-trigger-text" id="deptTriggerText">' + triggerTextHtml + '</span>' +
            '</span>' +
            '<span class="dept-trigger-chevron">' +
              '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>' +
            '</span>' +
          '</button>' +
        '</section>' +

        '<section class="card" style="padding:16px 18px;">' +
          '<h3 class="card-heading" style="font-size:14.5px;">Alur Pengisian Survei</h3>' +
          '<p class="card-sub" style="margin-bottom:0;">Seluruh bagian penilaian diisi berurutan agar evaluasi HRGA menyeluruh:</p>' +
          '<div class="journey-strip">' +
            '<div class="journey-node"><span class="journey-num">1</span><span class="journey-name">HR</span><span class="journey-sub">' + hrLen + ' slider • Wajib</span></div>' +
            '<div class="journey-node"><span class="journey-num">2</span><span class="journey-name">GS</span><span class="journey-sub">' + gsLen + ' slider • Wajib</span></div>' +
            '<div class="journey-node"><span class="journey-num">3</span><span class="journey-name">Security</span><span class="journey-sub">' + secLen + ' slider • Wajib</span></div>' +
            '<div class="journey-node"><span class="journey-num">4</span><span class="journey-name">Masukan</span><span class="journey-sub">' + SURVEY_DATA.openFeedback.questions.length + ' isian • Opsional</span></div>' +
          '</div>' +
        '</section>' +
      '</div>' +

      '<div class="sheet-overlay" id="deptSheetOverlay" role="dialog" aria-modal="true" aria-labelledby="deptSheetTitle">' +
        '<div class="sheet-panel">' +
          '<div class="sheet-handle"></div>' +
          '<div class="sheet-head">' +
            '<h3 class="sheet-title" id="deptSheetTitle">Pilih Departemen</h3>' +
            '<button type="button" class="sheet-close" id="deptSheetClose" aria-label="Tutup">&times;</button>' +
          '</div>' +
          '<div class="sheet-search-wrap">' +
            '<span class="sheet-search-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg></span>' +
            '<input type="search" id="deptSearchInput" class="sheet-search-input" placeholder="Cari departemen (mis. Produksi, QC)..." autocomplete="off" />' +
          '</div>' +
          '<div class="sheet-list" id="deptSheetList"></div>' +
        '</div>' +
      '</div>';

    bottomInner.innerHTML =
      '<button type="button" class="btn btn-next" id="btnStart">Mulai Penilaian: Human Resource (HR) &rarr;</button>';

    const trigger = document.getElementById('deptTrigger');
    const triggerText = document.getElementById('deptTriggerText');
    const overlay = document.getElementById('deptSheetOverlay');
    const closeBtn = document.getElementById('deptSheetClose');
    const searchInput = document.getElementById('deptSearchInput');
    const listEl = document.getElementById('deptSheetList');

    function renderDeptOptions(query) {
      const q = String(query || '').trim().toLowerCase();
      const filtered = SURVEY_DATA.departments.filter(function (dept) {
        return !q || dept.toLowerCase().indexOf(q) !== -1;
      });

      if (filtered.length === 0) {
        listEl.innerHTML = '<div class="sheet-empty">Departemen "' + escapeHtml(query) + '" tidak ditemukan.</div>';
        return;
      }

      listEl.innerHTML = filtered.map(function (dept) {
        const isSel = state.department === dept;
        return (
          '<button type="button" class="sheet-option' + (isSel ? ' selected' : '') + '" data-dept="' + escapeHtml(dept) + '">' +
            '<span>' + escapeHtml(dept) + '</span>' +
            '<span class="sheet-opt-check">&#10003;</span>' +
          '</button>'
        );
      }).join('');

      listEl.querySelectorAll('.sheet-option').forEach(function (optBtn) {
        optBtn.addEventListener('click', function () {
          state.department = optBtn.getAttribute('data-dept');
          saveDraft();
          trigger.classList.add('has-value');
          trigger.classList.remove('has-error');
          triggerText.innerHTML =
            '<span class="dept-trigger-kicker">Departemen terpilih</span>' +
            '<span class="dept-trigger-value">' + escapeHtml(state.department) + '</span>';
          showToast('');
          updateTopProgress();
          closeSheet();
        });
      });
    }

    function openSheet() {
      searchInput.value = '';
      renderDeptOptions('');
      overlay.classList.add('open');
      trigger.classList.add('is-open');
      trigger.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
    }

    function closeSheet() {
      overlay.classList.remove('open');
      trigger.classList.remove('is-open');
      trigger.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    }

    trigger.addEventListener('click', openSheet);
    closeBtn.addEventListener('click', closeSheet);
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) closeSheet();
    });
    searchInput.addEventListener('input', function () {
      renderDeptOptions(searchInput.value);
    });

    function onEscKey(e) {
      if (e.key === 'Escape' && overlay.classList.contains('open')) {
        closeSheet();
      }
    }
    document.addEventListener('keydown', onEscKey);

    document.getElementById('btnStart').addEventListener('click', function () {
      if (!state.department) {
        showToast('Silakan pilih Departemen Anda terlebih dahulu.');
        trigger.classList.remove('has-error');
        void trigger.offsetWidth;
        trigger.classList.add('has-error');
        trigger.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      document.removeEventListener('keydown', onEscKey);
      document.body.style.overflow = '';
      state.stepIdx = 1;
      saveDraft();
      render();
    });
  }

  function buildSliderCard(opts) {
    const val = opts.value;
    const mood = getMood(val);
    const answered = val !== null && val !== undefined;
    const pct = answered ? ((val - 1) / 9) * 100 : 0;
    const sliderVal = answered ? val : 5;

    let ticksHtml = '';
    for (let n = 1; n <= 10; n++) {
      ticksHtml += '<button type="button" class="tick-btn' + (val === n ? ' active' : '') + '" data-val="' + n + '">' + n + '</button>';
    }

    const cardClasses = 'q-card' + (opts.isHighlighted ? ' overall-card' : '') + (answered ? ' is-answered' : '');

    return (
      '<div class="' + cardClasses + '" data-qidx="' + opts.index + '">' +
        '<div class="q-top">' +
          '<div class="q-title-wrap">' +
            '<span class="q-num">' + String(opts.index + 1) + '</span>' +
            '<div class="q-label">' +
              (opts.isHighlighted ? '<div class="q-overall-tag">Penilaian Keseluruhan</div>' : '') +
              escapeHtml(opts.label) + '<span class="req-star">*</span>' +
            '</div>' +
          '</div>' +
          '<div class="mood-pill ' + mood.cls + '">' + escapeHtml(mood.text) + '</div>' +
        '</div>' +
        '<div class="slider-zone">' +
          '<div class="range-holder">' +
            '<input type="range" class="vol-slider" min="1" max="10" step="1" value="' + sliderVal + '" ' +
              'style="--fill-pct:' + pct + '%; --slider-color:' + mood.color + ';" aria-label="' + escapeHtml(opts.label) + '" />' +
          '</div>' +
          '<div class="tick-row">' + ticksHtml + '</div>' +
          '<div class="scale-ends">' +
            '<span>1 &bull; ' + escapeHtml(SURVEY_DATA.scaleLabels.left) + '</span>' +
            '<span>10 &bull; ' + escapeHtml(SURVEY_DATA.scaleLabels.right) + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="q-error-hint">Wajib diisi: geser slider atau ketuk angka 1 sampai 10.</div>' +
      '</div>'
    );
  }

  function renderSection(container, bottomInner, secKey) {
    const def = SURVEY_DATA.sections[secKey];
    const secAns = state.answers[secKey];

    const cardsHtml = def.questions.map(function (qText, idx) {
      return buildSliderCard({
        index: idx,
        label: qText,
        value: secAns.scores[idx],
        isHighlighted: def.highlightIndex === idx
      });
    }).join('');

    container.innerHTML =
      '<div class="step-view">' +
        '<div class="section-banner">' +
          '<div class="section-icon">' + (ICONS[secKey] || '') + '</div>' +
          '<div>' +
            '<h2>' + escapeHtml(def.pageTitle) + '</h2>' +
            '<p>' + escapeHtml(def.pageDescription) + '</p>' +
            '<span class="dept-tag">Departemen: ' + escapeHtml(state.department) + '</span>' +
          '</div>' +
        '</div>' +
        cardsHtml +
      '</div>';

    const prevStep = STEPS[state.stepIdx - 1];
    const nextStep = STEPS[state.stepIdx + 1];
    bottomInner.innerHTML =
      '<button type="button" class="btn btn-back" id="btnPrev">&larr; ' + escapeHtml(prevStep.short) + '</button>' +
      '<button type="button" class="btn btn-next" id="btnNext">Lanjut ke ' + escapeHtml(nextStep.label) + ' &rarr;</button>';

    container.querySelectorAll('.q-card').forEach(function (card) {
      const qidx = Number(card.getAttribute('data-qidx'));
      const slider = card.querySelector('.vol-slider');
      const pill = card.querySelector('.mood-pill');
      const ticks = card.querySelectorAll('.tick-btn');

      function setVal(rawVal) {
        const val = Number(rawVal);
        state.answers[secKey].scores[qidx] = val;
        saveDraft();

        slider.value = val;
        const mood = getMood(val);
        const pct = ((val - 1) / 9) * 100;
        slider.style.setProperty('--fill-pct', pct + '%');
        slider.style.setProperty('--slider-color', mood.color);
        pill.className = 'mood-pill ' + mood.cls;
        pill.textContent = mood.text;

        ticks.forEach(function (tb) {
          const isAct = Number(tb.getAttribute('data-val')) === val;
          tb.classList.toggle('active', isAct);
          if (isAct) {
            tb.style.setProperty('--slider-color', mood.color);
          }
        });

        card.classList.add('is-answered');
        card.classList.remove('has-error');
        updateTopProgress();
      }

      const existingVal = secAns.scores[qidx];
      if (existingVal !== null && existingVal !== undefined) {
        const existingMood = getMood(existingVal);
        ticks.forEach(function (tb) {
          if (Number(tb.getAttribute('data-val')) === existingVal) {
            tb.style.setProperty('--slider-color', existingMood.color);
          }
        });
      }

      slider.addEventListener('input', function () { setVal(slider.value); });
      slider.addEventListener('change', function () { setVal(slider.value); });
      slider.addEventListener('pointerdown', function () {
        const cur = state.answers[secKey].scores[qidx];
        if (cur === null || cur === undefined) {
          setVal(slider.value);
        }
      });

      ticks.forEach(function (tb) {
        tb.addEventListener('click', function () {
          setVal(tb.getAttribute('data-val'));
        });
      });
    });

    document.getElementById('btnPrev').addEventListener('click', function () {
      state.stepIdx--;
      saveDraft();
      render();
    });

    document.getElementById('btnNext').addEventListener('click', function () {
      if (!validateSectionUI(secKey)) return;
      state.stepIdx++;
      saveDraft();
      render();
    });
  }

  function validateSectionUI(secKey) {
    const scores = state.answers[secKey].scores;
    const cards = document.querySelectorAll('.q-card');
    let firstMissing = null;
    let missingCount = 0;

    cards.forEach(function (card) {
      const qidx = Number(card.getAttribute('data-qidx'));
      const val = scores[qidx];
      const missing = val === null || val === undefined;
      card.classList.remove('has-error');
      if (missing) {
        void card.offsetWidth;
        card.classList.add('has-error');
        missingCount++;
        if (!firstMissing) firstMissing = card;
      }
    });

    if (firstMissing) {
      showToast('Masih ada ' + missingCount + ' pertanyaan wajib yang belum diberi nilai pada bagian ini.');
      firstMissing.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return false;
    }
    return true;
  }

  function renderFeedback(container, bottomInner) {
    const reviewPills = SURVEY_DATA.sectionOrder.map(function (secKey, idx) {
      const def = SURVEY_DATA.sections[secKey];
      const targetStep = idx + 1;
      return (
        '<button type="button" class="review-pill" data-jump-step="' + targetStep + '">' +
          '&#10003; ' + escapeHtml(def.shortName) +
          '<span class="edit-txt">Ubah</span>' +
        '</button>'
      );
    }).join('');

    const fbFields = SURVEY_DATA.openFeedback.questions.map(function (q, idx) {
      const val = state.feedback[q.id] || '';
      return (
        '<div class="fb-group">' +
          '<label class="fb-label" for="fb_' + q.id + '">' + (idx + 1) + '. ' + escapeHtml(q.label) + '</label>' +
          '<textarea id="fb_' + q.id + '" class="fb-input" data-fb-id="' + q.id + '" placeholder="Tulis masukan Anda di sini (tidak wajib)...">' + escapeHtml(val) + '</textarea>' +
        '</div>'
      );
    }).join('');

    container.innerHTML =
      '<div class="step-view">' +
        '<div class="section-banner">' +
          '<div class="section-icon">' + ICONS.feedback + '</div>' +
          '<div>' +
            '<h2>' + escapeHtml(SURVEY_DATA.openFeedback.title) + '</h2>' +
            '<p>' + escapeHtml(SURVEY_DATA.openFeedback.description) + '</p>' +
            '<div class="review-bar">' + reviewPills + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="card">' + fbFields + '</div>' +
      '</div>';

    bottomInner.innerHTML =
      '<button type="button" class="btn btn-back" id="btnPrev">&larr; Security</button>' +
      '<button type="button" class="btn btn-submit" id="btnSubmit">Kirim Survei &#10003;</button>';

    container.querySelectorAll('.fb-input').forEach(function (ta) {
      ta.addEventListener('input', function () {
        state.feedback[ta.getAttribute('data-fb-id')] = ta.value;
        saveDraft();
      });
    });

    container.querySelectorAll('[data-jump-step]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.stepIdx = Number(btn.getAttribute('data-jump-step'));
        saveDraft();
        render();
      });
    });

    document.getElementById('btnPrev').addEventListener('click', function () {
      state.stepIdx = 3;
      saveDraft();
      render();
    });

    document.getElementById('btnSubmit').addEventListener('click', handleSubmit);
  }

  async function handleSubmit() {
    if (state.isSubmitting) return;

    for (let i = 0; i < SURVEY_DATA.sectionOrder.length; i++) {
      const k = SURVEY_DATA.sectionOrder[i];
      if (!isSectionComplete(k)) {
        state.stepIdx = i + 1;
        render();
        showToast('Mohon lengkapi penilaian ' + SURVEY_DATA.sections[k].label + ' terlebih dahulu.');
        return;
      }
    }

    if (!API_URL || API_URL.indexOf('https://script.google.com/macros/s/') !== 0) {
      showToast('URL API Google Apps Script belum diatur di docs/config.js.');
      return;
    }

    state.isSubmitting = true;
    const btn = document.getElementById('btnSubmit');
    const backBtn = document.getElementById('btnPrev');
    btn.disabled = true;
    if (backBtn) backBtn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> Menyimpan jawaban...';

    const payload = {
      department: state.department,
      sections: state.answers,
      feedback: state.feedback
    };

    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        credentials: 'omit',
        redirect: 'follow',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8'
        },
        body: JSON.stringify(payload)
      });

      const text = await res.text();
      let data = null;
      try {
        data = JSON.parse(text);
      } catch (parseErr) {
        throw new Error('Server belum mengembalikan respons JSON. Pastikan Web App Apps Script sudah di-Deploy dengan "Who has access: Anyone".');
      }

      if (!data || !data.ok) {
        throw new Error((data && data.error) || 'Gagal menyimpan jawaban ke Spreadsheet.');
      }

      state.isSubmitting = false;
      state.submitResult = data;
      clearDraft();
      state.stepIdx = 5;
      render();
    } catch (err) {
      state.isSubmitting = false;
      btn.disabled = false;
      if (backBtn) backBtn.disabled = false;
      btn.innerHTML = 'Kirim Survei &#10003;';
      showToast('Gagal mengirim survei: ' + (err && err.message ? err.message : 'Koneksi terganggu. Jawaban Anda tetap aman, silakan ketuk Kirim lagi.'));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function renderDone(container) {
    const avgs = (state.submitResult && state.submitResult.averages) || computeLocalAverages();
    const barsHtml = SURVEY_DATA.sectionOrder.map(function (secKey) {
      const def = SURVEY_DATA.sections[secKey];
      const avg = avgs[secKey] !== undefined ? avgs[secKey] : '-';
      const pct = typeof avg === 'number' ? Math.round((avg / 10) * 100) : 0;
      return (
        '<div class="bar-row">' +
          '<div class="bar-meta">' +
            '<span>' + escapeHtml(def.label) + '</span>' +
            '<span>' + escapeHtml(avg) + ' / 10</span>' +
          '</div>' +
          '<div class="bar-bg">' +
            '<div class="bar-val" style="width:' + pct + '%; background:' + def.accent + ';"></div>' +
          '</div>' +
        '</div>'
      );
    }).join('');

    container.innerHTML =
      '<div class="step-view">' +
        '<section class="card done-card">' +
          '<div class="done-circle">' +
            '<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>' +
          '</div>' +
          '<h1 class="done-title">Terima Kasih!</h1>' +
          '<p class="done-desc">' + escapeHtml(SURVEY_DATA.confirmationMessage) + '</p>' +

          '<div class="score-summary-box">' +
            '<p class="score-summary-head">Ringkasan Rata-rata Penilaian Anda</p>' +
            barsHtml +
          '</div>' +

          '<div class="done-footnote">' +
            'Departemen: <strong>' + escapeHtml(state.department) + '</strong>' +
            (state.submitResult && state.submitResult.timestamp
              ? ' &bull; Tersimpan: ' + escapeHtml(state.submitResult.timestamp)
              : '') +
          '</div>' +
        '</section>' +
      '</div>';
  }

  function escapeHtml(str) {
    return String(str === null || str === undefined ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  render();
})();
