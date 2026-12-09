/*!
 * recode.js v1.0.0 — 깨진 한글의 원인을 가리고 되살린다.
 * 셈은 이 파일이 하고, 화면(app.js)은 그리기만 한다. 외부 전송 0, 표준 API만.
 */

export const VERSION = "1.0.0";
export const RULE_DATE = "2026-12-09";
export const LIMITS = { maxChars: 200000, plausible: 55, cleanBadRate: 0.004 };

/* ── 바이트 다루기 ─────────────────────────────────────────── */

/* Windows-1252 가 0x80–0x9F 에 놓은 글자 → 그 바이트. 8859-1 로 읽힌 글에는 이 글자가 섞인다. */
const CP1252 = {
  0x20ac: 0x80, 0x201a: 0x82, 0x0192: 0x83, 0x201e: 0x84, 0x2026: 0x85, 0x2020: 0x86,
  0x2021: 0x87, 0x02c6: 0x88, 0x2030: 0x89, 0x0160: 0x8a, 0x2039: 0x8b, 0x0152: 0x8c,
  0x017d: 0x8e, 0x2018: 0x91, 0x2019: 0x92, 0x201c: 0x93, 0x201d: 0x94, 0x2022: 0x95,
  0x2013: 0x96, 0x2014: 0x97, 0x02dc: 0x98, 0x2122: 0x99, 0x0161: 0x9a, 0x203a: 0x9b,
  0x0153: 0x9c, 0x017e: 0x9e, 0x0178: 0x9f,
};

/** 서유럽 문자셋(8859-1·1252)으로 읽힌 글을 바이트로 되돌린다. 되돌릴 수 없으면 null. */
export function toBytesLatin1(text) {
  const out = new Uint8Array(text.length + 1);
  let n = 0;
  for (const ch of text) {
    const cp = ch.codePointAt(0);
    let b;
    if (cp <= 0xff) b = cp;
    else if (Object.prototype.hasOwnProperty.call(CP1252, cp)) b = CP1252[cp];
    else return null;
    out[n++] = b;
  }
  return out.subarray(0, n);
}

function tryDecode(bytes, enc) {
  try {
    return new TextDecoder(enc, { fatal: true }).decode(bytes);
  } catch (e) {
    return null;
  }
}

let CP949_ENC = null;

/** CP949(EUC-KR)로 적을 수 있는 글자 → 바이트 표. 처음 한 번만 만든다. */
function cp949Encoder() {
  if (CP949_ENC) return CP949_ENC;
  const map = new Map();
  for (let b = 0; b < 0x80; b += 1) map.set(String.fromCharCode(b), [b]);
  let dec;
  try {
    dec = new TextDecoder("euc-kr");
  } catch (e) {
    CP949_ENC = map;
    return map;
  }
  for (let lead = 0x81; lead <= 0xfe; lead += 1) {
    for (let trail = 0x41; trail <= 0xfe; trail += 1) {
      if (trail === 0x7f) continue;
      const ch = dec.decode(new Uint8Array([lead, trail]));
      if (ch.length === 1 && ch !== "\uFFFD" && !map.has(ch)) map.set(ch, [lead, trail]);
    }
  }
  CP949_ENC = map;
  return map;
}

/** 글을 CP949 바이트로 적는다. 이 문자셋에 없는 글자가 있으면 null. */
export function encodeCp949(text) {
  const map = cp949Encoder();
  const out = [];
  for (const ch of text) {
    const b = map.get(ch);
    if (!b) return null;
    out.push(b[0], b[1]);
  }
  return new Uint8Array(out);
}

/* ── 손상의 흔적 ───────────────────────────────────────────── */

const RE_HANGUL = /[\uAC00-\uD7A3]/g;
const RE_HANJA = /[\u4E00-\u9FFF\uF900-\uFAFF]/g;
const RE_LATIN = /[A-Za-z]/g;
const RE_EXT = /[\u00A0-\u024F\u02B0-\u02FF\u2018-\u201F\u2020-\u2027\u20A0-\u20CF\u2122\u2030-\u203A]/g;
const RE_CTRL = /[\u0080-\u009F\u0000-\u0008\u000B\u000C\u000E-\u001F]/g;
const RE_JAMO = /[\u1100-\u11FF\u3130-\u318F]/g;
const RE_LOSS = /\uFFFD|占쏙옙|占|쏙|옙/g;
/* 흔한 한국어 조각 — 복원문이 한국어다운지 재는 데만 쓴다. */
const RE_COMMON = /(은|는|이|가|을|를|에|의|와|과|로|한다|있다|없다|기록|관리|자료|보고|파일|문서|교육|계획|대상|일정|평가|담당|년|월|일|및|등|한다|하여|위원회|보존|이관|목록|서고|전자)/g;

