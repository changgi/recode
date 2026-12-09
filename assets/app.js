/*!
 * app.js — Recode 화면. 셈은 recode.js, 이 파일은 입력·그리기·내보내기만 한다.
 */
import { analyze, readBytes, toCsv, kindName, plausibility, LIMITS, VERSION, RULE_DATE } from "./recode.js";
import { sample } from "../data/samples.js";

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const EN = document.documentElement.lang === "en";
const NF = new Intl.NumberFormat(EN ? "en-US" : "ko-KR");

let state = null;
let filter = "all";

const AXES = [
  { key: "recover", max: 40 },
  { key: "korean", max: 25 },
  { key: "loss", max: 20 },
  { key: "consistency", max: 15 },
];

const d1 = (v) => Number(v).toFixed(1);

const T = {
  ko: {
    ready: (s) => `${NF.format(s.lines)}줄 · ${NF.format(s.chars)}자 · 손상 ${NF.format(s.damagedLines)}줄 · ${s.kind}`,
    empty: "글을 기다리는 중입니다.",
    noDoc: "판정할 글이 없습니다.",
    long: (n) => `글이 너무 깁니다(${NF.format(n)}자). 20만 자까지 읽습니다. 필요한 부분만 잘라 넣어 주세요.`,
    fileBig: "파일이 5MB보다 큽니다. 필요한 부분만 잘라 붙여넣어 주세요.",
    fileOk: (enc, n) => `${enc} 파일 ${NF.format(n)}줄을 읽었습니다.`,
    fileRescued: "EUC-KR 파일을 되살려 읽었습니다.",
    fileError: "파일을 읽지 못했습니다.",
    band: {
      clean: "깨진 곳이 없습니다 — 그대로 쓰셔도 됩니다",
      recovered: "되살렸습니다 — 원본과 대조만 남았습니다",
      partial: "일부만 되살렸습니다 — 빈 줄은 원본이 있어야 합니다",
      lost: "되살릴 수 없습니다 — 원본 파일이 필요합니다",
    },
    scoreNote: (v) => `규칙 ${v}`,
    axesNote: (p) => `${p} / 4 축`,
    sev: { high: "높음", med: "보통", low: "낮음" },
    noFindings: "깨진 곳을 찾지 못했습니다. 남은 것은 원문과 대조하는 일입니다.",
    axes: { recover: "복원 가능", korean: "한국어다움", loss: "손실 없음", consistency: "줄 정합" },
    kind: {
      clean: "정상",
      "latin1-utf8": "UTF-8을 서유럽 문자셋으로",
      "latin1-cp949": "EUC-KR을 서유럽 문자셋으로",
      "cp949-utf8": "UTF-8을 EUC-KR로",
      "double-latin1": "두 번 깨진 UTF-8",
      lost: "손실",
      mixed: "섞인 손상",
      unknown: "원인 모름",
    },
    code: {
      latin1_utf8: {
        title: (d) => `UTF-8을 서유럽 문자셋으로 읽음 — ${d.n}줄`,
        text: () => "í•œê¸€처럼 악센트 글자가 늘어선 모습입니다. 원래 바이트가 그대로 있어 UTF-8로 다시 읽으면 되살아납니다.",
      },
      latin1_cp949: {
        title: (d) => `EUC-KR을 서유럽 문자셋으로 읽음 — ${d.n}줄`,
        text: () => "ÇÑ±Û처럼 대문자와 기호가 섞인 모습입니다. 바이트를 EUC-KR로 다시 읽으면 한글이 돌아옵니다.",
      },
      cp949_utf8: {
        title: (d) => `UTF-8을 EUC-KR로 읽음 — ${d.n}줄`,
        text: () => "한글과 한자가 뒤섞여 낯선 글자가 늘어선 모습입니다. 바이트를 UTF-8로 다시 읽어 봅니다.",
      },
      double_latin1: {
        title: (d) => `두 번 깨진 UTF-8 — ${d.n}줄`,
        text: () => "Ã«Â°처럼 물결표와 부호가 겹친 모습입니다. 두 번 되돌려야 원래 글자가 나옵니다.",
      },
      lost_bytes: {
        title: (d) => `되돌릴 수 없는 손실 — ${d.n}줄`,
        text: (d) => `대체 문자()와 빈 자리가 ${NF.format(d.chars)}자 남았습니다. 버려진 바이트는 글이 아니라 원본 파일에만 있습니다.`,
      },
      mixed_sources: {
        title: (d) => `한 문서에 ${d.kinds}가지 손상`,
        text: () => "줄마다 다른 문자셋을 거쳤습니다. 한 번에 되돌리지 말고 줄별 결과를 확인하세요.",
      },
      control_chars: {
        title: (d) => `보이지 않는 제어 문자 — ${d.n}자`,
        text: () => "복사하는 과정에서 0x80–0x9F 제어 문자가 섞였습니다. 되살리면 사라집니다.",
      },
      leftover_loss: {
        title: (d) => `복원문에 남은 대체 문자 — ${d.n}자`,
        text: () => "복원한 뒤에도 대체 문자가 남았습니다. 그 자리는 원본 파일에서 다시 가져와야 합니다.",
      },
    },
    fixLost: (v) => `−${d1(v)}점`,
    fixEmpty: "잃은 점수가 없습니다. 남은 것은 원문과 대조하는 일입니다.",
    fixNote: (n) => `확인 ${NF.format(n)}건`,
    next: {
      recover: "되살리지 못한 줄의 번호를 적고, 그 부분만 원본 파일이나 보낸 사람에게서 다시 받으세요. 글 안에는 그 바이트가 남아 있지 않습니다.",
      korean: "복원문을 소리 내어 읽어 낱말이 어색한 줄을 표시하세요. 글자 단위 복원은 맞아도 낱말이 바뀐 경우가 있습니다.",
      loss: "대체 문자()가 있던 자리를 원본과 대조해 채우세요. 채우기 전에는 그 줄을 인용하지 마세요.",
      consistency: "손상 유형이 다른 줄을 따로 모아 각각 다시 판정하세요. 한 문서에 웹에서 복사한 줄과 옛 파일 줄이 섞였을 수 있습니다.",
    },
    report: (r) => {
      const L = [];
      L.push(`${NF.format(r.stats.lines)}줄 ${NF.format(r.stats.chars)}자 가운데 ${NF.format(r.stats.damagedLines)}줄에서 손상을 읽었고, 유형은 ${kindName(r.kind, "ko")}입니다.`);
      L.push(`되살린 줄은 ${NF.format(r.stats.recoveredLines)}줄, 되살리지 못한 줄은 ${NF.format(r.stats.lostLines)}줄입니다. 손상으로 본 글자는 ${NF.format(r.stats.badChars)}자, 그 가운데 되돌릴 수 없는 자리는 ${NF.format(r.stats.lostChars)}자입니다.`);
      if (r.repairedText) L.push(`복원문의 한국어다움은 ${d1(r.stats.korean)}/100이고, 복원 점수는 ${r.score.toFixed(1)}점 ${r.grade}입니다.`);
      else L.push(`이 글에서는 되살릴 수 있는 줄을 찾지 못했습니다. 복원 점수는 ${r.score.toFixed(1)}점 ${r.grade}입니다.`);
      const lostRows = r.rows.filter((x) => x.kind === "lost" || x.kind === "unknown").map((x) => x.n);
      L.push(lostRows.length ? `원본과 대조할 줄: ${lostRows.slice(0, 12).join(", ")}${lostRows.length > 12 ? ` 외 ${lostRows.length - 12}줄` : ""}.` : "대체 문자로 사라진 자리는 없습니다. 복원문과 원문을 눈으로 대조하세요.");
      L.push("이 판정은 글자 단위 복원 결과이며, 표·각주·서식은 붙여넣는 과정에서 이미 사라졌을 수 있습니다. 원문과 같다는 확인을 대신하지 않습니다.");
      return L;
    },
    copied: "복사했습니다.",
    copyFail: "복사하지 못했습니다. 글을 직접 선택해 주세요.",
    saved: (name) => `${name}을 저장했습니다.`,
    savedNote: "복원할 줄이 없어 원문을 그대로 저장했습니다.",
    fixedNote: (r) => (r.stats.lostLines ? `빈 줄 ${NF.format(r.stats.lostLines)}개` : "빈 줄 없음"),
    fixedEmpty: "복원할 글이 없습니다.",
    linesNote: (n) => `${NF.format(n)}줄`,
    linesEmpty: "표에 넣을 줄이 없습니다.",
    fixedHint: (n) => (n ? `복원하지 못한 ${NF.format(n)}줄은 빈 줄로 남습니다. 원본에서 가져와 채우세요.` : "복원하지 못한 줄은 없습니다. 복원문을 원문과 대조하세요."),
    rejudge: "복원문을 다시 판정했습니다.",
    enc: { "utf-8": "UTF-8", "utf-8-bom": "UTF-8 BOM", "euc-kr": "EUC-KR", "utf-16le": "UTF-16", binary: "이진" },
  },
  en: {
    ready: (s) => `${NF.format(s.lines)} lines · ${NF.format(s.chars)} chars · ${NF.format(s.damagedLines)} damaged · ${s.kind}`,
    empty: "Waiting for text.",
    noDoc: "No text to judge.",
    long: (n) => `The text is too long (${NF.format(n)} chars). The limit is 200,000 characters. Paste only the part you need.`,
    fileBig: "The file is over 5 MB. Paste only the part you need.",
    fileOk: (enc, n) => `Read ${NF.format(n)} lines from a ${enc} file.`,
    fileRescued: "The EUC-KR file was read and recovered.",
    fileError: "Could not read the file.",
    band: {
      clean: "Nothing is broken — this text can be used as it is",
      recovered: "Recovered — only the comparison with the original is left",
      partial: "Partly recovered — the blank lines need the original file",
      lost: "Cannot be recovered — the original file is needed",
    },
    scoreNote: (v) => `rules ${v}`,
    axesNote: (p) => `${p} / 4 axes`,
    sev: { high: "High", med: "Medium", low: "Low" },
    noFindings: "Nothing broken was found. What remains is the comparison with the original.",
    axes: { recover: "Recoverable", korean: "Reads as Korean", loss: "No loss", consistency: "Line agreement" },
    kind: {
      clean: "Intact",
      "latin1-utf8": "UTF-8 as Western European",
      "latin1-cp949": "EUC-KR as Western European",
      "cp949-utf8": "UTF-8 as EUC-KR",
      "double-latin1": "Double-mangled UTF-8",
      lost: "Lost",
      mixed: "Mixed damage",
      unknown: "Unknown",
    },
    code: {
      latin1_utf8: {
        title: (d) => `UTF-8 read as Western European — ${d.n} lines`,
        text: () => "The text shows accented letters such as í•œê¸€. The original bytes are still there, so reading them as UTF-8 brings the Korean back.",
      },
      latin1_cp949: {
        title: (d) => `EUC-KR read as Western European — ${d.n} lines`,
        text: () => "Capitals and symbols such as ÇÑ±Û are the signature. Reading the bytes as EUC-KR returns the Korean.",
      },
      cp949_utf8: {
        title: (d) => `UTF-8 read as EUC-KR — ${d.n} lines`,
        text: () => "Korean and Hanja are mixed into unfamiliar characters. The bytes are read again as UTF-8.",
      },
      double_latin1: {
        title: (d) => `UTF-8 mangled twice — ${d.n} lines`,
        text: () => "Tildes and symbols such as Ã«Â° are stacked. It takes two passes to reach the original.",
      },
      lost_bytes: {
        title: (d) => `Irrecoverable loss — ${d.n} lines`,
        text: (d) => `${NF.format(d.chars)} characters are replacement marks and empty places. The discarded bytes live only in the original file, not in this text.`,
      },
      mixed_sources: {
        title: (d) => `${d.kinds} kinds of damage in one document`,
        text: () => "Each line passed through a different character set. Do not repair in one pass; read the line results.",
      },
      control_chars: {
        title: (d) => `Invisible control characters — ${d.n}`,
        text: () => "Characters 0x80–0x9F were carried in during the copy. They disappear when the text is recovered.",
      },
      leftover_loss: {
        title: (d) => `Replacement marks left in the repair — ${d.n}`,
        text: () => "Replacement marks remain after the repair. Those places must be taken from the original file.",
      },
    },
    fixLost: (v) => `−${d1(v)} pts`,
    fixEmpty: "No points lost. What remains is the comparison with the original.",
    fixNote: (n) => `${NF.format(n)} to check`,
    next: {
      recover: "Write down the line numbers you could not repair and get those parts again from the original file or the sender. The bytes are no longer in the text.",
      korean: "Read the repaired text aloud and mark the lines where a word feels wrong. A character-level repair can be right while a word has changed.",
      loss: "Fill the places where replacement marks stood, against the original. Do not quote those lines until they are filled.",
      consistency: "Group the lines with different damage and judge each group again. A document can mix lines copied from the web with lines from an old file.",
    },
    report: (r) => {
      const L = [];
      L.push(`Of ${NF.format(r.stats.lines)} lines and ${NF.format(r.stats.chars)} characters, ${NF.format(r.stats.damagedLines)} lines were damaged; the type is ${kindName(r.kind, "en")}.`);
      L.push(`${NF.format(r.stats.recoveredLines)} lines were repaired and ${NF.format(r.stats.lostLines)} could not be. Damage was seen in ${NF.format(r.stats.badChars)} characters, of which ${NF.format(r.stats.lostChars)} cannot be recovered.`);
      if (r.repairedText) L.push(`The repaired text reads as Korean at ${d1(r.stats.korean)}/100; the repair score is ${r.score.toFixed(1)} ${r.grade}.`);
      else L.push(`No repairable line was found. The repair score is ${r.score.toFixed(1)} ${r.grade}.`);
      const lostRows = r.rows.filter((x) => x.kind === "lost" || x.kind === "unknown").map((x) => x.n);
      L.push(lostRows.length ? `Lines to compare with the original: ${lostRows.slice(0, 12).join(", ")}${lostRows.length > 12 ? ` +${lostRows.length - 12}` : ""}.` : "No characters were lost to replacement marks. Compare the repair with the original by eye.");
      L.push("This verdict covers character-level repair only; tables, footnotes and formatting may already have vanished in the copy. It does not replace a check against the original.");
      return L;
    },
    copied: "Copied.",
    copyFail: "Could not copy. Select the text and copy it yourself.",
    saved: (name) => `Saved ${name}.`,
    savedNote: "No line needed repair, so the original was saved as it is.",
    fixedNote: (r) => (r.stats.lostLines ? `${NF.format(r.stats.lostLines)} blank lines` : "No blank lines"),
    fixedEmpty: "Nothing to repair.",
    linesNote: (n) => `${NF.format(n)} lines`,
    linesEmpty: "No line to show.",
    fixedHint: (n) => (n ? `${NF.format(n)} lines could not be repaired and stay blank. Fill them from the original.` : "No line was left unrepaired. Compare the repair with the original."),
    rejudge: "Judged the repaired text again.",
    enc: { "utf-8": "UTF-8", "utf-8-bom": "UTF-8 BOM", "euc-kr": "EUC-KR", "utf-16le": "UTF-16", binary: "binary" },
  },
};

