import { act, renderHook, waitFor } from '@testing-library/react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as pelantikanApi from '../../../services/api/pelantikan';
import type { PelantikanAgendaDetail, PelantikanAgendaSummary } from '../../../types';
import { usePelantikanAgenda } from '../hooks/usePelantikanAgenda';
import { usePelantikanDocuments } from '../hooks/usePelantikanDocuments';
import { usePelantikanSelection } from '../hooks/usePelantikanSelection';
import { usePelantikanWorkbook } from '../hooks/usePelantikanWorkbook';
import { useRosterColumnResize } from '../hooks/useRosterColumnResize';
import {
  ROSTER_COLUMN_WIDTHS,
  ROSTER_COLUMN_WIDTHS_STORAGE_KEY,
} from '../utils/rosterColumns';

const navigateMock = vi.fn();

vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-router-dom')>();
  return {
    ...actual,
    useNavigate: () => navigateMock,
  };
});

vi.mock('../../../services/api/pelantikan', () => ({
  listPelantikanAgendas: vi.fn(),
  createPelantikanAgenda: vi.fn(),
  getPelantikanAgenda: vi.fn(),
  updatePelantikanAgenda: vi.fn(),
  deletePelantikanAgenda: vi.fn(),
  listPelantikanWorkbookSheets: vi.fn(),
  uploadPelantikanExcelWithStrategy: vi.fn(),
  savePelantikanPeople: vi.fn(),
  generateSelectedPelantikanDocuments: vi.fn(),
  generatePelantikanAppendix: vi.fn(),
  exportPelantikanMonitoring: vi.fn(),
  downloadPelantikanDocuments: vi.fn(),
  downloadPelantikanAppendix: vi.fn(),
  downloadPelantikanMonitoring: vi.fn(),
}));

const sampleDetail: PelantikanAgendaDetail = {
  id: 'ag-1',
  tanggal_pelantikan: '2026-09-01T00:00:00+07:00',
  hari_pelantikan: 'Selasa',
  nd_undangan_pelantikan: 'ND-01/PB/2026',
  tanggal_nd_undangan_pelantikan: '2026-08-25T00:00:00+07:00',
  jam_pelantikan: '09:00',
  dresscode: 'Wastra Nusantara',
  level_jabatan: 'Administrator',
  status: 'ready',
  workflow_mode: 'all_sheets',
  import_strategy: 'all_sheets',
  uploaded_filename: 'roster.xlsx',
  uploaded_sheet: 'Semua sheet',
  last_generated_at: null,
  created_at: '2026-08-20T00:00:00Z',
  updated_at: '2026-08-20T00:00:00Z',
  people: [
    {
      id: 1,
      row_number: 1,
      source_no: '1',
      source_sheet: 'Mutasi',
      source_row_number: 4,
      source_nama_nip: 'Andi / 19900101',
      source_jabatan_saat_ini: 'Pelaksana',
      source_usul_jabatan_baru: 'Kasi',
      nip: '19900101',
      nama: 'Andi',
      jabatan: 'Analis',
      unit_eselon_ii: 'Unit Alpha',
      unit_kerja_id: 1,
      unit_city: 'Jakarta',
      eselon: 'III',
      lookup_status: 'matched',
      selected: true,
      modality: 'daring',
    },
    {
      id: 2,
      row_number: 2,
      source_no: '2',
      source_sheet: 'Promosi',
      source_row_number: 5,
      source_nama_nip: 'Andi Dup / 19900101',
      source_jabatan_saat_ini: 'Pelaksana',
      source_usul_jabatan_baru: 'Kasi',
      nip: '19900101',
      nama: 'Andi Dup',
      jabatan: 'Analis',
      unit_eselon_ii: 'Unit Alpha',
      unit_kerja_id: 1,
      unit_city: 'Jakarta',
      eselon: 'III',
      lookup_status: 'duplicate',
      selected: false,
      modality: null,
    },
    {
      id: 3,
      row_number: 3,
      source_no: 'Pendamping I',
      source_sheet: 'Promosi',
      source_row_number: 6,
      source_nama_nip: 'Budi / 19880202',
      source_jabatan_saat_ini: 'Kabid',
      source_usul_jabatan_baru: 'Kabid',
      nip: '19880202',
      nama: 'Budi',
      jabatan: 'Kabid',
      unit_eselon_ii: 'Unit Beta',
      unit_kerja_id: 2,
      unit_city: 'Bandung',
      eselon: 'III',
      lookup_status: 'matched',
      selected: true,
      modality: 'luring',
    },
  ],
};

