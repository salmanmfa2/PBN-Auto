"""Sample template preview renderer using realistic dummy fixtures."""

from dataclasses import dataclass
from datetime import date
from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace
from zipfile import ZipFile

from lxml import etree
from pptx import Presentation
from sqlalchemy.orm import Session

from app.models.template_version import TemplateVersion
from app.schemas.template_studio import (
    TemplateInspectionResponse,
    TemplatePreviewSnippet,
    TemplatePreviewSummaryResponse,
)
from app.services.template_studio.inspector import (
    inspect_template_bytes,
    inspect_template_file,
)
from app.services.template_studio.manager import (
    TemplateNotFoundError,
    TemplateValidationError,
)
from app.services.template_studio.registry import TemplateSlotSpec, get_slot_spec
from app.services.template_studio.storage import (
    resolve_template,
    resolve_template_storage_path,
)


DOCX_MEDIA_TYPE = (
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
)
PPTX_MEDIA_TYPE = (
    "application/vnd.openxmlformats-officedocument.presentationml.presentation"
)
_W_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
_W_NS_MAP = {"w": _W_NS}


@dataclass(frozen=True)
class PreviewRenderResult:
    slot_key: str
    source: str
    file_format: str
    media_type: str
    download_filename: str
    rendered_bytes: bytes
    validation: TemplateInspectionResponse
    rendered_slide_count: int | None
    rendered_table_row_count: int | None
    rendered_snippets: list[TemplatePreviewSnippet]
    visual_preview_supported: bool = False

    @property
    def slide_or_page_count(self) -> int:
        if self.rendered_slide_count is not None:
            return self.rendered_slide_count
        if self.rendered_table_row_count is not None:
            return self.rendered_table_row_count
        return 0

    def to_summary_response(self) -> TemplatePreviewSummaryResponse:
        return TemplatePreviewSummaryResponse(
            slot_key=self.slot_key,
            source=self.source,
            validation=self.validation,
            rendered_slide_count=self.rendered_slide_count,
            rendered_table_row_count=self.rendered_table_row_count,
            rendered_snippets=self.rendered_snippets,
            visual_preview_supported=self.visual_preview_supported,
        )


def _dummy_sitasi_es3_records() -> list[dict[str, object]]:
    return [
        {
            "No": "1",
            "Nama/NIP": "Budi Santoso, S.E., M.M.\n197805142000121001",
            "Usia (Th)": "48",
            "Usia (Bl)": "7",
            "Golongan": "Pembina Tk. I\nIV/b",
            "Jabatan Saat Ini": "Kepala KPPN Tipe A1 Bandung I",
            "Lama Jab (Th)": "3",
            "Lama Jab (Bl)": "2",
            "Jabatan Baru": "Kepala Bagian Umum Kanwil DJPb Prov. Jawa Barat",
            "Keterangan": "Mutasi",
        },
        {
            "No": "2",
            "Nama/NIP": "Siti Rahmawati, S.E., M.Ak.\n197908222001122002",
            "Usia (Th)": "47",
            "Usia (Bl)": "3",
            "Golongan": "Pembina Tk. I\nIV/b",
            "Jabatan Saat Ini": "Kepala Bidang PPA I Kanwil DJPb Prov. Jawa Tengah",
            "Lama Jab (Th)": "2",
            "Lama Jab (Bl)": "9",
            "Jabatan Baru": "Kepala KPPN Tipe A1 Semarang I",
            "Keterangan": "Mutasi",
        },
        {
            "No": "3",
            "Nama/NIP": "Ahmad Fauzi, S.H., M.H.\n198003112002121003",
            "Usia (Th)": "46",
            "Usia (Bl)": "9",
            "Golongan": "Pembina\nIV/a",
            "Jabatan Saat Ini": "Kepala KPPN Tipe A1 Surabaya II",
            "Lama Jab (Th)": "2",
            "Lama Jab (Bl)": "4",
            "Jabatan Baru": "Kepala Bidang PAPK Kanwil DJPb Prov. Jawa Timur",
            "Keterangan": "Mutasi",
        },
        {
            "No": "4",
            "Nama/NIP": "Dewi Lestari, S.E., M.Si.\n198111052003122004",
            "Usia (Th)": "45",
            "Usia (Bl)": "1",
            "Golongan": "Pembina\nIV/a",
            "Jabatan Saat Ini": "Kepala KPPN Tipe A2 Cirebon",
            "Lama Jab (Th)": "3",
            "Lama Jab (Bl)": "6",
            "Jabatan Baru": "Kepala KPPN Tipe A1 Jakarta II",
            "Keterangan": "Mutasi",
        },
        {
            "No": "5",
            "Nama/NIP": "Hendra Wijaya, S.E., M.B.A.\n198207192004121005",
            "Usia (Th)": "44",
            "Usia (Bl)": "5",
            "Golongan": "Pembina\nIV/a",
            "Jabatan Saat Ini": "Kepala Subdirektorat Pelaksanaan Anggaran II",
            "Lama Jab (Th)": "2",
            "Lama Jab (Bl)": "1",
            "Jabatan Baru": "Kepala KPPN Tipe A1 Makassar I",
            "Keterangan": "Mutasi",
        },
    ]


