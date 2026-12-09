#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""라이브 실조작 검증 — https://changgi.github.io/recode/ 에서 직접 눌러 확인한다.

사용법: python3 scripts/live_check.py [URL]
"""
from __future__ import annotations

import os
import pathlib
import re
import sys

for cand in (pathlib.Path("/workspace/pwlibs"), pathlib.Path.home() / "pwlibs"):
    if cand.exists():
        os.environ["LD_LIBRARY_PATH"] = str(cand) + ":" + os.environ.get("LD_LIBRARY_PATH", "")
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))

import sandbox_browser as sb  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

HANGUL = re.compile(r"[\uac00-\ud7af]")


def main() -> int:
    url = (sys.argv[1] if len(sys.argv) > 1 else "https://changgi.github.io/recode/").rstrip("/") + "/"
    results: list[tuple[str, bool, str]] = []
    errors: list[str] = []

    def check(name, ok, detail=""):
        results.append((name, bool(ok), detail))
        print(("  ✓ " if ok else "  ✗ ") + name + (f" — {detail}" if detail else ""))

    with sync_playwright() as p:
        b = sb.launch(p, attempts=5, retry_wait=(0.5, 1.0, 2.0, 3.0))
        ctx = b.new_context(viewport={"width": 1920, "height": 1080}, accept_downloads=True)
        page = ctx.new_page()
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(str(e)))
        resp = page.goto(url, wait_until="load")
        page.wait_for_function("document.querySelector('#score').textContent.trim() !== '—'", timeout=45000)

        check("HTTP 200", resp is not None and resp.status == 200, str(resp.status if resp else "none"))
        check("h1 하나", page.locator("h1").count() == 1)
        check("표본 87.9", abs(float(page.inner_text("#score")) - 87.9) < 0.05, page.inner_text("#score"))
        check("등급 B", page.inner_text("#grade") == "B", page.inner_text("#grade"))
        check("발견 3건", page.locator("#findings li").count() == 3, str(page.locator("#findings li").count()))
        check("줄 7행", page.locator("#line-table tbody tr").count() == 7, str(page.locator("#line-table tbody tr").count()))
        fixed = page.input_value("#fixed-text")
        check("복원문 한글", "기록관리 교육 운영 계획" in fixed, fixed[:26])
        check("7번째 줄 비움", fixed.split("\n")[6].strip() == "", repr(fixed.split("\n")[6][:16]))

        page.click("#sample-web")
        page.wait_for_function("document.querySelector('#score').textContent.trim() === '98.5'", timeout=20000)
        check("웹 표본 98.5 A+", page.inner_text("#score") == "98.5" and page.inner_text("#grade") == "A+", page.inner_text("#score"))
        page.click("#sample-lost")
        page.wait_for_function("document.querySelector('#score').textContent.trim() === '0.6'", timeout=20000)
        check("손실 표본 0.6 F", page.inner_text("#score") == "0.6" and page.inner_text("#grade") == "F", page.inner_text("#score"))

        page.fill("#doc-text", "\u00ed\u0095\u009c\u00ea\u00b8\u0080 \u00ea\u00b8\u00b0\u00eb\u00a1\u009d\u00ea\u00b4\u0080\u00eb\u00a6\u00ac")
        page.click("#run-btn")
        page.wait_for_timeout(400)
        check("직접 입력 복원", page.input_value("#fixed-text") == "한글 기록관리", page.input_value("#fixed-text"))

        page.click("#sample-doc-2")
        page.wait_for_function("document.querySelector('#score').textContent.trim() === '87.9'", timeout=20000)
        with page.expect_download(timeout=20000) as dl:
            page.click("#export-csv")
        check("CSV 내려받기", dl.value.suggested_filename.endswith(".csv"), dl.value.suggested_filename)
        with page.expect_download(timeout=20000) as dl2:
            page.click("#export-bom")
        check("BOM 내려받기", dl2.value.suggested_filename.endswith(".txt"), dl2.value.suggested_filename)
        page.click("#copy-report")
        page.wait_for_timeout(300)

        en = ctx.new_page()
        err2: list[str] = []
        en.on("console", lambda m: err2.append(m.text) if m.type == "error" else None)
        en.on("pageerror", lambda e: err2.append(str(e)))
        en.goto(url + "?lang=en", wait_until="load")
        en.wait_for_function("document.querySelector('#score').textContent.trim() !== '—'", timeout=45000)
        check("영문 html lang", en.evaluate("document.documentElement.lang") == "en", en.evaluate("document.documentElement.lang"))
        chrome = en.evaluate("""() => {
            const clone = document.body.cloneNode(true);
            clone.querySelectorAll('textarea,pre,noscript,script,style,td.line-sample').forEach(el => el.remove());
            return clone.innerText;
        }""")
        ratio = len(HANGUL.findall(chrome)) / max(1, len(re.findall(r"[A-Za-z\uac00-\ud7af]", chrome)))
        check("영문 UI 한글 0.1% 미만", ratio < 0.001, f"{ratio:.4f}")
        check("영문 표본 87.9", en.inner_text("#score") == "87.9", en.inner_text("#score"))
        check("영문 콘솔 0", len(err2) == 0, "; ".join(err2[:2]))
        en.close()

        mob = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
        mp = mob.new_page()
        mp.goto(url, wait_until="load")
        mp.wait_for_function("document.querySelector('#score').textContent.trim() !== '—'", timeout=45000)
        over = mp.evaluate("() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth")
        check("390 넘침 0", over <= 0, f"{over}px")
        mob.close()
        b.close()

    check("콘솔 오류 0", len([e for e in errors if "favicon" not in e.lower()]) == 0, "; ".join(errors[:3]))
    ok = sum(1 for _, passed, _ in results if passed)
    print(f"\n{ok}/{len(results)} 통과")
    return 0 if ok == len(results) else 1


if __name__ == "__main__":
    sys.exit(main())