const t = T[EN ? "en" : "ko"];

const sevCount = (r, sev) => r.findings.filter((f) => f.severity === sev).length;

function renderEmpty() {
  for (const id of ["#score", "#grade"]) $(id).textContent = "—";
  $("#gate").textContent = t.noDoc;
  $("#gate").dataset.pass = "0";
  for (const id of ["#c-high", "#c-med", "#c-low"]) $(id).textContent = "0";
  for (const id of ["#axis-bars", "#findings", "#fix-cards", "#fix-list", "#report-body"]) $(id).innerHTML = "";
  $("#line-table tbody").innerHTML = "";
  $("#src-preview").textContent = "—";
  $("#fixed-preview").textContent = "—";
  $("#fixed-text").value = "";
  $("#lines-note").textContent = "—";
  $("#fixed-note").textContent = "—";
  $("#fixed-hint").textContent = "";
}

function run() {
  const text = $("#doc-text").value;
  state = analyze(text);
  render();
}

function render() {
  const r = state;
  if (!r || r.ok === false) {
    if (r && r.error === "long") $("#input-status").textContent = t.long(r.chars);
    else if (r && r.error === "empty") $("#input-status").textContent = t.empty;
    renderEmpty();
    return;
  }
  $("#input-status").textContent = t.ready({
    lines: r.stats.lines,
    chars: r.stats.chars,
    damagedLines: r.stats.damagedLines,
    kind: kindName(r.kind, EN ? "en" : "ko"),
  });
  $("#score").textContent = r.score.toFixed(1);
  $("#grade").textContent = r.grade;
  $("#score-note").textContent = t.scoreNote(r.ruleDate || RULE_DATE);
  const passed = AXES.filter((a) => r.axes[a.key] >= a.max * 0.9).length;
  $("#axes-note").textContent = t.axesNote(passed);
  $("#gate").textContent = t.band[r.band];
  $("#gate").dataset.pass = r.band === "clean" || r.band === "recovered" ? "1" : "0";
  $("#c-high").textContent = String(sevCount(r, "high"));
  $("#c-med").textContent = String(sevCount(r, "med"));
  $("#c-low").textContent = String(sevCount(r, "low"));

  renderAxes(r);
  renderFindings(r);
  renderLines(r);
  renderFixed(r);
  renderFixes(r);
  renderReport(r);
}

