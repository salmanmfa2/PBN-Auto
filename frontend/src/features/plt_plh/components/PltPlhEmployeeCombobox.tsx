import type { Dispatch, SetStateAction } from 'react';
import type { PltPlhEmployeeOption, PltPlhRecordFields } from '../../../types';

interface PltPlhEmployeeComboboxProps {
  fields: PltPlhRecordFields;
  setFields: Dispatch<SetStateAction<PltPlhRecordFields>>;
  employeeSearchQuery: string;
  setEmployeeSearchQuery: (value: string) => void;
  employeeOptions: PltPlhEmployeeOption[];
  isEmployeeSearchActive: boolean;
  setIsEmployeeSearchActive: (value: boolean) => void;
  isSearchingEmployees: boolean;
  employeeSearchError: string | null;
  activeEmployeeIndex: number;
  setActiveEmployeeIndex: Dispatch<SetStateAction<number>>;
  onSelectEmployee: (employee: PltPlhEmployeeOption) => void;
}

/** Accessible searchable combobox for selecting the acting official (Pejabat Pengganti). */
export function PltPlhEmployeeCombobox({
  fields,
  setFields,
  employeeSearchQuery,
  setEmployeeSearchQuery,
  employeeOptions,
  isEmployeeSearchActive,
  setIsEmployeeSearchActive,
  isSearchingEmployees,
  employeeSearchError,
  activeEmployeeIndex,
  setActiveEmployeeIndex,
  onSelectEmployee,
}: PltPlhEmployeeComboboxProps) {
  return (
    <div
      className="relative"
      onBlur={(event) => {
        if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) {
          setIsEmployeeSearchActive(false);
        }
      }}
    >
      <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
        Pejabat Pengganti
        <input
          required
          maxLength={2000}
          placeholder="Ketik nama atau NIP dari PBN Open..."
          role="combobox"
          aria-autocomplete="list"
          aria-haspopup="listbox"
          aria-expanded={isEmployeeSearchActive && employeeSearchQuery.trim().length >= 2}
          aria-controls="plt-plh-employee-options"
          aria-activedescendant={activeEmployeeIndex >= 0
            ? `plt-plh-employee-option-${activeEmployeeIndex}`
            : undefined}
          autoComplete="off"
          value={employeeSearchQuery}
          onFocus={() => setIsEmployeeSearchActive(true)}
          onChange={(event) => {
            const value = event.target.value;
            setEmployeeSearchQuery(value);
            setIsEmployeeSearchActive(true);
            setActiveEmployeeIndex(-1);
            setFields((current) => ({
              ...current,
              pejabat_pengganti: value,
              pejabat_pengganti_nip: null,
              jabatan_definitif_pengganti: '',
            }));
          }}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown' && employeeOptions.length > 0) {
              event.preventDefault();
              setActiveEmployeeIndex((current) => (current + 1) % employeeOptions.length);
            } else if (event.key === 'ArrowUp' && employeeOptions.length > 0) {
              event.preventDefault();
              setActiveEmployeeIndex((current) => (
                current <= 0 ? employeeOptions.length - 1 : current - 1
              ));
            } else if (event.key === 'Enter' && activeEmployeeIndex >= 0) {
              event.preventDefault();
              const employee = employeeOptions[activeEmployeeIndex];
              if (employee) onSelectEmployee(employee);
            } else if (event.key === 'Escape') {
              setIsEmployeeSearchActive(false);
            }
          }}
          className="input mt-1.5 normal-case"
        />
      </label>
      {fields.pejabat_pengganti_nip && (
        <p className="mt-1 font-mono text-xs text-emerald-300">
          ✓ NIP terpilih: {fields.pejabat_pengganti_nip}
        </p>
      )}
      {isEmployeeSearchActive && employeeSearchQuery.trim().length >= 2 && (
        <ul
          id="plt-plh-employee-options"
          role="listbox"
          aria-label="Hasil pencarian Pejabat Pengganti"
          className="plt-modal absolute inset-x-0 top-full z-20 mt-1 max-h-64 overflow-y-auto rounded-xl border border-slate-700 bg-slate-900 p-1.5 shadow-2xl"
        >
          {isSearchingEmployees ? (
            <li className="px-3 py-2 text-sm text-slate-400">Mencari pegawai…</li>
          ) : employeeSearchError ? (
            <li role="alert" className="px-3 py-2 text-sm text-rose-300">{employeeSearchError}</li>
          ) : employeeOptions.length > 0 ? (
            employeeOptions.map((employee, index) => (
              <li key={employee.nip}>
                <button
                  id={`plt-plh-employee-option-${index}`}
                  type="button"
                  role="option"
                  aria-selected={activeEmployeeIndex === index}
                  onClick={() => onSelectEmployee(employee)}
                  className={`w-full rounded-lg px-3 py-2 text-left transition ${
                    activeEmployeeIndex === index
                      ? 'bg-sky-500/15 text-sky-200'
                      : 'hover:bg-slate-800'
                  }`}
                >
                  <span className="block text-sm font-medium text-slate-100">
                    {employee.nama} · <span className="font-mono text-xs text-slate-400">{employee.nip}</span>
                  </span>
                  <span className="mt-0.5 block text-xs text-slate-400">
                    {employee.jabatan_definitif_pengganti || 'Jabatan/unit belum tersedia'}
                  </span>
                </button>
              </li>
            ))
          ) : (
            <li className="px-3 py-2 text-sm text-slate-400">Pegawai tidak ditemukan.</li>
          )}
        </ul>
      )}
    </div>
  );
}