def _dummy_sitasi_es4_records() -> list[dict[str, object]]:
    names = [
        ("Rina Kartika, S.E.", "198501102006022001", "41 Th 11 Bl", "Penata Tk. I / III/d", "Kepala Seksi Pencairan Dana KPPN Jakarta I", "01-03-2023", "Kepala Seksi Bank KPPN Jakarta II", "Jakarta, Jawa Barat"),
        ("Dimas Pratama, S.Ak.", "198604182007101002", "40 Th 7 Bl", "Penata Tk. I / III/d", "Kepala Seksi MSKI KPPN Bandung I", "15-05-2022", "Kepala Seksi Vera KPPN Bogor", "Bandung, Banten"),
        ("Nadia Putri, S.E., M.M.", "198709252008122003", "39 Th 2 Bl", "Penata Tk. I / III/d", "Kepala Seksi PDMS KPPN Semarang I", "01-07-2023", "Kepala Seksi Pencairan Dana KPPN Yogyakarta", "Semarang, DIY"),
        ("Fajar Nugroho, S.E.", "198802142009121004", "38 Th 10 Bl", "Penata / III/c", "Kepala Seksi Bank KPPN Surabaya I", "01-09-2022", "Kepala Seksi MSKI KPPN Malang", "Surabaya, Bali"),
        ("Larasati Wibowo, S.E.", "198906302010122005", "37 Th 5 Bl", "Penata / III/c", "Kepala Subbagian Umum KPPN Denpasar", "01-11-2023", "Kepala Seksi Vera KPPN Mataram", "Denpasar, NTB"),
        ("Reza Mahendra, S.Kom.", "199008122012101006", "36 Th 4 Bl", "Penata / III/c", "Kepala Seksi Vera KPPN Medan I", "01-02-2023", "Kepala Seksi PDMS KPPN Pekanbaru", "Medan, Riau"),
        ("Intan Permata, S.E.", "199112032013102007", "35 Th 0 Bl", "Penata / III/c", "Kepala Seksi Pencairan Dana KPPN Makassar I", "01-04-2024", "Kepala Subbagian Umum KPPN Manado", "Makassar, Sulut"),
    ]
    return [
        {
            "No": str(idx),
            "Nama/NIP": f"{nama}\n{nip}",
            "Usia": usia,
            "Golongan": gol,
            "Jabatan Saat Ini": jab_lama,
            "TMT Jabatan Lama": tmt,
            "Jabatan Baru": jab_baru,
            "Homebase, Tour of Area": area,
        }
        for idx, (nama, nip, usia, gol, jab_lama, tmt, jab_baru, area) in enumerate(
            names, start=1
        )
    ]