function renderAxes(r) {
  const box = $("#axis-bars");
  box.innerHTML = "";
  for (const a of AXES) {
    const v = r.axes[a.key];
    const row = document.createElement("div");
    row.className = "axis";
    row.dataset.on = v >= a.max * 0.9 ? "1" : "0";
    const name = document.createElement("span");
    name.className = "axis__name";
    name.textContent = t.axes[a.key];
    const track = document.createElement("span");
    track.className = "axis__track";
    const fill = document.createElement("i");
    fill.style.width = `${Math.max(0, Math.min(100, (v / a.max) * 100))}%`;
    track.appendChild(fill);
    const val = document.createElement("span");
    val.className = "axis__val";
    val.textContent = `${v.toFixed(1)} / ${a.max}`;
    row.append(name, track, val);
    box.appendChild(row);
  }
}

function renderFindings(r) {
  const box = $("#findings");
  box.innerHTML = "";
  const list = r.findings.filter((f) => filter === "all" || f.severity === filter);
  if (!list.length) {
    const li = document.createElement("li");
    li.className = "finding--empty";
    li.textContent = t.noFindings;
    box.appendChild(li);
    return;
  }
  for (const f of list) {
    const c = t.code[f.code] || { title: () => f.code, text: () => "" };
    const li = document.createElement("li");
    li.dataset.sev = f.severity;
    const badge = document.createElement("span");
    badge.className = "sev";
    badge.dataset.sev = f.severity;
    badge.textContent = t.sev[f.severity];
    const body = document.createElement("div");
    body.className = "finding__body";
    const head = document.createElement("div");
    head.className = "finding__head";
    const h = document.createElement("b");
    h.className = "finding__title";
    h.textContent = c.title(f.data);
    head.appendChild(h);
    if (f.rows.length) {
      const where = document.createElement("span");
      where.className = "finding__line";
      where.textContent = EN
        ? `line ${f.rows.slice(0, 8).join(", ")}${f.rows.length > 8 ? ` +${f.rows.length - 8}` : ""}`
        : `줄 ${f.rows.slice(0, 8).join(", ")}${f.rows.length > 8 ? ` 외 ${f.rows.length - 8}줄` : ""}`;
      head.appendChild(where);
    }
    const p = document.createElement("p");
    p.className = "finding__text";
    p.textContent = c.text(f.data);
    body.append(head, p);
    li.append(badge, body);
    box.appendChild(li);
  }
}

