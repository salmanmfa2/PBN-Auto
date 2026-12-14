"""Native PPTX builder for the Analisis Kinerja executive 16:9 report."""

from io import BytesIO
from pathlib import Path
import re
from typing import Any

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Inches, Pt

TEMPLATE_PATH = (
    Path(__file__).resolve().parents[3]
    / "templates"
    / "report-kinerja"
    / "report-kinerja.pptx"
)

NAVY = RGBColor(0x00, 0x20, 0x60)
BRAND_BLUE = RGBColor(0x00, 0x70, 0xC0)
INK_DARK = RGBColor(0x0F, 0x17, 0x2A)
INK_MUTED = RGBColor(0x47, 0x55, 0x69)
BORDER_LIGHT = RGBColor(0xCB, 0xD5, 0xE1)
CARD_BG = RGBColor(0xF8, 0xFA, 0xFC)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
EMERALD = RGBColor(0x05, 0x96, 0x69)
EMERALD_SOFT = RGBColor(0xEC, 0xFD, 0xF5)
SKY = RGBColor(0x02, 0x84, 0xC7)
SKY_SOFT = RGBColor(0xF0, 0xF9, 0xFF)
AMBER = RGBColor(0xD9, 0x77, 0x06)
AMBER_SOFT = RGBColor(0xFF, 0xFB, 0xEB)
ROSE = RGBColor(0xDC, 0x26, 0x26)
ROSE_SOFT = RGBColor(0xFE, 0xF2, 0xF2)
BAR_TRACK = RGBColor(0xE2, 0xE8, 0xF0)

_STOP_WORDS = frozenset(
    {"dan", "di", "ke", "dari", "pada", "untuk", "yang", "serta", "atau", "dengan"}
)


def _format_id_number(value: float | int | None, decimals: int = 2) -> str:
    if value is None:
        return "—"
    if isinstance(value, int):
        formatted = f"{value:,}"
    else:
        formatted = f"{value:,.{decimals}f}".rstrip("0").rstrip(".")
        if formatted in {"-0", "-0."}:
            formatted = "0"
    return formatted.replace(",", "X").replace(".", ",").replace("X", ".")


def _format_signed_delta(value: float | int | None, suffix: str = "") -> str:
    if value is None:
        return ""
    if value == 0:
        return f"0{suffix} vs Q-1"
    sign = "+" if value > 0 else "−"
    return f"{sign}{_format_id_number(abs(value))}{suffix} vs Q-1"


def _short_unit_label(label: str) -> str:
    trimmed = label.strip()
    if not trimmed:
        return "Unidentified"
    if trimmed.casefold() == "unidentified":
        return "Unidentified"
    if re.match(r"^sekretariat direktorat jenderal\b", trimmed, re.IGNORECASE):
        return "Setditjen"
    if re.match(r"^tenaga pengkaji bidang perbendaharaan\b", trimmed, re.IGNORECASE):
        return "Tenji"

    kanwil = re.match(
        r"^(?:kantor wilayah direktorat jenderal perbendaharaan|kanwil djpb)\s+(?:provinsi|prov\.?)\s+(.+)$",
        trimmed,
        re.IGNORECASE,
    )
    if kanwil:
        return kanwil.group(1).strip()

    direktorat = re.match(r"^direktorat\s+(.+)$", trimmed, re.IGNORECASE)
    if direktorat:
        words = direktorat.group(1).strip().split()
        initials: list[str] = []
        romans: list[str] = []
        for word in words:
            clean = re.sub(r"[^A-Za-z0-9]", "", word)
            if not clean:
                continue
            if re.fullmatch(r"(?:i|ii|iii|iv|v|vi|vii|viii|ix|x)", clean, re.IGNORECASE):
                romans.append(clean.upper())
                continue
            if clean.lower() in _STOP_WORDS:
                continue
            initials.append(clean[0].upper())
        abbr = "".join(initials) + (f" {' '.join(romans)}" if romans else "")
        return f"Dit. {abbr}" if abbr else trimmed
    return trimmed


