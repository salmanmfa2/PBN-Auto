import { useState } from 'react';
import type { PelantikanAgendaFields } from '../../../types';

const LEVEL_OPTIONS = ['Administrator', 'Tinggi Pratama'];
const PRESET_DRESSCODES = ['Wastra Nusantara', 'PSL Lengkap'];

interface AgendaFieldsFormProps {
  fields: PelantikanAgendaFields;
  onChange: (key: keyof PelantikanAgendaFields, value: string) => void;
  autoFocus?: boolean;
}

export function AgendaFieldsForm({
  fields,
  onChange,
  autoFocus = false,
}: AgendaFieldsFormProps) {
  const inputClass = 'input mt-1.5';
  const [isOtherDresscode, setIsOtherDresscode] = useState(
    Boolean(fields.dresscode) && !PRESET_DRESSCODES.includes(fields.dresscode),
  );

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
        Tanggal pelantikan
        <input
          required
          type="date"
          autoFocus={autoFocus}
          value={fields.tanggal_pelantikan}
          onChange={(event) => onChange('tanggal_pelantikan', event.target.value)}
          className={`${inputClass} normal-case`}
        />
      </label>
      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
        Jam pelantikan
        <input
          required
          type="time"
          value={fields.jam_pelantikan}
          onChange={(event) => onChange('jam_pelantikan', event.target.value)}
          className={`${inputClass} normal-case`}
        />
      </label>
      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 sm:col-span-2">
        Nomor ND undangan pelantikan
        <input
          required
          maxLength={255}
          value={fields.nd_undangan_pelantikan}
          onChange={(event) => onChange('nd_undangan_pelantikan', event.target.value)}
          className={`${inputClass} normal-case`}
        />
      </label>
      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
        Tanggal ND undangan
        <input
          required
          type="date"
          value={fields.tanggal_nd_undangan_pelantikan}
          onChange={(event) => onChange('tanggal_nd_undangan_pelantikan', event.target.value)}
          className={`${inputClass} normal-case`}
        />
      </label>
      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
        Level jabatan
        <select
          required
          value={fields.level_jabatan}
          onChange={(event) => onChange('level_jabatan', event.target.value)}
          className={`${inputClass} normal-case`}
        >
          <option value="" disabled>Pilih level jabatan</option>
          {fields.level_jabatan && !LEVEL_OPTIONS.includes(fields.level_jabatan) && (
            <option value={fields.level_jabatan}>{fields.level_jabatan} (saat ini)</option>
          )}
          <option value="Administrator">Administrator</option>
          <option value="Tinggi Pratama">Tinggi Pratama</option>
        </select>
      </label>
      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 sm:col-span-2">
        Dresscode
        <select
          required
          value={isOtherDresscode ? 'other' : fields.dresscode}
          onChange={(event) => {
            if (event.target.value === 'other') {
              setIsOtherDresscode(true);
              if (PRESET_DRESSCODES.includes(fields.dresscode)) onChange('dresscode', '');
              return;
            }
            setIsOtherDresscode(false);
            onChange('dresscode', event.target.value);
          }}
          className={`${inputClass} normal-case`}
        >
          <option value="" disabled>Pilih dresscode</option>
          <option value="Wastra Nusantara">Wastra Nusantara</option>
          <option value="PSL Lengkap">PSL Lengkap</option>
          <option value="other">Lainnya (isi sendiri)</option>
        </select>
      </label>
      {isOtherDresscode && (
        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 sm:col-span-2">
          Dresscode lainnya
          <input
            required
            maxLength={1000}
            value={fields.dresscode}
            onChange={(event) => onChange('dresscode', event.target.value)}
            className={`${inputClass} normal-case`}
            placeholder="Masukkan dresscode"
          />
        </label>
      )}
    </div>
  );
}
