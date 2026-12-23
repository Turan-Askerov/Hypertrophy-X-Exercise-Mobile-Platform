#!/usr/bin/env python3
"""Generate publication-grade high-DPI PNG figures for the Hypertrophy-X IEEE report."""

from __future__ import annotations

import os
import subprocess
import tempfile
from pathlib import Path
from PIL import Image, ImageChops

REPORT_DIR = Path(__file__).resolve().parent
ASSETS_DIR = REPORT_DIR / "assets"
CHROME_BIN = "/usr/bin/google-chrome"


def trim_whitespace(img_path: Path, padding: int = 18) -> tuple[int, int]:
    """Tightly crop pure-white borders while preserving a clean margin."""
    img = Image.open(img_path).convert("RGB")
    bg = Image.new("RGB", img.size, (255, 255, 255))
    diff = ImageChops.difference(img, bg)
    bbox = diff.getbbox()
    if bbox:
        left = max(0, bbox[0] - padding)
        top = max(0, bbox[1] - padding)
        right = min(img.width, bbox[2] + padding)
        bottom = min(img.height, bbox[3] + padding)
        img = img.crop((left, top, right, bottom))
        img.save(img_path, format="PNG", optimize=True)
    return img.size


def render_html_to_png(html: str, out_path: Path, width: int, height: int, scale: int = 3) -> tuple[int, int]:
    """Render self-contained HTML/SVG to PNG via headless Google Chrome."""
    ASSETS_DIR.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile("w", suffix=".html", encoding="utf-8", delete=False) as tf:
        tf.write(html)
        tmp_html = Path(tf.name)
    try:
        cmd = [
            CHROME_BIN,
            "--headless=new",
            "--disable-gpu",
            "--no-sandbox",
            "--disable-dev-shm-usage",
            "--hide-scrollbars",
            f"--window-size={width},{height}",
            f"--force-device-scale-factor={scale}",
            f"--screenshot={out_path}",
            f"file://{tmp_html}",
        ]
        res = subprocess.run(cmd, capture_output=True, text=True, check=False)
        if res.returncode != 0 or not out_path.exists():
            # Fallback to legacy --headless flag if needed
            cmd[1] = "--headless"
            res2 = subprocess.run(cmd, capture_output=True, text=True, check=False)
            if res2.returncode != 0 or not out_path.exists():
                raise RuntimeError(
                    f"Chrome screenshot failed for {out_path.name}:\n{res.stderr}\n{res2.stderr}"
                )
        return trim_whitespace(out_path, padding=20)
    finally:
        if tmp_html.exists():
            tmp_html.unlink()