def _replace_shape_text(shape: Any, text: str, font_size_pt: float | None = None) -> None:
    if not shape.has_text_frame:
        return
    tf = shape.text_frame
    if tf.paragraphs and tf.paragraphs[0].runs:
        first_run = tf.paragraphs[0].runs[0]
        first_run.text = text
        if font_size_pt is not None:
            first_run.font.size = Pt(font_size_pt)
        for run in tf.paragraphs[0].runs[1:]:
            run.text = ""
        for paragraph in tf.paragraphs[1:]:
            for run in paragraph.runs:
                run.text = ""
    else:
        tf.text = text
        if font_size_pt is not None and tf.paragraphs[0].runs:
            tf.paragraphs[0].runs[0].font.size = Pt(font_size_pt)


def _add_textbox(
    slide: Any,
    left: float,
    top: float,
    width: float,
    height: float,
    text: str,
    *,
    font_size: float = 10.0,
    bold: bool = False,
    italic: bool = False,
    color: RGBColor = INK_DARK,
    align: PP_ALIGN = PP_ALIGN.LEFT,
    anchor: MSO_ANCHOR = MSO_ANCHOR.TOP,
) -> Any:
    box = slide.shapes.add_textbox(Inches(left), Inches(top), Inches(width), Inches(height))
    tf = box.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = anchor
    tf.margin_left = Inches(0.03)
    tf.margin_right = Inches(0.03)
    tf.margin_top = Inches(0.02)
    tf.margin_bottom = Inches(0.02)
    p = tf.paragraphs[0]
    p.alignment = align
    run = p.add_run()
    run.text = text
    run.font.size = Pt(font_size)
    run.font.bold = bold
    run.font.italic = italic
    run.font.color.rgb = color
    return box


def _add_card(
    slide: Any,
    left: float,
    top: float,
    width: float,
    height: float,
    *,
    fill: RGBColor = CARD_BG,
    border: RGBColor = BORDER_LIGHT,
    radius: float = 0.04,
) -> Any:
    shape = slide.shapes.add_shape(
        MSO_SHAPE.ROUNDED_RECTANGLE,
        Inches(left),
        Inches(top),
        Inches(width),
        Inches(height),
    )
    if shape.adjustments:
        shape.adjustments[0] = radius
    shape.fill.solid()
    shape.fill.fore_color.rgb = fill
    shape.line.color.rgb = border
    shape.line.width = Pt(1.0)
    return shape


def _add_rect(
    slide: Any,
    left: float,
    top: float,
    width: float,
    height: float,
    fill: RGBColor,
) -> Any:
    shape = slide.shapes.add_shape(
        MSO_SHAPE.RECTANGLE,
        Inches(left),
        Inches(top),
        Inches(max(width, 0.01)),
        Inches(max(height, 0.01)),
    )
    shape.fill.solid()
    shape.fill.fore_color.rgb = fill
    shape.line.fill.background()
    return shape


def _prepare_extra_slide(prs: Presentation, title_text: str, footer_text: str) -> Any:
    layout = prs.slides[0].slide_layout
    slide = prs.slides.add_slide(layout)

    # Remove unused body placeholders so no "Click to add text" boxes appear
    for shape in list(slide.shapes):
        if shape.is_placeholder and shape.placeholder_format.idx in (1, 2):
            sp = shape._element
            sp.getparent().remove(sp)

    title_shape = next((s for s in slide.shapes if s.is_placeholder and s.placeholder_format.idx == 0), None)
    if title_shape is not None:
        tf = title_shape.text_frame
        tf.clear()
        p = tf.paragraphs[0]
        p.alignment = PP_ALIGN.CENTER
        run = p.add_run()
        run.text = title_text
        run.font.size = Pt(32)
        run.font.bold = True
        run.font.italic = True
        run.font.color.rgb = BRAND_BLUE
    else:
        _add_textbox(
            slide,
            1.29,
            0.25,
            10.93,
            0.52,
            title_text,
            font_size=32,
            bold=True,
            italic=True,
            color=BRAND_BLUE,
            align=PP_ALIGN.CENTER,
        )

    _add_textbox(
        slide,
        0.23,
        7.11,
        8.00,
        0.28,
        footer_text,
        font_size=10.5,
        color=INK_MUTED,
    )
    return slide


