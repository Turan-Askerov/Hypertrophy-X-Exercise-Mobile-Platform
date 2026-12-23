#!/usr/bin/env python3
"""Build the complete IEEE two-column Turkish academic report for Hypertrophy-X (.docx).

Uses pure Python standard library + Pillow to produce a standards-compliant OOXML
Word document with:
  - Section 1: Centered single-column title and author placeholder block
  - Section 2: Balanced IEEE two-column body with Times New Roman typography,
    tr-TR proofing language, exact approved heading hierarchy, embedded high-DPI
    figures (fig1, fig2, fig3), IEEE captions, and hanging-indent references.

Re-run this script anytime after replacing docs/report/assets/fig3_screenshots_placeholder.png
(or regenerating assets via build_figures.py) to rebuild the .docx cleanly.
"""

from __future__ import annotations

import zipfile
from pathlib import Path
from xml.sax.saxutils import escape
from PIL import Image

REPORT_DIR = Path(__file__).resolve().parent
ASSETS_DIR = REPORT_DIR / "assets"
OUT_DOCX = REPORT_DIR / "Hypertrophy-X_Makale_Raporu.docx"

# A4 geometry in twips (1 cm = 566.929 twips; 1 pt = 20 twips)
PAGE_W = 11906
PAGE_H = 16838
MARGIN_TOP = 1020     # ~1.80 cm
MARGIN_BOTTOM = 1060  # ~1.87 cm
MARGIN_LEFT = 900     # ~1.59 cm
MARGIN_RIGHT = 900    # ~1.59 cm
COL_SPACE = 340       # ~0.60 cm gutter
# Usable width = 10106 twips (~17.83 cm); each col = (10106 - 340) / 2 = 4883 twips (~8.61 cm)
EMU_PER_CM = 360000

FONT = "Times New Roman"
BODY_HALF_PT = 19     # 9.5 pt
SMALL_HALF_PT = 18    # 9.0 pt
TINY_HALF_PT = 16     # 8.0 pt


def xml_text(text: str) -> str:
    return escape(text, {'"': "&quot;", "'": "&apos;"})


def run(
    text: str,
    *,
    bold: bool = False,
    italic: bool = False,
    size: int = BODY_HALF_PT,
    color: str = "111111",
    font: str = FONT,
    small_caps: bool = False,
) -> str:
    rpr = [
        f'<w:rFonts w:ascii="{font}" w:hAnsi="{font}" w:cs="{font}" w:eastAsia="{font}"/>',
        f'<w:sz w:val="{size}"/>',
        f'<w:szCs w:val="{size}"/>',
        f'<w:color w:val="{color}"/>',
        '<w:lang w:val="tr-TR"/>',
    ]
    if bold:
        rpr.append("<w:b/><w:bCs/>")
    if italic:
        rpr.append("<w:i/><w:iCs/>")
    if small_caps:
        rpr.append("<w:smallCaps/>")
    preserve = ' xml:space="preserve"' if (text.startswith(" ") or text.endswith(" ") or "  " in text) else ""
    return f'<w:r><w:rPr>{"".join(rpr)}</w:rPr><w:t{preserve}>{xml_text(text)}</w:t></w:r>'


def para(
    runs: list[str],
    *,
    align: str = "both",
    space_before: int = 0,
    space_after: int = 56,
    line: int = 248,
    first_line: int = 0,
    left: int = 0,
    hanging: int = 0,
    keep_next: bool = False,
    keep_lines: bool = False,
    col_break_before: bool = False,
    tabs_pos: int = 0,
    sect_pr: str = "",
) -> str:
    ppr = [
        f'<w:jc w:val="{align}"/>',
        f'<w:spacing w:before="{space_before}" w:after="{space_after}" w:line="{line}" w:lineRule="auto"/>',
    ]
    if tabs_pos:
        ppr.append(f'<w:tabs><w:tab w:val="left" w:pos="{tabs_pos}"/></w:tabs>')
    if left or hanging or first_line:
        ind_attrs = []
        if left:
            ind_attrs.append(f'w:left="{left}"')
        if hanging:
            ind_attrs.append(f'w:hanging="{hanging}"')
        if first_line:
            ind_attrs.append(f'w:firstLine="{first_line}"')
        ppr.append(f'<w:ind {" ".join(ind_attrs)}/>')
    if keep_next:
        ppr.append("<w:keepNext/>")
    if keep_lines:
        ppr.append("<w:keepLines/>")
    if sect_pr:
        ppr.append(sect_pr)
    prefix = '<w:r><w:br w:type="column"/></w:r>' if col_break_before else ""
    return f'<w:p><w:pPr>{"".join(ppr)}</w:pPr>{prefix}{"".join(runs)}</w:p>'


def rich_para(segments: list[tuple[str, str] | str | tuple[str]], **kwargs) -> str:
    """Build a paragraph from (style_code, text) tuples or plain strings.

    style_code:
      ""   = regular
      "b"  = bold
      "i"  = italic
      "bi" = bold italic
      "c"  = monospace/code (Courier New, slightly smaller)
      "ci" = italic code
      "cb" = bold code
    """
    base_size = kwargs.pop("size", BODY_HALF_PT)
    runs: list[str] = []
    for seg in segments:
        if isinstance(seg, str):
            code, txt = "", seg
        elif len(seg) == 1:
            code, txt = "", seg[0]
        else:
            code, txt = seg
        if code == "b":
            runs.append(run(txt, bold=True, size=base_size))
        elif code == "i":
            runs.append(run(txt, italic=True, size=base_size))
        elif code == "bi":
            runs.append(run(txt, bold=True, italic=True, size=base_size))
        elif code == "c":
            runs.append(run(txt, size=max(14, base_size - 2), font="Courier New"))
        elif code == "ci":
            runs.append(run(txt, italic=True, size=max(14, base_size - 2), font="Courier New"))
        elif code == "cb":
            runs.append(run(txt, bold=True, size=max(14, base_size - 2), font="Courier New"))
        else:
            runs.append(run(txt, size=base_size))
    return para(runs, **kwargs)


def h1(text: str, *, space_before: int = 165, space_after: int = 72) -> str:
    return para(
        [run(text, size=BODY_HALF_PT, small_caps=False, color="0E1F36", bold=True)],
        align="center",
        space_before=space_before,
        space_after=space_after,
        line=240,
        keep_next=True,
    )


def h2(text: str, *, space_before: int = 118, space_after: int = 48) -> str:
    return para(
        [run(text, italic=True, size=BODY_HALF_PT, color="111111")],
        align="left",
        space_before=space_before,
        space_after=space_after,
        line=240,
        keep_next=True,
    )