describe('pelantikan hooks', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
  });

  describe('useRosterColumnResize', () => {
    it('loads stored widths, surfaces invalid storage errors, resizes via keyboard, and resets', () => {
      window.localStorage.setItem(ROSTER_COLUMN_WIDTHS_STORAGE_KEY, 'not-json');
      const { result: errorResult } = renderHook(() => useRosterColumnResize());
      expect(errorResult.current.columnWidthError).toContain(
        'Lebar kolom tersimpan tidak dapat dimuat',
      );

      window.localStorage.setItem(
        ROSTER_COLUMN_WIDTHS_STORAGE_KEY,
        JSON.stringify({ ...ROSTER_COLUMN_WIDTHS, nip: 200 }),
      );
      const { result } = renderHook(() => useRosterColumnResize());
      expect(result.current.columnWidthError).toBeNull();
      expect(result.current.visibleRosterColumnWidths.nip).toBe(200);
      expect(result.current.visibleRosterColumnKeys).toHaveLength(13);

      act(() => {
        result.current.handleColumnResizeKeyDown('nip', {
          key: 'ArrowRight',
          preventDefault: vi.fn(),
        } as unknown as ReactKeyboardEvent<HTMLDivElement>);
      });
      expect(result.current.visibleRosterColumnWidths.nip).toBe(212);

      act(() => {
        result.current.toggleLiteView();
      });
      expect(result.current.isLiteView).toBe(true);
      expect(result.current.visibleRosterColumnKeys).toHaveLength(8);

      act(() => {
        result.current.resetColumnWidths();
      });
      expect(result.current.visibleRosterColumnWidths.nip).toBe(ROSTER_COLUMN_WIDTHS.nip);
    });
  });

  describe('usePelantikanAgenda', () => {
    it('loads history list, creates an all_sheets agenda, and deletes history items', async () => {
      const summary: PelantikanAgendaSummary = {
        ...sampleDetail,
        people_count: 3,
        selected_count: 1,
      };
      vi.mocked(pelantikanApi.listPelantikanAgendas).mockResolvedValue([summary]);
      vi.mocked(pelantikanApi.createPelantikanAgenda).mockResolvedValue({
        ...sampleDetail,
        id: 'created-99',
      });
      vi.mocked(pelantikanApi.deletePelantikanAgenda).mockResolvedValue(undefined);
      const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);

      const onAgendaLoaded = vi.fn();
      const { result } = renderHook(() => usePelantikanAgenda({ onAgendaLoaded }));

      await waitFor(() => expect(result.current.isLoading).toBe(false));
      expect(result.current.agendas).toHaveLength(1);
      expect(onAgendaLoaded).toHaveBeenCalledWith(null);

      act(() => {
        result.current.openCreateModal();
        result.current.updateFields('nd_undangan_pelantikan', 'ND-NEW/2026');
      });
      expect(result.current.isCreateModalOpen).toBe(true);

      await act(async () => {
        await result.current.createAgenda();
      });
      expect(pelantikanApi.createPelantikanAgenda).toHaveBeenCalledWith(
        expect.objectContaining({ nd_undangan_pelantikan: 'ND-NEW/2026' }),
        'all_sheets',
      );
      expect(navigateMock).toHaveBeenCalledWith('/undangan-pelantikan/created-99');

      await act(async () => {
        await result.current.deleteHistoryAgenda(summary);
      });
      expect(confirmSpy).toHaveBeenCalled();
      expect(result.current.agendas).toHaveLength(0);
      expect(result.current.notice).toBe('Agenda berhasil dihapus dari riwayat.');
    });

    it('loads detail, saves edits, and cancels unsaved edits', async () => {
      vi.mocked(pelantikanApi.getPelantikanAgenda).mockResolvedValue(sampleDetail);
      vi.mocked(pelantikanApi.updatePelantikanAgenda).mockResolvedValue(sampleDetail);

      const onAgendaLoaded = vi.fn();
      const { result } = renderHook(() => usePelantikanAgenda({
        agendaId: 'ag-1',
        onAgendaLoaded,
      }));

      await waitFor(() => expect(result.current.isLoading).toBe(false));
      expect(result.current.agenda?.id).toBe('ag-1');
      expect(onAgendaLoaded).toHaveBeenCalledWith(sampleDetail);

      act(() => {
        result.current.setIsEditingAgenda(true);
        result.current.updateFields('dresscode', 'Batik');
      });
      act(() => {
        result.current.cancelEditAgenda();
      });
      expect(result.current.isEditingAgenda).toBe(false);
      expect(result.current.fields.dresscode).toBe('Wastra Nusantara');

      act(() => {
        result.current.setIsEditingAgenda(true);
        result.current.updateFields('dresscode', 'PSL Lengkap');
      });
      await act(async () => {
        await result.current.saveAgenda();
      });
      expect(pelantikanApi.updatePelantikanAgenda).toHaveBeenCalledWith(
        'ag-1',
        expect.objectContaining({ dresscode: 'PSL Lengkap' }),
      );
      expect(result.current.notice).toBe('Detail agenda berhasil disimpan.');
    });
  });

  describe('usePelantikanWorkbook', () => {
    it('inspects sheets on file selection and uploads selected sheets after saving fields', async () => {
      vi.mocked(pelantikanApi.listPelantikanWorkbookSheets).mockResolvedValue(['Mutasi', 'Promosi']);
      vi.mocked(pelantikanApi.updatePelantikanAgenda).mockResolvedValue(sampleDetail);
      vi.mocked(pelantikanApi.uploadPelantikanExcelWithStrategy).mockResolvedValue({
        selected_sheet: 'Mutasi',
        row_count: 12,
        people: sampleDetail.people,
        processed_sheets: ['Mutasi'],
        skipped_sheets: ['Kosong'],
        duplicate_count: 1,
      });
      vi.mocked(pelantikanApi.getPelantikanAgenda).mockResolvedValue(sampleDetail);

      const setError = vi.fn();
      const setNotice = vi.fn();
      const onWorkbookUploaded = vi.fn();
      const file = new File(['xlsx'], 'roster.xlsx');

      const { result } = renderHook(() => usePelantikanWorkbook({
        agendaId: 'ag-1',
        fields: {
          tanggal_pelantikan: '2026-09-01',
          nd_undangan_pelantikan: 'ND-01/PB/2026',
          tanggal_nd_undangan_pelantikan: '2026-08-25',
          jam_pelantikan: '09:00',
          dresscode: 'Wastra Nusantara',
          level_jabatan: 'Administrator',
        },
        isEditingAgenda: false,
        setError,
        setNotice,
        onWorkbookUploaded,
      }));

      act(() => {
        result.current.changeImportStrategy('selected_sheets');
      });
      act(() => {
        result.current.selectWorkbookFile(file);
      });

      await waitFor(() => expect(result.current.availableSheets).toEqual(['Mutasi', 'Promosi']));
      expect(setNotice).toHaveBeenCalledWith(
        '2 sheet ditemukan. Pilih sheet yang ingin digabung.',
      );

      act(() => {
        result.current.toggleSelectedSheet('Mutasi', true);
      });

      await act(async () => {
        await result.current.uploadWorkbook();
      });

      expect(pelantikanApi.updatePelantikanAgenda).toHaveBeenCalledTimes(1);
      expect(pelantikanApi.uploadPelantikanExcelWithStrategy).toHaveBeenCalledWith(
        'ag-1',
        file,
        'selected_sheets',
        ['Mutasi'],
      );
      expect(onWorkbookUploaded).toHaveBeenCalledWith(sampleDetail);
      expect(setNotice).toHaveBeenLastCalledWith(
        '12 baris pegawai dari 1 sheet roster diproses (Mutasi). 1 baris NIP duplikat ditandai; kemunculan pertama yang dapat dipilih. Sheet dilewati: Kosong.',
      );
    });
  });

  describe('usePelantikanSelection', () => {
    it('guards duplicate NIP selection, cleans pendamping, and persists choices', async () => {
      const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
      vi.mocked(pelantikanApi.savePelantikanPeople).mockResolvedValue({
        ...sampleDetail,
        people: sampleDetail.people.map((person) => (
          person.id === 3 ? { ...person, selected: false, modality: null } : person
        )),
      });

      const setError = vi.fn();
      const setNotice = vi.fn();
      const onChoicesSaved = vi.fn();

      const { result } = renderHook(() => usePelantikanSelection({
        agendaId: 'ag-1',
        agenda: sampleDetail,
        setError,
        setNotice,
        onChoicesSaved,
      }));

      act(() => {
        result.current.syncChoicesFromAgenda(sampleDetail, { markPendampingDirty: true });
      });

      expect(result.current.choicesDirty).toBe(true);
      expect(result.current.selectedCount).toBe(1);
      expect(result.current.choices[3]).toEqual({ selected: false, modality: null });

      act(() => {
        result.current.changeChoice(2, true);
      });
      expect(alertSpy).toHaveBeenCalledWith(
        'NIP yang sama sudah dipilih pada baris lain. Pilih salah satu baris saja.',
      );
      expect(result.current.choices[2].selected).toBe(false);

      await act(async () => {
        await result.current.saveChoices();
      });
      expect(pelantikanApi.savePelantikanPeople).toHaveBeenCalledTimes(1);
      expect(onChoicesSaved).toHaveBeenCalledTimes(1);
      expect(result.current.choicesDirty).toBe(false);
      expect(setNotice).toHaveBeenCalledWith('Pilihan pegawai berhasil disimpan.');
    });
  });

  describe('usePelantikanDocuments', () => {
    it('builds groups, respects exclusions, and runs ND/appendix/monitoring exports', async () => {
      const docxBlob = new Blob(['docx'], {
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      });
      const appendixBlob = new Blob(['appendix']);
      const monitoringBlob = new Blob(['xlsx']);
      vi.mocked(pelantikanApi.generateSelectedPelantikanDocuments).mockResolvedValue(docxBlob);
      vi.mocked(pelantikanApi.getPelantikanAgenda).mockResolvedValue(sampleDetail);
      vi.mocked(pelantikanApi.generatePelantikanAppendix).mockResolvedValue(appendixBlob);
      vi.mocked(pelantikanApi.exportPelantikanMonitoring).mockResolvedValue(monitoringBlob);

      const setError = vi.fn();
      const setNotice = vi.fn();
      const onAgendaRefreshed = vi.fn();

      const { result } = renderHook(() => usePelantikanDocuments({
        agendaId: 'ag-1',
        agenda: sampleDetail,
        choices: {
          1: { selected: true, modality: 'daring' },
          2: { selected: false, modality: null },
          3: { selected: false, modality: null },
        },
        choicesDirty: false,
        setError,
        setNotice,
        onAgendaRefreshed,
      }));

      expect(result.current.previewGroups).toHaveLength(1);
      expect(result.current.selectedDownloadPersonIds).toEqual([1]);

      const groupKey = result.current.downloadableDocumentGroups[0].key;
      act(() => {
        result.current.toggleDocumentDownload(groupKey);
      });
      expect(result.current.selectedDownloadGroups).toHaveLength(0);

      act(() => {
        result.current.toggleDocumentDownload(groupKey);
      });

      await act(async () => {
        await result.current.generateDocuments();
      });
      expect(pelantikanApi.downloadPelantikanDocuments).toHaveBeenCalledWith(
        docxBlob,
        'undangan_pelantikan_2026-09-01T00:00:00+07:00.docx',
      );
      expect(onAgendaRefreshed).toHaveBeenCalledWith(sampleDetail);
      expect(setNotice).toHaveBeenCalledWith('Dokumen ND berhasil dibuat dan diunduh.');

      await act(async () => {
        await result.current.generateAppendix();
        await result.current.exportMonitoring();
      });
      expect(pelantikanApi.downloadPelantikanAppendix).toHaveBeenCalledWith(
        appendixBlob,
        'lampiran_nd_pengantar_2026-09-01T00:00:00+07:00.docx',
      );
      expect(pelantikanApi.downloadPelantikanMonitoring).toHaveBeenCalledWith(
        monitoringBlob,
        'monitoring_pelantikan_2026-09-01T00:00:00+07:00.xlsx',
      );
    });
  });
});