function chipFor(kind, repaired) {
  const chip = document.createElement("span");
  chip.className = "vc-chip";
  if (kind === "clean") {
    chip.textContent = t.kind.clean;
  } else if (repaired) {
    chip.dataset.k = "orphan";
    chip.textContent = t.kind[kind] || t.kind.unknown;
  } else {
    chip.dataset.k = "dead";
    chip.textContent = t.kind[kind] || t.kind.lost;
  }
  return chip;
}

function renderLines(r) {
  const tb = $("#line-table tbody");
  tb.innerHTML = "";
  const rows = r.rows.slice(0, 80);
  if (!rows.length) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 6;
    td.textContent = t.linesEmpty;
    tr.appendChild(td);
    tb.appendChild(tr);
    return;
  }
  for (const row of rows) {
    const tr = document.createElement("tr");
    const th = document.createElement("th");
    th.scope = "row";
    th.textContent = String(row.n);
    tr.appendChild(th);
    const st = document.createElement("td");
    st.appendChild(chipFor(row.kind, row.repaired));
    const chars = document.createElement("td");
    chars.className = "num";
    chars.textContent = NF.format(row.chars);
    const bad = document.createElement("td");
    bad.className = "num";
    bad.textContent = NF.format(row.bad);
    const rep = document.createElement("td");
    rep.textContent = row.kind === "clean" ? "—" : row.repaired ? (EN ? "repaired" : "가능") : EN ? "lost" : "불가";
    const sample = document.createElement("td");
    sample.className = "line-sample";
    sample.textContent = row.text.slice(0, 42) || "—";
    tr.append(st, chars, bad, rep, sample);
    tb.appendChild(tr);
  }
  $("#lines-note").textContent = t.linesNote(r.stats.lines);
}