def h3_inline(label: str, rest: list[tuple[str, str]], *, space_before: int = 56) -> str:
    segs: list[tuple[str, str]] = [("i", label + " ")] + rest
    return rich_para(segs, first_line=190, space_before=space_before, space_after=64, line=276)


def bullet(lead: str, rest: list[tuple[str, str]], *, space_after: int = 52) -> str:
    segs: list[tuple[str, str]] = [("", "•  "), ("b", lead + " ")] + rest
    return rich_para(segs, left=220, hanging=140, space_after=space_after, line=272)


def numbered_item(num: str, lead: str, rest: list[tuple[str, str]], *, space_after: int = 56) -> str:
    segs: list[tuple[str, str]] = [("b", f"{num} {lead} ")] + rest
    return rich_para(segs, left=250, hanging=180, space_after=space_after, line=272)


def body_p(segments: list[tuple[str, str]], *, first_line: int = 190, space_before: int = 0, space_after: int = 64) -> str:
    return rich_para(segments, first_line=first_line, space_before=space_before, space_after=space_after, line=276)


def ref_item(num: int, segments: list[tuple[str, str]]) -> str:
    base_size = SMALL_HALF_PT - 1  # 8.5 pt
    runs = [run(f"[{num}]", size=base_size), "<w:r><w:tab/></w:r>"]
    for seg in segments:
        if isinstance(seg, str):
            code, txt = "", seg
        elif len(seg) == 1:
            code, txt = "", seg[0]
        else:
            code, txt = seg
        if code == "i":
            runs.append(run(txt, italic=True, size=base_size))
        elif code == "b":
            runs.append(run(txt, bold=True, size=base_size))
        else:
            runs.append(run(txt, size=base_size))
    return para(
        runs,
        left=380,
        hanging=380,
        tabs_pos=380,
        space_after=64,
        line=248,
        align="both",
    )


def figure_block(
    rel_id: str,
    img_path: Path,
    doc_pr_id: int,
    width_cm: float,
    caption_label: str,
    caption_text: str,
    *,
    space_before: int = 72,
    space_after: int = 78,
    col_break_before: bool = False,
) -> str:
    img = Image.open(img_path)
    px_w, px_h = img.size
    cx = int(round(width_cm * EMU_PER_CM))
    cy = int(round(cx * (px_h / px_w)))
    name = xml_text(img_path.name)
    drawing = (
        f'<w:r><w:drawing>'
        f'<wp:inline distT="0" distB="0" distL="0" distR="0">'
        f'<wp:extent cx="{cx}" cy="{cy}"/>'
        f'<wp:effectExtent l="0" t="0" r="0" b="0"/>'
        f'<wp:docPr id="{doc_pr_id}" name="{name}"/>'
        f'<wp:cNvGraphicFramePr>'
        f'<a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/>'
        f'</wp:cNvGraphicFramePr>'
        f'<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">'
        f'<a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">'
        f'<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">'
        f'<pic:nvPicPr>'
        f'<pic:cNvPr id="{doc_pr_id}" name="{name}"/>'
        f'<pic:cNvPicPr/>'
        f'</pic:nvPicPr>'
        f'<pic:blipFill>'
        f'<a:blip r:embed="{rel_id}"/>'
        f'<a:stretch><a:fillRect/></a:stretch>'
        f'</pic:blipFill>'
        f'<pic:spPr>'
        f'<a:xfrm><a:off x="0" y="0"/><a:ext cx="{cx}" cy="{cy}"/></a:xfrm>'
        f'<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>'
        f'</pic:spPr>'
        f'</pic:pic>'
        f'</a:graphicData>'
        f'</a:graphic>'
        f'</wp:inline>'
        f'</w:drawing></w:r>'
    )
    img_p = para(
        [drawing],
        align="center",
        space_before=space_before,
        space_after=40,
        line=240,
        keep_next=True,
        col_break_before=col_break_before,
    )
    cap_p = para(
        [
            run(caption_label + " ", bold=True, size=TINY_HALF_PT, color="102542"),
            run(caption_text, size=TINY_HALF_PT, color="222222"),
        ],
        align="both",
        space_before=0,
        space_after=space_after,
        line=224,
        keep_lines=True,
    )
    return img_p + cap_p


