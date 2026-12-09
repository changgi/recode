/*!
 * i18n.template.js v2.1 — KO/EN bilingual overlay, zero network requests.
 *
 *   <script src="./i18n.js" data-base="ko" data-slot=".topbar__inner" data-theme="light" defer></script>
 *
 * Language resolution, highest priority first:
 *   1. URL            ?lang=ko | ?lang=en      (explicit; remembered for this browser)
 *   2. localStorage   i18n-lang                (the visitor pressed KO | EN)
 *   3. automatic      timezone Asia/Seoul or navigator.language "ko*" → ko, else en
 * Search/preview bots are left on the base language so the Korean original stays indexed.
 *
 * The KO/EN control sits in the header (data-slot); on ≤640px, or inside a header that
 * has backdrop-filter/transform, it moves to <body> as a fixed 44×44 pill (a fixed child
 * of a filtered element would be positioned by that element, not the viewport).
 * <html lang> and data-lang are set synchronously so hub-nav.js (which watches them)
 * follows without extra wiring.
 *
 * Dictionary keys are Korean strings exactly as rendered; values are the English edition.
 * Inline markup (<em>, <b>, <a>) is allowed in values.
 */
(function () {
  'use strict';

  var DICT = {
"01 — 글": "01 — Text",
"02 — 판정": "02 — Verdict",
"03 — 줄별": "03 — By line",
"04 — 복원문": "04 — Repair",
"05 — 할 일": "05 — To do",
"06 — 보고서": "06 — Report",
"07 — 규칙": "07 — Rules",
"1. ¸ñÀû …": "1. Purpose …",
"1. 목적 …": "1. Purpose …",
"1줄": "1 line",
"2026³â ±â·Ï°ü¸® …": "2026 records …",
"2026년 기록관리 …": "2026 records …",
"6줄": "6 lines",
"6줄 복원 · 1줄 손실": "6 repaired · 1 lost",
"7줄 · 421자": "7 lines · 421 chars",
"CSV 저장": "Save CSV",
"EUC-KR을 UTF-8로 읽으면 짝이 맞지 않는 바이트가 버려지고 그 자리에 대체 문자()가 남습니다. 버려진 바이트는 글 안에 없으므로 어떤 도구도 되살릴 수 없습니다. Recode는 그 줄을 손실로 표시하고 원본 파일을 요구합니다.": "Reading EUC-KR as UTF-8 discards the bytes that do not pair and leaves a replacement mark in their place. The discarded bytes are no longer in the text, so no tool can rebuild them. Recode marks those lines as lost and asks for the original file.",
"GitHub 저장소": "GitHub repository",
"MIT 라이선스": "MIT licence",
"Markdown 저장": "Save Markdown",
"Recode 홈": "Recode home",
"UTF-8 BOM으로 저장": "Save as UTF-8 BOM",
"UTF-8로 저장": "Save as UTF-8",
"© 2026 송창기 · MIT License · 개인정보 처리 없음(no server)": "© 2026 Song Chang-gi · MIT License · no personal data (no server)",
"· 외부 CDN 0 · 정적 페이지": "· no external CDN · static page",
"고치지 말고 그대로 넣는 편이 낫습니다. 글자 모양과 바이트를 함께 보기 때문에, 손상 유형과 되살릴 수 있는 범위를 가릴 수 있습니다. 파일은 BOM·UTF-8·EUC-KR 순으로 읽어 봅니다.": "It is better not to fix it first. Seeing the characters together with the bytes is what lets Recode name the damage and the range that can be saved. Files are read as BOM, then UTF-8, then EUC-KR.",
"규칙": "Rules",
"글": "Text",
"글 넣기로 바로 가기": "Skip to the text input",
"글자": "Chars",
"글자 모양이 아니라 바이트를 본다": "The bytes are read, not the letter shapes",
"깨진 글": "Broken text",
"깨진 글 복원 판정": "Broken-text repair verdict",
"깨진 글을 그대로 붙여넣으세요": "Paste the broken text as it is",
"깨진 한글,": "Broken Korean:",
"깨진 한글의 손상 유형을 가리고, 되살릴 수 있는 글자는 UTF-8로 되돌리며, 되살릴 수 없는 손실은 줄 단위로 남기는 정적 페이지입니다. 글을 저장하거나 어디로 보내지 않습니다.": "A static page that names the damage in broken Korean, turns what can be saved back into UTF-8, and records unrecoverable loss line by line. It neither stores nor sends the text.",
"낮음": "Low",
"내 글 넣기": "Use my text",
"내보내기": "export",
"네 축": "Four axes",
"높음": "High",
"되살린 것": "Repaired",
"되살린 글은 고쳐 쓸 수 있게": "The repair stays editable",
"되살릴 수 없는 것은 되살렸다고 하지 않는다": "What cannot be recovered is never called recovered",
"만든 사람": "Made by",
"무엇을 보고, 무엇은 보지 않는가": "What is read, and what is not",
"무엇이, 얼마나 어긋났나": "What slipped, and by how much",
"문장 복사": "Copy sentences",
"문장마다 그 숫자가 나온 조건(줄 수·손상 유형·복원 범위)을 함께 적습니다. 이 보고서는 원문과 같다는 판정이 아니라, 어디를 확인할지 남기는 기록입니다.": "Every sentence carries the conditions that produced the number — lines, damage type, range repaired. This report is not a statement that the text equals the original; it records where to check.",
"바닥글 링크": "Footer links",
"발견한 것": "What was found",
"버전": "Version",
"보고서": "Report",
"보통": "Medium",
"복사": "Copy",
"복원": "Repair",
"복원 가능": "Recoverable",
"복원 점수": "Repair score",
"복원문": "Repair",
"복원문 다시 판정": "Judge the repair again",
"복원문은 편집할 수 있습니다. 빈 줄은 되살리지 못한 자리이니 원본과 대조해 채우세요. 내려받기는 UTF-8로 하며, 필요하면 BOM을 붙여 엑셀에서 바로 열리게 합니다.": "The repair can be edited. A blank line is a place that could not be recovered — fill it against the original. Downloads are UTF-8, with an optional BOM so a spreadsheet opens it directly.",
"복원은 글자 단위로만 합니다. 낱말·문장이 원문과 같은지는 확인하지 못하고, 표·각주·서식은 붙여넣는 과정에서 이미 사라졌을 수 있습니다. 복원 점수는 이 도구의 기준이며 원문 대조를 대신하지 않습니다.": "The repair works at the character level. It cannot confirm that words and sentences match the original, and tables, footnotes and formatting may already have vanished in the copy. The score is this tool's own limit; it does not replace a check against the original.",
"복원하지 못한 줄은 빈 줄로 남습니다. 복원 뒤에도 사람이 문장을 읽어 확인해야 합니다.": "Lines that could not be repaired stay blank. Even after repair, a person has to read the sentences to confirm them.",
"붙여넣은 글과 고른 파일은 전송되지 않습니다. 파일은 5MB까지 읽고, 그보다 크면 필요한 줄만 잘라 붙여넣어 주세요.": "The text you paste and the file you choose are not sent. Files up to 5 MB are read; beyond that, paste only the lines you need.",
"붙여넣은 글은 남지 않는다": "The pasted text does not stay",
"비우기": "Clear",
"사용 안내": "User guide",
"상태": "State",
"서유럽 문자셋": "Western European",
"손상": "Damaged",
"손상 유형": "damage types",
"손실": "lost",
"손실 없음": "No loss",
"숫자에 조건을 붙여": "Put the conditions next to the numbers",
"심각도 필터": "Filter by severity",
"어느 줄이, 무엇 때문에": "Which line, and why",
"어디서 어긋났는지부터": "start with where it slipped",
"웹에서 복사한 글, 옛 파일, 메신저로 온 문장 — 한글이 깨지는 모습은 몇 가지로 나뉩니다. Recode는 글자와 바이트를 되짚어 손상 유형을 가리고, 되살릴 수 있는 글자는 UTF-8로 되돌려 내려 줍니다. 되살릴 수 없는 손실은 숨기지 않고 그 줄만 짚습니다. 붙여넣은 글은 브라우저를 떠나지 않습니다.": "Text copied from the web, an old file, a message — broken Korean comes in a few shapes. Recode traces the characters and the bytes, names the damage, and turns what can be saved back into UTF-8. Loss that cannot be recovered is not hidden; the line is marked. What you paste never leaves the browser.",
"이 도구는 브라우저에서 글을 읽습니다. JavaScript를 켜 주세요.": "This tool reads the text in your browser. Please turn on JavaScript.",
"이 순서로 손대세요": "Work in this order",
"인쇄 · PDF": "Print · PDF",
"읽은 것": "Read",
"전송": "sent",
"전체": "All",
"점수는 네 축의 합입니다. 점수와 별도로, 이 글만으로는 알 수 없는 것(원본 파일의 바이트, 복원 뒤 문장이 원문과 같은지)을 늘 함께 적습니다.": "The score is the sum of four axes. Apart from the score, the page always says what this text cannot tell — the bytes of the original file, and whether the repaired sentence matches it.",
"점수를 가장 많이 잃은 축부터 정합니다. 복원이 끝나면 무엇을 원본과 대조할지 함께 남깁니다.": "They start from the axis that lost the most points. Each one leaves what to compare with the original once the repair is done.",
"주요 섹션": "Main sections",
"줄": "Line",
"줄 정합": "Line agreement",
"줄별": "By line",
"줄별 상태": "Line-by-line state",
"줄별 확인": "lines checked",
"파일 고르기": "Choose a file",
"판정": "Verdict",
"판정 기준": "Verdict rules",
"판정은 브라우저 안에서만 합니다. 글을 저장하거나 어디로 보내지 않으며, 내려받는 복원문·보고서는 사용자가 직접 저장할 때만 만들어집니다. 표본은 모두 가상 기관의 가상 문서입니다.": "The verdict runs in the browser only. Nothing is stored or sent, and the repair and report are made only when the user saves them. Every sample is an invented document from an invented institution.",
"판정하기": "Judge",
"표본 · 교육 운영 계획(안)": "Sample · Training plan (draft)",
"표본 — 손실된 글": "Sample — text already lost",
"표본 — 옛 문서(손실 섞임)": "Sample — old file with loss",
"표본 — 웹에서 복사한 글": "Sample — copied from the web",
"표본 복원 요약": "Sample repair summary",
"표본으로 판정하기": "Judge the sample",
"한 문서에 손상이 섞여 있을 수 있습니다. 줄마다 읽은 유형과 되살린 결과를 나란히 두고, 되살리지 못한 줄은 비워 둡니다. 빈 줄은 실패가 아니라 원본이 있어야 하는 자리입니다.": "One document can carry mixed damage. For each line the type read and the result are set side by side, and a line that could not be repaired is left empty. An empty line is not a failure; it is a place where the original is needed.",
"한국어다움": "Reads as Korean",
"한글이 깨지는 까닭은 대개 문자셋을 잘못 짚은 것입니다. UTF-8을 서유럽 문자셋이나 EUC-KR로 읽으면 글자 모양이 무너지지만 바이트는 남아 있습니다. Recode는 그 바이트를 되짚어 UTF-8로, 또는 EUC-KR로 다시 읽어 봅니다.": "Korean usually breaks because the wrong character set was assumed. Reading UTF-8 as a Western European set or as EUC-KR ruins the letter shapes, but the bytes remain. Recode traces those bytes and reads them again as UTF-8, or as EUC-KR.",
"할 일": "To do",
"확인 목록": "Checklist"
};
  var RULES = [];
  var TITLE_EN = "Recode — Bring broken Korean back";
  var META_EN = {"og:locale": "en_US", "og:title": "Broken Korean: start with where the bytes slipped", "og:description": "Name the damage and turn what can be saved back into UTF-8. What cannot be recovered is never hidden.", "twitter:title": "Recode — Bring broken Korean back", "twitter:description": "Damage type, recoverability and line-by-line state on one screen. In the browser only.", "description": "Paste broken Korean and Recode names the damage (UTF-8, EUC-KR, Western European), turns what can be saved back into UTF-8, and marks the lines that cannot be recovered. The text never leaves the browser."};
  var SITE_CSS = "";

  var KO = /[\uac00-\ud7af]/;
  var KO_G = /[\uac00-\ud7af]/g;
  var LS_KEY = 'i18n-lang';
  var BOT = /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|embedly|pinterest|kakaotalk|telegrambot|whatsapp|discordbot/i;

  var script = document.currentScript || document.querySelector('script[src*="i18n.js"]');
  var ds = (script && script.dataset) || {};
  var slotSel = ds.slot || '';
  var baseLang = (ds.base || 'ko').toLowerCase().slice(0, 2) === 'en' ? 'en' : 'ko';
  if (ds.key) LS_KEY = ds.key;

  var params = null;
  try { params = new URLSearchParams(location.search); } catch (e) { params = null; }

  function paramLang() {
    try {
      var v = String((params && params.get('lang')) || '').toLowerCase();
      return v === 'en' || v === 'ko' ? v : '';
    } catch (e) { return ''; }
  }

  function storedLang() {
    try {
      var v = String(localStorage.getItem(LS_KEY) || '').toLowerCase();
      return v === 'en' || v === 'ko' ? v : '';
    } catch (e) { return ''; }
  }

  function remember(lang) {
    try { localStorage.setItem(LS_KEY, lang); } catch (e) { /* private mode */ }
  }

  function autoLang() {
    try {
      if (BOT.test(navigator.userAgent || '')) return baseLang;
      var tz = '';
      try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { tz = ''; }
      var nav = String(navigator.language || navigator.userLanguage || '').toLowerCase();
      if (tz === 'Asia/Seoul' || nav.indexOf('ko') === 0) return 'ko';
      return 'en';
    } catch (e) { return baseLang; }
  }

  var qLang = paramLang();
  var lang, source;
  if (qLang) {
    lang = qLang;
    source = 'url';
    remember(lang);          // a shared ?lang=en link keeps its language on later pages
  } else {
    var s = storedLang();
    if (s) { lang = s; source = 'stored'; }
    else { lang = autoLang(); source = 'auto'; }
  }
  var isEN = lang === 'en';

  /* 계열 내비(hub-nav.js)가 실행 순서와 무관하게 같은 언어를 보도록 즉시 동기화한다. */
  try {
    document.documentElement.lang = lang;
    document.documentElement.setAttribute('data-lang', lang);
    document.documentElement.setAttribute('data-i18n-source', source);
  } catch (e) { /* noop */ }

  function norm(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }

  function lookup(s) {
    var k = norm(s);
    if (!k || !KO.test(k)) return null;
    return Object.prototype.hasOwnProperty.call(DICT, k) ? DICT[k] : null;
  }

  /* Dynamic strings (counts, dates, numbers) — an ordered rule list per site. */
  /* 억원 → KRW with a readable magnitude (437억원 → KRW 43.7bn, 74,000억원 → KRW 7.4tn). */
  function eok(n) {
    if (!isFinite(n)) return null;
    var v, u;
    if (n >= 10000) { v = n / 10000; u = 'tn'; }
    else if (n >= 10) { v = n / 10; u = 'bn'; }
    else { v = n * 100; u = 'm'; }
    var d = v >= 100 ? 0 : 1;
    return 'KRW ' + v.toFixed(d).replace(/\.0$/, '') + u;
  }

  function ruleify(s) {
    if (!KO.test(s)) return null;
    var out = s;
    for (var i = 0; i < RULES.length; i++) {
      var r = RULES[i], fmt = r[3] || '';
      try {
        if (fmt === 'eok') {
          out = out.replace(new RegExp(r[0], r[1] || 'g'), function (m, g1) {
            var t = eok(parseFloat(String(g1).replace(/,/g, '')));
            return t == null ? m : t;
          });
        } else {
          out = out.replace(new RegExp(r[0], r[1] || 'g'), r[2]);
        }
      } catch (e) { /* noop */ }
    }
    /* Accept a partial rule pass when most of the Korean is gone — the echo of a
       user's own query (?q=진료기록부) legitimately stays in Korean. */
    if (out === s) return null;
    var before = (s.match(KO_G) || []).length, after = (out.match(KO_G) || []).length;
    return !after || after <= before * 0.4 ? out : null;
  }

  var ATTRS = ['placeholder', 'aria-label', 'title', 'alt', 'aria-description'];

  function applyAttrs(root) {
    var els = root.querySelectorAll('[placeholder],[aria-label],[title],[alt],[aria-description]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i], tag = (el.tagName || '').toLowerCase();
      if (tag === 'script' || tag === 'style') continue;
      for (var j = 0; j < ATTRS.length; j++) {
        var a = ATTRS[j], v = el.getAttribute(a);
        if (!v || !KO.test(v)) continue;
        var t = lookup(v) || ruleify(v);
        if (t != null) el.setAttribute(a, t);
      }
    }
  }

  /* A text node inside <pre>/<code> can hold several lines; translate line by line so the
     terminal layout and its indentation survive. */
  function applyLines(n) {
    var raw = n.nodeValue;
    if (raw.indexOf('\n') < 0) return null;
    var lines = raw.split('\n'), hit = false;
    for (var i = 0; i < lines.length; i++) {
      var m = lines[i].match(/^(\s*)([\s\S]*?)(\s*)$/);
      if (!m || !KO.test(m[2])) continue;
      var t = lookup(m[2]) || ruleify(m[2]);
      if (t != null) { lines[i] = m[1] + t + m[3]; hit = true; }
    }
    return hit ? lines.join('\n') : null;
  }

  function applyTextNodes(root) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var jobs = [], n, t, r;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue || !KO.test(n.nodeValue)) continue;
      var parent = (n.parentNode && n.parentNode.nodeName || '').toLowerCase();
      if (parent === 'script' || parent === 'style') continue;   /* JS/CSS 문자열은 건드리지 않는다 */
      t = lookup(n.nodeValue);
      if (t != null) { jobs.push([n, t, 1]); continue; }
      var pl = applyLines(n);
      if (pl != null) { jobs.push([n, pl, 0]); continue; }
      r = ruleify(n.nodeValue);
      if (r != null) jobs.push([n, r, 0]);
    }
    for (var i = 0; i < jobs.length; i++) {
      if (!jobs[i][2]) { jobs[i][0].nodeValue = jobs[i][1]; continue; }
      var raw = jobs[i][0].nodeValue;
      var lead = (raw.match(/^\s*/) || [''])[0];
      var trail = (raw.match(/\s*$/) || [''])[0];
      jobs[i][0].nodeValue = lead + jobs[i][1] + trail;
    }
  }

  /* Block pass: a sentence split by inline markup (<b>, <br>, <em>) is matched whole.
     Only an element that holds Korean in its *own* text nodes qualifies — a decorative
     container (<div class="ph"><span class="dots">…</span><b>실측 규모</b></div>) whose
     Korean sits inside styled children keeps its structure; the child is translated by
     the text-node pass instead. Interactive or media descendants are never replaced
     unless the EN edition carries its own <a>/<button> markup. */
  var BLOCK_SEL = 'h1,h2,h3,h4,h5,h6,p,li,td,th,summary,figcaption,dt,dd,blockquote,caption,label,div,strong,em,b,small';
  var GUARD = 'a,button,input,select,textarea,img,svg,video,iframe,audio,[role="button"],[onclick]';

  function ownText(el) {
    var s = '';
    for (var n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3) s += n.nodeValue;
    }
    return s;
  }

  function applyBlocks(root) {
    var els = root.querySelectorAll(BLOCK_SEL);
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (!el.children.length) continue;
      if (!KO.test(ownText(el))) continue;
      if (!KO.test(el.textContent)) continue;
      var t = lookup(el.innerText) || lookup(el.textContent);
      if (t == null) continue;
      if (el.querySelector(GUARD) && t.indexOf('<a ') === -1 && t.indexOf('<button') === -1) continue;
      el.innerHTML = t;
    }
  }

  function setMeta() {
    if (!isEN) return;
    if (TITLE_EN && document.title !== TITLE_EN) document.title = TITLE_EN;
    for (var k in META_EN) {
      if (!Object.prototype.hasOwnProperty.call(META_EN, k)) continue;
      var el = document.querySelector('meta[name="' + k + '"],meta[property="' + k + '"]');
      if (el) el.setAttribute('content', META_EN[k]);
    }
  }

  var applying = false;
  function applyAll() {
    if (applying) return;
    applying = true;
    try {
      if (document.body) {
        applyBlocks(document.body);
        applyTextNodes(document.body);
        applyAttrs(document.body);
      }
      setMeta();
    } finally { applying = false; }
  }

  /* ── KO/EN control — header slot, fixed pill as fallback ─────────────────── */
  var CSS = '' +
    '.ls{--ls-line:rgba(127,127,127,.42);--ls-hover:rgba(127,127,127,.14);--ls-on:rgba(127,127,127,.20);' +
    '--ls-ink:#0f172a;color:var(--ls-ink);' +
    'display:inline-flex;align-items:center;gap:0;flex:0 0 auto;padding:2px;border:1px solid var(--ls-line);' +
    'border-radius:999px;font:800 12px/1 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;' +
    'letter-spacing:.04em;vertical-align:middle}' +
    '.ls[data-ink="light"]{--ls-ink:#f5f7fa;--ls-line:rgba(255,255,255,.46);--ls-hover:rgba(255,255,255,.16);--ls-on:rgba(255,255,255,.24)}' +
    '.ls a{display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;padding:0 10px;' +
    'border-radius:999px;color:var(--ls-ink);text-decoration:none;transition:background-color .18s,color .18s}' +
    '.ls a:hover{background:var(--ls-hover)}' +
    '.ls a:focus-visible{outline:2px solid currentColor;outline-offset:2px}' +
    '.ls a[aria-current="true"]{background:var(--ls-on);text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:2px}' +
    '.ls-sep{width:1px;height:14px;background:var(--ls-line)}' +
    '.ls .ls-d{display:contents}' +
    '.ls .ls-m{display:none}' +
    '@media (max-width:640px){.ls .ls-d{display:none}.ls .ls-m{display:inline-flex}}' +
    /* 떠 있는 필: backdrop-filter/transform 이 걸린 헤더 안에서는 position:fixed 의 기준이
       그 헤더가 되므로 body 로 옮겨 단다. 어두운 판 위에서도 4.5:1 이 넘는 밝은 잉크. */
    '.ls[data-placed="float"]{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2147483000;' +
    '--ls-ink:#f8fafc;--ls-line:rgba(255,255,255,.46);--ls-hover:rgba(255,255,255,.16);--ls-on:rgba(255,255,255,.24);' +
    'background:rgba(18,22,30,.92);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);' +
    'box-shadow:0 6px 22px rgba(0,0,0,.28)}' +
    '.ls[data-placed="float"] a{min-width:44px;min-height:44px}' +
    '#ls-fixed{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2147483000;' +
    'background:rgba(18,22,30,.92);color:#f8fafc;--ls-ink:#f8fafc;--ls-line:rgba(255,255,255,.46);' +
    '--ls-hover:rgba(255,255,255,.16);--ls-on:rgba(255,255,255,.24);' +
    '-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);box-shadow:0 6px 22px rgba(0,0,0,.28)}' +
    '#ls-fixed a{min-width:44px;min-height:44px}' +
    '#ls-fixed[data-inv="1"]{background:rgba(255,255,255,.94);color:#0f172a;--ls-ink:#0f172a;' +
    '--ls-line:rgba(15,23,42,.20);--ls-hover:rgba(15,23,42,.06);--ls-on:rgba(15,23,42,.12)}' +
    '@media print{.ls,#ls-fixed{display:none}}';

  function hrefFor(target) {
    var u;
    try { u = new URL(location.href); } catch (e) {
      return target === 'en' ? '?lang=en' : '?lang=ko';
    }
    u.searchParams.set('lang', target);   /* KO 쪽도 lang=ko 로 못 박아 공유·재방문에 같은 언어가 뜨게 */
    return u.pathname + (u.search || '') + u.hash;
  }

  function esc(s) { return String(s).replace(/"/g, '%22').replace(/</g, '%3C'); }

  function buildSwitch() {
    if (document.getElementById('ls-fixed') || document.querySelector('.ls')) return;
    var st = document.createElement('style');
    st.textContent = CSS + SITE_CSS;
    document.head.appendChild(st);

    var box = document.createElement('div');
    box.className = 'ls';
    box.setAttribute('data-ink', ds.ink || 'dark');
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', isEN ? 'Language' : 'Language / 언어');
    box.innerHTML =
      '<span class="ls-d">' +
      '<a href="' + esc(hrefFor('ko')) + '" lang="ko" hreflang="ko" data-set="ko"' + (isEN ? '' : ' aria-current="true"') + '>KO</a>' +
      '<span class="ls-sep" aria-hidden="true"></span>' +
      '<a href="' + esc(hrefFor('en')) + '" lang="en" hreflang="en" data-set="en"' + (isEN ? ' aria-current="true"' : '') + '>EN</a>' +
      '</span>' +
      '<a class="ls-m" href="' + esc(hrefFor(isEN ? 'ko' : 'en')) + '" lang="' + (isEN ? 'ko' : 'en') + '"' +
      ' data-set="' + (isEN ? 'ko' : 'en') + '" hreflang="' + (isEN ? 'ko' : 'en') + '"' +
      ' aria-label="' + (isEN ? 'View in Korean' : 'View in English') + '">' +
      (isEN ? 'KO' : 'EN') + '</a>';

    /* 토글 클릭 = 수동 선택 → localStorage 에 남겨 다음 페이지·재방문에도 유지. */
    box.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target;
      while (a && a !== box && !(a.getAttribute && a.getAttribute('data-set'))) a = a.parentNode;
      if (a && a !== box) remember(a.getAttribute('data-set'));
    });

    var host = null;
    if (slotSel) {
      try { host = document.querySelector(slotSel); } catch (e) { host = null; }
    }

    function narrow() {
      try { return window.matchMedia('(max-width:640px)').matches; } catch (e) { return false; }
    }
    /* 헤더에 backdrop-filter 가 있으면 fixed 자식이 뷰포트가 아니라 그 헤더 기준으로
       놓인다 → body 로 옮긴다(transform 은 애니메이션 중인 헤더까지 끌어내지 않도록 보지 않는다). */
    function filtered(el) {
      try {
        var cs = window.getComputedStyle(el);
        var v = cs.backdropFilter || cs.webkitBackdropFilter || '';
        return !!v && v !== 'none';
      } catch (e) { return false; }
    }
    function place() {
      if (!host) {
        box.id = 'ls-fixed';
        box.setAttribute('data-placed', 'float');
        if (box.parentNode !== document.body) document.body.appendChild(box);
        return;
      }
      var float = narrow() || filtered(host);
      var target = float ? document.body : host;
      if (box.parentNode !== target) target.appendChild(box);
      box.setAttribute('data-placed', float ? 'float' : 'header');
    }
    place();
    if (window.matchMedia) {
      try {
        var mq = window.matchMedia('(max-width:640px)');
        if (mq.addEventListener) mq.addEventListener('change', place);
        else if (mq.addListener) mq.addListener(place);
      } catch (e) { /* noop */ }
    }
    window.addEventListener('resize', place, { passive: true });
  }

  function start() {
    if (isEN) applyAll();
    buildSwitch();
    if (!isEN) return;
    // dynamic content (React views, hub-nav, tab panels) — re-apply as it appears
    var pending = false;
    var obs = new MutationObserver(function () {
      if (pending) return;
      pending = true;
      setTimeout(function () { pending = false; applyAll(); }, 60);
    });
    obs.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  function boot() {
    var delay = Number(ds.delay || 0);
    if (ds.when === 'load') setTimeout(start, delay || 150);
    else start();
  }
  if (document.readyState === 'complete') boot();
  else if (ds.when === 'load') window.addEventListener('load', boot);
  else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
