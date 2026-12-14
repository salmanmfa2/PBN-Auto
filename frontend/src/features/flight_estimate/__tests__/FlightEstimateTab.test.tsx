import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FlightEstimateTab } from '../FlightEstimateTab';
import {
  buildCurvedArc,
  buildGroundPath,
  computeRouteZoomTransform,
  createIndonesiaProjection,
} from '../utils/mapGeometry';
import type {
  FlightEstimateCalculateResponse,
  FlightEstimateUnitsResponse,
} from '../types';

const mockFetchUnits = vi.fn();
const mockCalculateEstimate = vi.fn();
const mockFetchCache = vi.fn();
const mockRefreshCache = vi.fn();
const mockDeleteCache = vi.fn();
const mockFetchHistory = vi.fn();
const mockDeleteHistory = vi.fn();
const mockClearHistory = vi.fn();

vi.mock('../../../services/api/flightEstimate', () => ({
  fetchFlightEstimateUnits: () => mockFetchUnits(),
  calculateFlightEstimate: (payload: unknown) => mockCalculateEstimate(payload),
  fetchFlightPriceCache: () => mockFetchCache(),
  refreshFlightPriceCacheEntry: (id: number) => mockRefreshCache(id),
  deleteFlightPriceCacheEntry: (id: number) => mockDeleteCache(id),
  fetchFlightEstimateHistory: () => mockFetchHistory(),
  deleteFlightEstimateHistoryItem: (id: number) => mockDeleteHistory(id),
  clearFlightEstimateHistory: () => mockClearHistory(),
}));

vi.mock('../../../services/insightCache', () => ({
  readCachedTopoJson: vi.fn().mockResolvedValue(null),
  writeCachedTopoJson: vi.fn().mockResolvedValue(undefined),
}));

const sampleUnitsResponse: FlightEstimateUnitsResponse = {
  total_units: 3,
  quota: {
    year_month: '2026-12',
    monthly_limit: 250,
    calls_used: 3,
    calls_remaining: 247,
    api_configured: true,
  },
  units: [
    {
      unit_key: 'kp-1',
      unit_name: 'Direktorat Jenderal Perbendaharaan',
      kode_unit: 'KP1',
      unit_type: 'Kantor Pusat',
      provinsi: 'DKI Jakarta',
      region: 'Jawa',
      latitude: -6.1702,
      longitude: 106.837,
      nearest_airport_iata: 'CGK',
      nearest_airport_name: 'Bandar Udara Internasional Soekarno-Hatta',
      nearest_airport_distance_km: 26.8,
    },
    {
      unit_key: 'abk-101',
      unit_name: 'KPPN Makassar I (A1)',
      kode_unit: 'K145',
      unit_type: 'KPPN',
      provinsi: 'Sulawesi Selatan',
      region: 'Sulawesi',
      latitude: -5.134,
      longitude: 119.412,
      nearest_airport_iata: 'UPG',
      nearest_airport_name: 'Bandar Udara Internasional Sultan Hasanuddin',
      nearest_airport_distance_km: 22.9,
    },
    {
      unit_key: 'abk-121',
      unit_name: 'KPPN Surabaya I (A1)',
      kode_unit: 'K121',
      unit_type: 'KPPN',
      provinsi: 'Jawa Timur',
      region: 'Jawa',
      latitude: -7.265,
      longitude: 112.734,
      nearest_airport_iata: 'SUB',
      nearest_airport_name: 'Bandar Udara Internasional Juanda',
      nearest_airport_distance_km: 17.8,
    },
  ],
};

