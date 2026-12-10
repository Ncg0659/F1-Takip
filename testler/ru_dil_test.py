"""TR/EN E1: tarayıcıda tercih, önizleme, menü ve ortak arama."""
import functools
import http.server
import re
import threading
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


site = Path(__file__).resolve().parents[1]
server = http.server.ThreadingHTTPServer(
    ("127.0.0.1", 0), functools.partial(Handler, directory=str(site))
)
threading.Thread(target=server.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{server.server_port}/"


def network(route):
    if route.request.resource_type in ("script", "stylesheet", "image", "font"):
        route.abort()
    else:
        route.fulfill(json={"MRData": {"RaceTable": {"Races": []}, "StandingsTable": {"StandingsLists": []}}})


with sync_playwright() as playwright:
    browser = playwright.chromium.launch()
    context = browser.new_context(viewport={"width": 320, "height": 844}, service_workers="block")
    context.route(re.compile(r"^https?://(?!127\.0\.0\.1)"), network)
    context.add_init_script("sessionStorage.setItem('f1-mo2-isik', '1')")
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.goto(url + "?nav=v4")
    selector = page.locator("#ru-dil-sec")
    expect(selector).to_have_value("tr")
    expect(page.locator("#nv4-hafta")).to_have_attribute("aria-label", "YARIŞ HAFTASI")
    page.locator("#nv4-analiz").click()
    expect(page.locator("#cx4-yaris")).to_have_text("YARIŞ")
    selector.select_option("en")
    expect(page.locator("html")).to_have_attribute("lang", "en")
    expect(page.locator("#cx4-yaris")).to_have_text("RACE")
    expect(page.locator("#nv4-analiz")).to_have_attribute("aria-current", "page")
    expect(page.locator("#btn-tema")).to_have_attribute("aria-label", "Switch theme")
    expect(page.locator("#rc-saat")).to_have_attribute("aria-label", re.compile(r"Türkiye time \(UTC\+3\)"))
    assert selector.bounding_box()["x"] + selector.bounding_box()["width"] <= 320
    assert page.locator(".ru-alt-bar").bounding_box()["width"] <= 320
    print("PASS TR → EN, aktif menü ve 320 px başlık")

    page.locator("#nv-fav").click()
    expect(page.locator("#favori-sec")).to_have_attribute("aria-label", "Favourite driver")
    expect(page.locator("#favori-sec option").first).to_have_text("None selected")
    page.keyboard.press("Escape")
    page.locator("#btn-ara").click()
    expect(page.locator("#ar-palet")).to_have_attribute("aria-label", "Quick search")
    page.locator("#ar-girdi").fill("tyre strategy")
    expect(page.get_by_text("Race Analysis · Tyre strategy", exact=True)).to_be_visible()
    page.locator("#ar-girdi").fill("<zzzzz>")
    expect(page.locator(".ar-yok")).to_contain_text("No results for “<zzzzz>”.")
    page.keyboard.press("Escape")
    print("PASS Favori ve arama, İngilizce sorgu ve boş sonuç")

    page.reload()
    expect(selector).to_have_value("en")
    page.goto(url + "?nav=v4&dil=tr")
    expect(selector).to_have_value("tr")
    assert page.evaluate("localStorage.getItem('ru-dil')") == "en"
    page.goto(url + "?nav=v3&dil=en")
    expect(selector).to_be_hidden()
    expect(page.locator("html")).to_have_attribute("lang", "tr")
    page.goto(url + "?nav=v4")
    expect(selector).to_have_value("en")
    expect(page.locator("#sekme-yaris")).to_have_attribute("lang", "en")   # E3'te çevrildi
    expect(page.locator("#sekme-diger")).to_have_attribute("lang", "tr")   # Keşfet E4'te çevrilecek
    selector.select_option("tr")
    expect(page.locator("#nv4-kesfet")).to_have_attribute("aria-label", "KEŞFET")
    assert page.evaluate("RUDil.saat(new Date('2026-01-01T22:05:06Z'))") == "01:05:06"
    assert not errors, errors
    print("PASS Tercih kalıcı, URL önizlemesi geçici, v3 Türkçe ve saat Türkiye saatinde")