def build_fig1_architecture() -> tuple[int, int]:
    html = r"""<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="UTF-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1080px;
    height: 760px;
    background: #ffffff;
    font-family: "Liberation Sans", "DejaVu Sans", Arial, sans-serif;
    padding: 16px;
  }
  svg { display: block; width: 1048px; height: 728px; }
</style>
</head>
<body>
<svg viewBox="0 0 1048 728" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <marker id="arr" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1.2 L 9 5 L 0 8.8 z" fill="#1B365D"/>
    </marker>
    <marker id="arr-teal" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1.2 L 9 5 L 0 8.8 z" fill="#2E5A88"/>
    </marker>
    <marker id="arr-dashed" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1.2 L 9 5 L 0 8.8 z" fill="#4A6B8A"/>
    </marker>
  </defs>

  <!-- Title Bar -->
  <text x="524" y="28" text-anchor="middle" font-size="20" font-weight="700" fill="#102542" letter-spacing="0.2">
    Hypertrophy-X Mobil Sistem ve Yapay Zeka Koç Mimarisi
  </text>
  <line x1="60" y1="40" x2="988" y2="40" stroke="#C7D5E5" stroke-width="1.5"/>

  <!-- ZONE 1: Mobil İstemci Katmanı -->
  <rect x="20" y="56" width="1008" height="218" rx="12" fill="#F2F6FB" stroke="#1B365D" stroke-width="2.2"/>
  <rect x="20" y="56" width="1008" height="36" rx="10" fill="#1B365D"/>
  <rect x="20" y="76" width="1008" height="16" fill="#1B365D"/>
  <text x="38" y="80" font-size="14.5" font-weight="700" fill="#FFFFFF">1. MOBİL İSTEMCİ KATMANI (Expo SDK 58 · React Native 0.88 · React 19 · TypeScript 6.0)</text>

  <!-- 6 Tabs Box -->
  <rect x="40" y="106" width="330" height="150" rx="8" fill="#FFFFFF" stroke="#2E5A88" stroke-width="1.5"/>
  <text x="205" y="128" text-anchor="middle" font-size="13.5" font-weight="700" fill="#1B365D">Expo Router · 6 Ana Sekme (AppTabs)</text>
  <line x1="56" y1="136" x2="354" y2="136" stroke="#D7E2EE" stroke-width="1.2"/>
  <!-- mini pills grid 2x3 -->
  <rect x="54" y="148" width="142" height="28" rx="5" fill="#E6EEF7" stroke="#89A7C7" stroke-width="1"/>
  <text x="125" y="166" text-anchor="middle" font-size="11.5" font-weight="600" fill="#102542">Özet Paneli (Dashboard)</text>
  <rect x="210" y="148" width="146" height="28" rx="5" fill="#E6EEF7" stroke="#89A7C7" stroke-width="1"/>
  <text x="283" y="166" text-anchor="middle" font-size="11.5" font-weight="600" fill="#102542">Antrenman &amp; RIR Kaydı</text>

  <rect x="54" y="183" width="142" height="28" rx="5" fill="#E6EEF7" stroke="#89A7C7" stroke-width="1"/>
  <text x="125" y="201" text-anchor="middle" font-size="11.5" font-weight="600" fill="#102542">Beslenme &amp; Makrolar</text>
  <rect x="210" y="183" width="146" height="28" rx="5" fill="#E6EEF7" stroke="#89A7C7" stroke-width="1"/>
  <text x="283" y="201" text-anchor="middle" font-size="11.5" font-weight="600" fill="#102542">İlerleme &amp; Analitik</text>

  <rect x="54" y="218" width="142" height="28" rx="5" fill="#DCE8F5" stroke="#2E5A88" stroke-width="1.2"/>
  <text x="125" y="236" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1B365D">Uzman Sistem &amp; AI Koç</text>
  <rect x="210" y="218" width="146" height="28" rx="5" fill="#E6EEF7" stroke="#89A7C7" stroke-width="1"/>
  <text x="283" y="236" text-anchor="middle" font-size="11.5" font-weight="600" fill="#102542">Profil &amp; Salon Tercihleri</text>

  <!-- Pure TS Metric Engines Box -->
  <rect x="392" y="106" width="352" height="150" rx="8" fill="#FFFFFF" stroke="#2E5A88" stroke-width="1.5"/>
  <text x="568" y="128" text-anchor="middle" font-size="13.5" font-weight="700" fill="#1B365D">Saf TypeScript Bilimsel Motorlar (src/lib)</text>
  <line x1="408" y1="136" x2="728" y2="136" stroke="#D7E2EE" stroke-width="1.2"/>
  <text x="410" y="157" font-size="11.5" fill="#1F2F44">• RIR → RPE Dönüşümü &amp; Tarih (rpe.ts)</text>
  <text x="410" y="177" font-size="11.5" fill="#1F2F44">• Canlı Hacim / Tonaj &amp; Taslak (volume.ts)</text>
  <text x="410" y="197" font-size="11.5" fill="#1F2F44">• e1RM &amp; Kişisel Rekorlar (personal-records.ts)</text>
  <text x="410" y="217" font-size="11.5" fill="#1F2F44">• 23 Bölgeli Kas Anatomisi (anatomy-map.ts)</text>
  <text x="410" y="237" font-size="11.5" fill="#1F2F44">• 10 Kas Kalibrasyonlu RPG Motoru (rpg.ts)</text>

  <!-- Local State & Storage Box -->
  <rect x="766" y="106" width="242" height="150" rx="8" fill="#FFFFFF" stroke="#2E5A88" stroke-width="1.5"/>
  <text x="887" y="128" text-anchor="middle" font-size="13.5" font-weight="700" fill="#1B365D">Durum &amp; Yerel Depolama</text>
  <line x1="782" y1="136" x2="992" y2="136" stroke="#D7E2EE" stroke-width="1.2"/>
  <rect x="784" y="148" width="206" height="29" rx="5" fill="#EEF4FA" stroke="#7E9EC0" stroke-width="1"/>
  <text x="887" y="166" text-anchor="middle" font-size="11.5" font-weight="600" fill="#102542">TanStack React Query v5 Önbellek</text>
  <rect x="784" y="183" width="206" height="29" rx="5" fill="#EEF4FA" stroke="#7E9EC0" stroke-width="1"/>
  <text x="887" y="201" text-anchor="middle" font-size="11.5" font-weight="600" fill="#102542">expo-secure-store (JWT &amp; BYOK)</text>
  <rect x="784" y="218" width="206" height="29" rx="5" fill="#EEF4FA" stroke="#7E9EC0" stroke-width="1"/>
  <text x="887" y="236" text-anchor="middle" font-size="11.5" font-weight="600" fill="#102542">AsyncStorage (Taslak &amp; Tercihler)</text>

  <!-- Horizontal connectors inside Zone 1 -->
  <line x1="370" y1="181" x2="390" y2="181" stroke="#2E5A88" stroke-width="1.8" marker-end="url(#arr-teal)"/>
  <line x1="744" y1="181" x2="764" y2="181" stroke="#2E5A88" stroke-width="1.8" marker-end="url(#arr-teal)"/>

  <!-- Vertical Arrows Zone 1 -> Zone 2 -->
  <line x1="310" y1="274" x2="310" y2="306" stroke="#1B365D" stroke-width="2.2" marker-end="url(#arr)" marker-start="url(#arr)"/>
  <text x="322" y="295" font-size="10.8" font-weight="600" fill="#1B365D">REST / JSON + Bearer JWT</text>
  <line x1="780" y1="274" x2="780" y2="306" stroke="#1B365D" stroke-width="2.2" marker-end="url(#arr)" marker-start="url(#arr)"/>
  <text x="792" y="295" font-size="10.8" font-weight="600" fill="#1B365D">Güvenli Token &amp; Yapılandırma</text>

  <!-- ZONE 2: Güvenli Ağ & Oturum Katmanı -->
  <rect x="20" y="310" width="1008" height="114" rx="12" fill="#EBF2FA" stroke="#2E5A88" stroke-width="2"/>
  <rect x="20" y="310" width="1008" height="32" rx="10" fill="#2E5A88"/>
  <rect x="20" y="328" width="1008" height="14" fill="#2E5A88"/>
  <text x="38" y="331" font-size="13.8" font-weight="700" fill="#FFFFFF">2. GÜVENLİ AĞ, KİMLİK DOĞRULAMA VE DAYANIKLILIK KATMANI (src/api · src/auth)</text>

  <rect x="40" y="354" width="298" height="58" rx="7" fill="#FFFFFF" stroke="#4D749E" stroke-width="1.4"/>
  <text x="189" y="376" text-anchor="middle" font-size="12.5" font-weight="700" fill="#1B365D">Dört Durumlu Oturum Makinesi</text>
  <text x="189" y="396" text-anchor="middle" font-size="11" fill="#24384F">loading · signedOut · signedIn · unreachable</text>

  <rect x="358" y="354" width="332" height="58" rx="7" fill="#FFFFFF" stroke="#4D749E" stroke-width="1.4"/>
  <text x="524" y="376" text-anchor="middle" font-size="12.5" font-weight="700" fill="#1B365D">createApiClient &amp; Tek-Uçuşlu Yenileme</text>
  <text x="524" y="396" text-anchor="middle" font-size="11" fill="#24384F">inFlightRefresh Kilidi · 2 Adımlı E-posta Doğrulama</text>

  <rect x="710" y="354" width="298" height="58" rx="7" fill="#FFFFFF" stroke="#4D749E" stroke-width="1.4"/>
  <text x="859" y="376" text-anchor="middle" font-size="12.5" font-weight="700" fill="#1B365D">Hata Normalizasyonu &amp; Güvenlik</text>
  <text x="859" y="396" text-anchor="middle" font-size="11" fill="#24384F">401/422 Liste · 429 Retry-After · Admin Engeli</text>

  <!-- Vertical Arrows Zone 2 -> Zone 3 & Zone 4 -->
  <line x1="255" y1="424" x2="255" y2="460" stroke="#1B365D" stroke-width="2.2" marker-end="url(#arr)" marker-start="url(#arr)"/>
  <text x="266" y="446" font-size="10.8" font-weight="600" fill="#1B365D">HTTPS API İstekleri</text>
  <line x1="755" y1="424" x2="755" y2="460" stroke="#1B365D" stroke-width="2.2" marker-end="url(#arr)" marker-start="url(#arr)"/>
  <text x="766" y="446" font-size="10.8" font-weight="600" fill="#1B365D">Proxy veya BYOK + SSE Akışı</text>

  <!-- ZONE 3 (Left Bottom): FastAPI Backend & Uzman Sistem -->
  <rect x="20" y="464" width="468" height="236" rx="12" fill="#F4F7FB" stroke="#1B365D" stroke-width="2"/>
  <rect x="20" y="464" width="468" height="34" rx="10" fill="#1B365D"/>
  <rect x="20" y="484" width="468" height="14" fill="#1B365D"/>
  <text x="36" y="486" font-size="13.5" font-weight="700" fill="#FFFFFF">3. FASTAPI BACKEND VE UZMAN SİSTEM</text>

  <rect x="38" y="512" width="210" height="78" rx="7" fill="#FFFFFF" stroke="#2E5A88" stroke-width="1.4"/>
  <text x="143" y="534" text-anchor="middle" font-size="12.5" font-weight="700" fill="#1B365D">Çekirdek REST Servisleri</text>
  <text x="143" y="554" text-anchor="middle" font-size="11" fill="#24384F">Auth · Users · Workouts</text>
  <text x="143" y="572" text-anchor="middle" font-size="11" fill="#24384F">Exercises · Nutrition · Progress</text>

  <rect x="262" y="512" width="208" height="78" rx="7" fill="#FFFFFF" stroke="#2E5A88" stroke-width="1.4"/>
  <text x="366" y="534" text-anchor="middle" font-size="12.5" font-weight="700" fill="#1B365D">Kural Tabanlı Uzman Motor</text>
  <text x="366" y="554" text-anchor="middle" font-size="11" fill="#24384F">Öncelik Tonu &amp; DOMS (0–5)</text>
  <text x="366" y="572" text-anchor="middle" font-size="11" fill="#24384F">6 Sakatlık Türü &amp; Ekipman</text>

  <rect x="38" y="604" width="432" height="78" rx="7" fill="#E6EEF7" stroke="#2E5A88" stroke-width="1.3"/>
  <text x="254" y="627" text-anchor="middle" font-size="12.5" font-weight="700" fill="#102542">Kalıcı Veri Tabanı &amp; AI Proxy Kotası</text>
  <text x="254" y="647" text-anchor="middle" font-size="11.2" fill="#24384F">Antrenman Geçmişi · Beslenme Kayıtları · Özel Programlar</text>
  <text x="254" y="666" text-anchor="middle" font-size="11.2" fill="#24384F">/api/ai/coach/status (Günlük Kota Takipli Gemini Proxy)</text>

  <!-- ZONE 4 (Right Bottom): Çoklu-Sağlayıcılı Bilimsel AI Koç Hattı -->
  <rect x="512" y="464" width="516" height="236" rx="12" fill="#F0F5FA" stroke="#164E63" stroke-width="2"/>
  <rect x="512" y="464" width="516" height="34" rx="10" fill="#164E63"/>
  <rect x="512" y="484" width="516" height="14" fill="#164E63"/>
  <text x="528" y="486" font-size="13.5" font-weight="700" fill="#FFFFFF">4. ÇOKLU-SAĞLAYICILI BİLİMSEL AI KOÇ HATTI</text>

  <!-- Pipeline steps inside Zone 4 -->
  <rect x="530" y="512" width="150" height="78" rx="7" fill="#FFFFFF" stroke="#164E63" stroke-width="1.4"/>
  <text x="605" y="534" text-anchor="middle" font-size="12" font-weight="700" fill="#164E63">Bağlam Derleyici</text>
  <text x="605" y="553" text-anchor="middle" font-size="10.6" fill="#24384F">ai-context-builder.ts</text>
  <text x="605" y="570" text-anchor="middle" font-size="10.5" fill="#415A77">MEV/MAV/MRV · e1RM</text>

  <rect x="698" y="512" width="144" height="78" rx="7" fill="#FFFFFF" stroke="#164E63" stroke-width="1.4"/>
  <text x="770" y="534" text-anchor="middle" font-size="12" font-weight="700" fill="#164E63">7 Sistem Modülü</text>
  <text x="770" y="553" text-anchor="middle" font-size="10.6" fill="#24384F">ai-skills.ts</text>
  <text x="770" y="570" text-anchor="middle" font-size="10.5" fill="#415A77">Kapsam Kilidi + 6 Kural</text>

  <rect x="860" y="512" width="150" height="78" rx="7" fill="#FFFFFF" stroke="#164E63" stroke-width="1.4"/>
  <text x="935" y="534" text-anchor="middle" font-size="12" font-weight="700" fill="#164E63">LLM Sağlayıcıları</text>
  <text x="935" y="553" text-anchor="middle" font-size="10.6" fill="#24384F">Gemini · OpenAI</text>
  <text x="935" y="570" text-anchor="middle" font-size="10.5" fill="#415A77">Anthropic (Proxy/BYOK)</text>

  <line x1="680" y1="551" x2="696" y2="551" stroke="#164E63" stroke-width="1.8" marker-end="url(#arr)"/>
  <line x1="842" y1="551" x2="858" y2="551" stroke="#164E63" stroke-width="1.8" marker-end="url(#arr)"/>

  <!-- Bottom return bar: SSE + Memory -->
  <rect x="530" y="608" width="228" height="74" rx="7" fill="#E3F0F4" stroke="#164E63" stroke-width="1.3"/>
  <text x="644" y="632" text-anchor="middle" font-size="12" font-weight="700" fill="#103645">Gerçek Zamanlı SSE Akışı</text>
  <text x="644" y="651" text-anchor="middle" font-size="10.8" fill="#24384F">ai-stream-parser.ts</text>
  <text x="644" y="668" text-anchor="middle" font-size="10.6" fill="#415A77">Anlık Token Çözümleme</text>

  <rect x="776" y="608" width="234" height="74" rx="7" fill="#E3F0F4" stroke="#164E63" stroke-width="1.3"/>
  <text x="893" y="632" text-anchor="middle" font-size="12" font-weight="700" fill="#103645">Kalıcı Koç Hafızası</text>
  <text x="893" y="651" text-anchor="middle" font-size="10.8" fill="#24384F">ai-memory.ts (hx-memory)</text>
  <text x="893" y="668" text-anchor="middle" font-size="10.6" fill="#415A77">form_reset · 6 Bellek Kategorisi</text>

  <line x1="935" y1="590" x2="935" y2="606" stroke="#164E63" stroke-width="1.7" marker-end="url(#arr)"/>
  <line x1="776" y1="645" x2="760" y2="645" stroke="#164E63" stroke-width="1.7" marker-end="url(#arr)"/>

  <!-- Dashed bridge from Zone 3 to Zone 4 -->
  <line x1="488" y1="642" x2="510" y2="642" stroke="#4A6B8A" stroke-width="1.8" stroke-dasharray="5,3" marker-end="url(#arr-dashed)"/>

  <!-- Legend / footer note -->
  <text x="524" y="718" text-anchor="middle" font-size="10.8" fill="#52657A">
    Çift Yönlü Veri Akışı · Proxy Modu: Sunucu Kotası · BYOK Modu: Cihaz İçi SecureStore Anahtar İzolasyonu
  </text>
</svg>
</body>
</html>"""
    return render_html_to_png(html, ASSETS_DIR / "fig1_architecture.png", 1080, 760, scale=3)