def _populate_slide_1(slide: Any, summary: dict[str, Any], title_text: str, footer_text: str) -> None:
    for shape in slide.shapes:
        if shape.name == "Title 6":
            _replace_shape_text(shape, title_text)
        elif shape.name == "Rectangle: Rounded Corners 7":
            unit_label = summary["unit_label"]
            _replace_shape_text(shape, unit_label, 10.5 if len(unit_label) > 28 else 12.0)
        elif shape.name == "Rectangle: Rounded Corners 160":
            eselon_label = summary["eselon_label"]
            _replace_shape_text(shape, eselon_label, 10.5 if len(eselon_label) > 28 else 12.0)
        elif shape.name == "TextBox 14":
            shape.width = Inches(8.0)
            _replace_shape_text(shape, footer_text)

    # Zone 1A: 5 KPI Cards
    kpi = summary["kpi"]
    cmp = kpi.get("comparison") or {}
    cards = [
        ("Jumlah Pegawai", _format_id_number(kpi["employee_count"]), cmp.get("employee_count"), False),
        ("Rata-rata NPK", _format_id_number(kpi["average_npk"]), cmp.get("average_npk"), True),
        ("Rata-rata NKP Awal", _format_id_number(kpi["average_nkp_awal"]), cmp.get("average_nkp_awal"), True),
        (
            "Rata-rata NKP Akhir Sebelum Koreksi",
            _format_id_number(kpi["average_nkp_perhitungan"]),
            cmp.get("average_nkp_perhitungan"),
            True,
        ),
        ("Rata-rata NKP Akhir", _format_id_number(kpi["average_nkp_akhir"]), cmp.get("average_nkp_akhir"), True),
    ]
    card_w = 2.44
    gap = 0.1575
    start_x = 0.25
    top_y = 1.48
    card_h = 0.98
    for idx, (label, val_text, metric_cmp, is_decimal) in enumerate(cards):
        x = start_x + idx * (card_w + gap)
        is_primary = idx in (0, 4)
        _add_card(
            slide,
            x,
            top_y,
            card_w,
            card_h,
            fill=SKY_SOFT if is_primary else CARD_BG,
            border=BRAND_BLUE if is_primary else BORDER_LIGHT,
            radius=0.08,
        )
        _add_textbox(
            slide,
            x + 0.10,
            top_y + 0.06,
            card_w - 0.20,
            0.30,
            label.upper(),
            font_size=7.5,
            bold=True,
            color=NAVY if is_primary else INK_MUTED,
        )
        _add_textbox(
            slide,
            x + 0.10,
            top_y + 0.34,
            card_w - 0.20,
            0.34,
            val_text,
            font_size=18,
            bold=True,
            color=INK_DARK,
        )
        delta_val = metric_cmp.get("delta") if metric_cmp else None
        pct_chg = metric_cmp.get("percentage_change") if metric_cmp else None
        if not is_decimal and pct_chg is not None:
            delta_str = _format_signed_delta(pct_chg, "%")
        else:
            delta_str = _format_signed_delta(delta_val)
        delta_color = (
            EMERALD
            if (delta_val or 0) > 0
            else ROSE
            if (delta_val or 0) < 0
            else INK_MUTED
        )
        if delta_str:
            _add_textbox(
                slide,
                x + 0.10,
                top_y + 0.68,
                card_w - 0.20,
                0.24,
                delta_str,
                font_size=8.5,
                bold=True,
                color=delta_color,
            )

    # Zone 1B (Left ~58%): Status NKP Comparison Table
    left_x = 0.25
    zone_y = 2.60
    left_w = 7.45
    left_h = 4.30
    _add_card(slide, left_x, zone_y, left_w, left_h, fill=WHITE, border=BORDER_LIGHT, radius=0.03)
    _add_textbox(
        slide,
        left_x + 0.16,
        zone_y + 0.10,
        left_w - 0.32,
        0.28,
        "PERBANDINGAN STATUS NKP AKHIR",
        font_size=11,
        bold=True,
        color=NAVY,
    )
    _add_textbox(
        slide,
        left_x + 0.16,
        zone_y + 0.35,
        left_w - 0.32,
        0.22,
        "Triwulan lalu (Q-1) vs NKP Akhir Sebelum Koreksi vs NKP Akhir saat ini",
        font_size=8.5,
        color=INK_MUTED,
    )

    status_rows = summary["status_rows"]
    table_shape = slide.shapes.add_table(
        len(status_rows) + 1,
        5,
        Inches(left_x + 0.16),
        Inches(zone_y + 0.64),
        Inches(left_w - 0.32),
        Inches(min(3.45, 0.36 * (len(status_rows) + 1))),
    )
    table = table_shape.table
    col_widths = [2.33, 1.15, 1.35, 1.15, 1.15]
    for idx, w in enumerate(col_widths):
        table.columns[idx].width = Inches(w)

    prev_label = summary.get("previous_period") or "Q-1"
    headers = ["Status", f"{prev_label} (%)", "Sblm Koreksi", "NKP Akhir", "Δ vs Q-1"]
    for c_idx, header in enumerate(headers):
        cell = table.cell(0, c_idx)
        cell.fill.solid()
        cell.fill.fore_color.rgb = NAVY
        cell.vertical_anchor = MSO_ANCHOR.MIDDLE
        p = cell.text_frame.paragraphs[0]
        p.alignment = PP_ALIGN.LEFT if c_idx == 0 else PP_ALIGN.RIGHT
        run = p.add_run()
        run.text = header
        run.font.size = Pt(9)
        run.font.bold = True
        run.font.color.rgb = WHITE

    for r_idx, row in enumerate(status_rows, start=1):
        prev_pct = (
            f"{_format_id_number(row['previous_percentage'])}%"
            if row["previous_percentage"] is not None
            else "—"
        )
        before_pct = f"{_format_id_number(row['before_correction_percentage'])}%"
        curr_pct = f"{_format_id_number(row['current_percentage'])}%"
        delta_pp = row["delta_vs_previous_pp"]
        if delta_pp is None:
            delta_text = "—"
            delta_clr = INK_MUTED
        elif delta_pp == 0:
            delta_text = "0 pp"
            delta_clr = INK_MUTED
        else:
            sign = "+" if delta_pp > 0 else "−"
            delta_text = f"{sign}{_format_id_number(abs(delta_pp))} pp"
            delta_clr = EMERALD if delta_pp > 0 else ROSE

        row_vals = [row["status"], prev_pct, before_pct, curr_pct, delta_text]
        row_bg = CARD_BG if r_idx % 2 == 0 else WHITE
        for c_idx, val in enumerate(row_vals):
            cell = table.cell(r_idx, c_idx)
            cell.fill.solid()
            cell.fill.fore_color.rgb = row_bg
            cell.vertical_anchor = MSO_ANCHOR.MIDDLE
            p = cell.text_frame.paragraphs[0]
            p.alignment = PP_ALIGN.LEFT if c_idx == 0 else PP_ALIGN.RIGHT
            run = p.add_run()
            run.text = val
            run.font.size = Pt(9.5)
            run.font.bold = c_idx in (0, 3, 4)
            run.font.color.rgb = delta_clr if c_idx == 4 else INK_DARK

    # Zone 1C (Right ~42%): Nilai Koreksi + Compact Governance Strip
    right_x = 7.88
    right_w = 5.20
    corr_h = 3.45
    _add_card(slide, right_x, zone_y, right_w, corr_h, fill=WHITE, border=BORDER_LIGHT, radius=0.03)
    corr = summary["correction"]
    _add_textbox(
        slide,
        right_x + 0.16,
        zone_y + 0.10,
        right_w - 0.32,
        0.28,
        "DAMPAK NILAI KOREKSI",
        font_size=11,
        bold=True,
        color=NAVY,
    )
    _add_textbox(
        slide,
        right_x + 0.16,
        zone_y + 0.40,
        right_w - 0.32,
        0.32,
        f"Total Terkoreksi: {_format_id_number(corr['count'])} pegawai ({_format_id_number(corr['percentage'])}%)",
        font_size=11,
        bold=True,
        color=INK_DARK,
    )
    _add_textbox(
        slide,
        right_x + 0.16,
        zone_y + 0.72,
        right_w - 0.32,
        0.24,
        f"Koreksi (+): {_format_id_number(corr['positive_count'])}   |   Koreksi (−): {_format_id_number(corr['negative_count'])}",
        font_size=9.5,
        color=INK_MUTED,
    )

    # 2 status transition tiles
    tile_w = (right_w - 0.44) / 2
    tile_y = zone_y + 1.06
    _add_card(slide, right_x + 0.16, tile_y, tile_w, 0.86, fill=EMERALD_SOFT, border=EMERALD, radius=0.06)
    _add_textbox(
        slide,
        right_x + 0.24,
        tile_y + 0.08,
        tile_w - 0.16,
        0.32,
        "Naik ke Sangat Istimewa",
        font_size=8.5,
        bold=True,
        color=EMERALD,
    )
    _add_textbox(
        slide,
        right_x + 0.24,
        tile_y + 0.38,
        tile_w - 0.16,
        0.40,
        f"+{_format_id_number(corr['upgraded_to_sangat_istimewa_count'])}",
        font_size=18,
        bold=True,
        color=EMERALD,
    )

    tile2_x = right_x + 0.28 + tile_w
    _add_card(slide, tile2_x, tile_y, tile_w, 0.86, fill=AMBER_SOFT, border=AMBER, radius=0.06)
    _add_textbox(
        slide,
        tile2_x + 0.08,
        tile_y + 0.08,
        tile_w - 0.16,
        0.32,
        "Turun dari Sangat Istimewa",
        font_size=8.5,
        bold=True,
        color=AMBER,
    )
    _add_textbox(
        slide,
        tile2_x + 0.08,
        tile_y + 0.38,
        tile_w - 0.16,
        0.40,
        f"−{_format_id_number(corr['downgraded_from_sangat_istimewa_count'])}",
        font_size=18,
        bold=True,
        color=AMBER,
    )

    _add_textbox(
        slide,
        right_x + 0.16,
        zone_y + 2.04,
        right_w - 0.32,
        0.24,
        "TOP 3 UNIT (% PEGAWAI TERKOREKSI)",
        font_size=8.5,
        bold=True,
        color=INK_MUTED,
    )
    top_corr = corr.get("top_corrected_units") or []
    if not top_corr:
        _add_textbox(
            slide,
            right_x + 0.16,
            zone_y + 2.32,
            right_w - 0.32,
            0.30,
            "Tidak ada pegawai dengan nilai koreksi pada cakupan filter ini.",
            font_size=9,
            color=INK_MUTED,
        )
    else:
        for idx, unit in enumerate(top_corr):
            line_y = zone_y + 2.32 + idx * 0.33
            _add_textbox(
                slide,
                right_x + 0.16,
                line_y,
                right_w - 0.32,
                0.28,
                f"{idx + 1}. {_short_unit_label(unit['label'])} — {_format_id_number(unit['correction_percentage'])}% ({unit['correction_count']}/{unit['employee_count']})",
                font_size=9.5,
                bold=(idx == 0),
                color=INK_DARK,
            )

    # Compact Governance Strip
    gov_y = zone_y + corr_h + 0.12
    gov_h = 0.73
    gov = summary["governance"]
    _add_card(slide, right_x, gov_y, right_w, gov_h, fill=CARD_BG, border=BORDER_LIGHT, radius=0.05)
    _add_textbox(
        slide,
        right_x + 0.14,
        gov_y + 0.06,
        right_w - 0.28,
        0.22,
        "FAKTOR PENGURANG / KEPATUHAN",
        font_size=7.5,
        bold=True,
        color=INK_MUTED,
    )
    gov_items = [
        ("Hukdis", gov["hukdis_count"], gov.get("hukdis_delta")),
        ("Pelanggaran", gov["dampak_pelanggaran_count"], gov.get("dampak_pelanggaran_delta")),
        ("Perilaku", gov["dampak_perilaku_count"], gov.get("dampak_perilaku_delta")),
    ]
    gov_col_w = (right_w - 0.28) / 3
    for idx, (lbl, count_val, d_val) in enumerate(gov_items):
        gx = right_x + 0.14 + idx * gov_col_w
        delta_txt = (
            f" ({'+' if d_val > 0 else '−' if d_val < 0 else ''}{abs(d_val)})"
            if d_val is not None
            else ""
        )
        _add_textbox(
            slide,
            gx,
            gov_y + 0.30,
            gov_col_w,
            0.34,
            f"{lbl}: {_format_id_number(count_val)}{delta_txt}",
            font_size=9.5,
            bold=True,
            color=ROSE if count_val > 0 else INK_DARK,
        )


