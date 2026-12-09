import type { MenuAccessKey } from '../../types';

export type FeatureGroup = 'Analytics & Insight' | 'Operasional' | 'Administrasi';
export type FeatureStatus = 'ready' | 'beta' | 'experimental' | 'dev';
export type FeatureIconName =
  | 'analytics'
  | 'insight'
  | 'dashboard'
  | 'people'
  | 'candidates'
  | 'document'
  | 'performance'
  | 'folder'
  | 'transfer'
  | 'fragment'
  | 'admin';

export interface Feature {
  key: MenuAccessKey;
  title: string;
  subtitle: string;
  group: FeatureGroup;
  status: FeatureStatus;
  icon: FeatureIconName;
  path?: string;
  placeholder?: boolean;
  featured?: boolean;
  isNew?: boolean;
}

export const FEATURES: Feature[] = [
  {
    key: 'analytics',
    title: 'PBN Analytics',
    subtitle: 'Unggah, bersihkan, ekspor, dan buat bahan mutasi secara otomatis',
    group: 'Analytics & Insight',
    status: 'ready',
    icon: 'analytics',
    path: '/pbn-analytics',
    featured: true,
  },
  {
    key: 'analisis-kinerja',
    title: 'Analisis Kinerja DJPb',
    subtitle: 'Dasbor skor kinerja pegawai lintas triwulan, perbandingan unit & koreksi E-PRIDE',
    group: 'Analytics & Insight',
    status: 'ready',
    icon: 'performance',
    path: '/analisis-kinerja',
    featured: true,
  },
  {
    key: 'insights-beta',
    title: 'Insight Hub',
    subtitle: 'Dasbor demografi & distribusi pegawai langsung dari basis data PBN',
    group: 'Analytics & Insight',
    status: 'ready',
    icon: 'dashboard',
    path: '/insights',
  },
  {
    key: 'analisis-mutasi',
    title: 'Analisis Mutasi/Promosi',
    subtitle: 'Eksplorasi kandidat mutasi, Talent Finder & pemetaan kategori eselon',
    group: 'Analytics & Insight',
    status: 'experimental',
    icon: 'transfer',
    path: '/analisis-mutasi',
  },
  {
    key: 'fragment-petikan',
    title: 'Fragment Petikan',
    subtitle: 'Pecah PDF besar menjadi potongan halaman bernama otomatis dari teks Sdr.',
    group: 'Operasional',
    status: 'experimental',
    icon: 'fragment',
    path: '/fragment-petikan',
  },
  {
    key: 'nd-undangan',
    title: 'Generate ND Undangan Pelantikan',
    subtitle: 'Proses multi-sheet roster, pencocokan NIP, dan unduh paket DOCX/ZIP otomatis',
    group: 'Operasional',
    status: 'ready',
    icon: 'document',
    path: '/undangan-pelantikan',
    featured: true,
  },
  {
    key: 'penyusunan-kandidat',
    title: 'Penyusunan Kandidat',
    subtitle: 'Pilih kandidat pegawai, simpan pertimbangan, dan hasilkan profil PPTX Single atau Batch',
    group: 'Operasional',
    status: 'ready',
    icon: 'candidates',
    path: '/penyusunan-kandidat',
    featured: true,
    isNew: true,
  },
  {
    key: 'plt-plh',
    title: 'Manajemen Plt./Plh.',
    subtitle: 'Pemantauan masa tugas penunjukan Plt./Plh. pejabat & pengingat jatuh tempo',
    group: 'Operasional',
    status: 'ready',
    icon: 'people',
    path: '/manajemen-plt-plh',
  },
  {
    key: 'progress-bahan',
    title: 'Bahan Pendukung MPK',
    subtitle: 'Pustaka bahan rapat dan pemantauan progres kelengkapan dokumen',
    group: 'Operasional',
    status: 'ready',
    icon: 'folder',
    path: '/bahan-pendukung-mpk',
    isNew: true,
  },
  {
    key: 'simulasi-mutasi',
    title: 'Simulasi Mutasi',
    subtitle: 'Simulasi skenario pergeseran dan proyeksi formasi DJPb',
    group: 'Operasional',
    status: 'dev',
    icon: 'transfer',
    placeholder: true,
  },
  {
    key: 'summary-pdf-groq',
    title: 'Summary PDF by Groq',
    subtitle: 'Ringkas dokumen PDF menjadi analisis terstruktur dengan bantuan Groq',
    group: 'Operasional',
    status: 'ready',
    icon: 'document',
    path: '/summary-pdf-groq',
  },
  {
    key: 'admin',
    title: 'Admin',
    subtitle: 'Pengelolaan akun pengguna, hak akses menu, dan pemeliharaan basis data',
    group: 'Administrasi',
    status: 'ready',
    icon: 'admin',
    path: '/admin',
  },
];

export const GROUPS: FeatureGroup[] = ['Analytics & Insight', 'Operasional', 'Administrasi'];
export const FAVORITES_STORAGE_KEY = 'pbn.landing.favorites';
export const RECENT_STORAGE_KEY = 'pbn.landing.recent';
export const APP_VERSION_LABEL = 'MPK Workspace · v1.7.2';

const FEATURE_KEYS = new Set<string>(FEATURES.map((feature) => feature.key));

export function getRoleBadgeLabel(authLevel?: number): { label: string; tier: string } {
  if (authLevel === 5) return { label: 'Visitor', tier: 'Level 5' };
  if (authLevel === 4) return { label: 'God User', tier: 'Level 4' };
  if (authLevel === 3) return { label: 'Super Admin', tier: 'Level 3' };
  if (authLevel === 2) return { label: 'Special User', tier: 'Level 2' };
  if (authLevel === 1) return { label: 'User', tier: 'Level 1' };
  return { label: 'Guest', tier: 'Read-only' };
}

export function getWibGreeting(): string {
  const hour = Number(
    new Intl.DateTimeFormat('en-US', {
      hour: '2-digit',
      hourCycle: 'h23',
      timeZone: 'Asia/Jakarta',
    }).format(new Date()),
  );

  if (hour >= 4 && hour < 11) return 'Selamat pagi';
  if (hour >= 11 && hour < 15) return 'Selamat siang';
  if (hour >= 15 && hour < 18) return 'Selamat sore';
  return 'Selamat malam';
}

export function getWibDateLabel(): string {
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(new Date());
}

export function readStoredKeys(storageKey: string): { keys: string[]; error: string | null } {
  try {
    const storedValue = window.localStorage.getItem(storageKey);
    if (!storedValue) return { keys: [], error: null };

    const parsed: unknown = JSON.parse(storedValue);
    if (!Array.isArray(parsed)) {
      throw new Error('Format preferensi tidak valid.');
    }

    const keys = parsed
      .filter((key): key is string => typeof key === 'string')
      .map((key) => (key === 'nd-undangan-experimental' ? 'nd-undangan' : key))
      .filter((key) => FEATURE_KEYS.has(key));
    return { keys: [...new Set(keys)], error: null };
  } catch (error) {
    return {
      keys: [],
      error: `Preferensi menu tidak dapat dimuat: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}
