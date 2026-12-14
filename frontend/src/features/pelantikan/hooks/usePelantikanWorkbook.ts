import { useCallback, useState } from 'react';
import * as pelantikanApi from '../../../services/api/pelantikan';
import type {
  PelantikanAgendaDetail,
  PelantikanAgendaFields,
  PelantikanImportStrategy,
} from '../../../types';
import { getErrorMessage } from '../utils/pelantikanHelpers';

export interface UsePelantikanWorkbookOptions {
  agendaId?: string;
  fields: PelantikanAgendaFields;
  isEditingAgenda: boolean;
  setError: (error: string | null) => void;
  setNotice: (notice: string | null) => void;
  onWorkbookUploaded: (refreshed: PelantikanAgendaDetail) => void;
}

function describeSheetInspection(
  sheetCount: number,
  importStrategy: PelantikanImportStrategy,
): string {
  switch (importStrategy) {
    case 'isolated_sheets':
      return `${sheetCount} sheet ditemukan. Masing-masing akan diproses terpisah.`;
    case 'selected_sheets':
      return `${sheetCount} sheet ditemukan. Pilih sheet yang ingin digabung.`;
    case 'single_sheet':
      return `${sheetCount} sheet ditemukan. Pilih satu sheet untuk diproses.`;
    default:
      return `${sheetCount} sheet ditemukan. Semua sheet akan digabung.`;
  }
}

export function usePelantikanWorkbook({
  agendaId,
  fields,
  isEditingAgenda,
  setError,
  setNotice,
  onWorkbookUploaded,
}: UsePelantikanWorkbookOptions) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [availableSheets, setAvailableSheets] = useState<string[]>([]);
  const [selectedSheet, setSelectedSheet] = useState('');
  const [selectedSheets, setSelectedSheets] = useState<string[]>([]);
  const [importStrategy, setImportStrategy] = useState<PelantikanImportStrategy>('all_sheets');
  const [isLoadingSheets, setIsLoadingSheets] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const syncFromLoadedAgenda = useCallback((loadedAgenda: PelantikanAgendaDetail | null) => {
    setImportStrategy(loadedAgenda ? loadedAgenda.import_strategy : 'all_sheets');
    setSelectedFile(null);
    setAvailableSheets([]);
    setSelectedSheet('');
    setSelectedSheets([]);
  }, []);

  const changeImportStrategy = useCallback((nextStrategy: PelantikanImportStrategy) => {
    setImportStrategy(nextStrategy);
    setSelectedSheet(
      nextStrategy === 'single_sheet' && availableSheets.length === 1
        ? availableSheets[0]
        : '',
    );
    setSelectedSheets([]);
    setNotice(null);
  }, [availableSheets, setNotice]);

  const toggleSelectedSheet = useCallback((sheet: string, checked: boolean) => {
    setSelectedSheets((current) => (
      checked
        ? current.includes(sheet) ? current : [...current, sheet]
        : current.filter((selected) => selected !== sheet)
    ));
  }, []);

  const chooseWorkbookSheet = useCallback(async (fileToInspect = selectedFile) => {
    if (!agendaId || !fileToInspect || isEditingAgenda) return;
    setError(null);
    setNotice(null);
    setAvailableSheets([]);
    setSelectedSheet('');
    setSelectedSheets([]);
    setIsLoadingSheets(true);
    try {
      const sheets = await pelantikanApi.listPelantikanWorkbookSheets(agendaId, fileToInspect);
      setAvailableSheets(sheets);
      setSelectedSheet(
        importStrategy === 'single_sheet' && sheets.length === 1
          ? sheets[0]
          : '',
      );
      setNotice(describeSheetInspection(sheets.length, importStrategy));
    } catch (sheetError) {
      setAvailableSheets([]);
      setSelectedSheet('');
      setError(getErrorMessage(sheetError));
    } finally {
      setIsLoadingSheets(false);
    }
  }, [agendaId, importStrategy, isEditingAgenda, selectedFile, setError, setNotice]);

  const selectWorkbookFile = useCallback((file: File | null) => {
    setSelectedFile(file);
    setAvailableSheets([]);
    setSelectedSheet('');
    setSelectedSheets([]);
    setError(null);
    setNotice(null);
    if (file) {
      void chooseWorkbookSheet(file);
    }
  }, [chooseWorkbookSheet, setError, setNotice]);

  const uploadWorkbook = useCallback(async () => {
    if (!agendaId || !selectedFile || isEditingAgenda) return;
    setError(null);
    setNotice(null);
    setIsUploading(true);
    try {
      await pelantikanApi.updatePelantikanAgenda(agendaId, fields);
      const sheetNames = importStrategy === 'selected_sheets'
        ? availableSheets.filter((sheet) => selectedSheets.includes(sheet))
        : importStrategy === 'single_sheet' && selectedSheet
          ? [selectedSheet]
          : [];
      const result = await pelantikanApi.uploadPelantikanExcelWithStrategy(
        agendaId,
        selectedFile,
        importStrategy,
        sheetNames,
      );
      const refreshed = await pelantikanApi.getPelantikanAgenda(agendaId);
      setImportStrategy(refreshed.import_strategy);
      onWorkbookUploaded(refreshed);

      const importedSheets = `${result.processed_sheets.length} sheet roster ${
        importStrategy === 'isolated_sheets' ? 'diproses terpisah' : 'diproses'
      } (${result.processed_sheets.join(', ')})`;
      const duplicateNotice = result.duplicate_count
        ? ` ${result.duplicate_count} baris NIP duplikat ditandai; kemunculan pertama yang dapat dipilih.`
        : '';
      const skippedNotice = result.skipped_sheets.length
        ? ` Sheet dilewati: ${result.skipped_sheets.join(', ')}.`
        : '';
      setNotice(`${result.row_count} baris pegawai dari ${importedSheets}.${duplicateNotice}${skippedNotice}`);
    } catch (uploadError) {
      setError(getErrorMessage(uploadError));
    } finally {
      setIsUploading(false);
    }
  }, [
    agendaId,
    availableSheets,
    fields,
    importStrategy,
    isEditingAgenda,
    onWorkbookUploaded,
    selectedFile,
    selectedSheet,
    selectedSheets,
    setError,
    setNotice,
  ]);

  return {
    selectedFile,
    availableSheets,
    selectedSheet,
    setSelectedSheet,
    selectedSheets,
    toggleSelectedSheet,
    importStrategy,
    changeImportStrategy,
    isLoadingSheets,
    isUploading,
    syncFromLoadedAgenda,
    selectWorkbookFile,
    chooseWorkbookSheet,
    uploadWorkbook,
  };
}