def _draw_unit_sangat_istimewa_block(
    slide: Any,
    items: list[dict[str, Any]],
    left: float,
    top: float,
    width: float,
    height: float,
    *,
    columns: int = 1,
) -> None:
    _add_card(slide, left, top, width, height, fill=WHITE, border=BORDER_LIGHT, radius=0.025)
    _add_textbox(
        slide,
        left + 0.16,
        top + 0.10,
        width - 0.32,
        0.28,
        'DAMPAK KOREKSI PADA "SANGAT ISTIMEWA" PER UNIT ESELON II',
        font_size=10.5,
        bold=True,
        color=NAVY,
    )
    # Legend row
    lx = left + 0.16
    ly = top + 0.40
    for color, text in (
        (EMERALD, "NKP Akhir Sangat Istimewa"),
        (SKY, "NKP Akhir Sblm Koreksi (Naik)"),
        (AMBER, "NKP Akhir Sblm Koreksi (Turun)"),
    ):
        _add_rect(slide, lx, ly + 0.05, 0.12, 0.12, color)
        _add_textbox(slide, lx + 0.15, ly, 2.05, 0.22, text, font_size=7.5, color=INK_MUTED)
        lx += 2.22

    if not items:
        _add_textbox(slide, left + 0.16, top + 0.80, width - 0.32, 0.30, "Tidak ada data unit.", font_size=9.5, color=INK_MUTED)
        return

    max_pct = max(
        1.0,
        *(max(item["sangat_istimewa_percentage"], item.get("nkp_perhitungan_sangat_istimewa_percentage", 0.0)) for item in items),
    )
    content_top = top + 0.72
    content_h = height - 0.84
    col_gap = 0.22
    col_w = (width - 0.32 - (columns - 1) * col_gap) / columns
    per_col = (len(items) + columns - 1) // columns
    row_h = min(0.32, content_h / max(per_col, 1))

    for idx, item in enumerate(items):
        col_idx = idx // per_col
        row_idx = idx % per_col
        rx = left + 0.16 + col_idx * (col_w + col_gap)
        ry = content_top + row_idx * row_h

        label_w = min(1.85, col_w * 0.34)
        val_w = 0.92
        bar_w = max(0.80, col_w - label_w - val_w - 0.12)
        bar_x = rx + label_w + 0.04
        bar_h = min(0.14, row_h * 0.56)
        bar_y = ry + (row_h - bar_h) / 2

        _add_textbox(
            slide,
            rx,
            ry,
            label_w,
            row_h,
            _short_unit_label(item["label"]),
            font_size=8.0 if row_h >= 0.22 else 7.0,
            color=INK_DARK,
            anchor=MSO_ANCHOR.MIDDLE,
        )
        _add_rect(slide, bar_x, bar_y, bar_w, bar_h, BAR_TRACK)

        akhir_pct = float(item["sangat_istimewa_percentage"])
        sebelum_pct = float(item.get("nkp_perhitungan_sangat_istimewa_percentage", akhir_pct))
        akhir_w = bar_w * (akhir_pct / max_pct)
        sebelum_w = bar_w * (sebelum_pct / max_pct)

        if sebelum_pct <= akhir_pct:
            if akhir_pct > 0:
                _add_rect(slide, bar_x, bar_y, akhir_w, bar_h, EMERALD)
            if sebelum_pct > 0:
                _add_rect(slide, bar_x, bar_y, sebelum_w, bar_h, SKY)
        else:
            _add_rect(slide, bar_x, bar_y, sebelum_w, bar_h, AMBER)
            if akhir_pct > 0:
                _add_rect(slide, bar_x, bar_y, akhir_w, bar_h, EMERALD)

        diff = akhir_pct - sebelum_pct
        diff_txt = f" ({'+' if diff > 0 else '−'}{_format_id_number(abs(diff), 1)})" if abs(diff) >= 0.05 else ""
        _add_textbox(
            slide,
            bar_x + bar_w + 0.04,
            ry,
            val_w,
            row_h,
            f"{_format_id_number(akhir_pct, 1)}%{diff_txt}",
            font_size=7.5,
            bold=True,
            color=INK_DARK,
            align=PP_ALIGN.RIGHT,
            anchor=MSO_ANCHOR.MIDDLE,
        )