def build_document_xml() -> str:
    p: list[str] = []

    # ==================== SECTION 1: TITLE & AUTHOR (SINGLE COLUMN) ====================
    p.append(
        para(
            [run("Hypertrophy-X: Uzman Sistem ve Yapay Zeka Destekli Mobil Antrenman Uygulaması", size=38, color="0E1F36")],
            align="center",
            space_before=60,
            space_after=170,
            line=255,
        )
    )
    p.append(
        para([run("1. [Ad Soyad]", size=21)], align="center", space_after=18, line=220)
    )
    p.append(
        para([run("[Bölüm Adı]", italic=True, size=19)], align="center", space_after=14, line=220)
    )
    p.append(
        para([run("[Üniversite Adı]", italic=True, size=19)], align="center", space_after=14, line=220)
    )
    p.append(
        para([run("[Şehir, Türkiye]", size=19)], align="center", space_after=14, line=220)
    )

    # Continuous section break transitioning from 1-column header to 2-column body
    sec1_pr = (
        '<w:sectPr>'
        '<w:type w:val="continuous"/>'
        f'<w:pgSz w:w="{PAGE_W}" w:h="{PAGE_H}"/>'
        f'<w:pgMar w:top="{MARGIN_TOP}" w:right="{MARGIN_RIGHT}" w:bottom="{MARGIN_BOTTOM}" w:left="{MARGIN_LEFT}" w:header="450" w:footer="450" w:gutter="0"/>'
        '<w:cols w:num="1" w:space="0"/>'
        '</w:sectPr>'
    )
    p.append(
        para(
            [run("[e-posta@ornek.com]", size=19, color="1B365D")],
            align="center",
            space_after=190,
            line=220,
            sect_pr=sec1_pr,
        )
    )

    # ==================== SECTION 2: TWO-COLUMN BODY ====================
    # Özetçe
    p.append(
        rich_para(
            [
                ("bi", "Özetçe—"),
                (
                    "b",
                    "Direnç antrenmanlarında kas hipertrofisinin en verimli biçimde yönetilmesi; yalnızca ağırlık ve tekrar kaydının tutulmasını değil, haftalık hacim eşiklerinin, tükenişe yakınlık düzeyinin, gecikmeli kas ağrısının, sakatlık kısıtlarının ve beslenme yeterliliğinin bir arada değerlendirilmesini gerektirmektedir. Geleneksel mobil fitness uygulamalarının çoğunluğu bu çok boyutlu fizyolojik değişkenleri ilişkilendiremeyen durağan kayıt araçlarıyla sınırlı kalmaktadır. Bu çalışmada; Expo SDK 58, React Native 0.88, React 19 ve TypeScript 6.0 teknolojileriyle geliştirilen Hypertrophy-X çapraz platform mobil antrenman uygulaması sunulmaktadır. Sistem; istemci tarafında tükenişe kalan tekrardan algılanan zorluk dönüşümü (RIR → RPE), canlı tonaj, tahmini tek tekrar maksimum (e1RM) ve 23 bölgeli kas anatomisi haritalama motorlarını içermektedir. Sunucu tabanlı kural motorundan gelen uzman bulguları; kas ağrısı, sakatlık ve ekipman havuzuna duyarlı dinamik program takibiyle arayüze aktarılmaktadır. Ayrıca yedi gömülü kural modülü, kalıcı koç hafızası ve gerçek zamanlı veri akışı (SSE) destekleyen çoklu-sağlayıcılı yapay zeka koçu ile 10 kas grubu kalibrasyonlu oyunlaştırma (RPG) motoru entegre edilmiştir. Uygulamanın çekirdek mantığı, fabrika deseniyle ayrıştırılmış 40 bağımsız birim test dosyasında toplam 85 testin tamamından hatasız geçerek doğrulanmıştır.",
                ),
            ],
            size=SMALL_HALF_PT,
            space_before=40,
            space_after=76,
            line=234,
        )
    )

    # Anahtar Kelimeler
    p.append(
        rich_para(
            [
                ("bi", "Anahtar Kelimeler—"),
                (
                    "i",
                    "mobil uygulama geliştirme; hipertrofi antrenmanı; React Native; uzman sistemler; büyük dil modelleri; oyunlaştırma.",
                ),
            ],
            size=SMALL_HALF_PT,
            space_after=112,
            line=228,
        )
    )

    # -------------------- I. GİRİŞ --------------------
    p.append(h1("I. GİRİŞ", space_before=60))

    p.append(h2("A. Direnç Antrenmanı ve Hipertrofi Takibinin Karmaşıklığı"))
    p.append(
        body_p(
            [
                (
                    "",
                    "Kas hipertrofisi; mekanik gerilim, metabolik stres ve kas hasarı gibi biyolojik uyaranların uzun dönemli ve kontrollü biçimde yönetilmesini gerektiren çok değişkenli bir adaptasyon sürecidir [1]. Antrenman bilimi literatüründe, haftalık set sayısı ile kas kütlesi artışı arasındaki doz-yanıt ilişkisi açıkça ortaya konmuş; verimli büyüme için en düşük etkili hacim (Minimum Effective Volume – MEV), en uygun uyarlanabilir hacim (Maximum Adaptive Volume – MAV) ve en yüksek toparlanabilir hacim (Maximum Recoverable Volume – MRV) bantlarının birlikte izlenmesi gerektiği vurgulanmıştır [3], [4]. Buna ek olarak, antrenman şiddetinin nesnel biçimde ölçülmesi yalnızca kaldırılan mutlak yükle değil, tükenişe kalan tekrar sayısı (Repetitions in Reserve – RIR), gecikmeli kas ağrısı (Delayed Onset Muscle Soreness – DOMS), eklem-tendon yorgunluğu ve enerji-protein dengesi gibi dinamik faktörlerin eşzamanlı analiziyle mümkün olabilmektedir.",
                )
            ]
        )
    )

    p.append(h2("B. Mevcut Mobil Uygulamaların Sınırları ve İhtiyaç Analizi"))
    p.append(
        body_p(
            [
                (
                    "",
                    "Mevcut mobil fitness uygulamalarının önemli bir bölümü, kullanıcının set ve tekrar verilerini yalnızca saklayan durağan bir “dijital defter” işlevi görmektedir. Bu tür araçlar; hangi kas grubunun yetersiz veya aşırı uyarıldığını, aktif bir sakatlık ya da yüksek kas ağrısı durumunda hangi hareketin güvenli biçimde değiştirilmesi gerektiğini ve sporcunun kayıtlı ekipman havuzuna göre haftalık programın nasıl uyarlanacağını otomatik olarak yorumlayamamaktadır. Öte yandan, genel amaçlı büyük dil modeli (Large Language Model – LLM) sohbet arayüzleri sporcunun geçmiş antrenman kayıtlarına, e1RM eğrilerine veya sakatlık geçmişine yapısal olarak bağlı olmadığından, bilimsel açıdan tutarlı ve kişiselleştirilmiş yönlendirme üretmekte yetersiz kalmaktadır. Uzun vadeli antrenman sürekliliğini destekleyecek görünür ilerleme ve oyunlaştırma katmanlarının eksikliği de kullanıcı bağlılığını düşüren bir diğer temel problemdir.",
                )
            ]
        )
    )

    p.append(h2("C. Projenin Amacı ve Kapsamı"))
    p.append(
        body_p(
            [
                (
                    "",
                    "Bu projenin temel amacı, literatürde ve ticari uygulamalarda tespit edilen bu boşlukları gidererek; Hypertrophy-X web ekosistemini modern, dayanıklı ve bilimsel derinliğe sahip bir çapraz platform mobil uygulamaya (Android ve iOS) taşımaktır. Sistem; güvenli kimlik doğrulama ve antrenman kaydından başlayarak beslenme takibi, ilerleme analitiği, egzersiz odaklı kas anatomisi görselleştirmesi, kural tabanlı uzman sistem bulguları, yedi kural modüllü çoklu-sağlayıcılı yapay zeka koçluğu ve oyunlaştırma (RPG) mekanizmalarını tek bir bütünleşik mimari altında toplamaktadır. Uygulamanın uçtan uca katmanlı yapısı ve istemci-sunucu veri akışı Şekil 1’de özetlenmiştir.",
                )
            ]
        )
    )

    # -------------------- II. SİSTEM MİMARİSİ --------------------
    p.append(h1("II. SİSTEM MİMARİSİ, VERİ YÖNETİMİ VE BİLİMSEL METRİK MOTORU"))
    p.append(
        body_p(
            [
                (
                    "",
                    "Bir antrenman uygulamasının analitik güvenilirliği, istemci katmanında işlenen verilerin doğruluğuna ve ağ koşullarına karşı dayanıklılığına doğrudan bağlıdır. Hypertrophy-X mobil istemcisi, iş mantığını kullanıcı arayüzü bileşenlerinden kesin biçimde ayıran ve toplam 243 TypeScript (",
                ),
                ("c", ".ts/.tsx"),
                (
                    ") dosyasından oluşan modüler bir yapıda geliştirilmiştir.",
                ),
            ]
        )
    )

    p.append(h2("A. Çok Katmanlı Mobil Uygulama Mimarisi ve İstemci Altyapısı"))
    p.append(
        h3_inline(
            "1) Çapraz Platform Katmanı ve Dosya Tabanlı Yönlendirme (Expo Router ve AppTabs):",
            [
                (
                    "",
                    "Uygulama; Expo SDK 58, React Native 0.88.2, React 19.3 (React Compiler ve tiplenmiş rotalar etkin) ile TypeScript 6.0.3 üzerinde inşa edilmiştir [5]. Dosya tabanlı yönlendirme mimarisi kapsamında kimlik doğrulama akışları ",
                ),
                ("c", "(auth)"),
                (" ve korumalı uygulama ekranları "),
                ("c", "(app)"),
                (
                    " rota grupları altında ayrıştırılmış; 6 ana sekmeden oluşan alt navigasyon çubuğu (",
                ),
                ("c", "AppTabs"),
                (
                    ") Android cihazlarda sanal klavye açılışında ekran yüksekliği daralmasına karşı sabit konumlandırma kontrolüyle güçlendirilmiştir. Sunucu durumu önbellekleme ve arka plan yenileme süreçleri TanStack React Query v5 tabanlı alan kancaları (",
                ),
                ("c", "src/hooks/"),
                (") üzerinden yönetilmektedir."),
            ],
        )
    )
    p.append(
        h3_inline(
            "2) İstemci Tarafı Bilimsel Antrenman ve Fizyoloji Metrikleri (Türetilmiş Hesaplamalar):",
            [
                (
                    "",
                    "Ham set ve tekrar girişlerinin anlık olarak anlamlı fizyolojik göstergelere dönüştürülmesi amacıyla ",
                ),
                ("c", "src/lib/"),
                (" dizini altında bağımsız ve saf TypeScript hesaplama motorları tasarlanmıştır:"),
            ],
        )
    )
    p.append(
        bullet(
            "Tükenişe Kalan Tekrar ve Efor Dönüşümü (RIR → RPE, rpe.ts):",
            [
                (
                    "",
                    "Helms ve arkadaşlarının direnç antrenmanları için doğruladığı RIR tabanlı algılanan zorluk ölçeği [2] esas alınarak ",
                ),
                ("i", "RPE = 10 − RIR"),
                (
                    " bağıntısı uygulanmış, değerler [0, 5] aralığında sınırlandırılmıştır. Kaydedilen ham RIR verileri korunurken, set bazlı ortalama ve en yüksek efor özetleri kullanıcıya anlık olarak sunulmaktadır.",
                ),
            ],
        )
    )
    p.append(
        bullet(
            "Canlı Hacim ve Tonaj Hesabı (volume.ts):",
            [
                (
                    "",
                    "Antrenman esnasında her setin yükü ağırlıklı hareketlerde “ağırlık × tekrar”, vücut ağırlığı hareketlerinde ise tekrar sayısı üzerinden hesaplanarak toplam egzersiz ve antrenman tonajı (",
                ),
                ("c", "workoutVolume"),
                (") ile set adedi canlı istatistik çubuğuna yansıtılmaktadır."),
            ],
        )
    )
    p.append(
        bullet(
            "Tahmini 1RM ve Kişisel Rekor Takibi (e1RM ve personal-records.ts):",
            [
                (
                    "",
                    "Hareketler bileşik (compound), izole, skapula ve rotator kas gruplarına ayrıştırılarak en iyi performans kayıtları kronolojik olarak izlenmekte ve tahmini tek tekrar maksimum (e1RM) değişim yüzdeleri üzerinden ilerleme değerlendirmesi yapılmaktadır.",
                ),
            ],
        )
    )
    p.append(
        bullet(
            "Egzersiz Odaklı Kas Anatomisi Haritalama (anatomy-map.ts):",
            [
                (
                    "",
                    "Sunucudaki birincil ve ikincil kas tanımları (Türkçe/İngilizce yedek eşleşmelerle birlikte) 23 standart SVG vücut bölgesine eşlenerek birincil ve ikincil aktivasyon yoğunlukları (",
                ),
                ("c", "intensity: 1 | 2"),
                (
                    ") ile ön/arka varsayılan görünüm yönü otomatik hesaplanmaktadır.",
                ),
            ],
        )
    )
    p.append(
        bullet(
            "Antrenman Taslağı Kalıcılığı ve Dinlenme Sayacı (workout-draft.ts ve rest-timer.tsx):",
            [
                (
                    "",
                    "Uygulama arka plana alındığında veya kapandığında veri kaybını önlemek için devam eden antrenman yerel olarak saklanmakta; setler arası dinlenme süresi dahili zamanlayıcı bileşeniyle takip edilmektedir.",
                ),
            ],
        )
    )

    p.append(h2("B. Beslenme, Vücut Ölçümleri ve İlerleme Analitiği"))
    p.append(
        body_p(
            [
                (
                    "",
                    "Hipertrofi sürecinin yalnızca antrenman uyaranıyla değerlendirilmesi eksik kalacağından, beslenme ve vücut ölçümleri istemci tarafında yapılandırılmış analitik katmanlarla birleştirilmiştir:",
                )
            ],
            space_after=36,
        )
    )
    p.append(
        bullet(
            "Makro ve Kalori Yeterliliği Takibi (nutrition.ts):",
            [
                (
                    "",
                    "Günlük kalori, protein, karbonhidrat ve yağ kayıtları fizyolojik üst sınır doğrulamalarından (",
                ),
                ("c", "MAX_MACRO_LIMITS"),
                (
                    ") geçirilerek hedef değerlerle karşılaştırılmakta; Android Hermes çalışma zamanında yerel ayar tutarsızlıklarından kaçınmak üzere özel Türkçe sayı biçimlendiricisi (",
                ),
                ("c", "formatNumberTR"),
                (") kullanılmaktadır."),
            ],
        )
    )
    p.append(
        bullet(
            "Vücut Ağırlığı ve Ölçüm Trendleri (progress-chart.ts):",
            [
                (
                    "",
                    "Zaman içindeki vücut ağırlığı, beden kitle indeksi ve hedef farkı verileri haftalık, aylık ve yıllık zaman dilimlerinde özetlenerek eksiksiz grafik veri dizilerine dönüştürülmektedir.",
                ),
            ],
        )
    )
    p.append(
        bullet(
            "Haftalık Program ve Günlük Plan Zamanlaması (dashboard-schedule.ts):",
            [
                (
                    "",
                    "Kullanıcının aktif programındaki her gün; tamamlandı (",
                ),
                ("c", "done"),
                ("), bugün ("),
                ("c", "today"),
                ("), kaçırıldı ("),
                ("c", "missed"),
                ("), dinlenme ("),
                ("c", "rest"),
                (") veya planlandı ("),
                ("c", "planned"),
                (
                    ") durumlarına sınıflandırılarak özet panelinde dinamik takvim görünümü oluşturulmaktadır.",
                ),
            ],
        )
    )
    p.append(
        bullet(
            "Görsel Grafik ve Veri Özetleme Bileşenleri:",
            [
                (
                    "",
                    "Kas grubu dağılımı (",
                ),
                ("c", "MuscleDistributionChart"),
                ("), XP ve seviye trendi ("),
                ("c", "XpLevelChart"),
                ("), beslenme zaman serisi ("),
                ("c", "NutritionChart"),
                (") ve makro oran çubuğu ("),
                ("c", "MacroBarChart"),
                (") gibi özel SVG bileşenleri doğrudan mobil ekranlarda etkileşimli olarak çizdirilmektedir."),
            ],
        )
    )

    p.append(h2("C. Kural Tabanlı Uzman Sistem Entegrasyonu ve Dinamik Program Takibi"))
    p.append(
        body_p(
            [
                (
                    "",
                    "Kural motoru sunucu tarafında (FastAPI) yürütülmekte, mobil uygulama ise uzman çıktısını yüksek okunabilirlikli bir karar destek arayüzüne dönüştürmektedir. ",
                ),
                ("c", "priority.ts"),
                (
                    " modülü, hesaplanan öncelik skorlarını üç net tona (",
                ),
                ("i", "Koruma, Kontrollü, Planlanabilir"),
                (
                    ") eşlemektedir. Çok haftalı program motoru (",
                ),
                ("c", "expert-recommendation.ts"),
                (
                    "), şablon (",
                ),
                ("c", "template"),
                (") ve canlı takip ("),
                ("c", "tracking"),
                (
                    ") modları arasında geçiş sağlayarak haftalık uyum oranını (",
                ),
                ("c", "adherencePct"),
                (
                    ") hesaplamaktadır. Sağlık bağlamında (",
                ),
                ("c", "expert-health.ts"),
                (
                    ") 0–5 arası DOMS şiddet ölçeği, altı farklı sakatlık dokusu kategorisi (tendon, eklem, kas dokusu, kemik, sinir, diğer) ve kullanıcının kayıtlı salon ekipman havuzu yönetilmekte; kısıtlı hareketler için güvenli alternatif egzersiz seçimi desteklenmektedir.",
                ),
            ]
        )
    )

    p.append(h2("D. Kimlik Doğrulama, Oturum Yönetimi ve Ağ Dayanıklılığı"))
    p.append(
        h3_inline(
            "1) İki Adımlı Güvenli Kayıt ve Şifre Sıfırlama Akışları (create-registration-flow.ts, create-reset-flow.ts):",
            [
                (
                    "",
                    "Kayıt süreci işlem bileti ve 6 haneli e-posta doğrulama koduyla iki adımlı olarak kurgulanmış; şifre sıfırlama ise üç adımlı doğrulama akışıyla güvence altına alınmıştır. Oturum anahtarları (JWT) ve özel yapay zeka API anahtarları ",
                ),
                ("c", "expo-secure-store"),
                (" aracılığıyla cihazın donanım destekli güvenli alanında saklanmaktadır."),
            ],
        )
    )
    p.append(
        h3_inline(
            "2) Dört Durumlu Oturum Makinesi ve Tek-Uçuşlu Token Yenileme (create-session-service.ts, createApiClient):",
            [
                (
                    "",
                    "Oturum yönetimi klasik “giriş yapıldı/yapılmadı” ikili yapısı yerine ",
                ),
                ("c", "loading"),
                (", "),
                ("c", "signedOut"),
                (", "),
                ("c", "signedIn"),
                (" ve "),
                ("c", "unreachable"),
                (
                    " olmak üzere dört durumlu bir makine olarak tasarlanmıştır. Ağ kesintisi, zaman aşımı veya 429/5xx sunucu hatalarında oturum token’ı silinmeden ",
                ),
                ("c", "unreachable"),
                (
                    " durumuna geçilmekte ve kullanıcıya kesintisiz yeniden deneme imkânı tanınmaktadır. Eşzamanlı isteklerde birden fazla 401 hatasının yenileme fırtınasına yol açmasını önlemek için ",
                ),
                ("c", "createApiClient"),
                (" içinde tek-uçuşlu (single-flight) ",
                ),
                ("c", "inFlightRefresh"),
                (" kilidi uygulanmıştır."),
            ],
        )
    )

    p.append(
        body_p(
            [
                (
                    "",
                    "Bu altyapı üzerinde yükselen nihai Hypertrophy-X mobil uygulaması 6 temel sekme modülüne ayrılmaktadır:",
                )
            ],
            space_before=36,
            space_after=28,
            first_line=0,
        )
    )
    p.append(bullet("Özet Paneli (Dashboard):", [("", "Günlük antrenman planı, etkileşimli kas anatomisi haritası ve haftalık uyum özeti.")], space_after=24))
    p.append(bullet("Antrenman Modülü:", [("", "Canlı set/RIR/tonaj kaydı, taslak koruma, geçmiş düzenleme ve dinlenme sayacı.")], space_after=24))
    p.append(bullet("Beslenme Modülü:", [("", "Günlük kalori/makro girişi, hedef çubukları ve dönemsel zaman serisi grafikleri.")], space_after=24))
    p.append(bullet("İlerleme ve Analitik Modülü:", [("", "Kişisel rekor (PR) grupları, e1RM eğrileri, kas dağılımı ve RPG seviye durumu.")], space_after=24))
    p.append(bullet("Uzman Sistem ve AI Koç Modülü:", [("", "Öncelikli kural bulguları, DOMS/sakatlık yönetimi, dinamik program ve AI koç sohbeti.")], space_after=24))
    p.append(bullet("Profil ve Tercihler Modülü:", [("", "Salon/ekipman havuzu, antrenman hedefleri, güvenlik ayarları ve destek akışları.")], space_after=36))

    # -------------------- III. YAPAY ZEKA KOÇU, RPG VE KALİTE --------------------
    p.append(h1("III. YAPAY ZEKA KOÇU, OYUNLAŞTIRMA VE YAZILIM KALİTESİ MİMARİSİ"))
    p.append(
        body_p(
            [
                (
                    "",
                    "Uygulamanın özgün katma değeri, yapısal antrenman kayıtlarını doğrudan kişiselleştirilmiş bilimsel yorumlara dönüştüren yapay zeka koç hattı, uzun vadeli motivasyonu koruyan oyunlaştırma motoru ve çok katmanlı yazılım kalite mimarisidir.",
                )
            ],
            space_after=32,
        )
    )
    p.append(
        bullet(
            "Bağlam Farkındalıklı Bilimsel Prompt Derleme (ai-context-builder.ts):",
            [
                (
                    "",
                    "Kullanıcı bir soru yönelttiğinde sistem; seçilen zaman aralığındaki (3 aylık, yıllık veya tüm zamanlar) verileri istemci tarafında özetleyerek yapısal bir bağlam nesnesi üretmektedir. Bu bağlam; kas grubu bazlı haftalık set sayılarını ve MEV Altı / MAV Optimal / MRV Yakını bantlarını [3], [4], hareket bazlı ilk/son/en iyi e1RM değerlerini ve değişim yüzdelerini, beslenme protein-kalori ortalamalarını, vücut ölçümlerini, aktif programı ve kayıtlı egzersiz kataloğunu kapsamaktadır.",
                ),
            ],
        )
    )

    p.append(h2("A. Çoklu-Sağlayıcılı LLM İstemcisi ve Gerçek Zamanlı SSE Akışı (ai-client.ts, ai-stream-parser.ts)"))
    p.append(
        body_p(
            [
                (
                    "",
                    "Yapay zeka koçu iki farklı çalışma modunu desteklemektedir: günlük kota takibi sunucuda yürütülen varsayılan Gemini proxy modu (",
                ),
                ("c", "app_default"),
                (
                    ") ve kullanıcının kendi API anahtarını cihaz içi ",
                ),
                ("c", "SecureStore"),
                (
                    " alanında izole ederek Google Gemini, OpenAI veya Anthropic modellerine doğrudan bağlandığı BYOK (",
                ),
                ("c", "custom_byok"),
                (
                    ") modu. Sağlayıcı yanıtları Server-Sent Events (SSE) protokolü üzerinden ",
                ),
                ("c", "createSseEventDecoder"),
                (
                    " ile parça parça çözümlenerek kullanıcıya düşük gecikmeli, akışlı bir sohbet deneyimi sunulmaktadır.",
                ),
            ]
        )
    )

    p.append(h2("B. Gömülü Sistem Kural Modülleri (AI Skills) ve Kalıcı Koç Hafızası (ai-skills.ts, ai-memory.ts)"))
    p.append(
        bullet(
            "Yedi Katmanlı Kural Modülleri:",
            [
                (
                    "",
                    "Model davranışını bilimsel sınırlar içinde tutmak amacıyla ",
                ),
                ("c", "BUILTIN_AI_SKILLS"),
                (
                    " altında yedi modüler sistem talimatı tanımlanmıştır: kapatılamayan ",
                ),
                ("i", "Hipertrofi Kapsam Kilidi"),
                (" ("),
                ("c", "scope-guardrail"),
                (
                    "), ",
                ),
                ("i", "MEV/MAV/MRV Hacim Analizi"),
                (", "),
                ("i", "Progressive Overload ve Plato Çözücü"),
                (", "),
                ("i", "Sakatlık/DOMS ve Ekipman Filtresi"),
                (", "),
                ("i", "Hipertrofi Beslenme ve Toparlanma"),
                (", "),
                ("i", "Program Tasarımı"),
                (" ve "),
                ("i", "Koç Yanıt Formatı"),
                ("."),
            ],
        )
    )
    p.append(
        bullet(
            "Otomatik Hafıza Çıkarımı ve Form Sıfırlama (hx-memory ve form_reset):",
            [
                (
                    "",
                    "Sohbet yanıtlarının sonuna gömülen gizli ",
                ),
                ("c", "hx-memory"),
                (
                    " veri blokları istemcide otomatik ayrıştırılarak altı bellek kategorisinde (",
                ),
                ("c", "form_reset"),
                (", "),
                ("c", "technique_note"),
                (", "),
                ("c", "preference"),
                (", "),
                ("c", "recovery_pattern"),
                (", "),
                ("c", "injury_context"),
                (", "),
                ("c", "equipment_note"),
                (
                    ") ekleme/güncelleme veya arşivleme işlemlerine dönüştürülmektedir. Özellikle teknik sıfırlama yapıldığında önceki e1RM rekorlarının sonraki ilerleme değerlendirmelerini bozması engellenmektedir.",
                ),
            ],
        )
    )

    p.append(h2("C. Oyunlaştırma (RPG) Motoru ve Split Serisi Mimarisi (rpg.ts)"))
    p.append(
        body_p(
            [
                (
                    "",
                    "Uzun dönemli antrenman bağlılığını artırmak amacıyla 10 temel kas grubunun (Göğüs, Üst Sırt, Omuz, Alt Sırt, Biceps, Triceps, Quadriceps, Hamstring, Glute, Calf) kalibrasyonuna dayalı bir oyunlaştırma katmanı geliştirilmiştir. Bileşik hareketler ve progressive overload artışları ek deneyim puanı (XP) çarpanlarıyla ödüllendirilmekte; sporcular 0’dan 75.000 XP’ye uzanan 7 seviye eşiği boyunca ",
                ),
                ("i", "Çaylak"),
                ("’tan "),
                ("i", "Olimposlu"),
                (
                    "’ya unvan kazanmaktadır. Ayrıca kırmızı kart toleranslı haftalık split serisi, tekil aksaklıklarda motivasyon kaybını azaltan dengeli bir süreklilik mekanizması sunmaktadır.",
                ),
            ]
        )
    )

    p.append(h2("D. Hata Önleme, Güvenlik ve Test Edilebilirlik Stratejileri"))
    p.append(
        body_p(
            [
                (
                    "",
                    "Mobil istemcide veri tutarsızlıklarını, çalışma zamanı çökmelerini ve güvenlik açıklarını en aza indirmek için beş katmanlı bir savunma yaklaşımı uygulanmıştır. Mimari dosya ve test dağılımı Şekil 2’de sunulmaktadır.",
                )
            ],
            space_after=36,
        )
    )
    p.append(
        numbered_item(
            "1.",
            "Fabrika Deseni ve Bağımlılık Enjeksiyonlu Birim Testleri:",
            [
                (
                    "",
                    "API istemcileri, oturum servisi ve iş akışları ",
                ),
                ("c", "createXxx(bağımlılıklar)"),
                (
                    " fabrikalarıyla dış ortamdan izole edilmiştir. Bu sayede React Native veya emülatör gerektirmeden doğrudan Node.js üzerinde çalışan 40 birim test dosyası (",
                ),
                ("c", "ts-playground/*.test.ts"),
                (
                    ") yaklaşık 413 ms içinde yürütülmüş ve 85 testin tamamı (%100) başarıyla geçmiştir.",
                ),
            ],
        )
    )
    p.append(
        numbered_item(
            "2.",
            "Sıkı Tip Güvenliği ve Çalışma Zamanı Veri Daraltma:",
            [
                (
                    "",
                    "TypeScript strict kontrolü (",
                ),
                ("c", "tsc --noEmit"),
                (
                    ") altında dışarıdan gelen ",
                ),
                ("c", "unknown"),
                (
                    " veriler zorlayıcı tip dönüşümü yerine çalışma zamanı kontrolleriyle daraltılmakta; ",
                ),
                ("c", "0"),
                (", "),
                ("c", '""'),
                (" ve "),
                ("c", "false"),
                (
                    " gibi geçerli değerlerin yanlışlıkla elenmesini önleyen açık tanımlılık denetimleri uygulanmaktadır.",
                ),
            ],
        )
    )
    p.append(
        numbered_item(
            "3.",
            "Kapsam Kilidi ve Güvenli Anahtar İzolasyonu:",
            [
                (
                    "",
                    "AI koçu kapatılamaz kapsam kilidiyle konu dışı istekleri ve tıbbi teşhis iddialarını reddetmektedir. Yönetici (",
                ),
                ("c", "is_admin"),
                (
                    ") hesaplarının mobil arayüzde oturum açması engellenmiş; JWT ve BYOK API anahtarları yalnızca şifreli yerel depoda tutulmuştur.",
                ),
            ],
        )
    )
    p.append(
        numbered_item(
            "4.",
            "Hata Normalizasyonu ve Hız Sınırı Dayanıklılığı:",
            [
                (
                    "",
                    "Sunucudan dönen 401 yetkisiz erişim, 422 doğrulama listesi ve 429 hız sınırı (",
                ),
                ("c", "Retry-After"),
                (
                    ") yanıtları merkezi hata katmanında ayrıştırılarak kullanıcıya anlaşılır Türkçe geri bildirimlere dönüştürülmektedir.",
                ),
            ],
        )
    )
    p.append(
        numbered_item(
            "5.",
            "Yerelleştirme, Türkçe Metin ve Zaman Dilimi Tutarlılığı:",
            [
                (
                    "",
                    "Türkçe karakter duyarlı arama ve sıralama işlemleri (",
                ),
                ("c", "tr-text.ts"),
                (
                    ") ile yerel saat dilimine göre tarih dönüştüren yardımcılar sayesinde UTC kaynaklı gün kaymaları ve karakter eşleşme hataları engellenmiştir.",
                ),
            ],
        )
    )

    # -------------------- IV. SONUÇ VE GELECEK ÇALIŞMALAR --------------------
    p.append(h1("IV. SONUÇ VE GELECEK ÇALIŞMALAR"))

    p.append(h2("A. Sonuç Değerlendirmesi"))
    p.append(
        body_p(
            [
                (
                    "",
                    "Bu çalışmada geliştirilen Hypertrophy-X mobil uygulaması; direnç antrenmanı takibini durağan bir kayıt aracı olmaktan çıkararak bilimsel metrik hesaplamaları, egzersiz odaklı kas anatomisi haritalaması, kural tabanlı uzman sistem karar desteği, bağlam farkındalıklı çoklu-sağlayıcılı yapay zeka koçluğu ve oyunlaştırmayı tek bir çapraz platform mimaride birleştirmiştir. Toplam 243 kaynak dosyadan oluşan modüler kod tabanı, dört durumlu dayanıklı oturum yönetimi, güvenli anahtar izolasyonu ve tamamı başarıyla geçen 40 birim test dosyası (85/85 test) sayesinde gerçek dünya kullanımına hazır, sürdürülebilir ve ölçeklenebilir bir yazılım altyapısı ortaya konmuştur. Uygulamanın temel ekranlarına ilişkin görsel yerleşim alanı Şekil 3’te gösterilmiştir.",
                )
            ]
        )
    )

    p.append(h2("B. Gelecek Çalışmalar"))
    p.append(
        body_p(
            [
                (
                    "",
                    "Mevcut mimari esneklik ve proje yol haritası doğrultusunda aşağıdaki üç geliştirme alanı öncelikli gelecek çalışma olarak planlanmıştır:",
                )
            ],
            space_after=34,
        )
    )
    p.append(
        numbered_item(
            "1.",
            "Çevrimdışı Öncelikli (Offline-First) Veri Tabanı ve Senkronizasyon Kuyruğu:",
            [
                (
                    "",
                    "Altyapı iskeletleri hazırlanmış olan yerel SQLite şeması (",
                ),
                ("c", "src/db/schema.ts"),
                (") ve idempotent işlem kuyruğu ("),
                ("c", "src/sync/queue.ts"),
                (
                    ") tamamlanarak internet bağlantısı zayıf spor salonlarında kesintisiz veri kaydı ve otomatik sunucu eşitlemesi sağlanacaktır.",
                ),
            ],
        )
    )
    p.append(
        numbered_item(
            "2.",
            "RPG ve Analitik Motorun Sunucu Tarafında Merkezileştirilmesi:",
            [
                (
                    "",
                    "Halen istemci tarafında web sürümüyle eşdeğer kurallarla çalışan XP, seviye ve seri hesaplamaları; yerel saat dilimi (",
                ),
                ("c", "tz"),
                (
                    ") parametresi desteğiyle backend üzerinde tekil bir ",
                ),
                ("c", "/api/rpg"),
                (
                    " servisine taşınarak çoklu platform veri tutarlılığı ve liderlik tablosu doğrulaması güçlendirilecektir.",
                ),
            ],
        )
    )
    p.append(
        numbered_item(
            "3.",
            "Mağaza Yayını, Akıllı Bildirimler ve Giyilebilir Cihaz Entegrasyonu:",
            [
                (
                    "",
                    "EAS Build/Submit boru hattı üzerinden Google Play ve App Store dağıtımı, refresh token sertleştirmesi, akıllı antrenman hatırlatıcıları ve Apple HealthKit / Google Health Connect üzerinden uyku ile kalp atış hızı değişkenliği (HRV) verilerinin toparlanma analizine dahil edilmesi hedeflenmektedir.",
                ),
            ],
        )
    )

    # -------------------- KAYNAKLAR --------------------
    p.append(h1("KAYNAKLAR", space_before=130, space_after=64))
    p.append(
        ref_item(
            1,
            [
                ("", 'B. J. Schoenfeld, "The mechanisms of muscle hypertrophy and their application to resistance training," '),
                ("i", "Journal of Strength and Conditioning Research"),
                ("", ", vol. 24, no. 10, pp. 2857–2872, 2010."),
            ],
        )
    )
    p.append(
        ref_item(
            2,
            [
                ("", 'E. R. Helms, J. Cronin, A. Storey, and M. C. Zourdos, "Application of the repetitions in reserve-based rating of perceived exertion scale for resistance training," '),
                ("i", "Strength and Conditioning Journal"),
                ("", ", vol. 38, no. 4, pp. 42–49, 2016."),
            ],
        )
    )
    p.append(
        ref_item(
            3,
            [
                ("", 'B. J. Schoenfeld, D. Ogborn, and J. W. Krieger, "Dose-response relationship between weekly resistance training volume and increases in muscle mass: A systematic review and meta-analysis," '),
                ("i", "Journal of Sports Sciences"),
                ("", ", vol. 35, no. 11, pp. 1073–1082, 2017."),
            ],
        )
    )
    p.append(
        ref_item(
            4,
            [
                ("", "M. Israetel, J. Hoffmann, and C. W. Smith, "),
                ("i", "Scientific Principles of Hypertrophy Training"),
                ("", ". Renaissance Periodization, 2021."),
            ],
        )
    )
    p.append(
        ref_item(
            5,
            [
                ("", 'Expo, "Expo SDK Documentation and Expo Router Introduction," 2026. [Çevrimiçi]. Erişim: https://docs.expo.dev/'),
            ],
        )
    )

    # ==================== PAGE 4 RIGHT COLUMN: FIGURES (MATCHES INSTRUCTOR TEMPLATE) ====================
    p.append(
        figure_block(
            "rId10",
            ASSETS_DIR / "fig1_architecture.png",
            101,
            8.45,
            "Şekil 1.",
            "Hypertrophy-X katmanlı mobil sistem, güvenli ağ katmanı, FastAPI uzman sistem ve çoklu-sağlayıcılı yapay zeka koç mimarisi.",
            space_before=0,
            space_after=150,
            col_break_before=True,
        )
    )
    p.append(
        figure_block(
            "rId11",
            ASSETS_DIR / "fig2_codebase_tests.png",
            102,
            8.45,
            "Şekil 2.",
            "Hypertrophy-X mobil kaynak kodunun mimari katmanlara göre dağılımı (243 dosya) ve alanlara göre birim test paketleri (40 dosya, 85/85 başarılı).",
            space_before=20,
            space_after=150,
        )
    )
    p.append(
        figure_block(
            "rId12",
            ASSETS_DIR / "fig3_screenshots_placeholder.png",
            103,
            8.45,
            "Şekil 3.",
            "Uygulamanın temel arayüz ekranları için ayrılan görsel alan: (a) Özet ve kas anatomisi, (b) antrenman ve RIR/hacim kaydı, (c) bilimsel AI koç sohbet ekranı.",
            space_before=20,
            space_after=40,
        )
    )

    # Final Section 2 properties (2 equal columns with continuous flow)
    sec2_pr = (
        '<w:sectPr>'
        '<w:type w:val="continuous"/>'
        f'<w:pgSz w:w="{PAGE_W}" w:h="{PAGE_H}"/>'
        f'<w:pgMar w:top="{MARGIN_TOP}" w:right="{MARGIN_RIGHT}" w:bottom="{MARGIN_BOTTOM}" w:left="{MARGIN_LEFT}" w:header="450" w:footer="450" w:gutter="0"/>'
        f'<w:cols w:num="2" w:space="{COL_SPACE}" w:equalWidth="1"/>'
        '</w:sectPr>'
    )

    return (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<w:document '
        'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" '
        'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" '
        'xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing">'
        '<w:body>'
        + "".join(p)
        + sec2_pr
        + '</w:body></w:document>'
    )


