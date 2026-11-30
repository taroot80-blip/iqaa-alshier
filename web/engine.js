/* إيقاع الشعر — محرك العروض
   يحوّل البيت إلى حركات (/) وسواكن (0) ثم يطابقه على تفاعيل البحور
   مطابقةً تحتمل الخطأ، فيعرف أقرب بحر ويحدد مواضع الكسر. */
(function (root) {
  'use strict';
  var FATHA = 'َ', DAMMA = 'ُ', KASRA = 'ِ', SUKUN = 'ْ', SHADDA = 'ّ',
    FATHATAN = 'ً', DAMMATAN = 'ٌ', KASRATAN = 'ٍ', DAGGER = 'ٰ';
  var MARK_RE = /[ً-ْٰ]/;
  var LETTER_RE = /[ء-غف-يٱ]/;
  var INF = 1e9, CAP = 9;

  function strip(s) { return s.replace(/[ً-ْٰـ]/g, ''); }

  function parseWord(w) {
    var L = [];
    for (var i = 0; i < w.length; i++) {
      var ch = w[i];
      if (MARK_RE.test(ch)) { if (L.length) L[L.length - 1].m += ch; }
      else if (LETTER_RE.test(ch)) L.push({ ch: ch, m: '' });
    }
    return L;
  }

  /* كلمات شائعة معلومة الوزن (للنص غير المشكول). ~ همزة وصل، F آخرٌ معرب */
  var LEX = {
    'من': ['/0'], 'في': ['/0'], 'عن': ['/0'], 'على': ['//0'], 'إلى': ['//0'], 'الى': ['//0'],
    'لا': ['/0'], 'ما': ['/0'], 'يا': ['/0'], 'قد': ['/0'], 'لم': ['/0'], 'لن': ['/0'], 'هل': ['/0'],
    'بل': ['/0'], 'أو': ['/0'], 'او': ['/0'], 'أم': ['/0'], 'ام': ['/0'], 'إن': ['/0', '/0/'],
    'ان': ['/0', '/0/'], 'أن': ['/0', '/0/'], 'كم': ['/0'], 'لو': ['/0'], 'كي': ['/0'],
    'إذا': ['//0'], 'اذا': ['//0'], 'إذ': ['/0'], 'اذ': ['/0'], 'حتى': ['/0/0'], 'متى': ['//0'],
    'أين': ['/0/'], 'اين': ['/0/'], 'كيف': ['/0/'], 'ليس': ['/0/'], 'ليت': ['/0/'], 'لعل': ['//0/'],
    'لكن': ['/0/0', '/0/0/'], 'هذا': ['/0/0'], 'هذه': ['/0//', '/0//0'], 'هذي': ['/0/0'],
    'ذلك': ['/0//'], 'تلك': ['/0/'], 'هؤلاء': ['/0/0/0/'], 'أولئك': ['//0//'],
    'الذي': ['~0//0'], 'التي': ['~0//0'], 'الذين': ['~0//0/'],
    'هو': ['//'], 'هي': ['//'], 'هم': ['/0', '//0'], 'هن': ['/0/'], 'أنا': ['//', '//0'], 'انا': ['//', '//0'],
    'أنت': ['/0/'], 'انت': ['/0/'], 'نحن': ['/0/'], 'أنتم': ['/0/0'], 'هما': ['//0'],
    'لي': ['/0'], 'له': ['//', '//0'], 'لها': ['//0'], 'لك': ['//'], 'لنا': ['//0'], 'لهم': ['//0'],
    'به': ['//', '//0'], 'بها': ['//0'], 'بي': ['/0'], 'فيه': ['/0/', '/0/0'], 'فيها': ['/0/0'],
    'منه': ['/0/', '/0//0'], 'منها': ['/0/0'], 'عنه': ['/0/', '/0//0'], 'عليه': ['//0/', '//0/0'],
    'عليها': ['//0/0'], 'إليه': ['//0/', '//0/0'], 'مع': ['//'], 'ثم': ['/0/'], 'كل': ['/0/', '/0/0'],
    'بعض': ['/0/'], 'غير': ['/0/'], 'بين': ['/0/'], 'عند': ['/0/'], 'بعد': ['/0/'], 'قبل': ['/0/'],
    'فوق': ['/0/'], 'تحت': ['/0/'], 'منذ': ['/0/'], 'مذ': ['/0'], 'لما': ['//0', '/0/0'],
    'مما': ['/0/0'], 'عما': ['/0/0'], 'إلا': ['/0/0'], 'الا': ['/0/0', '//0'], 'ألا': ['//0'],
    'أما': ['//0', '/0/0'], 'اما': ['//0', '/0/0'], 'إما': ['/0/0'], 'كأن': ['//0/', '//0'],
    'لأن': ['//0/'], 'الله': ['~0/0F'], 'لله': ['/0/0F'], 'اللهم': ['~0/0/0/'], 'إله': ['//0F'],
    'كان': ['/0/'], 'قال': ['/0/'], 'أي': ['/0/', '/0/0'], 'ذا': ['/0'], 'ذو': ['/0'], 'ذي': ['/0'],
    'هنا': ['//0'], 'هناك': ['//0/'], 'حين': ['/0/'], 'حيث': ['/0/'], 'مثل': ['/0/'], 'نعم': ['//0'],
    'كلا': ['/0/0'], 'لقد': ['//0'], 'فقد': ['//0', '///'], 'سوى': ['//0'], 'لدى': ['//0'], 'عسى': ['//0'], 'بلى': ['//0'],
    'و': ['/'], 'ف': ['/'], 'ب': ['/'], 'ل': ['/'], 'ك': ['/']
  };
  var ALLAH = { 'الله': 1, 'لله': 1, 'اللهم': 1 };
  var MADD_END = 'اىوي';

  function wordSlots(word, ctx) {
    var L = parseWord(word), n = L.length, out = [];
    if (!n) return out;
    var bare = L.map(function (l) { return l.ch; }).join('');
    var marked = L.some(function (l) { return l.m; });
    var END = ctx.lineEnd || ctx.hemEnd, START = ctx.lineStart;
    var _li = 0;
    function push(text, alts) { var ln = strip(text).length; out.push({ t: text, w: ctx.wi, alts: alts, li: _li, ln: ln }); _li += ln; }
    function txt(a, b) { return L.slice(a, b).map(function (l) { return l.ch + l.m; }).join(''); }
    function wasl() {
      if (START) return [{ p: '/', c: 0 }];
      if (ctx.hemStart) return [{ p: '/', c: 0 }, { p: '', c: 0.1 }];
      return [{ p: '', c: 0 }];
    }

    /* 1) المعجم الصغير */
    if (!marked || ALLAH[bare]) {
      var key = bare, pre = '', pats = LEX[key];
      if (!pats && n > 2 && 'وفبلك'.indexOf(bare[0]) >= 0 && LEX[bare.slice(1)] && bare.slice(1) !== 'ان' && bare.slice(1) !== 'ام') { pre = bare[0]; key = bare.slice(1); pats = LEX[key]; }
      if (pats) {
        if (pre) push(pre, [{ p: '/', c: 0 }]);
        var alts = [], lastCh = key[key.length - 1];
        pats.forEach(function (p, i) {
          var c = i * 0.1, heads = [{ p: '', c: 0 }];
          if (p[0] === '~') { p = p.slice(1); heads = pre ? [{ p: '', c: 0 }] : wasl(); }
          var bodies;
          if (p[p.length - 1] === 'F') {
            p = p.slice(0, -1);
            bodies = END ? [{ p: p + '0', c: 0 }, { p: p + '/0', c: 0 }]
              : [{ p: p + '/', c: 0 }, { p: p + '/0', c: 0.3 }, { p: p + '0', c: 0.3 }];
          } else if (p[p.length - 1] === '/' && END) {
            bodies = [{ p: p + '0', c: 0 }, { p: p.slice(0, -1) + '0', c: 0.1 }];
          } else if (p[p.length - 1] === '0' && ctx.nextWasl && key.length > 1) {
            if (MADD_END.indexOf(lastCh) >= 0)
              bodies = ctx.nextWasl === 1 ? [{ p: p.slice(0, -1), c: 0 }, { p: p, c: 0.6 }] : [{ p: p, c: 0 }, { p: p.slice(0, -1), c: 0.2 }];
            else bodies = [{ p: p.slice(0, -1) + '/', c: 0 }, { p: p, c: 0.3 }];
          } else bodies = [{ p: p, c: 0 }];
          heads.forEach(function (h) { bodies.forEach(function (b) { alts.push({ p: h.p + b.p, c: c + h.c + b.c }); }); });
        });
        if (pre && (key === 'هو' || key === 'هي')) alts.push({ p: '0/', c: 0 });
        push(txt(pre ? 1 : 0, n), alts);
        return out;
      }
    }

    /* 2) أل التعريف وما قبلها من حروف */
    var i = 0;
    function plain(k) { return !L[k].m || L[k].m === SUKUN; }
    function isAL(k) { return (bare[k] === 'ا' || bare[k] === 'ٱ') && bare[k + 1] === 'ل' && n - (k + 2) >= 2 && !L[k].m && plain(k + 1); }
    function xTail(k) { return L[k].m.indexOf(DAGGER) >= 0 ? '0' : ''; }
    var k0 = 0;
    if (n > 5 && 'وف'.indexOf(bare[0]) >= 0 && 'بكل'.indexOf(bare[1]) >= 0 && (isAL(2) || (bare[1] === 'ل' && bare[2] === 'ل'))) k0 = 1;
    if (k0) { push(txt(0, 1), [{ p: '/', c: 0 }]); i = 1; }
    if (i === 0 && isAL(0)) {
      var hs = wasl(), al = [];
      hs.forEach(function (h) { al.push({ p: h.p + '0/' + xTail(2), c: h.c }); });
      if (!marked && !START) al.push({ p: '/0/', c: 0.35 });
      push(txt(0, 3), al); i = 3;
    } else if ('وفبكل'.indexOf(bare[i]) >= 0 && n - i >= 5 && isAL(i + 1)) {
      var a2 = [{ p: '/0/' + xTail(i + 3), c: 0 }];
      if (!L[i].m && !L[i + 1].m && !L[i + 2].m && !L[i + 3].m) { a2.push({ p: '/0//', c: 0.3 }); a2.push({ p: '/0/0', c: 0.3 }); }
      push(txt(i, i + 4), a2); i += 4;
    } else if (bare[i] === 'ل' && bare[i + 1] === 'ل' && n - i >= 4 && plain(i + 1) && L[i].m.indexOf(SHADDA) < 0) {
      push(txt(i, i + 3), [{ p: '/0/' + xTail(i + 2), c: 0 }]); i += 3;
    }

    var pluralM = n >= 3 && /(هم|كم|تم)$/.test(bare);

    /* 3) بقية الحروف حرفًا حرفًا */
    for (; i < n; i++) {
      var l = L[i], ch = l.ch, m = l.m, last = i === n - 1, first = i === 0, nx = L[i + 1], pv = L[i - 1];
      var has = function (x) { return m.indexOf(x) >= 0; };
      var tan = has(FATHATAN) || has(DAMMATAN) || has(KASRATAN);
      var vow = has(FATHA) || has(DAMMA) || has(KASRA);
      var nextIsMadd = nx && (((nx.ch === 'ا' || nx.ch === 'ى') && (!nx.m || nx.m === FATHATAN)) || nx.ch === 'ة');
      var A;
      var dropBeforeWasl = function () {
        return ctx.nextWasl === 1 ? [{ p: '', c: 0 }, { p: '0', c: 0.6 }] : [{ p: '0', c: 0 }, { p: '', c: 0.2 }];
      };

      if ((ch === 'ا' || ch === 'ى') && !m && pv && pv.m.indexOf(FATHATAN) >= 0) A = [{ p: '', c: 0 }];
      else if (ch === 'ٱ') A = START ? [{ p: '/', c: 0 }] : [{ p: '', c: 0 }];
      else if (ch === 'آ') A = [{ p: '/0', c: 0 }];
      else if ((ch === 'ا' || ch === 'ى') && !has(SHADDA)) {
        if (first) {
          if (START) A = [{ p: '/', c: 0 }];
          else if (vow) A = [{ p: '', c: 0.05 }, { p: '/', c: 0.05 }];
          else if (ctx.hemStart) A = [{ p: '/', c: 0 }, { p: '', c: 0.1 }];
          else A = [{ p: '', c: 0 }, { p: '/', c: 0.15 }];
        }
        else if (vow) A = [{ p: '/', c: 0 }];
        else if (tan) A = [{ p: '0', c: 0 }];
        else if (ch === 'ا' && nx && nx.m.indexOf(SUKUN) >= 0) A = [{ p: '', c: 0 }];
        else if (ch === 'ا' && i === 1 && !marked && n >= 5 && 'وفبلك'.indexOf(bare[0]) >= 0) A = [{ p: '0', c: 0 }, { p: '', c: 0.15 }];
        else if (last && n >= 3 && pv.ch === 'و' && ch === 'ا' && (!pv.m || pv.m === SUKUN)) A = (L[i - 2] && L[i - 2].m.indexOf(DAMMA) >= 0) ? [{ p: '', c: 0 }] : [{ p: '', c: 0 }, { p: '0', c: 0.4 }];
        else if (last && ctx.nextWasl) A = dropBeforeWasl();
        else A = [{ p: '0', c: 0 }];
      }
      else if (ch === 'ة' && !m) A = END ? [{ p: '0', c: 0 }, { p: '/0', c: 0.1 }] : [{ p: '/', c: 0 }, { p: '/0', c: 0.25 }];
      else if (m) {
        var p = '';
        if (has(SHADDA)) p += '0';
        if (tan) p += '/0'; else if (vow) p += '/'; else if (has(SUKUN)) { if (!p) p = '0'; } else if (has(SHADDA)) p += '/';
        if (has(DAGGER) && !tan) { if (p[p.length - 1] !== '/') p += '/'; if (!(nx && (nx.ch === 'ا' || nx.ch === 'ى'))) p += '0'; }
        if (has(SHADDA) && !tan && !vow && !has(DAGGER) && nextIsMadd) p = '0/';
        A = [{ p: p, c: 0 }];
        if (last) {
          var e = p[p.length - 1];
          if (tan) { if (END && !has(FATHATAN)) A = [{ p: p.slice(0, -2) + '0', c: 0 }, { p: p, c: 0.05 }]; }
          else if (e === '/' && !has(DAGGER)) {
            if (END) A = [{ p: p + '0', c: 0 }, { p: p.slice(0, -1) + '0', c: 0.05 }];
            else if (ch === 'ه' || (ch === 'م' && pluralM)) A.push({ p: p + '0', c: 0.15 });
            else if (ch === 'ة') A.push({ p: p + '0', c: 0.5 });
          }
          else if (p === '0' && ctx.nextWasl && !END) A = [{ p: '/', c: 0 }, { p: '0', c: 0.5 }];
        }
      }
      else if (ch === 'و' && i >= 2 - 1 && n >= 3 && nx && i + 1 === n - 1 && nx.ch === 'ا' && !nx.m && pv && (pv.m.indexOf(DAMMA) >= 0 || !pv.m && !marked)) {
        A = pv.m ? [{ p: '0', c: 0 }] : [{ p: '0', c: 0 }, { p: '/', c: 0.3 }];
      }
      else if ((ch === 'و' && pv && pv.m.indexOf(DAMMA) >= 0 || ch === 'ي' && pv && pv.m.indexOf(KASRA) >= 0) && !nextIsMadd) {
        A = (last && ctx.nextWasl && !END) ? dropBeforeWasl() : [{ p: '0', c: 0 }];
      }
      else if ((ch === 'و' || ch === 'ي') && pv && pv.m.indexOf(FATHA) >= 0 && !nextIsMadd) {
        A = last && !END ? [{ p: '0', c: 0 }, { p: '/', c: 0.2 }] : [{ p: '0', c: 0 }, { p: '/', c: 0.3 }];
      }
      else if (first) A = [{ p: '/', c: 0 }];
      else if (nextIsMadd) A = [{ p: '/', c: 0 }, { p: '0/', c: 0.4 }];
      else if (!last) {
        if (ch === 'و' || ch === 'ي') A = [{ p: '0', c: 0 }, { p: '/', c: 0.1 }, { p: '0/', c: 0.5 }];
        else A = [{ p: '/', c: 0 }, { p: '0', c: 0 }, { p: '0/', c: 0.4 }];
      }
      else if (ch === 'و' || ch === 'ي') {
        if (END) A = [{ p: '0', c: 0 }, { p: '/0', c: 0.3 }];
        else if (ctx.nextWasl === 1) A = [{ p: '', c: 0 }, { p: '/', c: 0.3 }, { p: '0', c: 0.6 }];
        else { A = [{ p: '0', c: 0 }, { p: '/', c: 0.3 }, { p: '/0', c: 0.4 }, { p: '0/', c: 0.45 }, { p: '0/0', c: 0.5 }]; if (ctx.nextWasl) A.push({ p: '', c: 0.2 }); }
      }
      else if (END) A = [{ p: '0', c: 0 }, { p: '/0', c: 0 }, { p: '0/0', c: 0.5 }];
      else A = [{ p: '/', c: 0 }, { p: '0', c: 0.1 }, { p: '/0', c: (ch === 'ه' || pluralM) ? 0.15 : 0.3 }, { p: '0/', c: 0.45 }];

      push(ch + m, A);
    }
    if (!marked && Dict.packs.length) applyDict(bare, out, END, START);
    return out;
  }

  /* قراءات المعجم: ترجّح التشكيل المحتمل للكلمة غير المشكولة */
  var READ = null;
  var SUFS = [['', null], ['ه', ['//', '//0', '/0']], ['ة', ['//', '//0', '/0']], ['ها', ['//0']], ['هم', ['//0']], ['ي', ['/0']],
    ['ك', ['//', '/0']], ['نا', ['//0']], ['كم', ['//0']], ['هن', ['//0/', '//0']], ['ا', ['/0']],
    ['ات', ['/0/', '/0/0', '/00']], ['ين', ['/0/', '/00', '/0/0']], ['ون', ['/0/', '/00', '/0/0']], ['ان', ['/0/', '/00', '/0/0']]];
  var PRE_OK = [null, /^[وفبلك]/, /^(ال|لل|[وف][بلك])/, /^([وفبك]ال|[وف]لل)/, /^[وف][بك]ال/];
  function applyDict(bare, out, END, START0) {
    var n = bare.length, sup = out.map(function (s) { return new Array(s.alts.length).fill(false); }), any = false, minSi = 1e9;
    for (var s = 0; s <= 4 && s < n - 1; s++) {
      if (s && !PRE_OK[s].test(bare)) continue;
      var si = -1, inArt = false;
      for (var q = 0; q < out.length; q++) {
        if (out[q].li === s) { si = q; break; }
        if (out[q].ln > 1 && out[q].li + out[q].ln - 1 === s) { si = q + 1; inArt = true; break; }
      }
      if (si < 0 || si > out.length) continue;
      for (var f = 0; f < SUFS.length; f++) {
        var suf = SUFS[f][0];
        if (suf && (n - s - suf.length < 2 || bare.slice(n - suf.length) !== suf)) continue;
        var stemB = bare.slice(s, n - suf.length), keys = READ(stemB);
        if (suf && suf !== 'ة' && stemB[stemB.length - 1] === 'ت') { var k2 = READ(stemB.slice(0, -1) + 'ة'); if (k2) keys = (keys || []).concat(k2); }
        if (!keys) continue;
        var allowed = [];
        keys.forEach(function (K) {
          var flex = K[K.length - 1] === 'F', st = flex ? K.slice(0, -1) : K;
          if (inArt) { if (st[0] !== '/') return; st = st.slice(1); }
          else if (bare[s] === 'ا' && st.slice(0, 2) === '/0' && !START0) st = st.slice(1);
          if (!suf) { if (flex) allowed.push(st + '/', st + '/0', st + '0'); else { allowed.push(st); if (st[st.length - 1] === '0') allowed.push(st.slice(0, -1)); } }
          else if (flex) SUFS[f][1].forEach(function (x) { allowed.push(st + x); });
        });
        if (!allowed.length) continue;
        if (si >= out.length) continue;
        var pick = [];
        (function dfs(qi, built) {
          if (qi === out.length) { if (allowed.indexOf(built) >= 0) { any = true; if (si < minSi) minSi = si; for (var z = si; z < qi; z++) sup[z][pick[z]] = true; } return; }
          var al = out[qi].alts;
          for (var a = 0; a < al.length; a++) {
            var nb = built + al[a].p, ok = false;
            for (var y = 0; y < allowed.length; y++) if (allowed[y].lastIndexOf(nb, 0) === 0) { ok = true; break; }
            if (ok) { pick[qi] = a; dfs(qi + 1, nb); }
          }
        })(si, '');
      }
    }
    if (!any) return;
    for (var z = minSi; z < out.length; z++) {
      if (sup[z].indexOf(true) < 0) continue;
      out[z].alts.forEach(function (a, ai) { if (!sup[z][ai]) a.c += 0.3; else if (a.c > 0.1) a.c = 0.1; });
    }
  }

  var SPLIT_RE = /\s*(?:\.{2,}|…+|\*+|\t+|\s{3,}|\s[-–—=\/|]+\s|[=|]+)\s*/;
  var WORD_RE = /[ء-غف-ْٰٱ]+/g;

  function prepare(line) {
    line = line.replace(/ـ/g, '');
    var parts = line.split(SPLIT_RE).filter(function (s) { return strip(s).replace(/[^ء-يٱ]/g, '').length; });
    if (parts.length > 2) parts = [parts.slice(0, parts.length - 1).join(' '), parts[parts.length - 1]];
    var words = [], hemOf = [];
    parts.forEach(function (p, pi) { (p.match(WORD_RE) || []).forEach(function (w) { if (parseWord(w).length) { words.push(w); hemOf.push(pi); } }); });
    var slots = [], wordInfo = [], split = -1;
    for (var wi = 0; wi < words.length; wi++) {
      var nextWasl = 0, nw = words[wi + 1];
      if (nw && hemOf[wi + 1] === hemOf[wi]) {
        var nb = strip(nw), nL = parseWord(nw);
        if (nb[0] === 'ٱ' || (nb.slice(0, 2) === 'ال' && nb.length >= 4 && !LEX[nb])) nextWasl = 1;
        else if (LEX[nb] && LEX[nb][0][0] === '~') nextWasl = 1;
        else if (nb[0] === 'ا' && !(nL[0] && /[َ-ِ]/.test(nL[0].m) && false)) nextWasl = 2;
      }
      var ctx = {
        wi: wi, lineStart: wi === 0, lineEnd: wi === words.length - 1,
        hemEnd: hemOf[wi + 1] !== undefined && hemOf[wi + 1] !== hemOf[wi],
        hemStart: wi > 0 && hemOf[wi - 1] !== hemOf[wi], nextWasl: nextWasl
      };
      if (ctx.hemStart) split = slots.length;
      var ws = wordSlots(words[wi], ctx);
      wordInfo.push({ text: words[wi], s0: slots.length, s1: slots.length + ws.length, hem: hemOf[wi] });
      for (var j = 0; j < ws.length; j++) slots.push(ws[j]);
    }
    return { slots: slots, words: wordInfo, split: split, hasSplit: parts.length === 2 };
  }

  /* ---------- البحور ---------- */
  function v(p, n, c) { return { p: p, n: n, c: c || 0 }; }
  var T = {
    faulun: [v('//0/0', 'فعولن'), v('//0/', 'فعولُ', .05)],
    mafailun: [v('//0/0/0', 'مفاعيلن'), v('//0//0', 'مفاعلن', .05), v('//0/0/', 'مفاعيلُ', .2)],
    mustaf: [v('/0/0//0', 'مستفعلن'), v('//0//0', 'متفعلن', .05), v('/0///0', 'مستعلن', .05), v('////0', 'متعلن', .25)],
    failun: [v('/0//0', 'فاعلن'), v('///0', 'فعِلن', .05)],
    failatun: [v('/0//0/0', 'فاعلاتن'), v('///0/0', 'فعلاتن', .05), v('/0//0/', 'فاعلاتُ', .25)],
    mutafa: [v('///0//0', 'متفاعلن'), v('/0/0//0', 'متْفاعلن', .05)],
    mufaala: [v('//0///0', 'مفاعلتن'), v('//0/0/0', 'مفاعلْتن', .05)],
    hazaj: [v('//0/0/0', 'مفاعيلن'), v('//0/0/', 'مفاعيلُ', .05)],
    mustafK: [v('/0/0//0', 'مستفعلن'), v('//0//0', 'متفعلن', .03)],
    khabab: [v('/0//0', 'فاعلن'), v('///0', 'فعِلن'), v('/0/0', 'فعْلن', .05)]
  };
  var rajazEnd = T.mustaf.concat([v('/0/0/0', 'مستفعلْ', .05), v('//0/0', 'متفعلْ', .05)]);
  function rep(x, k) { var a = []; for (var i = 0; i < k; i++) a.push(x); return a; }

  var FORMS = [
    { m: 'الطويل', f: 'تام', key: 'فعولن مفاعيلن فعولن مفاعيلن',
      s: [T.faulun, T.mafailun, T.faulun, [v('//0//0', 'مفاعلن'), v('//0/0/0', 'مفاعيلن', .1), v('//0/0', 'فعولن', .2)]],
      a: [T.faulun, T.mafailun, T.faulun, [v('//0/0/0', 'مفاعيلن'), v('//0//0', 'مفاعلن'), v('//0/0', 'فعولن')]] },
    { m: 'الكامل', f: 'تام', key: 'متفاعلن متفاعلن متفاعلن',
      s: [T.mutafa, T.mutafa, [v('///0//0', 'متفاعلن'), v('/0/0//0', 'متْفاعلن', .05), v('///0', 'متَفا', .1), v('/0/0', 'متْفا', .15)]],
      a: [T.mutafa, T.mutafa, [v('///0//0', 'متفاعلن'), v('/0/0//0', 'متْفاعلن', .05), v('///0/0', 'متفاعلْ'), v('/0/0/0', 'متْفاعلْ', .05), v('///0', 'متَفا'), v('/0/0', 'متْفا', .05)]] },
    { m: 'الكامل', f: 'مجزوء', key: 'متفاعلن متفاعلن',
      s: [T.mutafa, T.mutafa],
      a: [T.mutafa, [v('///0//0', 'متفاعلن'), v('/0/0//0', 'متْفاعلن', .05), v('///0//0/0', 'متفاعلاتن'), v('/0/0//0/0', 'متْفاعلاتن', .05), v('///0//00', 'متفاعلانْ'), v('/0/0//00', 'متْفاعلانْ', .05), v('///0/0', 'متفاعلْ'), v('/0/0/0', 'متْفاعلْ', .05)]] },
    { m: 'البسيط', f: 'تام', key: 'مستفعلن فاعلن مستفعلن فاعلن',
      s: [T.mustaf, T.failun, T.mustaf, [v('///0', 'فعِلن'), v('/0/0', 'فعْلن', .1), v('/0//0', 'فاعلن', .3)]],
      a: [T.mustaf, T.failun, T.mustaf, [v('///0', 'فعِلن'), v('/0/0', 'فعْلن')]] },
    { m: 'البسيط', f: 'مخلّع', key: 'مستفعلن فاعلن فعولن',
      s: [T.mustaf, T.failun, [v('//0/0', 'فعولن')]], a: [T.mustaf, T.failun, [v('//0/0', 'فعولن')]] },
    { m: 'البسيط', f: 'مجزوء', key: 'مستفعلن فاعلن مستفعلن',
      s: [T.mustaf, T.failun, T.mustaf],
      a: [T.mustaf, T.failun, T.mustaf.concat([v('/0/0//00', 'مستفعلانْ'), v('/0/0/0', 'مفعولن')])] },
    { m: 'الوافر', f: 'تام', key: 'مفاعلتن مفاعلتن فعولن',
      s: [T.mufaala, T.mufaala, [v('//0/0', 'فعولن')]], a: [T.mufaala, T.mufaala, [v('//0/0', 'فعولن')]] },
    { m: 'الوافر', f: 'مجزوء', key: 'مفاعلتن مفاعلتن', s: [T.mufaala, T.mufaala], a: [T.mufaala, T.mufaala] },
    { m: 'الخفيف', f: 'تام', key: 'فاعلاتن مستفع لن فاعلاتن',
      s: [T.failatun, T.mustafK, [v('/0//0/0', 'فاعلاتن'), v('///0/0', 'فعلاتن', .05), v('/0//0', 'فاعلن', .2)]],
      a: [T.failatun, T.mustafK, [v('/0//0/0', 'فاعلاتن'), v('///0/0', 'فعلاتن', .05), v('/0/0/0', 'فالاتن', .05), v('/0//0', 'فاعلن', .1), v('///0', 'فعِلن', .15)]] },
    { m: 'الخفيف', f: 'مجزوء', key: 'فاعلاتن مستفع لن', s: [T.failatun, T.mustafK], a: [T.failatun, T.mustafK] },
    { m: 'الرمل', f: 'تام', key: 'فاعلاتن فاعلاتن فاعلن',
      s: [T.failatun, T.failatun, [v('/0//0', 'فاعلن'), v('///0', 'فعِلن', .05), v('/0//0/0', 'فاعلاتن', .1), v('///0/0', 'فعلاتن', .15)]],
      a: [T.failatun, T.failatun, [v('/0//0/0', 'فاعلاتن'), v('///0/0', 'فعلاتن', .05), v('/0//00', 'فاعلانْ'), v('///00', 'فعلانْ', .05), v('/0//0', 'فاعلن'), v('///0', 'فعِلن', .05)]] },
    { m: 'الرمل', f: 'مجزوء', key: 'فاعلاتن فاعلاتن',
      s: [T.failatun, T.failatun],
      a: [T.failatun, [v('/0//0/0', 'فاعلاتن'), v('///0/0', 'فعلاتن', .05), v('/0//0/00', 'فاعلاتانْ'), v('/0//0', 'فاعلن'), v('///0', 'فعِلن', .05)]] },
    { m: 'المتقارب', f: 'تام', key: 'فعولن فعولن فعولن فعولن',
      s: [T.faulun, T.faulun, T.faulun, [v('//0/0', 'فعولن'), v('//0/', 'فعولُ', .05), v('//0', 'فعو', .05)]],
      a: [T.faulun, T.faulun, T.faulun, [v('//0/0', 'فعولن'), v('//00', 'فعولْ'), v('//0', 'فعو'), v('/0', 'فعْ', .1)]] },
    { m: 'المتقارب', f: 'مجزوء', key: 'فعولن فعولن فعولن',
      s: [T.faulun, T.faulun, [v('//0/0', 'فعولن'), v('//0', 'فعو', .05)]],
      a: [T.faulun, T.faulun, [v('//0/0', 'فعولن'), v('//0', 'فعو')]] },
    { m: 'الرجز', f: 'تام', key: 'مستفعلن مستفعلن مستفعلن', s: rep(T.mustaf, 3), a: [T.mustaf, T.mustaf, rajazEnd] },
    { m: 'الرجز', f: 'مجزوء', key: 'مستفعلن مستفعلن', s: rep(T.mustaf, 2), a: [T.mustaf, rajazEnd] },
    { m: 'الرجز', f: 'مشطور', key: 'مستفعلن مستفعلن مستفعلن', s: [T.mustaf, T.mustaf, rajazEnd], a: [] },
    { m: 'السريع', f: 'تام', key: 'مستفعلن مستفعلن فاعلن',
      s: [T.mustaf, T.mustaf, [v('/0//0', 'فاعلن'), v('///0', 'فعِلن', .05)]],
      a: [T.mustaf, T.mustaf, [v('/0//0', 'فاعلن'), v('/0//00', 'فاعلانْ'), v('/0/0', 'فعْلن'), v('///0', 'فعِلن')]] },
    { m: 'المنسرح', f: 'تام', key: 'مستفعلن مفعولاتُ مستعلن',
      s: [T.mustaf.slice(0, 3), [v('/0//0/', 'مفعلاتُ'), v('/0/0/0/', 'مفعولاتُ', .05), v('//0/0/', 'معولاتُ', .2)], [v('/0///0', 'مستعلن'), v('/0/0//0', 'مستفعلن', .1)]],
      a: [T.mustaf.slice(0, 3), [v('/0//0/', 'مفعلاتُ'), v('/0/0/0/', 'مفعولاتُ', .05), v('//0/0/', 'معولاتُ', .2)], [v('/0///0', 'مستعلن'), v('/0/0/0', 'مستفعلْ', .05)]] },
    { m: 'المجتث', f: '', key: 'مستفع لن فاعلاتن',
      s: [T.mustafK, [v('/0//0/0', 'فاعلاتن'), v('///0/0', 'فعلاتن', .05)]],
      a: [T.mustafK, [v('/0//0/0', 'فاعلاتن'), v('///0/0', 'فعلاتن', .05), v('/0/0/0', 'فالاتن', .05)]] },
    { m: 'الهزج', f: '', key: 'مفاعيلن مفاعيلن',
      s: [T.hazaj, T.hazaj], a: [T.hazaj, [v('//0/0/0', 'مفاعيلن'), v('//0/0', 'فعولن')]] },
    { m: 'المديد', f: '', key: 'فاعلاتن فاعلن فاعلاتن',
      s: [T.failatun, T.failun, [v('/0//0/0', 'فاعلاتن'), v('/0//0', 'فاعلن'), v('///0', 'فعِلن'), v('///0/0', 'فعلاتن', .05)]],
      a: [T.failatun, T.failun, [v('/0//0/0', 'فاعلاتن'), v('///0/0', 'فعلاتن', .05), v('/0//00', 'فاعلانْ'), v('/0//0', 'فاعلن'), v('///0', 'فعِلن'), v('/0/0', 'فعْلن')]] },
    { m: 'المتدارك', f: 'تام', key: 'فاعلن فاعلن فاعلن فاعلن', s: rep(T.khabab, 4), a: rep(T.khabab, 4) },
    { m: 'المتدارك', f: 'مجزوء', key: 'فاعلن فاعلن فاعلن', s: rep(T.khabab, 3), a: rep(T.khabab, 3) },
    { m: 'المضارع', f: '', key: 'مفاعيلُ فاع لاتن',
      s: [[v('//0/0/', 'مفاعيلُ'), v('//0//0', 'مفاعلن', .05)], [v('/0//0/0', 'فاعلاتن')]],
      a: [[v('//0/0/', 'مفاعيلُ'), v('//0//0', 'مفاعلن', .05)], [v('/0//0/0', 'فاعلاتن')]] },
    { m: 'المقتضب', f: '', key: 'مفعولاتُ مستعلن',
      s: [[v('/0//0/', 'مفعلاتُ'), v('//0/0/', 'معولاتُ', .1)], [v('/0///0', 'مستعلن')]],
      a: [[v('/0//0/', 'مفعلاتُ'), v('//0/0/', 'معولاتُ', .1)], [v('/0///0', 'مستعلن')]] }
  ];
  FORMS.forEach(function (f, i) { f.id = i; f.label = !f.f ? f.m : (f.f === 'تام' ? f.m + ' التام' : f.f + ' ' + f.m); });

  /* تفعيلات الشعر الحر */
  var FREE = [
    { id: 'f0', m: 'تفعيلة المتقارب', key: 'فعولن', t: T.faulun.concat([v('//0', 'فعو', .05)]) },
    { id: 'f1', m: 'تفعيلة المتدارك', key: 'فاعلن', t: T.khabab },
    { id: 'f2', m: 'تفعيلة الرجز', key: 'مستفعلن', t: rajazEnd },
    { id: 'f3', m: 'تفعيلة الكامل', key: 'متفاعلن', t: T.mutafa.concat([v('///0/0', 'متفاعلْ', .05), v('///0//00', 'متفاعلانْ', .05)]) },
    { id: 'f4', m: 'تفعيلة الرمل', key: 'فاعلاتن', t: T.failatun.concat([v('/0//0', 'فاعلن', .05), v('/0//00', 'فاعلانْ', .05)]) },
    { id: 'f5', m: 'تفعيلة الهزج', key: 'مفاعيلن', t: T.hazaj.concat([v('//0/0', 'فعولن', .05)]) },
    { id: 'f6', m: 'تفعيلة الوافر', key: 'مفاعلتن', t: T.mufaala.concat([v('//0/0', 'فعولن', .05)]) }
  ];
  FREE.forEach(function (f) { f.label = f.m; f.free = true; });

  function buildNFA(positions, hemPos) {
    var out = [[]], bounds = [0], cur = 0;
    positions.forEach(function (vars, pi) {
      var start = cur;
      var inter = vars.map(function (vr) { var ids = []; for (var k = 1; k < vr.p.length; k++) { ids.push(out.length); out.push([]); } return ids; });
      var end = out.length; out.push([]);
      vars.forEach(function (vr, vi) {
        var a = start;
        for (var k = 0; k < vr.p.length; k++) {
          var b = k === vr.p.length - 1 ? end : inter[vi][k];
          out[a].push({ from: a, to: b, ch: vr.p[k], w: k === 0 ? vr.c : 0, pos: pi, vi: vi, k: k });
          a = b;
        }
      });
      bounds.push(end); cur = end;
    });
    return { out: out, bounds: bounds, N: out.length, positions: positions, hemPos: hemPos == null ? -1 : hemPos };
  }
  function nfaOf(form, mode) {
    form._n = form._n || {};
    if (form._n[mode]) return form._n[mode];
    var n;
    if (form.free) { n = buildNFA(rep(form.t, 12)); n.anyBound = true; }
    else if (mode === 'full') n = buildNFA(form.s.concat(form.a), form.a.length ? form.s.length : -1);
    else if (mode === 'sadr') n = buildNFA(form.s);
    else n = buildNFA(form.a);
    return (form._n[mode] = n);
  }

  function advance(nfa, cost, org, chars) {
    var N = nfa.N, out = nfa.out, n, j, es, e, cn, val;
    for (var ci = 0; ci < chars.length; ci++) {
      var c = chars[ci];
      for (n = 0; n < N; n++) {
        cn = cost[n]; if (cn > CAP) continue; es = out[n];
        for (j = 0; j < es.length; j++) { e = es[j]; val = cn + 1 + e.w; if (val < cost[e.to]) { cost[e.to] = val; org[e.to] = org[n]; } }
      }
      var nc = new Float64Array(N).fill(INF), no = new Int32Array(N);
      for (n = 0; n < N; n++) {
        cn = cost[n]; if (cn > CAP) continue;
        if (cn + 1 < nc[n]) { nc[n] = cn + 1; no[n] = org[n]; }
        es = out[n];
        for (j = 0; j < es.length; j++) { e = es[j]; val = cn + e.w + (e.ch === c ? 0 : 1); if (val < nc[e.to]) { nc[e.to] = val; no[e.to] = org[n]; } }
      }
      cost = nc; org = no;
    }
    return [cost, org];
  }

  /* مسار محلي بين عقدتين لاسترجاع العمليات */
  function localOps(nfa, s, e, chars, finalClosure) {
    var W = e - s + 1, m = chars.length, out = nfa.out, k, n, j, es, ed, val;
    var cost = new Float64Array(W).fill(INF); cost[0] = 0;
    var prevI = [], prevC = [];
    function closure(layer) {
      var pi = new Array(W).fill(null);
      for (n = 0; n < W; n++) {
        if (cost[n] >= INF) continue; es = out[n + s];
        for (j = 0; j < es.length; j++) { ed = es[j]; if (ed.to > e) continue; val = cost[n] + 1 + ed.w; if (val < cost[ed.to - s]) { cost[ed.to - s] = val; pi[ed.to - s] = ed; } }
      }
      prevI[layer] = pi;
    }
    for (k = 0; k < m; k++) {
      closure(k);
      var nc = new Float64Array(W).fill(INF), pc = new Array(W).fill(null);
      for (n = 0; n < W; n++) {
        if (cost[n] >= INF) continue;
        if (cost[n] + 1 < nc[n]) { nc[n] = cost[n] + 1; pc[n] = { from: n, ed: null }; }
        es = out[n + s];
        for (j = 0; j < es.length; j++) { ed = es[j]; if (ed.to > e) continue; val = cost[n] + ed.w + (ed.ch === chars[k] ? 0 : 1); if (val < nc[ed.to - s]) { nc[ed.to - s] = val; pc[ed.to - s] = { from: n, ed: ed }; } }
      }
      cost = nc; prevC[k + 1] = pc;
    }
    if (finalClosure) closure(m);
    var ops = [], x = e - s;
    function unwind(layer) { var pi = prevI[layer]; while (pi && pi[x]) { ops.push({ t: 'I', ed: pi[x] }); x = pi[x].from - s; } }
    if (finalClosure) unwind(m);
    for (k = m; k >= 1; k--) {
      var pcx = prevC[k][x]; if (!pcx) break;
      if (pcx.ed) ops.push({ t: pcx.ed.ch === chars[k - 1] ? 'M' : 'S', ed: pcx.ed, ch: chars[k - 1] });
      else ops.push({ t: 'D', ch: chars[k - 1] });
      x = pcx.from; unwind(k - 1);
    }
    return ops.reverse();
  }

  function match(slots, nfa, opts) {
    opts = opts || {};
    var N = nfa.N, S = slots.length, n, i;
    var D = new Float64Array(N).fill(INF); D[0] = 0;
    var hist = [];
    for (i = 0; i < S; i++) {
      var nd = new Float64Array(N).fill(INF), na = new Int8Array(N), no = new Int32Array(N);
      var alts = slots[i].alts;
      for (var ai = 0; ai < alts.length; ai++) {
        var cost = Float64Array.from(D), org = new Int32Array(N);
        for (n = 0; n < N; n++) org[n] = n;
        var r = advance(nfa, cost, org, alts[ai].p); cost = r[0]; org = r[1];
        for (n = 0; n < N; n++) { var val = cost[n] + alts[ai].c; if (val < nd[n]) { nd[n] = val; na[n] = ai; no[n] = org[n]; } }
      }
      hist.push({ na: na, no: no }); D = nd;
    }
    var endNode = -1, preNode = -1, total = INF;
    if (opts.prefix) {
      for (n = 0; n < N; n++) if (D[n] <= total) { total = D[n]; endNode = n; }
      preNode = endNode;
    } else {
      var c2 = Float64Array.from(D), o2 = new Int32Array(N);
      for (n = 0; n < N; n++) o2[n] = n;
      for (n = 0; n < N; n++) {
        if (c2[n] >= INF) continue; var es = nfa.out[n];
        for (var j = 0; j < es.length; j++) { var e = es[j], vv = c2[n] + 1 + e.w; if (vv < c2[e.to]) { c2[e.to] = vv; o2[e.to] = o2[n]; } }
      }
      var acc = nfa.anyBound ? nfa.bounds.slice(1) : [nfa.bounds[nfa.bounds.length - 1]];
      acc.forEach(function (b) { if (c2[b] < total) { total = c2[b]; endNode = b; preNode = o2[b]; } });
    }
    if (endNode < 0 || total >= INF) return { cost: INF, edits: 99, tafs: [], slotInfo: [] };
    if (opts.costOnly) return { cost: total };

    /* الاسترجاع */
    var slotOps = new Array(S), node = preNode, chosen = new Array(S);
    var tailOps = preNode !== endNode ? localOps(nfa, preNode, endNode, '', true) : [];
    for (i = S - 1; i >= 0; i--) {
      var h = hist[i], a = h.na[node], o = h.no[node];
      chosen[i] = slots[i].alts[a].p;
      slotOps[i] = localOps(nfa, o, node, chosen[i], false);
      node = o;
    }
    var tafs = [], edits = 0, curPos = 0, slotInfo = [], splitSlot = -1;
    function taf(pos, vi) {
      while (tafs.length <= pos) tafs.push(null);
      if (!tafs[pos]) tafs[pos] = { pos: pos, vi: vi, name: nfa.positions[pos][vi].n, pat: nfa.positions[pos][vi].p, syms: [], bad: 0 };
      return tafs[pos];
    }
    function apply(ops, si) {
      var bad = 0, firstPos = -1;
      ops.forEach(function (op) {
        var t;
        if (op.t === 'D') { t = tafs[curPos] || taf(curPos, 0); t.syms.push({ s: op.ch, st: 'extra' }); t.bad++; bad++; edits++; return; }
        curPos = op.ed.pos; t = taf(curPos, op.ed.vi);
        if (firstPos < 0 && op.t !== 'I') firstPos = curPos;
        if (op.t === 'M') t.syms.push({ s: op.ed.ch, st: 'ok' });
        else if (op.t === 'S') { t.syms.push({ s: op.ch, st: 'sub' }); t.bad++; bad++; edits++; }
        else { t.syms.push({ s: op.ed.ch, st: 'miss' }); t.bad++; bad++; edits++; }
      });
      if (si >= 0) {
        slotInfo[si] = { bad: bad, pos: firstPos < 0 ? curPos : firstPos, p: chosen[si] };
        if (nfa.hemPos > 0 && splitSlot < 0 && firstPos >= nfa.hemPos) splitSlot = si;
      }
    }
    for (i = 0; i < S; i++) apply(slotOps[i], i);
    var tailBad = tailOps.length;
    apply(tailOps, -1);
    for (i = 0; i < tafs.length; i++) if (!tafs[i]) tafs[i] = { pos: i, vi: 0, name: nfa.positions[i][0].n, pat: nfa.positions[i][0].p, syms: [], bad: 0, empty: true };
    var rest = [];
    if (opts.prefix && !nfa.anyBound) for (i = tafs.length; i < nfa.positions.length; i++) rest.push(nfa.positions[i][0].n);
    var atBound = nfa.bounds.indexOf(endNode) >= 0;
    return { cost: total, edits: edits, tafs: tafs, slotInfo: slotInfo, splitSlot: splitSlot, hemPos: nfa.hemPos, rest: rest, atBound: atBound, tailMissing: tailBad };
  }

  /* أفضل قراءة لسطر على بحر: بيت كامل أو شطر */
  function fitLine(prep, form, opts) {
    opts = opts || {};
    var modes = form.free ? ['full'] : (prep.hasSplit ? ['full'] : (form.a.length ? ['full', 'sadr', 'ajuz'] : ['full']));
    if (opts.mode) modes = [opts.mode];
    var best = null;
    modes.forEach(function (md) {
      var r = match(prep.slots, nfaOf(form, md), { costOnly: true, prefix: opts.prefix });
      if (!best || r.cost < best.cost - 1e-9) best = { cost: r.cost, mode: md };
    });
    if (opts.costOnly) return best;
    var full = match(prep.slots, nfaOf(form, best.mode), { prefix: opts.prefix });
    full.mode = best.mode; full.form = form;
    return full;
  }

  /* ترجيح شيوع البحور عند غياب التشكيل */
  var PRIOR = { 'الخفيف': .05, 'الرمل': .1, 'المتقارب': .1, 'المجتث': .2, 'الهزج': .2, 'السريع': .25, 'المنسرح': .3, 'المتدارك': .3, 'المديد': .35, 'الرجز': .65, 'المضارع': .6, 'المقتضب': .6 };
  function detect(lines, limit) {
    var preps = lines.slice(0, limit || 6).map(prepare).filter(function (p) { return p.slots.length; });
    var res = [], joined = lines.slice(0, limit || 6).join('');
    var nl = joined.replace(/[^\u0621-\u064A]/g, '').length, nm = joined.replace(/[^\u064B-\u0652]/g, '').length;
    var sparse = nm < nl * 0.35;
    FORMS.forEach(function (form, idx) {
      var sum = 0;
      for (var i = 0; i < preps.length; i++) { sum += fitLine(preps[i], form, { costOnly: true }).cost; if (sum > 40 * preps.length) break; }
      res.push({ form: form, cost: sum / Math.max(1, preps.length) + idx * 0.004 + (sparse ? (PRIOR[form.m] || 0) + (form.f && form.f !== 'تام' ? 0.1 : 0) : 0) });
    });
    res.sort(function (a, b) { return a.cost - b.cost; });
    return res;
  }

  function analyze(text, formId) {
    var lines = text.split(/\n+/).map(function (s) { return s.trim(); }).filter(function (s) { return /[ء-ي]/.test(s); });
    if (!lines.length) return null;
    var ranked = null, form;
    if (formId == null) { ranked = detect(lines); form = ranked[0].form; }
    else form = formById(formId);
    var verses = lines.map(function (ln) { var p = prepare(ln); var r = fitLine(p, form); r.prep = p; r.line = ln; return r; });
    var edits = verses.reduce(function (s, x) { return s + x.edits; }, 0);
    return { form: form, ranked: ranked, verses: verses, edits: edits };
  }

  function formById(id) {
    if (typeof id === 'string' && id[0] === 'f') return FREE.filter(function (f) { return f.id === id; })[0];
    return FORMS[+id];
  }

  /* وزن الكلمة المفردة (للمعجم): الجذع + F إن كان آخرها حرفًا معربًا */
  function weightOf(word) {
    var L = parseWord(word); if (!L.length) return '';
    var last = L[L.length - 1], flex = true, keepShadda = last.m.indexOf(SHADDA) >= 0;
    var pv = L[L.length - 2];
    if (last.ch === 'ا' || last.ch === 'ى' || last.ch === 'آ' || (last.m.indexOf(SUKUN) >= 0 && !keepShadda)) flex = false;
    else if ((last.ch === 'و' || last.ch === 'ي') && !keepShadda && !/[ً-ِ]/.test(last.m) && L.length > 1) flex = false;
    var w = L.map(function (l, i) { return l.ch + (i === L.length - 1 && flex ? '' : l.m); }).join('');
    var slots = wordSlots(w, { wi: 0, lineStart: true, lineEnd: false, hemEnd: false, hemStart: false, nextWasl: 0 });
    var s = '';
    for (var i = 0; i < slots.length; i++) {
      if (flex && i === slots.length - 1 && slots[i].t.length <= 1) break;
      s += slots[i].alts[0].p;
    }
    if (flex && keepShadda) s += '0';
    return s + (flex ? 'F' : '');
  }
  function weightMatches(key, realized) {
    if (key[key.length - 1] !== 'F') return key === realized;
    var st = key.slice(0, -1);
    return realized === st + '/' || realized === st + '/0' || realized === st + '0';
  }

  /* ---------- المعجم: حُزم نصية مرتبة بالكلمة المجردة، يُبحث فيها دون إنشاء كائن لكل كلمة ---------- */
  function lineStarts(t) {
    var n = 1, i = -1; while ((i = t.indexOf('\n', i + 1)) >= 0) n++;
    var a = new Int32Array(n), k = 1; i = -1; while ((i = t.indexOf('\n', i + 1)) >= 0) a[k++] = i + 1;
    return a;
  }
  function Pack(text, hasDefs) {
    this.V = text;
    var nd = hasDefs ? text.replace(/^([^|\n]*\|[^|\n]*\|[^|\n]*)\|[^\n]*$/gm, '$1') : text;
    this.B = strip(nd); this.Bn = this.B.replace(/[أإآ]/g, 'ا');
    this.vs = lineStarts(text); this.bs = lineStarts(this.B); this.n = this.vs.length;
  }
  Pack.prototype.key = function (i) { var s = this.bs[i]; return this.B.substring(s, this.B.indexOf('|', s)); };
  Pack.prototype.lookup = function (bare, out) {
    var lo = 0, hi = this.n;
    while (lo < hi) { var mid = (lo + hi) >> 1; if (this.key(mid) < bare) lo = mid + 1; else hi = mid; }
    for (; lo < this.n && this.key(lo) === bare; lo++) {
      var s = this.bs[lo], p1 = this.B.indexOf('|', s), w = this.B.substring(p1 + 1, this.B.indexOf('|', p1 + 1));
      if (out.indexOf(w) < 0) out.push(w);
    }
  };
  Pack.prototype.entry = function (i) {
    var e = i + 1 < this.n ? this.vs[i + 1] - 1 : this.V.length, p = this.V.substring(this.vs[i], e).split('|');
    return { v: p[0], b: strip(p[0]), w: p[1], c: +p[2], d: p[3] || '' };
  };
  var Dict = {
    packs: [], cache: Object.create(null), cacheN: 0,
    add: function (text, hasDefs) { this.packs.push(new Pack(text, hasDefs)); this.cache = Object.create(null); this.cacheN = 0; },
    count: function () { return this.packs.reduce(function (s, p) { return s + p.n; }, 0); },
    lookup: function (bare) {
      var c = Dict.cache[bare]; if (c !== undefined) return c || undefined;
      var out = []; for (var i = 0; i < Dict.packs.length; i++) Dict.packs[i].lookup(bare, out);
      if (Dict.cacheN++ > 6000) { Dict.cache = Object.create(null); Dict.cacheN = 0; }
      Dict.cache[bare] = out.length ? out : null;
      return out.length ? out : undefined;
    },
    /* q: {rh, st, rx, ws, real, cat, notBare, limit, cap} */
    search: function (q) {
      var items = [], total = 0, cap = q.cap || 3000, limit = q.limit || 60, capped = false, cat = q.cat == null ? -1 : q.cat;
      for (var pi = 0; pi < this.packs.length && !capped; pi++) {
        var P = this.packs[pi], Bn = P.Bn, bs = P.bs, n = P.n;
        for (var i = 0; i < n; i++) {
          var s = bs[i], p1 = Bn.indexOf('|', s);
          if (q.st && !Bn.startsWith(q.st, s)) continue;
          if (q.rh && (p1 - s < q.rh.length || !Bn.startsWith(q.rh, p1 - q.rh.length))) continue;
          var p2 = Bn.indexOf('|', p1 + 1);
          if (cat >= 0) { var e = i + 1 < n ? bs[i + 1] - 1 : Bn.length; if (+Bn.substring(p2 + 1, e) !== cat) continue; }
          if (q.ws || q.real) { var w = Bn.substring(p1 + 1, p2); if (q.ws && q.ws.indexOf(w) < 0) continue; if (q.real && !weightMatches(w, q.real)) continue; }
          if (q.rx && !q.rx.test(Bn.substring(s, p1))) continue;
          if (q.notBare && P.B.substring(s, p1) === q.notBare) continue;
          total++; if (items.length < limit) items.push(P.entry(i));
          if (total >= cap) { capped = true; break; }
        }
      }
      return { items: items, total: total, capped: capped };
    }
  };
  READ = Dict.lookup;

  var api = { Dict: Dict,
    FORMS: FORMS, FREE: FREE, prepare: prepare, match: match, fitLine: fitLine, detect: detect, analyze: analyze,
    formById: formById, weightOf: weightOf, weightMatches: weightMatches, strip: strip, nfaOf: nfaOf, wordSlots: wordSlots
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Arud = api;
})(typeof window !== 'undefined' ? window : this);