const flightResult: FlightEstimateCalculateResponse = {
  origin_unit: sampleUnitsResponse.units[0],
  dest_unit: sampleUnitsResponse.units[1],
  origin_airport: {
    iata_code: 'CGK',
    name: 'Bandar Udara Internasional Soekarno-Hatta',
    municipality: 'Tangerang / DKI Jakarta',
    provinsi: 'DKI Jakarta',
    island_group: 'jawa',
    airport_tier: 'large',
    latitude: -6.1256,
    longitude: 106.6559,
  },
  dest_airport: {
    iata_code: 'UPG',
    name: 'Bandar Udara Internasional Sultan Hasanuddin',
    municipality: 'Makassar / Maros',
    provinsi: 'Sulawesi Selatan',
    island_group: 'sulawesi',
    airport_tier: 'large',
    latitude: -5.0616,
    longitude: 119.554,
  },
  mode: 'flight',
  can_compare_flight: false,
  trip_direction: 'one_way',
  pax: 1,
  target_date: '2027-01-06',
  legs: [
    {
      kind: 'car_feeder',
      label: 'Feeder Darat Asal → CGK',
      from_name: 'Direktorat Jenderal Perbendaharaan',
      to_name: 'Bandar Udara Internasional Soekarno-Hatta (CGK)',
      from_lat: -6.1702,
      from_lon: 106.837,
      to_lat: -6.1256,
      to_lon: 106.6559,
      distance_km: 26.8,
      straight_distance_km: 20.6,
      cost_one_way_per_pax_idr: 400_000,
      min_cost_idr: null,
      max_cost_idr: null,
      airline: null,
      stops: null,
      duration_min: null,
      source: 'formula',
      cache_age_days: null,
      external_url: 'https://www.google.com/maps/dir/?api=1',
      external_label: 'Rute Google Maps Asal',
      notes: 'Tarif darat Rp 25rb (≤2 km) + Rp 15rb/km',
    },
    {
      kind: 'flight',
      label: 'Penerbangan CGK → UPG',
      from_name: 'Tangerang / DKI Jakarta (CGK)',
      to_name: 'Makassar / Maros (UPG)',
      from_lat: -6.1256,
      from_lon: 106.6559,
      to_lat: -5.0616,
      to_lon: 119.554,
      distance_km: 1430.5,
      straight_distance_km: 1430.5,
      cost_one_way_per_pax_idr: 1_500_000,
      min_cost_idr: 1_500_000,
      max_cost_idr: 1_800_000,
      airline: 'Garuda Indonesia',
      stops: 0,
      duration_min: 145,
      source: 'cache',
      cache_age_days: 2,
      external_url: 'https://www.google.com/travel/flights?q=CGK+UPG',
      external_label: 'Cek di Google Flights',
      notes: 'Tarif dasar 1 arah terendah',
    },
    {
      kind: 'car_feeder',
      label: 'Feeder Darat UPG → Tujuan',
      from_name: 'Bandar Udara Internasional Sultan Hasanuddin (UPG)',
      to_name: 'KPPN Makassar I (A1)',
      from_lat: -5.0616,
      from_lon: 119.554,
      to_lat: -5.134,
      to_lon: 119.412,
      distance_km: 22.9,
      straight_distance_km: 17.6,
      cost_one_way_per_pax_idr: 340_000,
      min_cost_idr: null,
      max_cost_idr: null,
      airline: null,
      stops: null,
      duration_min: null,
      source: 'formula',
      cache_age_days: null,
      external_url: 'https://www.google.com/maps/dir/?api=1',
      external_label: 'Rute Google Maps Tujuan',
      notes: 'Tarif darat Rp 25rb (≤2 km) + Rp 15rb/km',
    },
  ],
  totals: {
    one_way_per_pax_idr: 2_240_000,
    two_way_per_pax_idr: 4_480_000,
    grand_total_idr: 2_240_000,
    economy_one_way_per_pax_idr: null,
  },
  quota: {
    year_month: '2026-12',
    monthly_limit: 250,
    calls_used: 3,
    calls_remaining: 247,
    api_configured: true,
  },
  google_maps_url: 'https://www.google.com/maps/dir/?api=1&travelmode=driving',
  google_flights_url: 'https://www.google.com/travel/flights?q=CGK+UPG',
  fallback_notice: null,
};

const trainResult: FlightEstimateCalculateResponse = {
  ...flightResult,
  dest_unit: sampleUnitsResponse.units[2],
  dest_airport: {
    iata_code: 'SUB',
    name: 'Bandar Udara Internasional Juanda',
    municipality: 'Surabaya / Sidoarjo',
    provinsi: 'Jawa Timur',
    island_group: 'jawa',
    airport_tier: 'large',
    latitude: -7.3798,
    longitude: 112.7869,
  },
  mode: 'train',
  can_compare_flight: true,
  legs: [
    {
      kind: 'train',
      label: 'Kereta Api (KAI Jawa)',
      from_name: 'Direktorat Jenderal Perbendaharaan',
      to_name: 'KPPN Surabaya I (A1)',
      from_lat: -6.1702,
      from_lon: 106.837,
      to_lat: -7.265,
      to_lon: 112.734,
      distance_km: 860,
      straight_distance_km: 661.5,
      cost_one_way_per_pax_idr: 910_000,
      min_cost_idr: 566_000,
      max_cost_idr: 910_000,
      airline: null,
      stops: null,
      duration_min: null,
      source: 'formula',
      cache_age_days: null,
      external_url: 'https://www.google.com/maps/dir/?api=1&travelmode=transit',
      external_label: 'Lihat Rute Transit Google Maps',
      notes: 'Estimasi Eksekutif: Rp 50rb + Rp 1.000/km',
    },
  ],
  totals: {
    one_way_per_pax_idr: 910_000,
    two_way_per_pax_idr: 1_820_000,
    grand_total_idr: 910_000,
    economy_one_way_per_pax_idr: 566_000,
  },
  google_flights_url: 'https://www.google.com/travel/flights?q=CGK+SUB',
};