def _bars_svg(rows: list[tuple[str, int, str]], max_val: int, x0: int, y0: int, bar_w: int, row_h: int, bar_h: int, title: str, subtitle: str, x_label: str) -> str:
    parts = [
        f'<text x="360" y="{y0 - 38}" text-anchor="middle" font-size="15.5" font-weight="700" fill="#102542">{title}</text>',
        f'<text x="360" y="{y0 - 18}" text-anchor="middle" font-size="11.5" fill="#4E6278">{subtitle}</text>',
    ]
    # Grid lines
    ticks = 5
    step = max(1, round(max_val / ticks))
    # Choose neat step
    for cand in [2, 3, 5, 10, 20, 25]:
        if max_val / cand <= 6:
            step = cand
            break
    chart_h = len(rows) * row_h
    t = 0
    while t <= max_val:
        gx = x0 + (t / max_val) * bar_w
        parts.append(f'<line x1="{gx:.1f}" y1="{y0 - 6}" x2="{gx:.1f}" y2="{y0 + chart_h - 4}" stroke="#E3EBF3" stroke-width="1"/>')
        parts.append(f'<text x="{gx:.1f}" y="{y0 + chart_h + 13}" text-anchor="middle" font-size="10.8" fill="#52657A">{t}</text>')
        t += step
    # Axis line
    parts.append(f'<line x1="{x0}" y1="{y0 - 6}" x2="{x0}" y2="{y0 + chart_h - 4}" stroke="#1B365D" stroke-width="1.4"/>')
    parts.append(f'<line x1="{x0}" y1="{y0 + chart_h - 4}" x2="{x0 + bar_w}" y2="{y0 + chart_h - 4}" stroke="#1B365D" stroke-width="1.4"/>')
    # Bars
    for idx, (label, val, color) in enumerate(rows):
        ry = y0 + idx * row_h + (row_h - bar_h) / 2
        w = (val / max_val) * bar_w
        parts.append(f'<text x="{x0 - 10}" y="{ry + bar_h * 0.71:.1f}" text-anchor="end" font-size="11.8" font-weight="600" fill="#1F2F44">{label}</text>')
        parts.append(f'<rect x="{x0}" y="{ry:.1f}" width="{w:.1f}" height="{bar_h}" rx="3" fill="{color}"/>')
        parts.append(f'<text x="{x0 + w + 7:.1f}" y="{ry + bar_h * 0.72:.1f}" font-size="11.5" font-weight="700" fill="#102542">{val}</text>')
    parts.append(f'<text x="{x0 + bar_w / 2:.1f}" y="{y0 + chart_h + 31}" text-anchor="middle" font-size="11.2" font-weight="600" fill="#3B516A">{x_label}</text>')
    return "\n".join(parts)


