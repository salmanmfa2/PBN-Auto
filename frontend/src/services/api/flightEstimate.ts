import axios from 'axios';
import type {
  FlightApiQuota,
  FlightEstimateCalculateRequest,
  FlightEstimateCalculateResponse,
  FlightEstimateHistoryListResponse,
  FlightEstimateUnitsResponse,
  FlightPriceCacheListResponse,
  FlightPriceCacheRefreshResponse,
} from '../../features/flight_estimate/types';
import { api } from './client';

function extractErrorMessage(error: unknown, fallback: string): Error {
  if (axios.isAxiosError<{ detail?: unknown }>(error)) {
    const detail = error.response?.data?.detail;
    if (typeof detail === 'string' && detail.trim()) {
      return new Error(detail.trim());
    }
  }
  if (error instanceof Error && error.message.trim()) {
    return error;
  }
  return new Error(fallback);
}

export async function fetchFlightEstimateUnits(): Promise<FlightEstimateUnitsResponse> {
  try {
    const { data } = await api.get<FlightEstimateUnitsResponse>(
      '/insights/pbn/database/flight-estimate/units',
    );
    return data;
  } catch (error: unknown) {
    throw extractErrorMessage(error, 'Gagal memuat daftar unit kerja.');
  }
}

export async function calculateFlightEstimate(
  payload: FlightEstimateCalculateRequest,
): Promise<FlightEstimateCalculateResponse> {
  try {
    const { data } = await api.post<FlightEstimateCalculateResponse>(
      '/insights/pbn/database/flight-estimate/calculate',
      payload,
    );
    return data;
  } catch (error: unknown) {
    throw extractErrorMessage(error, 'Gagal menghitung estimasi biaya perjalanan.');
  }
}

export async function fetchFlightEstimateQuota(): Promise<FlightApiQuota> {
  try {
    const { data } = await api.get<FlightApiQuota>(
      '/insights/pbn/database/flight-estimate/quota',
    );
    return data;
  } catch (error: unknown) {
    throw extractErrorMessage(error, 'Gagal memuat kuota API penerbangan.');
  }
}

export async function fetchFlightPriceCache(): Promise<FlightPriceCacheListResponse> {
  try {
    const { data } = await api.get<FlightPriceCacheListResponse>(
      '/insights/pbn/database/flight-estimate/cache',
    );
    return data;
  } catch (error: unknown) {
    throw extractErrorMessage(error, 'Gagal memuat cache tarif penerbangan.');
  }
}

export async function refreshFlightPriceCacheEntry(
  cacheId: number,
): Promise<FlightPriceCacheRefreshResponse> {
  try {
    const { data } = await api.post<FlightPriceCacheRefreshResponse>(
      `/insights/pbn/database/flight-estimate/cache/${encodeURIComponent(cacheId)}/refresh`,
    );
    return data;
  } catch (error: unknown) {
    throw extractErrorMessage(error, 'Gagal memperbarui tarif cache.');
  }
}

export async function deleteFlightPriceCacheEntry(cacheId: number): Promise<void> {
  try {
    await api.delete(
      `/insights/pbn/database/flight-estimate/cache/${encodeURIComponent(cacheId)}`,
    );
  } catch (error: unknown) {
    throw extractErrorMessage(error, 'Gagal menghapus entri cache tarif.');
  }
}

export async function fetchFlightEstimateHistory(): Promise<FlightEstimateHistoryListResponse> {
  try {
    const { data } = await api.get<FlightEstimateHistoryListResponse>(
      '/insights/pbn/database/flight-estimate/history',
    );
    return data;
  } catch (error: unknown) {
    throw extractErrorMessage(error, 'Gagal memuat riwayat sesi estimasi.');
  }
}

export async function deleteFlightEstimateHistoryItem(historyId: number): Promise<void> {
  try {
    await api.delete(
      `/insights/pbn/database/flight-estimate/history/${encodeURIComponent(historyId)}`,
    );
  } catch (error: unknown) {
    throw extractErrorMessage(error, 'Gagal menghapus item riwayat.');
  }
}

export async function clearFlightEstimateHistory(): Promise<void> {
  try {
    await api.delete('/insights/pbn/database/flight-estimate/history');
  } catch (error: unknown) {
    throw extractErrorMessage(error, 'Gagal membersihkan riwayat sesi.');
  }
}
