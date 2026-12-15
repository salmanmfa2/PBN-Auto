import { useState } from 'react';
import type { MpkDocumentRecord } from '../../../types';
import { PasswordToggleButton } from './PasswordToggleButton';

interface MpkFormVersionFieldsProps {
  sourceOptions: MpkDocumentRecord[];
  versionSourceId: number | '';
  onChangeVersionSourceId: (value: number | '') => void;
  versionPassword: string;
  onChangeVersionPassword: (value: string) => void;
}

export function MpkFormVersionFields({
  sourceOptions,
  versionSourceId,
  onChangeVersionSourceId,
  versionPassword,
  onChangeVersionPassword,
}: MpkFormVersionFieldsProps) {
  const [showVersionPassword, setShowVersionPassword] = useState(false);
  const selectedSource = sourceOptions.find((record) => record.id === versionSourceId);

  return (
    <>
      <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 md:col-span-2">
        Dokumen Sumber
        <select
          required
          value={versionSourceId}
          onChange={(event) => {
            onChangeVersionSourceId(event.target.value ? Number(event.target.value) : '');
            onChangeVersionPassword('');
            setShowVersionPassword(false);
          }}
          className="input mt-1.5 normal-case"
        >
          {sourceOptions.length === 0 && <option value="">Tidak ada dokumen aktif</option>}
          {sourceOptions.map((record) => (
            <option key={record.id} value={record.id}>
              {record.name} — {record.version_label} — {record.cluster_display}
              {record.high_security_encryption ? ' — Enkripsi Tinggi' : ''}
            </option>
          ))}
        </select>
      </label>

      {selectedSource?.high_security_encryption && (
        <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 md:col-span-2">
          Password Dokumen Sumber
          <div className="relative mt-1.5">
            <input
              type={showVersionPassword ? 'text' : 'password'}
              required
              autoComplete="current-password"
              value={versionPassword}
              onChange={(event) => onChangeVersionPassword(event.target.value)}
              className="input pr-10 normal-case"
              placeholder="Masukkan password dokumen sumber"
            />
            <PasswordToggleButton
              visible={showVersionPassword}
              onToggle={() => setShowVersionPassword((prev) => !prev)}
            />
          </div>
        </label>
      )}
    </>
  );
}