def build_fig2_codebase_tests() -> tuple[int, int]:
    src_rows = [
        ("src/components", 96, "#1B365D"),
        ("src/app (Ekranlar)", 46, "#234775"),
        ("src/lib (Motorlar)", 33, "#2E5A88"),
        ("src/api (İstemci)", 25, "#3A6FA3"),
        ("src/hooks", 14, "#4C84B8"),
        ("Diğer Katmanlar*", 12, "#5E96C6"),
        ("src/types", 10, "#70A6D2"),
        ("src/auth", 7, "#82B6DC"),
    ]
    test_rows = [
        ("Kimlik Doğrulama & Ağ", 14, "#164E63"),
        ("Antrenman, Metrik & Anatomi", 8, "#1E6680"),
        ("Yapay Zeka Koçu & Hafıza", 7, "#287C99"),
        ("Beslenme, RPG & Doğrulama", 6, "#3792B0"),
        ("Uzman Sistem & Program", 5, "#4CA6C4"),
    ]
    top_svg = _bars_svg(
        src_rows,
        max_val=105,
        x0=210,
        y0=58,
        bar_w=440,
        row_h=30,
        bar_h=20,
        title="Katmanlara Göre Kaynak Dosya Dağılımı (Toplam 243 Dosya)",
        subtitle="TypeScript (.ts / .tsx) mimari katman dağılımı — src/ dizini",
        x_label="Kaynak Dosya Sayısı",
    )
    bot_svg = _bars_svg(
        test_rows,
        max_val=16,
        x0=210,
        y0=410,
        bar_w=440,
        row_h=33,
        bar_h=22,
        title="Alanlara Göre Birim Test Paketleri (40 Dosya — 85/85 Başarılı)",
        subtitle="Node.js üzerinde bağımsız çalışan testler (ts-playground/*.test.ts · %100 Geçiş)",
        x_label="Birim Test Dosyası Sayısı",
    )
    html = f"""<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="UTF-8" />
<style>
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  html, body {{
    width: 720px;
    height: 650px;
    background: #ffffff;
    font-family: "Liberation Sans", "DejaVu Sans", Arial, sans-serif;
  }}
  svg {{ display: block; width: 720px; height: 650px; }}
</style>
</head>
<body>
<svg viewBox="0 0 720 650" xmlns="http://www.w3.org/2000/svg">
  <rect x="8" y="8" width="704" height="332" rx="8" fill="#FAFBFD" stroke="#D3DFEC" stroke-width="1.3"/>
  {top_svg}
  <rect x="8" y="358" width="704" height="260" rx="8" fill="#FAFBFD" stroke="#D3DFEC" stroke-width="1.3"/>
  {bot_svg}
  <text x="360" y="638" text-anchor="middle" font-size="10.2" fill="#5D7085">
    *Diğer Katmanlar: providers (2), theme (3), constants (2), config (2), db iskeleti (2), sync iskeleti (1) · Toplam Test Süresi: ~413 ms
  </text>
</svg>
</body>
</html>"""
    return render_html_to_png(html, ASSETS_DIR / "fig2_codebase_tests.png", 720, 650, scale=3)


