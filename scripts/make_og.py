#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Recode 아이콘·공유 카드(og.png 1200×630)를 만든다. 화면과 같은 팔레트, Pillow 만 사용.

실행: python3 scripts/make_og.py
"""
from __future__ import annotations

import pathlib

from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"

FONT_SANS = ["/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumGothic.ttf"]
FONT_SANS_B = ["/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Bold.otf", "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumGothicBold.ttf"]
FONT_SERIF_B = ["/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Bold.otf", "/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumMyeongjoBold.ttf"]
FONT_MONO = ["/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"]

PAPER = (245, 242, 233)
CARD = (255, 253, 247)
INK = (22, 29, 47)
INK2 = (42, 51, 71)
MUT = (74, 83, 102)
FAINT = (95, 89, 76)
RULE = (215, 210, 196)
NAVY = (34, 48, 77)
SIGNAL = (161, 63, 38)
GREEN = (47, 93, 82)
TRACK = (231, 226, 212)


def _font(paths, size):
    for p in paths:
        if pathlib.Path(p).exists():
            try:
                return ImageFont.truetype(p, size)
            except OSError:
                continue
    return ImageFont.load_default()


def sans(size):
    return _font(FONT_SANS, size)


def sans_b(size):
    return _font(FONT_SANS_B, size)


def serif_b(size):
    return _font(FONT_SERIF_B, size)


def mono(size):
    return _font(FONT_MONO, size)


def icons() -> None:
    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Recode">\n'
        '<rect width="64" height="64" rx="13" fill="#22304d"/>\n'
        '<g fill="#c45c3a">\n'
        '<rect x="12" y="17" width="7" height="7" rx="1.5"/>\n'
        '<rect x="23" y="17" width="7" height="7" rx="1.5"/>\n'
        '<rect x="12" y="28" width="7" height="7" rx="1.5"/>\n'
        '<rect x="23" y="28" width="7" height="7" rx="1.5"/>\n'
        '</g>\n'
        '<path d="M34 25h6" stroke="#e8e2d2" stroke-width="2.4" stroke-linecap="round"/>\n'
        '<path d="M43 25h9" stroke="#e8e2d2" stroke-width="2.4" stroke-linecap="round"/>\n'
        '<g fill="#f4efe3">\n'
        '<rect x="12" y="40" width="40" height="5" rx="2.5"/>\n'
        '<rect x="12" y="49" width="28" height="5" rx="2.5"/>\n'
        '</g>\n'
        "</svg>\n"
    )
    (ASSETS / "favicon.svg").write_text(svg, encoding="utf-8")

    for size, name in [(32, "favicon-32.png"), (180, "apple-touch-icon.png"), (192, "icon-192.png"), (512, "icon-512.png")]:
        img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        s = size / 64
        d.rounded_rectangle([0, 0, size - 1, size - 1], radius=int(13 * s), fill=NAVY)
        for x, y, w, h, col in [
            (12, 17, 7, 7, SIGNAL), (23, 17, 7, 7, SIGNAL), (12, 28, 7, 7, SIGNAL), (23, 28, 7, 7, SIGNAL),
            (34, 23.6, 6, 2.8, (232, 226, 210)), (43, 23.6, 9, 2.8, (232, 226, 210)),
            (12, 40, 40, 5, (244, 239, 227)), (12, 49, 28, 5, (244, 239, 227)),
        ]:
            d.rounded_rectangle([x * s, y * s, (x + w) * s, (y + h) * s], radius=max(1, int(1.6 * s)), fill=col)
        img.save(ASSETS / name)


def og_card() -> None:
    W, H = 1200, 630
    img = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(img)
    for x in range(0, W, 40):
        d.line([x, 0, x, H], fill=(238, 234, 224), width=1)
    for y in range(0, H, 40):
        d.line([0, y, W, y], fill=(238, 234, 224), width=1)
    d.rectangle([0, 0, W, 10], fill=NAVY)

    # mark
    d.rounded_rectangle([64, 54, 118, 108], radius=12, fill=NAVY)
    for x, y in [(76, 70), (88, 70), (76, 82), (88, 82)]:
        d.rounded_rectangle([x, y, x + 7, y + 7], radius=2, fill=SIGNAL)
    d.rounded_rectangle([76, 94, 106, 99], radius=2, fill=(244, 239, 227))
    d.rounded_rectangle([76, 102, 96, 107], radius=2, fill=(244, 239, 227))
    d.text((136, 58), "Recode", font=serif_b(40), fill=INK)
    d.text((138, 104), "깨진 글 복원 판정 · broken text", font=sans(19), fill=MUT)

    d.text((64, 168), "깨진 한글,", font=serif_b(58), fill=INK)
    d.text((64, 242), "어디서 어긋났는지부터", font=serif_b(58), fill=INK)
    d.text((64, 336), "손상 유형을 가리고 되살릴 수 있는 글자는 UTF-8로.", font=sans(23), fill=INK2)
    d.text((64, 372), "되돌릴 수 없는 손실은 숨기지 않고 그 줄만 짚습니다.", font=sans(23), fill=INK2)

    # specimen card
    d.rounded_rectangle([760, 132, 1140, 508], radius=18, fill=CARD, outline=RULE, width=2)
    d.text((788, 156), "표본 · 교육 운영 계획(안)", font=sans_b(19), fill=INK)
    d.rounded_rectangle([788, 192, 862, 264], radius=12, fill=(248, 231, 224), outline=SIGNAL, width=2)
    d.text((808, 208), "B", font=serif_b(38), fill=SIGNAL)
    d.text((880, 198), "88.7", font=serif_b(50), fill=NAVY)
    d.text((1006, 226), "/ 100", font=mono(21), fill=FAINT)
    d.text((788, 286), "읽은 것", font=sans(15), fill=FAINT)
    d.text((788, 310), "2026ë…„ ê¸°ë¡ê´€ë¦¬…", font=mono(19), fill=MUT)
    d.text((788, 348), "되살린 것", font=sans(15), fill=FAINT)
    d.text((788, 372), "2026년 기록관리…", font=sans_b(22), fill=INK)
    d.line([788, 414, 1112, 414], fill=RULE, width=1)
    d.text((788, 428), "6줄 복원 · 1줄 손실", font=sans(18), fill=GREEN)
    d.text((788, 458), "서유럽 문자셋 · 손실 · 섞인 손상", font=sans(16), fill=MUT)

    d.text((64, 536), "changgi.github.io/recode · MIT · no server", font=mono(19), fill=MUT)
    img.save(ROOT / "og.png")


if __name__ == "__main__":
    icons()
    og_card()
    print("icons + og.png written")
