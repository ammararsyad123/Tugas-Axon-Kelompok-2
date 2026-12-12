import json
import os

from playwright.sync_api import Page, expect

from jalankan_query import HERE

URL = f"http://127.0.0.1:{os.environ.get('AXON_PORT', '8080')}"


def test_dashboard_smoke(page: Page):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda message: errors.append(message.text) if message.type == "error" else None)
    response = page.goto(URL, wait_until="networkidle")

    assert response and response.ok
    expect(page.locator("#kpiRingkasan")).to_contain_text("320")
    expect(page.locator("#kpiRingkasan")).to_contain_text("98 / 122")
    data = json.loads((HERE / "hasil_query.json").read_text(encoding="utf-8"))
    assert page.evaluate("window.AXON_DATA") == data

    summary = page.locator("#kpiRingkasan")
    all_years = summary.inner_text()
    for year in ("2003", "2004", "2005"):
        chip = page.get_by_role("button", name=year, exact=True)
        chip.click()
        expect(chip).to_have_class("on")
        assert summary.inner_text() != all_years
    page.get_by_role("button", name="Semua tahun").click()
    assert summary.inner_text() == all_years

    for tab in ("produk", "pelanggan", "sales", "audit", "sql", "ringkasan"):
        page.locator(f"nav [data-tab='{tab}']").click()
        expect(page.locator(f"#tab-{tab} h1")).to_be_visible()

    assert not errors


def test_http_health_and_headers(page: Page):
    health = page.request.get(f"{URL}/healthz")
    assert health.ok and health.text() == "ok\n"
    missing = page.request.get(f"{URL}/bukti-404")
    assert missing.status == 404
    assert missing.headers["x-content-type-options"] == "nosniff"