def _dummy_baperjakat_records() -> tuple[list[dict[str, object]], list[dict[str, object]]]:
    mutasi = _dummy_sitasi_es3_records()
    promosi = [
        {
            "No": "1",
            "Nama/NIP": "Arif Hidayat, S.E., M.M.\n198304122005011001",
            "Usia (Th)": "43",
            "Usia (Bl)": "8",
            "Golongan": "Penata Tk. I\nIII/d",
            "Jabatan Saat Ini": "Kepala Seksi Pencairan Dana KPPN Jakarta II",
            "Lama Jab (Th)": "4",
            "Lama Jab (Bl)": "1",
            "Jabatan Baru": "Kepala KPPN Tipe A2 Garut",
            "Keterangan": "Promosi",
        },
        {
            "No": "Pendamping I",
            "Nama/NIP": "Maya Sari, S.E., M.Ak.\n198407212006022002",
            "Usia (Th)": "42",
            "Usia (Bl)": "4",
            "Golongan": "Penata Tk. I\nIII/d",
            "Jabatan Saat Ini": "Kepala Seksi PPA IA Kanwil DJPb Prov. DKI Jakarta",
            "Lama Jab (Th)": "3",
            "Lama Jab (Bl)": "5",
            "Jabatan Baru": "Kepala KPPN Tipe A2 Garut",
            "Keterangan": "Pendamping I",
        },
        {
            "No": "Pendamping II",
            "Nama/NIP": "Bagus Setiawan, S.E.\n198509082007101003",
            "Usia (Th)": "41",
            "Usia (Bl)": "3",
            "Golongan": "Penata Tk. I\nIII/d",
            "Jabatan Saat Ini": "Kepala Seksi Bank KPPN Bandung I",
            "Lama Jab (Th)": "3",
            "Lama Jab (Bl)": "0",
            "Jabatan Baru": "Kepala KPPN Tipe A2 Garut",
            "Keterangan": "Pendamping II",
        },
        {
            "No": "2",
            "Nama/NIP": "Ratna Dewi, S.E., M.Si.\n198311152005012004",
            "Usia (Th)": "43",
            "Usia (Bl)": "1",
            "Golongan": "Pembina\nIV/a",
            "Jabatan Saat Ini": "Kepala Subbagian Umum KPPN Surabaya I",
            "Lama Jab (Th)": "3",
            "Lama Jab (Bl)": "11",
            "Jabatan Baru": "Kepala KPPN Tipe A2 Banyuwangi",
            "Keterangan": "Promosi",
        },
    ]
    return mutasi, promosi


