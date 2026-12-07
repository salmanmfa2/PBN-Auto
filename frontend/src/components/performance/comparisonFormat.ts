const numberFormatter = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 2,
});

export function formatNumber(value: number | null): string {
  return value === null ? '—' : numberFormatter.format(value);
}

export function formatSignedNumber(value: number | null): string {
  if (value === null) return '—';
  return `${value > 0 ? '+' : ''}${numberFormatter.format(value)}`;
}

const UNIT_COMPARISON_LABELS: Record<string, string> = {
  employee_count: 'Jumlah pegawai',
  average_npk: 'Rata-rata NPK',
  npk_maksimal_count: 'NPK maksimal · jumlah pegawai',
  npk_maksimal_percentage: 'NPK maksimal · persentase pegawai',
  average_nhk: 'Rata-rata NHK',
  average_nkp_awal: 'Rata-rata NKP awal',
  average_nko: 'Rata-rata NKO',
  average_nkp_perhitungan: 'Rata-rata NKP Perhitungan',
  nkp_perhitungan_sangat_istimewa_count: 'NKP perhitungan sangat istimewa · jumlah',
  nkp_perhitungan_sangat_istimewa_percentage: 'NKP perhitungan sangat istimewa · persentase',
  hukdis_count: 'Hukdis · jumlah pegawai',
  dampak_pelanggaran_count: 'Dampak pelanggaran · jumlah pegawai',
  dampak_perilaku_count: 'Dampak perilaku · jumlah pegawai',
  'correction.count': 'Koreksi · jumlah',
  correction_percentage: 'Pemberian Koreksi (%)',
  'correction.positive_count': 'Koreksi · penambahan',
  'correction.negative_count': 'Koreksi · pengurangan',
  'correction.average': 'Koreksi · rata-rata',
  'correction.maximum': 'Koreksi · maksimum',
  'correction.minimum': 'Koreksi · minimum',
  average_nkp_akhir: 'Rata-rata NKP akhir',
  nkp_akhir_sangat_istimewa_count: 'NKP akhir sangat istimewa · jumlah',
  nkp_akhir_sangat_istimewa_percentage: 'NKP akhir sangat istimewa · persentase',
  status_gap_count: 'Gap status NKP Akhir − NKP Perhitungan · jumlah',
};

export function comparisonLabel(key: string): string {
  const [field, status] = key.split('.', 2);
  if (field === 'nkp_perhitungan_status_counts') return `Status NKP Perhitungan · ${status}`;
  if (field === 'nkp_akhir_status_counts') return `Status NKP akhir · ${status}`;
  return UNIT_COMPARISON_LABELS[key] ?? key;
}
