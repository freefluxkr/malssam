/* ============================================================================
   말쌈관 (MALSSAM) 글로벌 5개국어 공통 Theme 7 인터랙티브 앱 엔진
   Languages: en | ja | es | id | vi  (reads window.MALSSAM_GLOBAL_WORDS)
   ============================================================================ */
(function () {
  'use strict';
  var LANG = window.MALSSAM_LANG || 'en';
  var DB_KEY = LANG === 'id' ? 'id_lang' : LANG;
  var T = window.MALSSAM_I18N || {};
  var RAW = Array.isArray(window.MALSSAM_GLOBAL_WORDS) ? window.MALSSAM_GLOBAL_WORDS : [];

  var WORDS = RAW.map(function (w, idx) {
    var era = w.era || (w.trend_status === 'SOUL' ? 'soul' : 'shorts');
    var loc = w[DB_KEY] || w.en || {};
    var numericId = (typeof w.id === 'number') ? w.id : (1000 + idx);
    return {
      idx: idx + 1,
      id: numericId,
      word: w.word || '',
      pronunciation: w.pronunciation || '',
      pos: w.part_of_speech || '',
      era: era,
      trend: w.trend_status || (era === 'latte' ? 'RETRO' : era === 'soul' ? 'SOUL' : 'HOT'),
      likes: Number(w.likes) || 100,
      tags: Array.isArray(w.tags) ? w.tags : [],
      slang: loc.slang || w.word || '',
      desc: loc.desc || '',
      ex: loc.ex || (Array.isArray(w.examples) ? w.examples[0] : '') || ''
    };
  });

  var currentEra = 'all';
  var quizList = [];
  var curIdx = 0;
  var score = 0;

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showToast(msg) {
    var box = document.getElementById('toastBox');
    if (!box) return;
    box.textContent = msg;
    box.style.display = 'block';
    clearTimeout(box._tm);
    box._tm = setTimeout(function () { box.style.display = 'none'; }, 2200);
  }

  function speakKorean(word) {
    try {
      if (!('speechSynthesis' in window)) {
        showToast(T.ttsUnsupported || 'Speech synthesis is not supported in this browser.');
        return;
      }
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(word);
      u.lang = 'ko-KR';
      u.rate = 0.92;
      window.speechSynthesis.speak(u);
      showToast('🔊 ' + word);
    } catch (e) {}
  }

  function eraBadgeLabel(era) {
    var map = T.eraBadges || {
      latte: '📟 1990~2000s Retro',
      smartphone: '📱 2010s K-Drama',
      shorts: '⚡ 2020~2026 Gen-Z',
      soul: '💎 K-Soul'
    };
    return map[era] || era;
  }

  function updateCounts() {
    var counts = { all: WORDS.length, latte: 0, smartphone: 0, shorts: 0, soul: 0 };
    WORDS.forEach(function (w) { if (counts[w.era] !== undefined) counts[w.era]++; });
    Object.keys(counts).forEach(function (k) {
      var el = document.getElementById('gCount_' + k);
      if (el) el.textContent = counts[k] + ' ' + (T.wordsUnit || 'words');
    });
    var badge = document.getElementById('fbStatusBadge');
    if (badge) badge.textContent = '🟢 ' + WORDS.length + ' ' + (T.wordsUnit || 'words');
  }

  function renderFeed() {
    var feed = document.getElementById('slangFeed');
    if (!feed) return;
    var q = (document.getElementById('searchInput') ? document.getElementById('searchInput').value : '').trim().toLowerCase();

    var filtered = WORDS.filter(function (w) {
      var matchEra = (currentEra === 'all' || w.era === currentEra);
      if (!matchEra) return false;
      if (!q) return true;
      var blob = (w.word + ' ' + w.pronunciation + ' ' + w.slang + ' ' + w.desc + ' ' + w.ex + ' ' + w.tags.join(' ')).toLowerCase();
      return blob.indexOf(q) !== -1;
    });

    if (filtered.length === 0) {
      feed.innerHTML = '<div class="empty-state">' + esc(T.noResults || 'No matching Korean slang found.') + '</div>';
      return;
    }

    var voteMap = {};
    try { voteMap = JSON.parse(localStorage.getItem('malssam_g_votes_' + LANG) || '{}'); } catch (e) {}

    feed.innerHTML = filtered.map(function (w) {
      var userDelta = voteMap[w.idx] || 0;
      var totalVotes = w.likes + userDelta;
      var upActive = userDelta > 0 ? ' active' : '';
      var tagsHtml = w.tags.slice(0, 4).map(function (t) { return '<span class="tag-pill">#' + esc(t) + '</span>'; }).join('');
      var numStr = (w.idx < 10 ? '0' : '') + w.idx;
      return (
        '<article class="word-card" data-era="' + esc(w.era) + '" data-id="' + w.idx + '">' +
          '<div class="card-meta-bar">' +
            '<span class="era-pill era-pill-' + esc(w.era) + '">' + esc(eraBadgeLabel(w.era)) + '</span>' +
            '<span class="trend-pill">#' + numStr + ' · ' + esc(w.trend) + '</span>' +
          '</div>' +
          '<div class="card-head-row">' +
            '<div>' +
              '<h2 class="word-title">' + esc(w.word) + '</h2>' +
              '<div class="word-submeta">' +
                '<span class="word-pron">' + esc(w.pronunciation) + '</span>' +
                (w.pos ? '<span class="word-pos">' + esc(w.pos) + '</span>' : '') +
              '</div>' +
            '</div>' +
            '<button type="button" class="btn-tts-mini" data-word="' + esc(w.word) + '" title="Listen Korean pronunciation">🔊</button>' +
          '</div>' +
          '<div class="g-slang-quote">“' + esc(w.slang) + '”</div>' +
          '<p class="word-desc">' + esc(w.desc) + '</p>' +
          (w.ex ? '<div class="g-example-box"><strong>💬 ' + esc(T.exampleLabel || 'Example') + ':</strong> ' + esc(w.ex) + '</div>' : '') +
          (tagsHtml ? '<div class="word-tags">' + tagsHtml + '</div>' : '') +
          '<div class="card-footer-row">' +
            '<button type="button" class="btn-vote-like' + upActive + '" data-vote-id="' + w.idx + '">🔥 <span id="gVote_' + w.idx + '">' + totalVotes.toLocaleString() + '</span></button>' +
            '<div class="card-footer-actions">' +
              '<button type="button" class="action-btn-sm" data-copy-idx="' + w.idx + '">📋 ' + esc(T.copyBtn || 'Copy') + '</button>' +
              '<button type="button" class="action-btn-sm" data-share-idx="' + w.idx + '">📢 ' + esc(T.shareBtn || 'Share') + '</button>' +
            '</div>' +
          '</div>' +
        '</article>'
      );
    }).join('');
  }

  function bindFeedEvents() {
    var feed = document.getElementById('slangFeed');
    if (!feed) return;
    feed.addEventListener('click', function (ev) {
      var tts = ev.target.closest('.btn-tts-mini');
      if (tts) { speakKorean(tts.getAttribute('data-word')); return; }

      var voteBtn = ev.target.closest('.btn-vote-like');
      if (voteBtn) {
        var vid = Number(voteBtn.getAttribute('data-vote-id'));
        var voteMap = {};
        try { voteMap = JSON.parse(localStorage.getItem('malssam_g_votes_' + LANG) || '{}'); } catch (e) {}
        var next = voteMap[vid] ? 0 : 1;
        voteMap[vid] = next;
        try { localStorage.setItem('malssam_g_votes_' + LANG, JSON.stringify(voteMap)); } catch (e) {}
        var w = WORDS.find(function (x) { return x.idx === vid; });
        var cntEl = document.getElementById('gVote_' + vid);
        if (w && cntEl) cntEl.textContent = (w.likes + next).toLocaleString();
        voteBtn.classList.toggle('active', next > 0);
        showToast(next > 0 ? (T.upvotedToast || '🔥 Upvoted!') : (T.unvotedToast || 'Vote removed'));
        return;
      }

      var copyBtn = ev.target.closest('[data-copy-idx]');
      if (copyBtn) {
        var cid = Number(copyBtn.getAttribute('data-copy-idx'));
        var cw = WORDS.find(function (x) { return x.idx === cid; });
        if (cw) {
          var txt = cw.word + ' — "' + cw.slang + '" (MALSSAM: https://malssam.com/global/' + LANG + ')';
          if (navigator.clipboard) navigator.clipboard.writeText(txt).catch(function () {});
          showToast('📋 ' + (T.copiedToast || 'Copied:') + ' ' + cw.word);
        }
        return;
      }

      var shareBtn = ev.target.closest('[data-share-idx]');
      if (shareBtn) {
        var sid = Number(shareBtn.getAttribute('data-share-idx'));
        var sw = WORDS.find(function (x) { return x.idx === sid; });
        if (sw) {
          if (navigator.share) {
            navigator.share({ title: 'MALSSAM: ' + sw.word, text: sw.word + ' = ' + sw.slang, url: location.href }).catch(function () {});
          } else {
            var txt2 = sw.word + ' — "' + sw.slang + '" (' + location.href + ')';
            if (navigator.clipboard) navigator.clipboard.writeText(txt2).catch(function () {});
            showToast('📋 ' + (T.copiedToast || 'Copied:') + ' ' + sw.word);
          }
        }
      }
    });
  }

  window.switchEra = function (era) {
    currentEra = era;
    document.querySelectorAll('.era-tab-btn').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-era') === era);
    });
    renderFeed();
  };

  window.filterSlang = function () { renderFeed(); };

  window.quickFilter = function (term) {
    var inp = document.getElementById('searchInput');
    if (inp) {
      inp.value = term;
      renderFeed();
      inp.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  window.openQuizModal = function () {
    var m = document.getElementById('quizModal');
    if (m) m.classList.add('active');
    window.startQuiz('random');
  };

  window.openBattleQuiz = function (mode) {
    var m = document.getElementById('quizModal');
    if (m) m.classList.add('active');
    window.startQuiz(mode || 'office');
  };

  window.closeQuizModal = function () {
    var m = document.getElementById('quizModal');
    if (m) m.classList.remove('active');
  };

  window.startQuiz = function (mode) {
    var pool = WORDS.slice();
    if (mode === 'office') {
      var officeIds = [71, 72, 73, 74, 75, 76, 77, 78, 86, 94, 95, 96, 97, 2, 4, 15, 21, 28];
      var sub = WORDS.filter(function (w) { return officeIds.indexOf(w.id) !== -1 || w.era === 'soul'; });
      if (sub.length >= 5) pool = sub;
    } else if (mode === 'timemachine') {
      var retro = WORDS.filter(function (w) { return w.era === 'latte'; }).sort(function () { return 0.5 - Math.random(); }).slice(0, 3);
      var shorts = WORDS.filter(function (w) { return w.era === 'shorts'; }).sort(function () { return 0.5 - Math.random(); }).slice(0, 3);
      pool = retro.concat(shorts);
    }

    var picked = pool.sort(function () { return 0.5 - Math.random(); }).slice(0, 5);
    var qTpl = T.quizQuestionTpl || 'What does the Korean expression "{word}" [{pron}] mean?';
    quizList = picked.map(function (target, i) {
      var distractors = WORDS.filter(function (w) { return w.idx !== target.idx; })
        .sort(function () { return 0.5 - Math.random(); }).slice(0, 3)
        .map(function (w) { return w.slang; });
      var opts = [target.slang].concat(distractors).sort(function () { return 0.5 - Math.random(); });
      var cleanPron = (target.pronunciation || '').replace(/^\[|\]$/g, '');
      return {
        q: 'Q' + (i + 1) + '. ' + qTpl.replace('{word}', target.word).replace('{pron}', cleanPron),
        options: opts,
        ans: opts.indexOf(target.slang)
      };
    });
    curIdx = 0;
    score = 0;
    document.getElementById('quizPlayView').style.display = 'block';
    document.getElementById('quizResultView').style.display = 'none';
    renderQuizStep();
  };

  function renderQuizStep() {
    var q = quizList[curIdx];
    document.getElementById('quizStepText').textContent = (T.quizStepPrefix || 'QUESTION') + ' ' + (curIdx + 1) + ' / 5';
    document.getElementById('quizProgressFill').style.width = (((curIdx + 1) / 5) * 100) + '%';
    document.getElementById('quizQuestionText').textContent = q.q;
    var box = document.getElementById('quizOptionsBox');
    box.innerHTML = '';
    q.options.forEach(function (opt, idx) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quiz-opt-btn';
      btn.innerHTML = '<strong>0' + (idx + 1) + '.</strong> ' + esc(opt);
      btn.onclick = function () {
        if (idx === q.ans) score += 20;
        curIdx++;
        if (curIdx < 5) renderQuizStep();
        else showQuizResult();
      };
      box.appendChild(btn);
    });
  }

  function showQuizResult() {
    document.getElementById('quizPlayView').style.display = 'none';
    document.getElementById('quizResultView').style.display = 'block';
    document.getElementById('resultScore').textContent = score + ' / 100';
    var grades = T.grades || {
      s100: ['👑 LV.99 K-Culture Archmage', 'You speak Korean slang better than native teens!'],
      s80: ['⚡ LV.75 Hongdae Insider', 'Impressive! You understand modern memes and office slang.'],
      s60: ['☕ LV.50 K-Drama Regular', 'You know the main buzzwords, keep exploring!'],
      s0: ['🧊 LV.20 Textbook Student', 'Time to explore our 115 real Korean slang cards!']
    };
    var g = score === 100 ? grades.s100 : score >= 80 ? grades.s80 : score >= 60 ? grades.s60 : grades.s0;
    document.getElementById('resultGrade').textContent = g[0];
    document.getElementById('resultDesc').textContent = g[1];
  }

  document.addEventListener('DOMContentLoaded', function () {
    updateCounts();
    bindFeedEvents();
    renderFeed();
  });
})();
