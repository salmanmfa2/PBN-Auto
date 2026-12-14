import { useState } from 'react';
import { Spinner } from '../../../components/Spinner';
import { useViewport } from '../../../hooks/useViewport';
import type {
  TemplateSlotKey,
  TemplateSlotSummary,
} from '../types';

interface SlotSelectorProps {
  slots: TemplateSlotSummary[];
  selectedSlotKey: TemplateSlotKey | null;
  storageConfigured: boolean;
  isLoading: boolean;
  onSelect: (slotKey: TemplateSlotKey) => void;
}

export function SlotSelector({
  slots,
  selectedSlotKey,
  storageConfigured,
  isLoading,
  onSelect,
}: SlotSelectorProps) {
  const { isMobile, isTablet } = useViewport();
  const [isOpenOnMobile, setIsOpenOnMobile] = useState(true);
  const selectedSlot = slots.find((slot) => slot.slot_key === selectedSlotKey) ?? null;

  const grouped = slots.reduce<Record<string, TemplateSlotSummary[]>>((result, slot) => {
    if (!result[slot.module]) result[slot.module] = [];
    result[slot.module].push(slot);
    return result;
  }, {});

  return (
    <aside className="rounded-2xl border border-slate-800 bg-slate-900/75 shadow-lg lg:sticky lg:top-24">
      <div className="border-b border-slate-800 px-4 py-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-100">Slot Template</h3>
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
            storageConfigured
              ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
              : 'border border-amber-500/40 bg-amber-500/15 text-amber-300'
          }`}>
            {storageConfigured ? 'Storage Aktif' : 'Bundled Only'}
          </span>
        </div>
        {(isMobile || isTablet) && (
          <button
            type="button"
            onClick={() => setIsOpenOnMobile((prev) => !prev)}
            aria-expanded={isOpenOnMobile}
            className="mt-2.5 flex min-h-[38px] w-full items-center justify-between rounded-xl border border-slate-700 bg-slate-950/70 px-3 text-xs font-semibold text-slate-200 lg:hidden"
          >
            <span className="truncate">{selectedSlot ? selectedSlot.display_name : 'Pilih Slot Template'}</span>
            <span className="shrink-0 text-sky-300">{isOpenOnMobile ? 'Sembunyikan ▴' : 'Daftar Slot ▾'}</span>
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-10">
          <Spinner size="sm" label="Memuat slot…" />
        </div>
      ) : (
        <div className={`${isOpenOnMobile ? 'block' : 'hidden lg:block'} max-h-[62vh] space-y-4 overflow-auto px-3 py-3`}>
          {Object.entries(grouped).map(([moduleName, moduleSlots]) => (
            <div key={moduleName}>
              <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                {moduleName}
              </p>
              <div className="space-y-1">
                {moduleSlots.map((slot) => {
                  const isSelected = selectedSlotKey === slot.slot_key;
                  return (
                    <button
                      key={slot.slot_key}
                      type="button"
                      onClick={() => {
                        onSelect(slot.slot_key);
                        setIsOpenOnMobile(false);
                      }}
                      className={`w-full rounded-xl px-3 py-2.5 text-left transition ${
                        isSelected
                          ? 'bg-sky-500 text-white shadow-sm'
                          : 'text-slate-300 hover:bg-slate-800/70 hover:text-slate-100'
                      }`}
                    >
                      <span className="flex items-start justify-between gap-2">
                        <span className="min-w-0">
                          <span className="block text-xs font-semibold">{slot.display_name}</span>
                          <span className={`mt-1 block text-[11px] ${
                            isSelected ? 'text-sky-100' : 'text-slate-500'
                          }`}>
                            {slot.default_filename}
                          </span>
                        </span>
                        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          isSelected
                            ? 'bg-white/20 text-white'
                            : slot.active_source === 'custom'
                              ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                              : 'border border-slate-700 bg-slate-800/80 text-slate-400'
                        }`}>
                          {slot.active_source === 'custom'
                            ? `Custom v${slot.active_version?.version_number ?? '?'}`
                            : 'Default Bawaan'}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
          {slots.length === 0 && (
            <p className="px-2 py-8 text-center text-xs text-slate-500">
              Tidak ada slot template tersedia.
            </p>
          )}
        </div>
      )}
    </aside>
  );
}
