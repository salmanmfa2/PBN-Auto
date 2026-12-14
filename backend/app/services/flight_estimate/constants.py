from typing import TypedDict


class KantorPusatSeed(TypedDict):
    unit_key: str
    unit_name: str
    kode_unit: str
    unit_type: str
    provinsi: str
    region: str
    latitude: float
    longitude: float


# Lapangan Banteng / Gedung Kementerian Keuangan Jakarta coordinates
_JAKARTA_KP_LAT = -6.1702
_JAKARTA_KP_LON = 106.8370

KANTOR_PUSAT_UNITS: tuple[KantorPusatSeed, ...] = (
    {
        "unit_key": "kp-1",
        "unit_name": "Direktorat Jenderal Perbendaharaan",
        "kode_unit": "KP1",
        "unit_type": "Kantor Pusat",
        "provinsi": "DKI Jakarta",
        "region": "Jawa",
        "latitude": _JAKARTA_KP_LAT,
        "longitude": _JAKARTA_KP_LON,
    },
    {
        "unit_key": "kp-2",
        "unit_name": "Sekretariat Direktorat Jenderal",
        "kode_unit": "KP2",
        "unit_type": "Kantor Pusat",
        "provinsi": "DKI Jakarta",
        "region": "Jawa",
        "latitude": _JAKARTA_KP_LAT,
        "longitude": _JAKARTA_KP_LON,
    },
    {
        "unit_key": "kp-3",
        "unit_name": "Direktorat Pelaksanaan Anggaran",
        "kode_unit": "KP3",
        "unit_type": "Kantor Pusat",
        "provinsi": "DKI Jakarta",
        "region": "Jawa",
        "latitude": _JAKARTA_KP_LAT,
        "longitude": _JAKARTA_KP_LON,
    },
    {
        "unit_key": "kp-4",
        "unit_name": "Direktorat Pengelolaan Kas Negara",
        "kode_unit": "KP4",
        "unit_type": "Kantor Pusat",
        "provinsi": "DKI Jakarta",
        "region": "Jawa",
        "latitude": _JAKARTA_KP_LAT,
        "longitude": _JAKARTA_KP_LON,
    },
    {
        "unit_key": "kp-5",
        "unit_name": "Direktorat Sistem Manajemen Investasi",
        "kode_unit": "KP5",
        "unit_type": "Kantor Pusat",
        "provinsi": "DKI Jakarta",
        "region": "Jawa",
        "latitude": _JAKARTA_KP_LAT,
        "longitude": _JAKARTA_KP_LON,
    },
    {
        "unit_key": "kp-6",
        "unit_name": "Direktorat Pembinaan Pengelolaan Keuangan Badan Layanan Umum",
        "kode_unit": "KP6",
        "unit_type": "Kantor Pusat",
        "provinsi": "DKI Jakarta",
        "region": "Jawa",
        "latitude": _JAKARTA_KP_LAT,
        "longitude": _JAKARTA_KP_LON,
    },
    {
        "unit_key": "kp-7",
        "unit_name": "Direktorat Akuntansi dan Pelaporan Keuangan",
        "kode_unit": "KP7",
        "unit_type": "Kantor Pusat",
        "provinsi": "DKI Jakarta",
        "region": "Jawa",
        "latitude": _JAKARTA_KP_LAT,
        "longitude": _JAKARTA_KP_LON,
    },
    {
        "unit_key": "kp-8",
        "unit_name": "Direktorat Sistem Perbendaharaan",
        "kode_unit": "KP8",
        "unit_type": "Kantor Pusat",
        "provinsi": "DKI Jakarta",
        "region": "Jawa",
        "latitude": _JAKARTA_KP_LAT,
        "longitude": _JAKARTA_KP_LON,
    },
    {
        "unit_key": "kp-9",
        "unit_name": "Direktorat Sistem Informasi dan Teknologi Perbendaharaan",
        "kode_unit": "KP9",
        "unit_type": "Kantor Pusat",
        "provinsi": "DKI Jakarta",
        "region": "Jawa",
        "latitude": _JAKARTA_KP_LAT,
        "longitude": _JAKARTA_KP_LON,
    },
    {
        "unit_key": "kp-10",
        "unit_name": "Badan Pengelola Dana Perkebunan",
        "kode_unit": "KP10",
        "unit_type": "BLU / Kantor Pusat",
        "provinsi": "DKI Jakarta",
        "region": "Jawa",
        "latitude": _JAKARTA_KP_LAT,
        "longitude": _JAKARTA_KP_LON,
    },
    {
        "unit_key": "kp-11",
        "unit_name": "Pusat Investasi Pemerintah",
        "kode_unit": "KP11",
        "unit_type": "BLU / Kantor Pusat",
        "provinsi": "DKI Jakarta",
        "region": "Jawa",
        "latitude": _JAKARTA_KP_LAT,
        "longitude": _JAKARTA_KP_LON,
    },
    {
        "unit_key": "kp-12",
        "unit_name": "Badan Pengelola Dana Lingkungan Hidup",
        "kode_unit": "KP12",
        "unit_type": "BLU / Kantor Pusat",
        "provinsi": "DKI Jakarta",
        "region": "Jawa",
        "latitude": _JAKARTA_KP_LAT,
        "longitude": _JAKARTA_KP_LON,
    },
)