def _dummy_candidates() -> list[dict[str, object]]:
    return [
        {
            "nama": "Budi Santoso, S.E., M.M.",
            "nip": "197805142000121001",
            "eselon_id": 3,
            "jabatan": "Kepala KPPN Tipe A1 Bandung I",
            "unit_eselon_ii": "Kanwil DJPb Provinsi Jawa Barat",
            "unit_eselon_iii": "KPPN Tipe A1 Bandung I",
            "pangkat": "Pembina Tk. I",
            "gol": "IV/b",
            "pendidikan": "S2",
            "jurusan": "Manajemen Keuangan",
            "universitas": "Universitas Indonesia",
            "tmt_jabatan": date(2023, 4, 1),
            "tanggal_lahir": date(1978, 5, 14),
            "consideration": "Berpengalaman memimpin KPPN Tipe A1 dengan kinerja sangat istimewa.",
            "riwayat_jabatan": (
                "Kepala KPPN Tipe A1 Bandung I (2023–sekarang)\n"
                "Kepala Bidang PPA I Kanwil DJPb Prov. Banten (2020–2023)\n"
                "Kepala KPPN Tipe A2 Tasikmalaya (2018–2020)"
            ),
        },
        {
            "nama": "Siti Rahmawati, S.E., M.Ak.",
            "nip": "197908222001122002",
            "eselon_id": 4,
            "jabatan": "Kepala Seksi PPA IA",
            "unit_eselon_ii": "Kanwil DJPb Provinsi DKI Jakarta",
            "unit_eselon_iii": "Bidang PPA I",
            "pangkat": "Pembina",
            "gol": "IV/a",
            "pendidikan": "S2",
            "jurusan": "Akuntansi",
            "universitas": "Universitas Gadjah Mada",
            "tmt_jabatan": date(2022, 7, 1),
            "tanggal_lahir": date(1979, 8, 22),
            "consideration": "Memiliki rekam jejak kuat pada pengelolaan anggaran dan pembinaan satker.",
            "riwayat_jabatan": (
                "Kepala Seksi PPA IA Kanwil DJPb DKI Jakarta (2022–sekarang)\n"
                "Kepala Seksi Pencairan Dana KPPN Jakarta I (2019–2022)\n"
                "Kepala Seksi Vera KPPN Bekasi (2016–2019)"
            ),
        },
        {
            "nama": "Ahmad Fauzi, S.H., M.H.",
            "nip": "198003112002121003",
            "eselon_id": 3,
            "jabatan": "Kepala KPPN Tipe A1 Surabaya II",
            "unit_eselon_ii": "Kanwil DJPb Provinsi Jawa Timur",
            "unit_eselon_iii": "KPPN Tipe A1 Surabaya II",
            "pangkat": "Pembina",
            "gol": "IV/a",
            "pendidikan": "S2",
            "jurusan": "Ilmu Hukum",
            "universitas": "Universitas Airlangga",
            "tmt_jabatan": date(2024, 1, 15),
            "tanggal_lahir": date(1980, 3, 11),
            "consideration": "Kompetensi tata kelola dan mitigasi risiko operasional unggul.",
            "riwayat_jabatan": (
                "Kepala KPPN Tipe A1 Surabaya II (2024–sekarang)\n"
                "Kepala Bagian Umum Kanwil DJPb Prov. Bali (2021–2024)\n"
                "Kepala KPPN Tipe A2 Mojokerto (2018–2021)"
            ),
        },
    ]


def _dummy_pelantikan_agenda_and_people(modality: str) -> tuple[object, list[object]]:
    people = [
        SimpleNamespace(
            row_number=1,
            nama="Budi Santoso, S.E., M.M.",
            nip="197805142000121001",
            jabatan="Kepala KPPN Tipe A1 Bandung I",
            unit_eselon_ii="Kanwil DJPb Provinsi Jawa Barat",
            eselon="III.a",
            lookup_status="matched",
            selected=True,
            modality=modality,
            source_no="1",
        ),
        SimpleNamespace(
            row_number=2,
            nama="Dewi Lestari, S.E., M.Si.",
            nip="198111052003122004",
            jabatan="Kepala KPPN Tipe A2 Cirebon",
            unit_eselon_ii="Kanwil DJPb Provinsi Jawa Barat",
            eselon="III.a",
            lookup_status="matched",
            selected=True,
            modality=modality,
            source_no="2",
        ),
        SimpleNamespace(
            row_number=3,
            nama="Dimas Pratama, S.Ak.",
            nip="198604182007101002",
            jabatan="Kepala Seksi MSKI KPPN Bandung I",
            unit_eselon_ii="Kanwil DJPb Provinsi Jawa Barat",
            eselon="IV.a",
            lookup_status="matched",
            selected=True,
            modality=modality,
            source_no="3",
        ),
    ]
    agenda = SimpleNamespace(
        nd_undangan_pelantikan="ND-999/SJ/2026",
        tanggal_nd_undangan_pelantikan=date(2026, 8, 10),
        level_jabatan="Pejabat Administrator",
        tanggal_pelantikan=date(2026, 8, 17),
        jam_pelantikan="09.00",
        dresscode="Pakaian Sipil Lengkap (PSL)",
        people=people,
    )
    return agenda, people


