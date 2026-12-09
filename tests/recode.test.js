import { describe, it, expect } from "vitest";
import {
  analyze, plausibility, readBytes, toBytesLatin1, encodeCp949, kindName, toCsv, gradeOf, VERSION,
} from "../assets/recode.js";
import { SAMPLE_DOC, SAMPLE_WEB, SAMPLE_LOST, SAMPLE_CLEAN, sample } from "../data/samples.js";

const codes = (r) => r.findings.map((f) => f.code);
const lineOf = (r, n) => r.rows.find((x) => x.n === n);

describe("바이트 다루기", () => {
  it("서유럽 글자를 바이트로 되돌린다", () => {
    const b = toBytesLatin1("í•œ");
    expect(Array.from(b)).toEqual([0xed, 0x95, 0x9c]);
  });

  it("CP949 로 적을 수 없는 글자는 null", () => {
    expect(encodeCp949("한글")).toBeInstanceOf(Uint8Array);
    expect(encodeCp949("🕯")).toBeNull();
  });

  it("CP949 바이트가 한글로 되돌아온다", () => {
    const b = encodeCp949("기록관리");
    expect(new TextDecoder("euc-kr").decode(b)).toBe("기록관리");
  });
});

describe("한국어다움", () => {
  it("정상 문장은 90 이상", () => {
    expect(plausibility("2026년 기록관리 교육 운영 계획을 보고합니다.")).toBeGreaterThan(90);
  });
  it("깨진 글은 40 미만", () => {
    expect(plausibility("í•œê¸€ ê¸°ë¡ê´€ë¦¬")).toBeLessThan(40);
  });
});

describe("표본 판정", () => {
  const doc = analyze(SAMPLE_DOC);
  const web = analyze(SAMPLE_WEB);
  const lost = analyze(SAMPLE_LOST);
  const clean = analyze(SAMPLE_CLEAN);

  it("기본 표본 — 옛 문서 6줄 + 손실 1줄, 87.9 B", () => {
    expect(doc.ok).toBe(true);
    expect(doc.kind).toBe("mixed");
    expect(doc.score).toBe(87.9);
    expect(doc.grade).toBe("B");
    expect(doc.band).toBe("partial");
  });

  it("기본 표본 — 줄별 상태", () => {
    expect(doc.stats.lines).toBe(7);
    expect(doc.stats.damagedLines).toBe(7);
    expect(doc.stats.recoveredLines).toBe(6);
    expect(doc.stats.kinds["latin1-cp949"]).toBe(6);
    expect(doc.stats.kinds.lost).toBe(1);
    expect(lineOf(doc, 7).kind).toBe("lost");
    expect(lineOf(doc, 1).repaired).toContain("기록관리");
  });

  it("기본 표본 — 손실 줄은 복원문에서 비어 있다", () => {
    expect(doc.repairedText).toContain("2026년 기록관리 교육 운영 계획(안)");
    expect(doc.repairedText.split("\n")[6].trim()).toBe("");
  });

  it("웹 표본 — UTF-8을 서유럽 문자셋으로, 98.5 A+", () => {
    expect(web.kind).toBe("latin1-utf8");
    expect(web.score).toBe(98.5);
    expect(web.grade).toBe("A+");
    expect(web.band).toBe("recovered");
    expect(web.repairedText).toBe(SAMPLE_CLEAN);
    expect(codes(web)).toContain("latin1_utf8");
  });

  it("손실 표본 — 되돌릴 수 없음, F", () => {
    expect(lost.kind).toBe("lost");
    expect(lost.grade).toBe("F");
    expect(lost.repairedText).toBeNull();
    expect(lost.stats.lostChars).toBeGreaterThan(100);
    expect(codes(lost)).toContain("lost_bytes");
  });

  it("정상 글 — 지적 0건", () => {
    expect(clean.kind).toBe("clean");
    expect(clean.grade).toBe("A+");
    expect(clean.findings.length).toBe(0);
    expect(clean.band).toBe("clean");
  });

  it("네 축의 합이 점수와 같다", () => {
    for (const r of [doc, web, lost, clean]) {
      const sum = r.axes.recover + r.axes.korean + r.axes.loss + r.axes.consistency;
      expect(Math.abs(sum - r.score)).toBeLessThan(0.15);
    }
  });

  it("표본은 언어와 무관하게 같은 글이다", () => {
    expect(sample("doc")).toBe(SAMPLE_DOC);
    expect(sample("web")).toBe(SAMPLE_WEB);
    expect(sample("lost")).toBe(SAMPLE_LOST);
  });
});

describe("경계", () => {
  it("빈 입력", () => {
    expect(analyze("").error).toBe("empty");
    expect(analyze("   \n ").error).toBe("empty");
  });

  it("너무 긴 입력", () => {
    expect(analyze("가".repeat(200005)).error).toBe("long");
  });

  it("영문만 있으면 정상으로 둔다", () => {
    const r = analyze("Records management plan for 2026.");
    expect(r.kind).toBe("clean");
    expect(r.findings.length).toBe(0);
  });

  it("등급 경계", () => {
    expect(gradeOf(95)).toBe("A+");
    expect(gradeOf(94.9)).toBe("A");
    expect(gradeOf(80)).toBe("B");
    expect(gradeOf(59.9)).toBe("F");
  });
});

describe("파일 읽기", () => {
  it("UTF-8 BOM 을 지운다", () => {
    const bytes = new Uint8Array([0xef, 0xbb, 0xbf, 0xed, 0x95, 0x9c]);
    const r = readBytes(bytes);
    expect(r.encoding).toBe("utf-8-bom");
    expect(r.text).toBe("한");
  });

  it("EUC-KR 파일을 되살려 읽는다", () => {
    const bytes = encodeCp949("기록");
    const r = readBytes(bytes);
    expect(r.encoding).toBe("euc-kr");
    expect(r.text).toBe("기록");
    expect(r.rescued).toBe(true);
  });
});

describe("내보내기", () => {
  it("CSV 머리글과 줄 수", () => {
    const csv = toCsv(analyze(SAMPLE_DOC), "ko");
    const lines = csv.split("\r\n");
    expect(lines[0]).toBe('"줄","상태","글자","손상","복원"');
    expect(lines.length).toBe(8);
  });
  it("영문状态 이름", () => {
    expect(kindName("lost", "en")).toBe("Irrecoverable loss");
    expect(kindName("lost", "ko")).toBe("되돌릴 수 없는 손실");
  });
  it("버전", () => {
    expect(VERSION).toMatch(/^1\.0\.0$/);
  });
});
