#!/usr/bin/env node
/* 표본을 만든다 - 깨짐을 실제 바이트 변환으로 만들어 넣는다(가상 기관·가상 일정). */
import fs from "node:fs";

const LINES = [
  "2026년 기록관리 교육 운영 계획(안)",
  "1. 목적 - 전 직원이 기록물을 생산할 때부터 보존까지 책임지도록 한다.",
  "2. 대상 - 본원과 분원 직원 120명, 신규 임용자 18명은 필수 과정이다.",
  "3. 일정 - 3월 4일부터 3월 29일까지 매주 수요일 14시에 진행한다.",
  "4. 평가 - 출석 80퍼센트 이상, 과제 제출 2회 이상이면 수료로 인정한다.",
  "5. 담당 - 기록관리교육팀 내선 1234, 전자우편 edu@example.org",
  "6. 예산 - 강사료와 교재비를 포함해 총 480만 원을 배정하였다.",
];

const utf8ToLatin1 = (s) => Buffer.from(s, "utf8").toString("latin1");
const euckrToLatin1 = (s) => Buffer.from(s, "utf8").toString("latin1"); // placeholder
const utf8Bytes = (s) => Buffer.from(s, "utf8");

/* EUC-KR 바이트를 직접 만든다 - TextDecoder 로 되짚을 수 있게 표를 쓴다. */
function euckrBytes(s) {
  const dec = new TextDecoder("euc-kr");
  const map = new Map();
  for (let lead = 0x81; lead <= 0xfe; lead += 1) {
    for (let trail = 0x41; trail <= 0xfe; trail += 1) {
      if (trail === 0x7f) continue;
      const ch = dec.decode(new Uint8Array([lead, trail]));
      if (ch.length === 1 && ch !== "\uFFFD" && !map.has(ch)) map.set(ch, [lead, trail]);
    }
  }
  const out = [];
  for (const ch of s) {
    const cp = ch.codePointAt(0);
    if (cp < 0x80) out.push(cp);
    else {
      const b = map.get(ch);
      if (!b) throw new Error("CP949 로 적을 수 없는 글자: " + ch);
      out.push(b[0], b[1]);
    }
  }
  return Buffer.from(out);
}

const latin1 = (bytes) => bytes.toString("latin1");
const utf8Lossy = (bytes) => new TextDecoder("utf-8", { fatal: false }).decode(bytes);

const doc = LINES.slice(0, 6).map((l) => latin1(euckrBytes(l))).concat([utf8Lossy(euckrBytes(LINES[6]))]).join("\n");
const web = LINES.map((l) => latin1(utf8Bytes(l))).join("\n");
const legacy = LINES.map((l) => latin1(euckrBytes(l))).join("\n");
const lost = LINES.map((l) => utf8Lossy(euckrBytes(l))).join("\n");
const clean = LINES.join("\n");

const js = `/*! 표본 — 모두 가상 기관(한빛기록원)의 가상 문서. 실제 기관·사람과 관계없다.
 *   기본 표본은 EUC-KR 을 서유럽 문자셋으로 읽은 글 6줄에, EUC-KR 을 UTF-8 로 읽어 바이트가 사라진 글 1줄을 섞었다.
 *   웹 표본은 UTF-8 을 서유럽 문자셋으로 읽은 글이다.
 *   옛 파일 표본은 EUC-KR 을 서유럽 문자셋으로 읽은 글, 손실 표본은 EUC-KR 을 UTF-8 로 읽어 되돌릴 수 없는 글이다. */
export const SAMPLE_DOC = ${JSON.stringify(doc)};
export const SAMPLE_WEB = ${JSON.stringify(web)};
export const SAMPLE_LEGACY = ${JSON.stringify(legacy)};
export const SAMPLE_LOST = ${JSON.stringify(lost)};
export const SAMPLE_CLEAN = ${JSON.stringify(clean)};

export function sample(kind) {
  if (kind === "web") return SAMPLE_WEB;
  if (kind === "lost") return SAMPLE_LOST;
  if (kind === "clean") return SAMPLE_CLEAN;
  return SAMPLE_DOC;
}
`;

fs.writeFileSync(new URL("../data/samples.js", import.meta.url), js, "utf8");
console.log("written", web.length, legacy.length, lost.length);