def _draw_npk_maksimal_block(
    slide: Any,
    summary: dict[str, Any],
    left: float,
    top: float,
    width: float,
    height: float,
) -> None:
    _add_card(slide, left, top, width, height, fill=WHITE, border=BORDER_LIGHT, radius=0.03)
    _add_textbox(
        slide,
        left + 0.16,
        top + 0.10,
        width - 0.32,
        0.26,
        "ANALISIS NPK MAKSIMAL (120)",
        font_size=10.5,
        bold=True,
        color=NAVY,
    )
    _add_textbox(
        slide,
        left + 0.16,
        top + 0.34,
        width - 0.32,
        0.20,
        "Top 5 & Lowest 5 unit berdasarkan % pegawai NPK 120 (mengabaikan nilai 0%)",
        font_size=8.0,
        color=INK_MUTED,
    )

    col_w = (width - 0.44) / 2
    lists = [
        ("Top 5 Unit", summary["npk_maksimal_top5"], EMERALD, left + 0.16),
        ("Lowest 5 Unit (>0%)", summary["npk_maksimal_lowest5"], AMBER, left + 0.28 + col_w),
    ]
    for title, rows, accent, cx in lists:
        _add_textbox(slide, cx, top + 0.60, col_w, 0.24, title, font_size=9.0, bold=True, color=accent)
        if not rows:
            _add_textbox(slide, cx, top + 0.88, col_w, 0.28, "Tidak ada unit > 0%.", font_size=8.5, color=INK_MUTED)
            continue
        for idx, unit in enumerate(rows):
            ry = top + 0.88 + idx * 0.42
            _add_card(slide, cx, ry, col_w, 0.37, fill=CARD_BG, border=BORDER_LIGHT, radius=0.08)
            _add_textbox(
                slide,
                cx + 0.06,
                ry + 0.03,
                col_w - 0.90,
                0.31,
                f"{idx + 1}. {_short_unit_label(unit['label'])}",
                font_size=8.0,
                bold=True,
                color=INK_DARK,
                anchor=MSO_ANCHOR.MIDDLE,
            )
            _add_textbox(
                slide,
                cx + col_w - 0.86,
                ry + 0.02,
                0.80,
                0.33,
                f"{_format_id_number(unit['npk_maksimal_percentage'], 1)}%\n({unit['npk_maksimal_count']}/{unit['employee_count']})",
                font_size=7.2,
                bold=True,
                color=accent,
                align=PP_ALIGN.RIGHT,
                anchor=MSO_ANCHOR.MIDDLE,
            )