describe('FlightEstimateTab', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    mockFetchUnits.mockResolvedValue(sampleUnitsResponse);
    mockFetchCache.mockResolvedValue({
      items: [],
      total_items: 0,
      stale_count: 0,
      quota: sampleUnitsResponse.quota,
    });
    mockFetchHistory.mockResolvedValue({
      items: [],
      total_items: 0,
    });
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new Error('No network in unit test')),
    );
  });

  it('loads units and only calculates on explicit Hitung Estimasi click, then updates 2-way & pax client-side', async () => {
    const user = userEvent.setup();
    mockCalculateEstimate.mockResolvedValue(flightResult);

    render(<FlightEstimateTab />);

    await waitFor(() => {
      expect(screen.getByText(/247\/250/)).toBeInTheDocument();
    });
    expect(mockCalculateEstimate).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Hitung Estimasi' }));

    await waitFor(() => {
      expect(screen.getByTestId('grand-total-idr')).toHaveTextContent('Rp 2.240.000');
    });
    expect(mockCalculateEstimate).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Penerbangan CGK → UPG')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Buka Rute di Google Maps/i })).toHaveAttribute(
      'href',
      flightResult.google_maps_url,
    );
    const flightLinks = screen.getAllByRole('link', { name: 'Cek di Google Flights ↗' });
    expect(flightLinks).toHaveLength(2);
    flightLinks.forEach((link) => {
      expect(link).toHaveAttribute('href', flightResult.google_flights_url);
    });

    // Toggle 2-Way and increment pax to 3 -> updates without extra API calls!
    await user.click(screen.getByRole('button', { name: /2 Arah/i }));
    await user.click(screen.getByRole('button', { name: 'Tambah jumlah orang' }));
    await user.click(screen.getByRole('button', { name: 'Tambah jumlah orang' }));

    expect(screen.getByTestId('pax-value')).toHaveTextContent('3 org');
    expect(screen.getByTestId('grand-total-idr')).toHaveTextContent('Rp 13.440.000');
    expect(mockCalculateEstimate).toHaveBeenCalledTimes(1);
  });

  it('supports comparing Java train route with flight and manual cache refresh', async () => {
    const user = userEvent.setup();
    mockCalculateEstimate
      .mockResolvedValueOnce(trainResult)
      .mockResolvedValueOnce({ ...flightResult, origin_unit: sampleUnitsResponse.units[0] });

    render(<FlightEstimateTab />);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Hitung Estimasi' })).toBeEnabled();
    });

    await user.click(screen.getByRole('button', { name: 'Hitung Estimasi' }));
    await waitFor(() => {
      expect(screen.getByText('Kereta Api (KAI Jawa)')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: 'Bandingkan dengan Pesawat' }));
    await waitFor(() => {
      expect(mockCalculateEstimate).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({ force_mode: 'flight' }),
      );
    });

    await user.click(screen.getByRole('button', { name: 'Sync / Refresh Harga' }));
    await waitFor(() => {
      expect(mockCalculateEstimate).toHaveBeenNthCalledWith(
        3,
        expect.objectContaining({ force_mode: 'flight', force_refresh: true }),
      );
    });
  });

  it('projects Indonesian coordinates cleanly and renders interactive map zoom controls', async () => {
    const user = userEvent.setup();
    mockCalculateEstimate.mockResolvedValue(flightResult);

    const proj = createIndonesiaProjection(null, 760, 400);
    const cgk = proj([106.6559, -6.1256]);
    const djj = proj([140.5164, -2.5769]);
    expect(cgk).not.toBeNull();
    expect(djj).not.toBeNull();
    expect(Math.hypot((djj?.[0] ?? 0) - (cgk?.[0] ?? 0), (djj?.[1] ?? 0) - (cgk?.[1] ?? 0))).toBeGreaterThan(200);

    const zoomTx = computeRouteZoomTransform(
      [cgk as [number, number], djj as [number, number]],
      760,
      400,
    );
    expect(zoomTx.k).toBeGreaterThanOrEqual(1);
    expect(zoomTx.k).toBeLessThanOrEqual(8);

    const skyArc = buildCurvedArc(100, 200, 300, 220);
    const railPath = buildGroundPath(100, 200, 300, 220, true);
    expect(skyArc.midY).toBeLessThan(210);
    expect(railPath.midY).toBeGreaterThanOrEqual(210);

    render(<FlightEstimateTab />);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Hitung Estimasi' })).toBeEnabled();
    });

    expect(screen.getByRole('button', { name: 'Perbesar peta' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Perkecil peta' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Fokus Rute' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Indonesia' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Perbesar peta' }));
    await user.click(screen.getByRole('button', { name: 'Fokus Rute' }));
    await user.click(screen.getByRole('button', { name: 'Indonesia' }));
  });

  it('shows >7d stale cache warning button, viewable saved cache, and restores session history without API calls', async () => {
    const user = userEvent.setup();
    const staleResult: FlightEstimateCalculateResponse = {
      ...flightResult,
      legs: flightResult.legs.map((leg) =>
        leg.kind === 'flight'
          ? { ...leg, source: 'cache', cache_age_days: 12, is_stale: true }
          : leg,
      ),
    };
    mockCalculateEstimate.mockResolvedValueOnce(staleResult);
    mockFetchCache.mockResolvedValue({
      items: [
        {
          id: 7,
          origin_iata: 'CGK',
          origin_airport_name: 'Soekarno-Hatta',
          dest_iata: 'UPG',
          dest_airport_name: 'Sultan Hasanuddin',
          target_date: '2027-01-06',
          provider: 'serpapi',
          min_price_idr: 1_500_000,
          median_price_idr: 1_800_000,
          max_price_idr: 2_100_000,
          cheapest_airline: 'Garuda Indonesia',
          stops: 0,
          duration_min: 145,
          fetched_at: '2026-11-29T10:00:00Z',
          age_days: 12,
          is_stale: true,
        },
      ],
      total_items: 1,
      stale_count: 1,
      quota: sampleUnitsResponse.quota,
    });
    mockRefreshCache.mockResolvedValue({
      item: {
        id: 7,
        origin_iata: 'CGK',
        origin_airport_name: 'Soekarno-Hatta',
        dest_iata: 'UPG',
        dest_airport_name: 'Sultan Hasanuddin',
        target_date: '2027-01-06',
        provider: 'serpapi',
        min_price_idr: 1_550_000,
        median_price_idr: 1_820_000,
        max_price_idr: 2_150_000,
        cheapest_airline: 'Garuda Indonesia',
        stops: 0,
        duration_min: 145,
        fetched_at: '2026-12-11T10:00:00Z',
        age_days: 0,
        is_stale: false,
      },
      source: 'live',
      fallback_notice: null,
      quota: { ...sampleUnitsResponse.quota, calls_used: 4, calls_remaining: 246 },
    });
    mockFetchHistory.mockResolvedValue({
      items: [
        {
          id: 99,
          origin_unit_key: 'kp-1',
          origin_unit_name: 'Direktorat Jenderal Perbendaharaan',
          dest_unit_key: 'abk-101',
          dest_unit_name: 'KPPN Makassar I (A1)',
          origin_iata: 'CGK',
          dest_iata: 'UPG',
          mode: 'flight',
          trip_direction: 'two_way',
          pax: 2,
          target_date: '2027-01-06',
          one_way_per_pax_idr: 2_240_000,
          grand_total_idr: 8_960_000,
          created_at: '2026-12-11T10:00:00Z',
          snapshot: staleResult,
        },
      ],
      total_items: 1,
    });

    render(<FlightEstimateTab />);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Hitung Estimasi' })).toBeEnabled();
    });

    await user.click(screen.getByRole('button', { name: 'Hitung Estimasi' }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Perbarui Harga (1 Kuota)' })).toBeInTheDocument();
    });

    // View Saved Cache panel and manually refresh stale row
    await user.click(screen.getByRole('button', { name: /Cache Tarif Tersimpan/i }));
    expect(screen.getByText(/Umur 12 hari/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Perbarui (>7h)' }));
    await waitFor(() => {
      expect(mockRefreshCache).toHaveBeenCalledWith(7);
    });

    // View Session History and restore without hitting calculate API again
    await user.click(screen.getByRole('button', { name: /Riwayat Sesi/i }));
    await user.click(screen.getByRole('button', { name: 'Pulihkan' }));
    await waitFor(() => {
      expect(screen.getByTestId('grand-total-idr')).toHaveTextContent('Rp 8.960.000');
    });
    expect(mockCalculateEstimate).toHaveBeenCalledTimes(1);
  });

  it('allows customizing land formula and SBM maximum price cap', async () => {
    const user = userEvent.setup();
    mockCalculateEstimate.mockResolvedValue(flightResult);

    render(<FlightEstimateTab />);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Hitung Estimasi' })).toBeEnabled();
    });

    await user.click(screen.getByRole('button', { name: /Formula Darat & SBM/i }));
    const maxInputs = screen.getAllByPlaceholderText('Tanpa batas');
    await user.clear(maxInputs[0]);
    await user.type(maxInputs[0], '250000');

    await user.click(screen.getByRole('button', { name: 'Simpan Formula' }));
    expect(screen.getByText('Kustom')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Hitung Estimasi' }));
    await waitFor(() => {
      expect(mockCalculateEstimate).toHaveBeenCalledWith(
        expect.objectContaining({
          land_formula: expect.objectContaining({
            car_max_idr: 250000,
          }),
        }),
      );
    });
  });
});
