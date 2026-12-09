import { useCallback, useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SlotSelector } from '../components/SlotSelector';
import { UploadInspectPanel } from '../components/UploadInspectPanel';
import { VersionHistoryTable } from '../components/VersionHistoryTable';
import type {
  TemplateInspectionResponse,
  TemplateSlotDetailResponse,
  TemplateSlotSummary,
  TemplateVersionDetail,
} from '../types';

const slot: TemplateSlotSummary = {
  slot_key: 'pelantikan_nd_daring',
  display_name: 'ND Undangan Pelantikan (Daring)',
  module: 'Agenda Pelantikan',
  file_format: 'docx',
  default_filename: 'template_pelantikan_daring.docx',
  active_source: 'custom',
  active_version: {
    id: 2,
    slot_key: 'pelantikan_nd_daring',
    version_number: 2,
    original_filename: 'template-v2.docx',
    file_size_bytes: 2048,
    sha256: 'a'.repeat(64),
    validation_status: 'valid',
    is_active: true,
    notes: null,
    uploaded_by: 'admin',
    activated_by: 'admin',
    activated_at: null,
    created_at: '2026-12-08T12:00:00',
  },
  version_count: 2,
  contract: {
    required_placeholders: ['(nomor_nd)'],
    optional_placeholders: [],
    preserved_system_tokens: [],
    required_shape_ids: [],
    table_rules: [],
  },
};

const defaultSlot: TemplateSlotSummary = {
  ...slot,
  slot_key: 'pelantikan_nd_luring',
  display_name: 'ND Undangan Pelantikan (Luring)',
  active_source: 'bundled_default',
  active_version: null,
  default_filename: 'template_pelantikan_luring.docx',
};

describe('Template Studio', () => {
  it('renders grouped slot names with Custom vN and Default Bawaan badges', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(
      <SlotSelector
        slots={[slot, defaultSlot]}
        selectedSlotKey={slot.slot_key}
        storageConfigured={true}
        isLoading={false}
        onSelect={onSelect}
      />,
    );

    expect(screen.getByText('Agenda Pelantikan')).toBeInTheDocument();
    expect(screen.getByText('ND Undangan Pelantikan (Daring)')).toBeInTheDocument();
    expect(screen.getByText('ND Undangan Pelantikan (Luring)')).toBeInTheDocument();
    expect(screen.getByText('Custom v2')).toBeInTheDocument();
    expect(screen.getByText('Default Bawaan')).toBeInTheDocument();

    await user.click(screen.getByText('ND Undangan Pelantikan (Luring)'));
    expect(onSelect).toHaveBeenCalledWith('pelantikan_nd_luring');
  });

  it('blocks activation and upload when inspection reports missing required placeholders', async () => {
    const user = userEvent.setup();
    const uploadTemplate = vi.fn();
    const invalidInspection: TemplateInspectionResponse = {
      slot_key: slot.slot_key,
      original_filename: 'invalid.docx',
      file_format: 'docx',
      file_size_bytes: 1024,
      sha256: 'b'.repeat(64),
      validation_status: 'invalid',
      can_activate: false,
      detected_placeholders: [],
      missing_required_placeholders: ['(nomor_nd)', '(tanggal_nd)'],
      missing_optional_placeholders: [],
      missing_required_shape_ids: [],
      structural_checks: [],
      warnings: [],
      errors: ['Missing required placeholder.'],
    };

    function Harness() {
      const [inspection, setInspection] =
        useState<TemplateInspectionResponse | null>(null);
      const clearInspection = useCallback(() => setInspection(null), []);
      return (
        <UploadInspectPanel
          slot={slot}
          inspection={inspection}
          isInspecting={false}
          isUploading={false}
          inspectionError={null}
          uploadError={null}
          canEdit={true}
          inspectFile={async (_slotKey, file) => {
            setInspection({ ...invalidInspection, original_filename: file.name });
            return invalidInspection;
          }}
          uploadTemplate={uploadTemplate}
          clearInspection={clearInspection}
          onPreview={vi.fn()}
          isPreviewing={false}
        />
      );
    }

    const { container } = render(<Harness />);
    const fileInput = container.querySelector('input[type="file"]');
    expect(fileInput).not.toBeNull();
    await user.upload(
      fileInput as HTMLInputElement,
      new File(['invalid'], 'invalid.docx', {
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      }),
    );

    expect(await screen.findByText('Wajib hilang: (nomor_nd)')).toBeInTheDocument();
    expect(screen.getByText('Wajib hilang: (tanggal_nd)')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Aktifkan setelah unggah' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Unggah Versi' })).toBeDisabled();
  });

  it('asks for confirmation before rolling back a warning version', async () => {
    const user = userEvent.setup();
    const activateTemplate = vi.fn().mockResolvedValue(null);
    const warningVersion: TemplateVersionDetail = {
      id: 1,
      slot_key: 'pelantikan_nd_daring',
      version_number: 1,
      original_filename: 'template-v1.docx',
      file_size_bytes: 4096,
      sha256: 'c'.repeat(64),
      validation_status: 'warning',
      is_active: false,
      notes: null,
      uploaded_by: 'admin',
      activated_by: null,
      activated_at: null,
      created_at: '2026-12-08T11:00:00',
      detected_placeholders: [],
      structural_checks: [],
      warnings: ['Ada placeholder opsional yang tidak digunakan.'],
      errors: [],
    };
    const detail: TemplateSlotDetailResponse = {
      slot,
      versions: [warningVersion],
      audit_logs: [],
    };
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);

    render(
      <VersionHistoryTable
        slot={{ ...slot, active_source: 'custom' }}
        detail={detail}
        canEdit={true}
        isLoading={false}
        isActivating={false}
        isResetting={false}
        isDeleting={false}
        actionError={null}
        activateTemplate={activateTemplate}
        deleteTemplate={vi.fn()}
        resetToDefault={vi.fn()}
        downloadVersion={vi.fn()}
        onPreviewVersion={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Rollback' }));
    expect(confirm).toHaveBeenCalledWith(
      'Versi v1 memiliki peringatan. Tetap aktivasi?',
    );
    expect(activateTemplate).toHaveBeenCalledWith(
      'pelantikan_nd_daring',
      1,
      true,
    );

    confirm.mockReturnValue(false);
    await user.click(screen.getByRole('button', { name: 'Rollback' }));
    expect(activateTemplate).toHaveBeenCalledTimes(1);
  });
});