def _draw_eselon_table_block(
    slide: Any,
    summary: dict[str, Any],
    left: float,
    top: float,
    width: float,
    height: float,
) -> None:
    _add_card(slide, left, top, width, height, fill=WHITE, border=BORDER_LIGHT, radius=0.03)
    _add_textbox(
        slide,
        left + 0.16,
        top + 0.10,
        width - 0.32,
        0.26,
        "DISTRIBUSI PER JENJANG ESELON",
        font_size=10.5,
        bold=True,
        color=NAVY,
    )
    rows = summary["eselon_summary"]
    if not rows:
        _add_textbox(slide, left + 0.16, top + 0.45, width - 0.32, 0.30, "Tidak ada data eselon.", font_size=9.0, color=INK_MUTED)
        return

    visible_rows = rows[:8]
    table_shape = slide.shapes.add_table(
        len(visible_rows) + 1,
        4,
        Inches(left + 0.16),
        Inches(top + 0.44),
        Inches(width - 0.32),
        Inches(min(height - 0.54, 0.33 * (len(visible_rows) + 1))),
    )
    table = table_shape.table
    inner_w = width - 0.32
    for idx, w in enumerate([inner_w * 0.36, inner_w * 0.20, inner_w * 0.22, inner_w * 0.22]):
        table.columns[idx].width = Inches(w)

    for c_idx, h in enumerate(["Eselon", "Pegawai", "NKP Akhir", "% S. Istimewa"]):
        cell = table.cell(0, c_idx)
        cell.fill.solid()
        cell.fill.fore_color.rgb = NAVY
        cell.vertical_anchor = MSO_ANCHOR.MIDDLE
        p = cell.text_frame.paragraphs[0]
        p.alignment = PP_ALIGN.LEFT if c_idx == 0 else PP_ALIGN.RIGHT
        run = p.add_run()
        run.text = h
        run.font.size = Pt(8.5)
        run.font.bold = True
        run.font.color.rgb = WHITE

    for r_idx, row in enumerate(visible_rows, start=1):
        vals = [
            row["eselon"],
            _format_id_number(row["employee_count"]),
            _format_id_number(row["average_nkp_akhir"]),
            f"{_format_id_number(row['sangat_istimewa_percentage'], 1)}%",
        ]
        bg = CARD_BG if r_idx % 2 == 0 else WHITE
        for c_idx, val in enumerate(vals):
            cell = table.cell(r_idx, c_idx)
            cell.fill.solid()
            cell.fill.fore_color.rgb = bg
            cell.vertical_anchor = MSO_ANCHOR.MIDDLE
            p = cell.text_frame.paragraphs[0]
            p.alignment = PP_ALIGN.LEFT if c_idx == 0 else PP_ALIGN.RIGHT
            run = p.add_run()
            run.text = val
            run.font.size = Pt(8.5)
            run.font.bold = c_idx in (0, 3)
            run.font.color.rgb = EMERALD if c_idx == 3 else INK_DARK