function renderFixed(r) {
  const src = r.sourceText || "";
  const fixed = r.repairedText != null ? r.repairedText : "";
  $("#src-preview").textContent = src.slice(0, 1200) || "—";
  $("#fixed-preview").textContent = fixed.slice(0, 1200) || (r.stats.lostLines ? "" : src.slice(0, 1200)) || "—";
  $("#fixed-text").value = fixed || "";
  $("#fixed-note").textContent = t.fixedNote(r);
  $("#fixed-hint").textContent = t.fixedHint(r.stats.lostLines);
}

function renderFixes(r) {
  const box = $("#fix-cards");
  box.innerHTML = "";
  const ranked = AXES.map((a) => ({ a, lost: Math.round((a.max - r.axes[a.key]) * 10) / 10 })).sort((x, y) => y.lost - x.lost);
  const top = ranked.filter((x) => x.lost > 0.05).slice(0, 3);
  if (!top.length) {
    const p = document.createElement("p");
    p.className = "hint";
    p.textContent = t.fixEmpty;
    box.appendChild(p);
  }
  top.forEach(({ a, lost }, i) => {
    const card = document.createElement("article");
    card.className = "fixcard";
    const num = document.createElement("span");
    num.className = "fixcard__num";
    num.textContent = String(i + 1).padStart(2, "0");
    const h = document.createElement("h3");
    h.textContent = t.axes[a.key];
    const lostEl = document.createElement("span");
    lostEl.className = "fixcard__lost";
    lostEl.textContent = t.fixLost(lost);
    const next = document.createElement("p");
    next.className = "fixcard__next";
    next.textContent = t.next[a.key];
    card.append(num, h, lostEl, next);
    box.appendChild(card);
  });

  const ol = $("#fix-list");
  ol.innerHTML = "";
  for (const f of r.findings.slice(0, 10)) {
    const c = t.code[f.code] || { title: () => f.code, text: () => "" };
    const li = document.createElement("li");
    li.textContent = `${c.title(f.data)} — ${c.text(f.data)}`;
    ol.appendChild(li);
  }
  $("#fix-note").textContent = t.fixNote(r.findings.length);
}