def _dummy_appendix_agenda() -> object:
    people = [
        SimpleNamespace(
            row_number=1,
            nama="Budi Santoso, S.E., M.M.",
            nip="197805142000121001",
            jabatan="Kepala KPPN Tipe A1 Bandung I",
            unit_eselon_ii="Kanwil DJPb Provinsi Jawa Barat",
            eselon="III.a",
            lookup_status="matched",
            selected=True,
            modality="luring",
            source_no="1",
        ),
        SimpleNamespace(
            row_number=2,
            nama="Siti Rahmawati, S.E., M.Ak.",
            nip="197908222001122002",
            jabatan="Kepala Bidang PPA I Kanwil DJPb Prov. Jawa Tengah",
            unit_eselon_ii="Kanwil DJPb Provinsi Jawa Tengah",
            eselon="III.a",
            lookup_status="matched",
            selected=True,
            modality="luring",
            source_no="2",
        ),
        SimpleNamespace(
            row_number=3,
            nama="Ahmad Fauzi, S.H., M.H.",
            nip="198003112002121003",
            jabatan="Kepala KPPN Tipe A1 Surabaya II",
            unit_eselon_ii="Kanwil DJPb Provinsi Jawa Timur",
            eselon="III.a",
            lookup_status="matched",
            selected=True,
            modality="daring",
            source_no="3",
        ),
        SimpleNamespace(
            row_number=4,
            nama="Hendra Wijaya, S.E., M.B.A.",
            nip="198207192004121005",
            jabatan="Kepala KPPN Tipe A1 Makassar I",
            unit_eselon_ii="Kanwil DJPb Provinsi Sulawesi Selatan",
            eselon="III.a",
            lookup_status="matched",
            selected=True,
            modality="daring",
            source_no="4",
        ),
    ]
    return SimpleNamespace(
        nd_undangan_pelantikan="ND-999/SJ/2026",
        tanggal_nd_undangan_pelantikan=date(2026, 8, 10),
        level_jabatan="Pejabat Administrator",
        tanggal_pelantikan=date(2026, 8, 17),
        jam_pelantikan="09.00",
        dresscode="Pakaian Sipil Lengkap (PSL)",
        people=people,
    )


def _render_slot_with_dummy_data(slot_key: str, template_path: Path) -> bytes:
    if slot_key == "sitasi_es3_standard":
        from app.services import powerpoint_service

        return powerpoint_service.build_sitasi_profiles_from_records(
            _dummy_sitasi_es3_records(),
            mode="Sitasi Es.III",
            template_variant="standard",
            template_path=template_path,
        )
    if slot_key == "sitasi_es3_three_row":
        from app.services import powerpoint_service

        return powerpoint_service.build_sitasi_profiles_from_records(
            _dummy_sitasi_es3_records(),
            mode="Sitasi Es.III",
            template_variant="three-row",
            template_path=template_path,
        )
    if slot_key == "sitasi_es4":
        from app.services import powerpoint_service

        return powerpoint_service.build_sitasi_profiles_from_records(
            _dummy_sitasi_es4_records(),
            mode="Sitasi Es.IV",
            template_variant="standard",
            template_path=template_path,
        )
    if slot_key == "baperjakat_combined":
        from app.services import powerpoint_service

        mutasi, promosi = _dummy_baperjakat_records()
        return powerpoint_service.build_baperjakat_profiles_from_records(
            mutasi,
            promosi,
            template_path=template_path,
        )
    if slot_key == "candidate_profile_single":
        from app.services import candidate_preparation_service

        return candidate_preparation_service.build_single_profiles(
            "Kepala KPPN Tipe A1 Jakarta II",
            _dummy_candidates()[:2],
            today=date(2026, 8, 17),
            template_path=template_path,
        )
    if slot_key == "candidate_profile_batch":
        from app.services import candidate_preparation_service

        return candidate_preparation_service.build_batch_profiles(
            "Kepala Bagian Umum Kanwil DJPb Prov. DKI Jakarta",
            _dummy_candidates(),
            today=date(2026, 8, 17),
            template_path=template_path,
        )
    if slot_key == "pelantikan_nd_daring":
        from app.services.pelantikan_agenda import documents as pelantikan_documents

        agenda, people = _dummy_pelantikan_agenda_and_people("daring")
        return pelantikan_documents.build_agenda_docx(
            agenda,
            people,
            modality="daring",
            unit_eselon_ii="Kanwil DJPb Provinsi Jawa Barat",
            template_path=template_path,
        )
    if slot_key == "pelantikan_nd_luring":
        from app.services.pelantikan_agenda import documents as pelantikan_documents

        agenda, people = _dummy_pelantikan_agenda_and_people("luring")
        return pelantikan_documents.build_agenda_docx(
            agenda,
            people,
            modality="luring",
            unit_eselon_ii="Kanwil DJPb Provinsi Jawa Barat",
            template_path=template_path,
        )
    if slot_key == "pelantikan_lampiran_pengantar":
        from app.services.pelantikan_agenda import documents as pelantikan_documents

        agenda = _dummy_appendix_agenda()
        return pelantikan_documents.generate_lampiran_pengantar_docx(
            agenda,
            template_path=template_path,
            unit_reference_by_name={},
        )
    raise KeyError(f"Unknown template slot: '{slot_key}'.")


