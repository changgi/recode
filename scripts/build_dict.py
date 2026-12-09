#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Recode 영문 사전을 만든다(키 = 화면에 보이는 한국어 그대로).

  python3 scripts/build_dict.py     → data/i18n-ko-en.json
  python3 scripts/build_i18n.py data/i18n-ko-en.json i18n.js scripts/i18n.template.js
"""
from __future__ import annotations

import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[1]

DICT = {
    "__title_en": "Recode — Bring broken Korean back",
    "__meta": {
        "og:locale": "en_US",
        "og:title": "Broken Korean: start with where the bytes slipped",
        "og:description": "Name the damage and turn what can be saved back into UTF-8. What cannot be recovered is never hidden.",
        "twitter:title": "Recode — Bring broken Korean back",
        "twitter:description": "Damage type, recoverability and line-by-line state on one screen. In the browser only.",
        "description": "Paste broken Korean and Recode names the damage (UTF-8, EUC-KR, Western European), turns what can be saved back into UTF-8, and marks the lines that cannot be recovered. The text never leaves the browser.",
    },
    "__css": "",
    # ── 머리말 · 내비 ─────────────────────────────────────────────
    "Recode 홈": "Recode home",
    "깨진 글 복원 판정": "Broken-text repair verdict",
    "주요 섹션": "Main sections",
    "글": "Text",
    "판정": "Verdict",
    "줄별": "By line",
    "복원문": "Repair",
    "할 일": "To do",
    "보고서": "Report",
    "규칙": "Rules",
    "글 넣기로 바로 가기": "Skip to the text input",
    # ── 히어로 ───────────────────────────────────────────────────
    "깨진 한글,": "Broken Korean:",
    "어디서 어긋났는지부터": "start with where it slipped",
    "웹에서 복사한 글, 옛 파일, 메신저로 온 문장 — 한글이 깨지는 모습은 몇 가지로 나뉩니다. Recode는 글자와 바이트를 되짚어 손상 유형을 가리고, 되살릴 수 있는 글자는 UTF-8로 되돌려 내려 줍니다. 되살릴 수 없는 손실은 숨기지 않고 그 줄만 짚습니다. 붙여넣은 글은 브라우저를 떠나지 않습니다.":
        "Text copied from the web, an old file, a message — broken Korean comes in a few shapes. Recode traces the characters and the bytes, names the damage, and turns what can be saved back into UTF-8. Loss that cannot be recovered is not hidden; the line is marked. What you paste never leaves the browser.",
    "표본으로 판정하기": "Judge the sample",
    "내 글 넣기": "Use my text",
    "판정 기준": "Verdict rules",
    "손상 유형": "damage types",
    "줄별 확인": "lines checked",
    "내보내기": "export",
    "전송": "sent",
    "표본 복원 요약": "Sample repair summary",
    "표본 · 교육 운영 계획(안)": "Sample · Training plan (draft)",
    "7줄 · 421자": "7 lines · 421 chars",
    "6줄 복원 · 1줄 손실": "6 repaired · 1 lost",
    "네 축": "Four axes",
    "복원 가능": "Recoverable",
    "한국어다움": "Reads as Korean",
    "손실 없음": "No loss",
    "줄 정합": "Line agreement",
    "1. ¸ñÀû …": "1. Purpose …",
    "1. 목적 …": "1. Purpose …",
    "2026년 기록관리 …": "2026 records …",
    "2026³â ±â·Ï°ü¸® …": "2026 records …",
    "표본 — 웹에서 복사한 글": "Sample — copied from the web",
    "표본 — 옛 문서(손실 섞임)": "Sample — old file with loss",
    "표본 — 손실된 글": "Sample — text already lost",
    "서유럽 문자셋": "Western European",
    "손실": "lost",
    "6줄": "6 lines",
    "1줄": "1 line",
    # ── 01 입력 ──────────────────────────────────────────────────
    "01 — 글": "01 — Text",
    "깨진 글을 그대로 붙여넣으세요": "Paste the broken text as it is",
    "고치지 말고 그대로 넣는 편이 낫습니다. 글자 모양과 바이트를 함께 보기 때문에, 손상 유형과 되살릴 수 있는 범위를 가릴 수 있습니다. 파일은 BOM·UTF-8·EUC-KR 순으로 읽어 봅니다.":
        "It is better not to fix it first. Seeing the characters together with the bytes is what lets Recode name the damage and the range that can be saved. Files are read as BOM, then UTF-8, then EUC-KR.",
    "깨진 글": "Broken text",
    "파일 고르기": "Choose a file",
    "판정하기": "Judge",
    "비우기": "Clear",
    "붙여넣은 글과 고른 파일은 전송되지 않습니다. 파일은 5MB까지 읽고, 그보다 크면 필요한 줄만 잘라 붙여넣어 주세요.":
        "The text you paste and the file you choose are not sent. Files up to 5 MB are read; beyond that, paste only the lines you need.",
    # ── 02 판정 ──────────────────────────────────────────────────
    "02 — 판정": "02 — Verdict",
    "무엇이, 얼마나 어긋났나": "What slipped, and by how much",
    "점수는 네 축의 합입니다. 점수와 별도로, 이 글만으로는 알 수 없는 것(원본 파일의 바이트, 복원 뒤 문장이 원문과 같은지)을 늘 함께 적습니다.":
        "The score is the sum of four axes. Apart from the score, the page always says what this text cannot tell — the bytes of the original file, and whether the repaired sentence matches it.",
    "복원 점수": "Repair score",
    "높음": "High",
    "보통": "Medium",
    "낮음": "Low",
    "발견한 것": "What was found",
    "심각도 필터": "Filter by severity",
    "전체": "All",
    # ── 03 줄별 ──────────────────────────────────────────────────
    "03 — 줄별": "03 — By line",
    "어느 줄이, 무엇 때문에": "Which line, and why",
    "한 문서에 손상이 섞여 있을 수 있습니다. 줄마다 읽은 유형과 되살린 결과를 나란히 두고, 되살리지 못한 줄은 비워 둡니다. 빈 줄은 실패가 아니라 원본이 있어야 하는 자리입니다.":
        "One document can carry mixed damage. For each line the type read and the result are set side by side, and a line that could not be repaired is left empty. An empty line is not a failure; it is a place where the original is needed.",
    "줄별 상태": "Line-by-line state",
    "줄": "Line",
    "상태": "State",
    "글자": "Chars",
    "손상": "Damaged",
    "복원": "Repair",
    "읽은 것": "Read",
    # ── 04 복원문 ────────────────────────────────────────────────
    "04 — 복원문": "04 — Repair",
    "되살린 글은 고쳐 쓸 수 있게": "The repair stays editable",
    "복원문은 편집할 수 있습니다. 빈 줄은 되살리지 못한 자리이니 원본과 대조해 채우세요. 내려받기는 UTF-8로 하며, 필요하면 BOM을 붙여 엑셀에서 바로 열리게 합니다.":
        "The repair can be edited. A blank line is a place that could not be recovered — fill it against the original. Downloads are UTF-8, with an optional BOM so a spreadsheet opens it directly.",
    "되살린 것": "Repaired",
    "복사": "Copy",
    "UTF-8로 저장": "Save as UTF-8",
    "UTF-8 BOM으로 저장": "Save as UTF-8 BOM",
    "복원문 다시 판정": "Judge the repair again",
    "복원하지 못한 줄은 빈 줄로 남습니다. 복원 뒤에도 사람이 문장을 읽어 확인해야 합니다.":
        "Lines that could not be repaired stay blank. Even after repair, a person has to read the sentences to confirm them.",
    # ── 05 할 일 ─────────────────────────────────────────────────
    "05 — 할 일": "05 — To do",
    "이 순서로 손대세요": "Work in this order",
    "점수를 가장 많이 잃은 축부터 정합니다. 복원이 끝나면 무엇을 원본과 대조할지 함께 남깁니다.":
        "They start from the axis that lost the most points. Each one leaves what to compare with the original once the repair is done.",
    "확인 목록": "Checklist",
    # ── 06 보고서 ────────────────────────────────────────────────
    "06 — 보고서": "06 — Report",
    "숫자에 조건을 붙여": "Put the conditions next to the numbers",
    "문장마다 그 숫자가 나온 조건(줄 수·손상 유형·복원 범위)을 함께 적습니다. 이 보고서는 원문과 같다는 판정이 아니라, 어디를 확인할지 남기는 기록입니다.":
        "Every sentence carries the conditions that produced the number — lines, damage type, range repaired. This report is not a statement that the text equals the original; it records where to check.",
    "문장 복사": "Copy sentences",
    "Markdown 저장": "Save Markdown",
    "CSV 저장": "Save CSV",
    "인쇄 · PDF": "Print · PDF",
    # ── 07 규칙 ──────────────────────────────────────────────────
    "07 — 규칙": "07 — Rules",
    "무엇을 보고, 무엇은 보지 않는가": "What is read, and what is not",
    "글자 모양이 아니라 바이트를 본다": "The bytes are read, not the letter shapes",
    "한글이 깨지는 까닭은 대개 문자셋을 잘못 짚은 것입니다. UTF-8을 서유럽 문자셋이나 EUC-KR로 읽으면 글자 모양이 무너지지만 바이트는 남아 있습니다. Recode는 그 바이트를 되짚어 UTF-8로, 또는 EUC-KR로 다시 읽어 봅니다.":
        "Korean usually breaks because the wrong character set was assumed. Reading UTF-8 as a Western European set or as EUC-KR ruins the letter shapes, but the bytes remain. Recode traces those bytes and reads them again as UTF-8, or as EUC-KR.",
    "되살릴 수 없는 것은 되살렸다고 하지 않는다": "What cannot be recovered is never called recovered",
    "EUC-KR을 UTF-8로 읽으면 짝이 맞지 않는 바이트가 버려지고 그 자리에 대체 문자()가 남습니다. 버려진 바이트는 글 안에 없으므로 어떤 도구도 되살릴 수 없습니다. Recode는 그 줄을 손실로 표시하고 원본 파일을 요구합니다.":
        "Reading EUC-KR as UTF-8 discards the bytes that do not pair and leaves a replacement mark in their place. The discarded bytes are no longer in the text, so no tool can rebuild them. Recode marks those lines as lost and asks for the original file.",
    "붙여넣은 글은 남지 않는다": "The pasted text does not stay",
    "판정은 브라우저 안에서만 합니다. 글을 저장하거나 어디로 보내지 않으며, 내려받는 복원문·보고서는 사용자가 직접 저장할 때만 만들어집니다. 표본은 모두 가상 기관의 가상 문서입니다.":
        "The verdict runs in the browser only. Nothing is stored or sent, and the repair and report are made only when the user saves them. Every sample is an invented document from an invented institution.",
    "복원은 글자 단위로만 합니다. 낱말·문장이 원문과 같은지는 확인하지 못하고, 표·각주·서식은 붙여넣는 과정에서 이미 사라졌을 수 있습니다. 복원 점수는 이 도구의 기준이며 원문 대조를 대신하지 않습니다.":
        "The repair works at the character level. It cannot confirm that words and sentences match the original, and tables, footnotes and formatting may already have vanished in the copy. The score is this tool's own limit; it does not replace a check against the original.",
    # ── 바닥글 ───────────────────────────────────────────────────
    "깨진 한글의 손상 유형을 가리고, 되살릴 수 있는 글자는 UTF-8로 되돌리며, 되살릴 수 없는 손실은 줄 단위로 남기는 정적 페이지입니다. 글을 저장하거나 어디로 보내지 않습니다.":
        "A static page that names the damage in broken Korean, turns what can be saved back into UTF-8, and records unrecoverable loss line by line. It neither stores nor sends the text.",
    "GitHub 저장소": "GitHub repository",
    "사용 안내": "User guide",
    "MIT 라이선스": "MIT licence",
    "만든 사람": "Made by",
    "바닥글 링크": "Footer links",
    "© 2026 송창기 · MIT License · 개인정보 처리 없음(no server)": "© 2026 Song Chang-gi · MIT License · no personal data (no server)",
    "버전": "Version",
    "· 외부 CDN 0 · 정적 페이지": "· no external CDN · static page",
    "이 도구는 브라우저에서 글을 읽습니다. JavaScript를 켜 주세요.": "This tool reads the text in your browser. Please turn on JavaScript.",
}


def main() -> int:
    out = ROOT / "data" / "i18n-ko-en.json"
    out.write_text(json.dumps(DICT, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{out}: {len(DICT)} entries")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