const count = (text, re) => (text.match(re) || []).length;

/** 이 글이 얼마나 한국어다운가 — 0~100. 후보 가운데 고르는 데 쓴다. */
export function plausibility(text) {
  const n = text.length;
  if (!n) return 0;
  const hangul = count(text, RE_HANGUL);
  const hanja = count(text, RE_HANJA);
  const latin = count(text, RE_LATIN);
  const letters = hangul + hanja + latin;
  const kr = letters ? hangul / letters : 0;
  const bad = (count(text, RE_EXT) * 1.4 + count(text, RE_LOSS) * 4 + count(text, RE_CTRL) * 1.4 + count(text, RE_JAMO) * 0.6) / n;
  const hits = count(text, RE_COMMON);
  const density = Math.min(1, hits / Math.max(1, n / 14));
  const score = 100 * (0.72 * kr + 0.28 * density) - 130 * bad;
  return Math.max(0, Math.min(100, Number(score.toFixed(1))));
}

/* ── 되살리기 후보 ─────────────────────────────────────────── */

const TRANSFORMS = [
  {
    name: "latin1-utf8",
    label: "서유럽 문자셋으로 읽힌 UTF-8",
    apply(s) {
      const b = toBytesLatin1(s);
      return b ? tryDecode(b, "utf-8") : null;
    },
  },
  {
    name: "latin1-cp949",
    label: "서유럽 문자셋으로 읽힌 EUC-KR",
    apply(s) {
      const b = toBytesLatin1(s);
      return b ? tryDecode(b, "euc-kr") : null;
    },
  },
  {
    name: "cp949-utf8",
    label: "EUC-KR로 읽힌 UTF-8",
    apply(s) {
      const b = encodeCp949(s);
      return b ? tryDecode(b, "utf-8") : null;
    },
  },
  {
    name: "double-latin1",
    label: "두 번 깨진 UTF-8",
    apply(s) {
      const once = TRANSFORMS[0].apply(s);
      return once ? TRANSFORMS[0].apply(once) : null;
    },
  },
];

function candidateFor(text) {
  const seen = new Set([text]);
  let best = { name: "none", label: "", text, score: plausibility(text) };
  for (const tr of TRANSFORMS) {
    let out = null;
    try {
      out = tr.apply(text);
    } catch (e) {
      out = null;
    }
    if (!out || seen.has(out)) continue;
    seen.add(out);
    const score = plausibility(out);
    if (score > best.score + 0.05) best = { name: tr.name, label: tr.label, text: out, score };
  }
  return best;
}

const KIND = {
  clean: "정상",
  "latin1-utf8": "UTF-8을 서유럽 문자셋으로 읽음",
  "latin1-cp949": "EUC-KR을 서유럽 문자셋으로 읽음",
  "cp949-utf8": "UTF-8을 EUC-KR로 읽음",
  "double-latin1": "두 번 깨진 UTF-8",
  lost: "되돌릴 수 없는 손실",
  mixed: "두 가지 손상이 섞임",
  unknown: "원인을 가리지 못함",
};

const badChars = (text) =>
  count(text, RE_EXT) + count(text, RE_CTRL) + count(text, RE_LOSS) + count(text, RE_JAMO);

function classifyLine(line) {
  if (!line.trim()) return { kind: "clean", text: line, score: 100 };
  const p = plausibility(line);
  const bad = badChars(line);
  const rate = line.length ? bad / line.length : 0;
  if (rate <= LIMITS.cleanBadRate && (p >= 78 || !count(line, RE_HANGUL))) return { kind: "clean", text: line, score: p };
  const c = candidateFor(line);
  if (c.score >= LIMITS.plausible && c.name !== "none") return { kind: c.name, text: c.text, score: c.score, label: c.label };
  if (count(line, RE_LOSS)) return { kind: "lost", text: null, score: p };
  return { kind: "unknown", text: null, score: p };
}