def _populate_custom_units_slide(slide: Any, units: list[str]) -> None:
    _add_card(slide, 0.25, 0.95, 12.83, 6.00, fill=WHITE, border=BORDER_LIGHT, radius=0.02)
    _add_textbox(
        slide,
        0.45,
        1.08,
        12.40,
        0.32,
        f"DAFTAR UNIT ESELON II TERPILIH ({len(units)} UNIT)",
        font_size=12,
        bold=True,
        color=NAVY,
    )
    cols = 3 if len(units) > 20 else 2 if len(units) > 10 else 1
    per_col = (len(units) + cols - 1) // cols
    col_w = 12.20 / cols
    row_h = min(0.38, 5.10 / max(per_col, 1))
    for idx, unit_name in enumerate(units):
        c_idx = idx // per_col
        r_idx = idx % per_col
        _add_textbox(
            slide,
            0.45 + c_idx * col_w,
            1.52 + r_idx * row_h,
            col_w - 0.16,
            row_h,
            f"{idx + 1}. {unit_name}",
            font_size=9.5,
            color=INK_DARK,
        )


def build_performance_report_pptx(summary: dict[str, Any]) -> bytes:
    """Generate a 16:9 PowerPoint presentation from report-kinerja.pptx."""

    if not TEMPLATE_PATH.is_file():
        raise FileNotFoundError(f"Report template not found: {TEMPLATE_PATH}")

    prs = Presentation(str(TEMPLATE_PATH))
    title_text = f"Laporan Penilaian Kinerja {summary['quarter']} {summary['year']}".strip()
    footer_text = f"Dicetak oleh {summary['generated_by']} pada {summary['generated_at']}"

    # Slide 1
    _populate_slide_1(prs.slides[0], summary, title_text, footer_text)

    # Slide 2 (and optional Slide 3 overflow for >24 units)
    unit_items = summary["unit_sangat_istimewa"]
    overflow_unit_chart = len(unit_items) > 24

    slide2 = _prepare_extra_slide(prs, title_text, footer_text)
    if overflow_unit_chart:
        _draw_npk_maksimal_block(slide2, summary, 0.25, 0.95, 6.30, 5.98)
        _draw_eselon_table_block(slide2, summary, 6.75, 0.95, 6.33, 5.98)

        slide3 = _prepare_extra_slide(prs, title_text, footer_text)
        _draw_unit_sangat_istimewa_block(slide3, unit_items, 0.25, 0.95, 12.83, 5.98, columns=2)
    else:
        cols = 2 if len(unit_items) > 14 else 1
        _draw_unit_sangat_istimewa_block(slide2, unit_items, 0.25, 0.95, 7.15, 5.98, columns=cols)
        _draw_npk_maksimal_block(slide2, summary, 7.58, 0.95, 5.50, 3.16)
        _draw_eselon_table_block(slide2, summary, 7.58, 4.23, 5.50, 2.70)

    # Conditional Custom Unit Appendix Slide
    if summary["has_custom_units"]:
        appendix_slide = _prepare_extra_slide(prs, title_text, footer_text)
        _populate_custom_units_slide(appendix_slide, summary["unit_eselon_ii_filter"])

    buffer = BytesIO()
    prs.save(buffer)
    return buffer.getvalue()