function renderReport(r) {
  const ol = $("#report-body");
  ol.innerHTML = "";
  for (const line of t.report(r)) {
    const li = document.createElement("li");
    li.textContent = line;
    ol.appendChild(li);
  }
}

function reportText() {
  if (!state || state.ok === false) return "";
  return t.report(state).map((l, i) => `${i + 1}. ${l}`).join("\n");
}

function download(name, text, type) {
  const blob = new Blob([text], { type });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function copyText(text, statusEl) {
  try {
    await navigator.clipboard.writeText(text);
    statusEl.textContent = t.copied;
  } catch (e) {
    statusEl.textContent = t.copyFail;
  }
}

function useSample(kind, focus = true) {
  $("#doc-text").value = sample(kind, EN ? "en" : "ko");
  run();
  if (focus) $("#doc-text").focus({ preventScroll: true });
}

function wire() {
  $("#run-btn").addEventListener("click", run);
  $("#clear-btn").addEventListener("click", () => {
    $("#doc-text").value = "";
    state = null;
    renderEmpty();
    $("#input-status").textContent = t.empty;
    $("#doc-text").focus();
  });
  $("#sample-doc").addEventListener("click", () => useSample("doc"));
  $("#sample-doc-2").addEventListener("click", () => useSample("doc"));
  $("#sample-web").addEventListener("click", () => useSample("web"));
  $("#sample-lost").addEventListener("click", () => useSample("lost"));

  $("#file-input").addEventListener("change", async (e) => {
    const file = (e.target.files || [])[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      $("#input-status").textContent = t.fileBig;
      return;
    }
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const read = readBytes(bytes);
      $("#doc-text").value = read.text;
      run();
      const encLabel = t.enc[read.encoding] || read.encoding;
      const lines = read.text.split(/\r?\n/).filter((l) => l.trim()).length;
      $("#input-status").textContent = t.fileOk(encLabel, lines) + (read.rescued ? ` ${t.fileRescued}` : "");
    } catch (err) {
      $("#input-status").textContent = t.fileError;
    }
  });

  $$(".seg").forEach((b) => {
    b.addEventListener("click", () => {
      filter = b.dataset.sev;
      $$(".seg").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      if (state && state.ok !== false) renderFindings(state);
    });
  });

  $("#copy-fixed").addEventListener("click", () => copyText($("#fixed-text").value, $("#fixed-hint")));
  $("#export-utf8").addEventListener("click", () => {
    download("recode-utf8.txt", $("#fixed-text").value, "text/plain;charset=utf-8");
    $("#fixed-hint").textContent = t.saved("recode-utf8.txt");
  });
  $("#export-bom").addEventListener("click", () => {
    download("recode-utf8-bom.txt", "\ufeff" + $("#fixed-text").value, "text/plain;charset=utf-8");
    $("#fixed-hint").textContent = t.saved("recode-utf8-bom.txt");
  });
  $("#rejudge").addEventListener("click", () => {
    $("#doc-text").value = $("#fixed-text").value;
    run();
    $("#fixed-hint").textContent = t.rejudge;
  });

  $("#copy-report").addEventListener("click", () => copyText(reportText(), $("#report-status")));
  $("#export-md").addEventListener("click", () => {
    if (!state || state.ok === false) return;
    const md = `# ${EN ? "Recode report" : "깨진 글 복원 보고"}\n\n` + t.report(state).map((l) => `- ${l}`).join("\n") + "\n";
    download("recode-report.md", md, "text/markdown;charset=utf-8");
    $("#report-status").textContent = t.saved("recode-report.md");
  });
  $("#export-csv").addEventListener("click", () => {
    if (!state || state.ok === false) return;
    download("recode-lines.csv", toCsv(state, EN ? "en" : "ko"), "text/csv;charset=utf-8");
    $("#report-status").textContent = t.saved("recode-lines.csv");
  });
  $("#print-report").addEventListener("click", () => window.print());
}

wire();
useSample("doc", false);