function classifyText(text) {
  const p = plausibility(text);
  const bad = badChars(text);
  const rate = text.length ? bad / text.length : 0;
  if (rate <= LIMITS.cleanBadRate && (p >= 78 || !count(text, RE_HANGUL))) return { kind: "clean", score: p, text };

  const whole = candidateFor(text);
  if (whole.score >= LIMITS.plausible && whole.name !== "none") {
    return { kind: whole.name, score: whole.score, text: whole.text, label: whole.label };
  }

  /* 문서 전체로는 한 번에 되돌릴 수 없을 때(줄마다 손상이 다를 때) 줄별로 되살려 잇는다. */
  const lines = text.split("\n");
  const parts = lines.map(classifyLine);
  const repaired = parts.filter((r) => r.text && r.kind !== "clean").length;
  if (repaired) {
    const joined = parts.map((r) => (r.kind === "clean" ? r.text : r.text || "")).join("\n");
    const joinedP = plausibility(joined);
    if (joinedP >= LIMITS.plausible) {
      const kinds = new Set(parts.filter((r) => r.kind !== "clean").map((r) => r.kind));
      const kind = kinds.size > 1 ? "mixed" : Array.from(kinds)[0];
      return { kind, score: joinedP, text: joined };
    }
  }
  if (count(text, RE_LOSS)) return { kind: "lost", score: p, text: null };
  return { kind: "unknown", score: p, text: null };
}

/* ── 파일 읽기 ─────────────────────────────────────────────── */

/** 파일 바이트를 읽는다 — BOM → UTF-8 → CP949 순으로 시도하고, 무엇으로 읽었는지 남긴다. */
export function readBytes(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf) {
    return { ok: true, encoding: "utf-8-bom", text: new TextDecoder("utf-8").decode(b.subarray(3)) };
  }
  if (b[0] === 0xff && b[1] === 0xfe) {
    return { ok: true, encoding: "utf-16le", text: new TextDecoder("utf-16le").decode(b.subarray(2)) };
  }
  const utf8 = tryDecode(b, "utf-8");
  if (utf8 != null) return { ok: true, encoding: "utf-8", text: utf8 };
  const euc = tryDecode(b, "euc-kr");
  if (euc != null) return { ok: true, encoding: "euc-kr", text: euc, rescued: true };
  return { ok: true, encoding: "binary", text: new TextDecoder("utf-8").decode(b) };
}

/* ── 판정 ─────────────────────────────────────────────────── */

const AXES = [
  { key: "recover", max: 40 },
  { key: "korean", max: 25 },
  { key: "loss", max: 20 },
  { key: "consistency", max: 15 },
];

export function gradeOf(score) {
  if (score >= 95) return "A+";
  if (score >= 90) return "A";
  if (score >= 80) return "B";
  if (score >= 70) return "C";
  if (score >= 60) return "D";
  return "F";
}

const d1 = (v) => Math.round(v * 10) / 10;

/**
 * 글을 읽고 손상 유형·복원 가능성·줄별 상태를 낸다.
 * @returns {{ok:boolean, error?:string, ...}}
 */