def build_styles_xml() -> str:
    return (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
        '<w:docDefaults>'
        '<w:rPrDefault><w:rPr>'
        f'<w:rFonts w:ascii="{FONT}" w:hAnsi="{FONT}" w:cs="{FONT}" w:eastAsia="{FONT}"/>'
        f'<w:sz w:val="{BODY_HALF_PT}"/><w:szCs w:val="{BODY_HALF_PT}"/>'
        '<w:lang w:val="tr-TR"/>'
        '</w:rPr></w:rPrDefault>'
        '<w:pPrDefault><w:pPr>'
        '<w:spacing w:after="48" w:line="244" w:lineRule="auto"/>'
        '</w:pPr></w:pPrDefault>'
        '</w:docDefaults>'
        '<w:style w:type="paragraph" w:default="1" w:styleId="Normal">'
        '<w:name w:val="Normal"/>'
        '<w:qFormat/>'
        '</w:style>'
        '</w:styles>'
    )


def build_settings_xml() -> str:
    return (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
        '<w:autoHyphenation w:val="0"/>'
        '<w:defaultTabStop w:val="708"/>'
        '<w:compat>'
        '<w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/>'
        '</w:compat>'
        '</w:settings>'
    )


def build_font_table_xml() -> str:
    return (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<w:fonts xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
        '<w:font w:name="Times New Roman">'
        '<w:family w:val="roman"/><w:pitch w:val="variable"/>'
        '</w:font>'
        '<w:font w:name="Courier New">'
        '<w:family w:val="modern"/><w:pitch w:val="fixed"/>'
        '</w:font>'
        '</w:fonts>'
    )