def _extract_pptx_snippets(rendered_bytes: bytes) -> tuple[int, list[TemplatePreviewSnippet]]:
    presentation = Presentation(BytesIO(rendered_bytes))
    snippets: list[TemplatePreviewSnippet] = []
    for index, slide in enumerate(presentation.slides, start=1):
        lines: list[str] = []
        for shape in slide.shapes:
            if shape.has_text_frame:
                text = " ".join(
                    line.strip()
                    for line in shape.text_frame.text.splitlines()
                    if line.strip()
                )
                if text:
                    lines.append(text[:200])
            if shape.has_table:
                for row in shape.table.rows:
                    cells = [
                        " ".join(cell.text.split())
                        for cell in row.cells
                    ]
                    if any(cells):
                        lines.append(" | ".join(cells)[:240])
            if getattr(shape, "shapes", None) is not None:
                for child in shape.shapes:
                    if child.has_text_frame:
                        text = " ".join(
                            line.strip()
                            for line in child.text_frame.text.splitlines()
                            if line.strip()
                        )
                        if text:
                            lines.append(text[:200])
        snippets.append(
            TemplatePreviewSnippet(
                index=index,
                title=f"Slide {index}",
                lines=lines[:16],
            )
        )
    return len(presentation.slides), snippets


def _extract_docx_snippets(rendered_bytes: bytes) -> tuple[int, list[TemplatePreviewSnippet]]:
    with ZipFile(BytesIO(rendered_bytes), "r") as archive:
        document_root = etree.fromstring(archive.read("word/document.xml"))

    body_lines: list[str] = []
    for paragraph in document_root.findall("./w:body/w:p", _W_NS_MAP):
        text = "".join(node.text or "" for node in paragraph.findall(".//w:t", _W_NS_MAP)).strip()
        if text:
            body_lines.append(text[:240])

    roster_lines: list[str] = []
    roster_row_count = 0
    try:
        from app.services.pelantikan_agenda import documents as pelantikan_documents

        roster_table = pelantikan_documents._find_roster_table(document_root)
        rows = roster_table.findall("./w:tr", _W_NS_MAP)
        roster_row_count = max(len(rows) - 1, 0)
        for row in rows:
            cells = [
                " ".join(
                    "".join(t.text or "" for t in cell.findall(".//w:t", _W_NS_MAP)).split()
                )
                for cell in row.findall("./w:tc", _W_NS_MAP)
            ]
            if any(cells):
                roster_lines.append(" | ".join(cells)[:240])
    except ValueError:
        roster_row_count = 0

    snippets: list[TemplatePreviewSnippet] = []
    if body_lines:
        snippets.append(
            TemplatePreviewSnippet(
                index=1,
                title="Document Body",
                lines=body_lines[:16],
            )
        )
    if roster_lines:
        snippets.append(
            TemplatePreviewSnippet(
                index=len(snippets) + 1,
                title="Populated Roster Table",
                lines=roster_lines[:16],
            )
        )
    return roster_row_count, snippets