export function analyze(text) {
  const src = String(text == null ? "" : text).replace(/\r\n?/g, "\n");
  if (!src.trim()) return { ok: false, error: "empty" };
  if (src.length > LIMITS.maxChars) return { ok: false, error: "long", chars: src.length };

  const lines = src.split("\n");
  const result = classifyText(src);
  const wholeBad = badChars(src);
  const best = result.text;

  const rows = [];
  let damagedLines = 0;
  let lostLines = 0;
  let recoveredLines = 0;
  let badTotal = 0;
  let lostTotal = 0;
  const kinds = {};

  lines.forEach((line, i) => {
    const bad = badChars(line);
    const loss = count(line, RE_LOSS);
    let kind = "clean";
    let repaired = null;
    if (bad > 0 || plausibility(line) < 60) {
      const r = classifyLine(line);
      kind = r.kind;
      repaired = r.text;
      damagedLines += 1;
      badTotal += bad;
      lostTotal += loss;
      if (kind === "lost" || kind === "unknown") lostLines += 1;
      if (repaired) recoveredLines += 1;
      kinds[kind] = (kinds[kind] || 0) + 1;
    }
    rows.push({ n: i + 1, kind, chars: line.length, bad, loss, repaired, text: line });
  });

  const repairedText = best && result.kind !== "clean" ? best : result.kind === "clean" ? src : null;
  const recovered = best && result.kind !== "clean" ? count(best, RE_HANGUL) : count(src, RE_HANGUL);
  const koreanP = best ? plausibility(best) : plausibility(src);

  const damage = Math.max(1, wholeBad);
  const recoverRate = result.kind === "clean" ? 1 : Math.min(1, recoveredLines / Math.max(1, damagedLines));
  const lossRate = result.kind === "clean" ? 0 : Math.min(1, lostTotal / damage);
  const axes = {
    recover: d1(40 * recoverRate),
    korean: d1(25 * (koreanP / 100)),
    loss: d1(20 * (1 - lossRate)),
    consistency: d1(15 * (result.kind === "clean" ? 1 : damagedLines ? recoveredLines / damagedLines : 1)),
  };
  const score = d1(AXES.reduce((s, a) => s + axes[a.key], 0));

  const findings = [];
  if (result.kind !== "clean") {
    const rowsOf = (k) => rows.filter((r) => r.kind === k).map((r) => r.n);
    const push = (code, severity, rowList, data) => {
      if (rowList.length) findings.push({ code, severity, rows: rowList, data });
    };
    push("latin1_utf8", "high", rowsOf("latin1-utf8"), { n: rowsOf("latin1-utf8").length });
    push("latin1_cp949", "high", rowsOf("latin1-cp949"), { n: rowsOf("latin1-cp949").length });
    push("cp949_utf8", "med", rowsOf("cp949-utf8"), { n: rowsOf("cp949-utf8").length });
    push("double_latin1", "med", rowsOf("double-latin1"), { n: rowsOf("double-latin1").length });
    push("lost_bytes", "high", rowsOf("lost").concat(rowsOf("unknown")), { n: rowsOf("lost").length + rowsOf("unknown").length, chars: lostTotal });
    const kindsUsed = Object.keys(kinds);
    if (kindsUsed.length > 1) {
      findings.push({ code: "mixed_sources", severity: "med", rows: rows.filter((r) => r.kind !== "clean").map((r) => r.n), data: { kinds: kindsUsed.length } });
    }
    if (count(src, RE_CTRL) > 0) {
      findings.push({ code: "control_chars", severity: "low", rows: [], data: { n: count(src, RE_CTRL) } });
    }
    if (repairedText && count(repairedText, RE_LOSS) > 0) {
      findings.push({ code: "leftover_loss", severity: "high", rows: [], data: { n: count(repairedText, RE_LOSS) } });
    }
  }

  const lostShare = result.kind === "clean" ? 0 : Math.min(1, lostTotal / Math.max(1, badTotal));
  const band = result.kind === "clean" ? "clean" : lostShare > 0.05 ? "partial" : "recovered";

  return {
    ok: true,
    kind: result.kind,
    kindLabel: KIND[result.kind] || KIND.unknown,
    score,
    grade: gradeOf(score),
    band,
    axes,
    stats: {
      chars: src.length,
      lines: lines.length,
      damagedLines,
      recoveredLines,
      lostLines,
      badChars: wholeBad,
      lostChars: lostTotal,
      hangul: recovered,
      kinds,
      korean: koreanP,
    },
    repairedText,
    rows,
    findings,
    sourceText: src,
  };
}

/* ── 내보내기 ─────────────────────────────────────────────── */

const KIND_EN = {
  clean: "Intact",
  "latin1-utf8": "UTF-8 read as Western European",
  "latin1-cp949": "EUC-KR read as Western European",
  "cp949-utf8": "UTF-8 read as EUC-KR",
  "double-latin1": "Double-mangled UTF-8",
  lost: "Irrecoverable loss",
  mixed: "Two kinds of damage",
  unknown: "Cause not identified",
};

export function kindName(kind, lang = "ko") {
  return lang === "en" ? KIND_EN[kind] || KIND_EN.unknown : KIND[kind] || KIND.unknown;
}

export function toCsv(result, lang = "ko") {
  if (!result || result.ok === false) return "";
  const head = lang === "en"
    ? ["line", "state", "characters", "damaged", "repaired"]
    : ["줄", "상태", "글자", "손상", "복원"];
  const body = result.rows.map((r) => [
    r.n,
    kindName(r.kind, lang),
    r.chars,
    r.bad,
    r.repaired ? (lang === "en" ? "yes" : "가능") : r.kind === "clean" ? "" : lang === "en" ? "no" : "불가",
  ]);
  return [head, ...body]
    .map((cells) => cells.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
    .join("\r\n");
}