def build_content_types_xml() -> str:
    return (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
        '<Default Extension="xml" ContentType="application/xml"/>'
        '<Default Extension="png" ContentType="image/png"/>'
        '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>'
        '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>'
        '<Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/>'
        '<Override PartName="/word/fontTable.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.fontTable+xml"/>'
        '</Types>'
    )


def build_root_rels_xml() -> str:
    return (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>'
        '</Relationships>'
    )


def build_document_rels_xml() -> str:
    return (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>'
        '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/>'
        '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/fontTable" Target="fontTable.xml"/>'
        '<Relationship Id="rId10" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/fig1_architecture.png"/>'
        '<Relationship Id="rId11" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/fig2_codebase_tests.png"/>'
        '<Relationship Id="rId12" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/fig3_screenshots_placeholder.png"/>'
        '</Relationships>'
    )


def main() -> None:
    required_imgs = [
        ASSETS_DIR / "fig1_architecture.png",
        ASSETS_DIR / "fig2_codebase_tests.png",
        ASSETS_DIR / "fig3_screenshots_placeholder.png",
    ]
    for img in required_imgs:
        if not img.exists():
            raise FileNotFoundError(f"Missing figure asset: {img}. Run build_figures.py first.")

    REPORT_DIR.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(OUT_DOCX, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("[Content_Types].xml", build_content_types_xml())
        zf.writestr("_rels/.rels", build_root_rels_xml())
        zf.writestr("word/document.xml", build_document_xml())
        zf.writestr("word/styles.xml", build_styles_xml())
        zf.writestr("word/settings.xml", build_settings_xml())
        zf.writestr("word/fontTable.xml", build_font_table_xml())
        zf.writestr("word/_rels/document.xml.rels", build_document_rels_xml())
        for img in required_imgs:
            zf.write(img, arcname=f"word/media/{img.name}")

    print(f"Generated {OUT_DOCX} ({OUT_DOCX.stat().st_size / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