# Curated archipelagic and cross-province exceptions keyed by casefolded unit name.
UNIT_AIRPORT_OVERRIDES: dict[str, tuple[str, str]] = {
    "kppn mashohi (a1)": (
        "AMQ",
        "Akses darat & kapal cepat penyeberangan ke Bandara Pattimura Ambon",
    ),
    "kppn masohi (a1)": (
        "AMQ",
        "Akses darat & kapal cepat penyeberangan ke Bandara Pattimura Ambon",
    ),
    "kppn tanjung selor (a1)": (
        "TRK",
        "Akses darat / speedboat ke hub Bandara Juwata Tarakan",
    ),
    "kanwil djpb prov. kalimantan utara": (
        "TRK",
        "Akses darat / speedboat ke hub Bandara Juwata Tarakan",
    ),
    "kppn nunukan (a2)": (
        "TRK",
        "Akses speedboat / kapal ke hub Bandara Juwata Tarakan",
    ),
    "kppn kutacane (a2)": (
        "KNO",
        "Jalur darat lintas provinsi ke Bandara Kualanamu Medan lebih cepat",
    ),
    "kppn gunung sitoli (a2)": (
        "GNS",
        "Penerbangan komersial langsung via Bandara Binaka Gunung Sitoli",
    ),
    "kppn tahuna (a2)": (
        "MDC",
        "Akses kapal / penerbangan regional via Bandara Sam Ratulangi Manado",
    ),
    "kppn benteng (a2)": (
        "UPG",
        "Akses darat & feri via Bandara Sultan Hasanuddin Makassar",
    ),
    "kppn tobelo (a2)": (
        "TTE",
        "Akses darat & penyeberangan ke Bandara Sultan Babullah Ternate",
    ),
    "kppn raha (a2)": (
        "KDI",
        "Akses darat & feri ke Bandara Haluoleo Kendari",
    ),
    "kppn serui (a2)": (
        "BIK",
        "Akses kapal / penerbangan regional ke Bandara Frans Kaisiepo Biak",
    ),
}

ROAD_DETOUR_FACTOR = 1.3
CAR_BASE_KM = 2.0
CAR_BASE_IDR = 25_000
CAR_EXTRA_PER_KM_IDR = 15_000

TRAIN_BASE_IDR = 50_000
TRAIN_EXEC_PER_KM_IDR = 1_000
TRAIN_ECON_PER_KM_IDR = 600

FLIGHT_FALLBACK_BASE_IDR = 450_000
FLIGHT_FALLBACK_PER_KM_IDR = 1_100

SAME_ISLAND_CAR_MAX_KM = 200.0
JAVA_COMPARE_FLIGHT_MIN_KM = 450.0

CACHE_TTL_DAYS = 14
CACHE_STALE_WARNING_DAYS = 7
SERPAPI_FREE_MONTHLY_LIMIT = 250