def build_fig3_screenshots_placeholder() -> tuple[int, int]:
    html = r"""<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="UTF-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 960px;
    height: 490px;
    background: #ffffff;
    font-family: "Liberation Sans", "DejaVu Sans", Arial, sans-serif;
  }
  svg { display: block; width: 960px; height: 490px; }
</style>
</head>
<body>
<svg viewBox="0 0 960 490" xmlns="http://www.w3.org/2000/svg">
  <rect x="10" y="10" width="940" height="470" rx="10" fill="#F8FAFD" stroke="#B7C8DC" stroke-width="1.5" stroke-dasharray="7,5"/>

  <!-- Phone A -->
  <g transform="translate(58, 36)">
    <rect x="0" y="0" width="214" height="366" rx="26" fill="#FFFFFF" stroke="#1B365D" stroke-width="2.4"/>
    <rect x="74" y="11" width="66" height="8" rx="4" fill="#CBD7E5"/>
    <rect x="14" y="29" width="186" height="314" rx="14" fill="#F1F5FA" stroke="#8AA4C2" stroke-width="1.4" stroke-dasharray="5,4"/>
    <!-- subtle wireframe hint -->
    <rect x="28" y="48" width="158" height="38" rx="6" fill="#DFE9F4"/>
    <circle cx="107" cy="176" r="56" fill="#E6EEF7" stroke="#A7BDD6" stroke-width="1.4" stroke-dasharray="4,3"/>
    <rect x="44" y="156" width="126" height="40" rx="6" fill="#FFFFFF" fill-opacity="0.9"/>
    <text x="107" y="173" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1B365D">EKRAN GÖRÜNTÜSÜ</text>
    <text x="107" y="189" text-anchor="middle" font-size="10.5" fill="#4B6584">Yer Tutucu (1/3)</text>
    <rect x="28" y="256" width="74" height="46" rx="6" fill="#DFE9F4"/>
    <rect x="112" y="256" width="74" height="46" rx="6" fill="#DFE9F4"/>
    <rect x="28" y="314" width="158" height="14" rx="4" fill="#CBD7E5"/>
    <rect x="77" y="352" width="60" height="4" rx="2" fill="#9EB3CB"/>
  </g>
  <text x="165" y="428" text-anchor="middle" font-size="13.5" font-weight="700" fill="#102542">(a) Özet &amp; Kas Anatomisi</text>

  <!-- Phone B -->
  <g transform="translate(373, 36)">
    <rect x="0" y="0" width="214" height="366" rx="26" fill="#FFFFFF" stroke="#1B365D" stroke-width="2.4"/>
    <rect x="74" y="11" width="66" height="8" rx="4" fill="#CBD7E5"/>
    <rect x="14" y="29" width="186" height="314" rx="14" fill="#F1F5FA" stroke="#8AA4C2" stroke-width="1.4" stroke-dasharray="5,4"/>
    <rect x="28" y="48" width="158" height="32" rx="6" fill="#DFE9F4"/>
    <rect x="28" y="92" width="158" height="128" rx="8" fill="#E6EEF7" stroke="#A7BDD6" stroke-width="1.4" stroke-dasharray="4,3"/>
    <rect x="44" y="138" width="126" height="40" rx="6" fill="#FFFFFF" fill-opacity="0.9"/>
    <text x="107" y="155" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1B365D">EKRAN GÖRÜNTÜSÜ</text>
    <text x="107" y="171" text-anchor="middle" font-size="10.5" fill="#4B6584">Yer Tutucu (2/3)</text>
    <rect x="28" y="236" width="158" height="24" rx="5" fill="#DFE9F4"/>
    <rect x="28" y="268" width="158" height="24" rx="5" fill="#DFE9F4"/>
    <rect x="28" y="300" width="158" height="24" rx="5" fill="#CBD7E5"/>
    <rect x="77" y="352" width="60" height="4" rx="2" fill="#9EB3CB"/>
  </g>
  <text x="480" y="428" text-anchor="middle" font-size="13.5" font-weight="700" fill="#102542">(b) Antrenman &amp; RIR / Hacim</text>

  <!-- Phone C -->
  <g transform="translate(688, 36)">
    <rect x="0" y="0" width="214" height="366" rx="26" fill="#FFFFFF" stroke="#1B365D" stroke-width="2.4"/>
    <rect x="74" y="11" width="66" height="8" rx="4" fill="#CBD7E5"/>
    <rect x="14" y="29" width="186" height="314" rx="14" fill="#F1F5FA" stroke="#8AA4C2" stroke-width="1.4" stroke-dasharray="5,4"/>
    <rect x="52" y="50" width="134" height="34" rx="10" fill="#D4E5F2"/>
    <rect x="28" y="96" width="158" height="148" rx="10" fill="#E6EEF7" stroke="#A7BDD6" stroke-width="1.4" stroke-dasharray="4,3"/>
    <rect x="44" y="150" width="126" height="40" rx="6" fill="#FFFFFF" fill-opacity="0.9"/>
    <text x="107" y="167" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1B365D">EKRAN GÖRÜNTÜSÜ</text>
    <text x="107" y="183" text-anchor="middle" font-size="10.5" fill="#4B6584">Yer Tutucu (3/3)</text>
    <rect x="28" y="258" width="158" height="28" rx="6" fill="#DFE9F4"/>
    <rect x="28" y="298" width="122" height="28" rx="12" fill="#FFFFFF" stroke="#8AA4C2" stroke-width="1"/>
    <circle cx="170" cy="312" r="14" fill="#CBD7E5"/>
    <rect x="77" y="352" width="60" height="4" rx="2" fill="#9EB3CB"/>
  </g>
  <text x="795" y="428" text-anchor="middle" font-size="13.5" font-weight="700" fill="#102542">(c) Bilimsel AI Koç</text>

  <!-- Footer Note -->
  <text x="480" y="462" text-anchor="middle" font-size="11.5" font-style="italic" fill="#4E6278">
    Uygulama ekran görüntüleri eklenecek alan (Word'de "Resmi Değiştir" ile veya build_report.py üzerinden güncellenebilir)
  </text>
</svg>
</body>
</html>"""
    return render_html_to_png(html, ASSETS_DIR / "fig3_screenshots_placeholder.png", 960, 490, scale=3)


def main() -> None:
    s1 = build_fig1_architecture()
    print(f"fig1_architecture.png: {s1[0]}x{s1[1]} px")
    s2 = build_fig2_codebase_tests()
    print(f"fig2_codebase_tests.png: {s2[0]}x{s2[1]} px")
    s3 = build_fig3_screenshots_placeholder()
    print(f"fig3_screenshots_placeholder.png: {s3[0]}x{s3[1]} px")


if __name__ == "__main__":
    main()