def _resolve_preview_target(
    spec: TemplateSlotSpec,
    db: Session | None,
    *,
    file_bytes: bytes | None,
    filename: str | None,
    version_id: int | None,
) -> tuple[Path | None, bytes | None, str, TemplateInspectionResponse]:
    if file_bytes is not None:
        effective_name = filename or spec.default_filename
        inspection = inspect_template_bytes(spec.slot_key, effective_name, file_bytes)
        if inspection.validation_status == "invalid":
            summary = "; ".join(inspection.errors) or "Template failed validation."
            raise TemplateValidationError(
                f"Cannot preview invalid template for slot '{spec.slot_key}': {summary}",
                inspection=inspection,
            )
        return None, file_bytes, "candidate_upload", inspection

    if version_id is not None:
        if db is None:
            raise TemplateNotFoundError("Database session is required to preview a stored version.")
        version = (
            db.query(TemplateVersion)
            .filter(
                TemplateVersion.id == version_id,
                TemplateVersion.slot_key == spec.slot_key,
                TemplateVersion.is_deleted.is_(False),
            )
            .first()
        )
        if version is None:
            raise TemplateNotFoundError(
                f"Template version {version_id} was not found for slot '{spec.slot_key}'."
            )
        try:
            stored_path = resolve_template_storage_path(version.stored_path)
        except ValueError as exc:
            raise TemplateNotFoundError(str(exc)) from exc
        if not stored_path.is_file():
            raise TemplateNotFoundError(
                f"Stored file for template version v{version.version_number} is missing on disk."
            )
        inspection = inspect_template_file(spec.slot_key, stored_path)
        if inspection.validation_status == "invalid":
            summary = "; ".join(inspection.errors) or "Template failed validation."
            raise TemplateValidationError(
                f"Cannot preview invalid template version v{version.version_number}: {summary}",
                inspection=inspection,
            )
        return stored_path, None, f"version_{version.version_number}", inspection

    resolved = resolve_template(spec.slot_key, db)
    inspection = inspect_template_file(spec.slot_key, resolved.path)
    source = (
        f"version_{resolved.version_number}"
        if resolved.source == "custom" and resolved.version_number is not None
        else "bundled_default"
    )
    return resolved.path, None, source, inspection


def render_template_preview(
    slot_key: str,
    db: Session | None = None,
    *,
    file_bytes: bytes | None = None,
    filename: str | None = None,
    version_id: int | None = None,
) -> PreviewRenderResult:
    try:
        spec = get_slot_spec(slot_key)
    except KeyError as exc:
        raise TemplateNotFoundError(str(exc).strip("'\"")) from exc

    resolved_path, candidate_bytes, source, inspection = _resolve_preview_target(
        spec,
        db,
        file_bytes=file_bytes,
        filename=filename,
        version_id=version_id,
    )

    if candidate_bytes is not None:
        with TemporaryDirectory(prefix="template_preview_") as temp_dir:
            temp_path = Path(temp_dir) / f"candidate.{spec.file_format}"
            temp_path.write_bytes(candidate_bytes)
            rendered_bytes = _render_slot_with_dummy_data(spec.slot_key, temp_path)
    else:
        assert resolved_path is not None
        rendered_bytes = _render_slot_with_dummy_data(spec.slot_key, resolved_path)

    if spec.file_format == "pptx":
        slide_count, snippets = _extract_pptx_snippets(rendered_bytes)
        table_row_count = None
        media_type = PPTX_MEDIA_TYPE
    else:
        slide_count = None
        table_row_count, snippets = _extract_docx_snippets(rendered_bytes)
        media_type = DOCX_MEDIA_TYPE

    return PreviewRenderResult(
        slot_key=spec.slot_key,
        source=source,
        file_format=spec.file_format,
        media_type=media_type,
        download_filename=f"preview_{spec.slot_key}_{source}.{spec.file_format}",
        rendered_bytes=rendered_bytes,
        validation=inspection,
        rendered_slide_count=slide_count,
        rendered_table_row_count=table_row_count,
        rendered_snippets=snippets,
        visual_preview_supported=False,
    )
