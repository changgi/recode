#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""화면 실조작 검증 (Playwright) — 표본 → 점수 → 필터 → 옛 파일 → 손실 → 직접 입력 → 내보내기 → 영문판 → 모바일.

정적 서버를 이 프로세스 안에서 띄우고 실제 브라우저로 눌러 확인한다. 실패하면 종료코드 1.

사용법: python3 scripts/e2e_check.py [--shots snapshots]
"""
from __future__ import annotations

import argparse
import functools
import http.server
import os
import pathlib
import re
import socketserver
import sys
import threading

ROOT = pathlib.Path(__file__).resolve().parents[1]
for cand in (pathlib.Path("/workspace/pwlibs"), pathlib.Path.home() / "pwlibs"):
    if cand.exists():
        os.environ["LD_LIBRARY_PATH"] = str(cand) + ":" + os.environ.get("LD_LIBRARY_PATH", "")
sys.path.insert(0, str(ROOT / "scripts"))

import sandbox_browser as sb  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

HANGUL = re.compile(r"[\uac00-\ud7af]")


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def serve(directory: pathlib.Path, port: int = 0):
    handler = functools.partial(Quiet, directory=str(directory))
    socketserver.ThreadingTCPServer.allow_reuse_address = True
    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", port), handler)
    httpd.daemon_threads = True
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--shots", default="")
    args = ap.parse_args()

    shots = pathlib.Path(args.shots) if args.shots else None
    if shots:
        shots.mkdir(parents=True, exist_ok=True)

    httpd = serve(ROOT)
    port = httpd.server_address[1]
    url = f"http://127.0.0.1:{port}/index.html"

    results: list[tuple[str, bool, str]] = []
    errors: list[str] = []

    def check(name: str, ok: bool, detail: str = "") -> None:
        results.append((name, bool(ok), detail))
        print(("  ✓ " if ok else "  ✗ ") + name + (f" — {detail}" if detail else ""))

    with sync_playwright() as p:
        browser = sb.launch(p, attempts=5, retry_wait=(0.5, 1.0, 2.0, 3.0))
        ctx = browser.new_context(viewport={"width": 1920, "height": 1080}, accept_downloads=True)
        page = ctx.new_page()
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(str(e)))

        resp = None
        for _ in range(3):
            try:
                resp = page.goto(url, wait_until="load", timeout=30000)
                break
            except Exception:
                page.wait_for_timeout(500)
        page.wait_for_function("document.querySelector('#score').textContent.trim() !== '—'", timeout=25000)

        check("응답 200", resp is not None and resp.status == 200, str(resp.status if resp else "none"))
        check("h1 하나", page.locator("h1").count() == 1)
        check("표본 자동 판정 — 입력 상태", "7줄" in page.inner_text("#input-status"), page.inner_text("#input-status"))
        score0 = float(page.inner_text("#score"))
        check("표본 점수 87.9", abs(score0 - 87.9) < 0.05, str(score0))
        check("등급 B", page.inner_text("#grade") == "B", page.inner_text("#grade"))
        check("발견 3건", page.locator("#findings li").count() == 3, str(page.locator("#findings li").count()))
        check("높음 2건", page.inner_text("#c-high") == "2", page.inner_text("#c-high"))
        check("보통 1건", page.inner_text("#c-med") == "1", page.inner_text("#c-med"))
        check("낮음 0건", page.inner_text("#c-low") == "0", page.inner_text("#c-low"))
        check("네 축 막대", page.locator("#axis-bars .axis").count() == 4, str(page.locator("#axis-bars .axis").count()))
        check("줄 7행", page.locator("#line-table tbody tr").count() == 7, str(page.locator("#line-table tbody tr").count()))
        check("1줄 복원 표시", "가능" in page.locator("#line-table tbody tr").nth(0).inner_text(), page.locator("#line-table tbody tr").nth(0).inner_text()[:40])
        check("7줄 손실 표시", "손실" in page.locator("#line-table tbody tr").nth(6).inner_text(), page.locator("#line-table tbody tr").nth(6).inner_text()[:40])
        fixed = page.input_value("#fixed-text")
        check("복원문에 한글", "기록관리 교육 운영 계획" in fixed, fixed[:30])
        check("복원문 7번째 줄 비움", fixed.split("\n")[6].strip() == "", repr(fixed.split("\n")[6][:20]))
        check("보고서 문장 5개", page.locator("#report-body li").count() == 5, str(page.locator("#report-body li").count()))
        check("할 일 카드 있음", page.locator("#fix-cards .fixcard").count() >= 1, str(page.locator("#fix-cards .fixcard").count()))

        if shots:
            page.screenshot(path=str(shots / "recode-01-web-1920.png"), full_page=True)

        page.click('.seg[data-sev="high"]')
        check("높음 필터 2건", page.locator("#findings li").count() == 2, str(page.locator("#findings li").count()))
        page.click('.seg[data-sev="low"]')
        check("낮음 필터 0건", page.locator("#findings li").count() == 1 and "찾지 못했습니다" in page.inner_text("#findings"), page.inner_text("#findings")[:30])
        page.click('.seg[data-sev="all"]')

        page.click("#sample-web")
        page.wait_for_function("document.querySelector('#score').textContent.trim() === '98.5'", timeout=15000)
        check("웹 표본 98.5", page.inner_text("#score") == "98.5", page.inner_text("#score"))
        check("웹 표본 A+", page.inner_text("#grade") == "A+", page.inner_text("#grade"))
        check("웹 표본 발견 2건", page.locator("#findings li").count() == 2, str(page.locator("#findings li").count()))
        check("웹 표본 복원문", "기록관리 교육 운영 계획(안)" in page.input_value("#fixed-text"), page.input_value("#fixed-text")[:24])

        page.click("#sample-lost")
        page.wait_for_function("document.querySelector('#score').textContent.trim() === '0.6'", timeout=15000)
        check("손실 표본 0.6", page.inner_text("#score") == "0.6", page.inner_text("#score"))
        check("손실 표본 F", page.inner_text("#grade") == "F", page.inner_text("#grade"))
        check("손실 표본 복원문 비움", page.input_value("#fixed-text").strip() == "", repr(page.input_value("#fixed-text")[:20]))

        # 직접 입력 — 한 줄짜리 깨진 글
        page.fill("#doc-text", "\u00ed\u0095\u009c\u00ea\u00b8\u0080 \u00ea\u00b8\u00b0\u00eb\u00a1\u009d\u00ea\u00b4\u0080\u00eb\u00a6\u00ac")
        page.click("#run-btn")
        page.wait_for_timeout(400)
        check("직접 입력 — 복원", page.input_value("#fixed-text") == "한글 기록관리", page.input_value("#fixed-text"))
        check("직접 입력 — 점수 있음", float(page.inner_text("#score")) > 90, page.inner_text("#score"))

        # 내보내기
        page.click("#sample-doc-2")
        page.wait_for_function("document.querySelector('#score').textContent.trim() === '87.9'", timeout=15000)
        with page.expect_download() as dl:
            page.click("#export-csv")
        csv_path = pathlib.Path(dl.value.path())
        csv_text = csv_path.read_text(encoding="utf-8-sig")
        check("CSV 내려받기", csv_text.splitlines()[0].startswith('"줄","상태"') and csv_text.count("\n") >= 6, csv_text.splitlines()[0][:30])
        with page.expect_download() as dl2:
            page.click("#export-utf8")
        check("UTF-8 내려받기", dl2.value.suggested_filename == "recode-utf8.txt", dl2.value.suggested_filename)
        with page.expect_download() as dl3:
            page.click("#export-bom")
        bom = pathlib.Path(dl3.value.path()).read_bytes()
        check("BOM 내려받기", bom.startswith(b"\xef\xbb\xbf"), dl3.value.suggested_filename)
        page.click("#copy-report")
        page.wait_for_timeout(300)

        # 영문판
        en = ctx.new_page()
        en.on("console", lambda m: errors.append("en:" + m.text) if m.type == "error" else None)
        en.on("pageerror", lambda e: errors.append("en:" + str(e)))
        en.goto(url + "?lang=en", wait_until="load")
        en.wait_for_function("document.querySelector('#score').textContent.trim() !== '—'", timeout=25000)
        check("영문 html lang", en.evaluate("document.documentElement.lang") == "en", en.evaluate("document.documentElement.lang"))
        chrome = en.evaluate("""() => {
            const clone = document.body.cloneNode(true);
            clone.querySelectorAll('textarea,pre,noscript,script,style,td.line-sample').forEach(el => el.remove());
            return clone.innerText;
        }""")
        ratio = len(HANGUL.findall(chrome)) / max(1, len(re.findall(r"[A-Za-z\uac00-\ud7af]", chrome)))
        check("영문 UI 한글 0.1% 미만", ratio < 0.001, f"{ratio:.4f}")
        check("영문 표본 점수 87.9", en.inner_text("#score") == "87.9", en.inner_text("#score"))
        check("영문 필터 라벨", "High" in en.inner_text("#findings"), en.inner_text("#findings")[:40])
        if shots:
            en.screenshot(path=str(shots / "recode-06-en-1920.png"), full_page=True)
        en.close()

        # 모바일
        mob = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
        mp = mob.new_page()
        mp.on("console", lambda m: errors.append("m:" + m.text) if m.type == "error" else None)
        mp.goto(url, wait_until="load")
        mp.wait_for_function("document.querySelector('#score').textContent.trim() !== '—'", timeout=25000)
        ow = mp.evaluate("Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth")
        check("390 가로 넘침 0", ow <= 1, f"{ow}px")
        small = mp.evaluate("""() => [...document.querySelectorAll('a,button,input,select,textarea,summary')]
            .filter(el => el.offsetParent !== null)
            .filter(el => Number(getComputedStyle(el).opacity) > 0.05)
            .filter(el => { const r = el.getBoundingClientRect(); return r.width > 2 && r.height > 2 && (r.height < 44 || r.width < 24); }).length""")
        check("390 터치 타겟 44px", small == 0, f"{small} small")
        if shots:
            mp.screenshot(path=str(shots / "recode-07-390.png"), full_page=True)
        mob.close()

        check("콘솔 오류 0", len(errors) == 0, "; ".join(errors[:3]))
        ctx.close()
        browser.close()

    passed = sum(1 for _, ok, _ in results if ok)
    print(f"\n{passed}/{len(results)} 통과")
    return 0 if passed == len(results) else 1


if __name__ == "__main__":
    sys.exit(main())
