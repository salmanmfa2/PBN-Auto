import type {
  PbnDashboardPeopleResponse,
  PbnDashboardRetirementPerson,
  PbnDashboardRotationPerson,
} from '../../../types';

export function MobilePeopleCardList({ people }: { people: PbnDashboardPeopleResponse['people'] }) {
  if (people.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-slate-500">
        Tidak ada pegawai yang sesuai dengan kriteria pencarian atau filter.
      </p>
    );
  }
  return (
    <div className="space-y-2.5 p-3">
      {people.map((person) => (
        <article
          key={`${person.index}-${person.Nama ?? ''}`}
          className="mobile-card rounded-xl border border-slate-800 bg-slate-900/75 p-3.5 text-xs"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-bold text-slate-100">{person.Nama ?? '—'}</p>
              {person.NIP && (
                <p className="mt-0.5 font-mono text-[11px] text-slate-400">{person.NIP}</p>
              )}
            </div>
            {person.Eselon && (
              <span className="mobile-pill shrink-0 rounded-full border border-sky-500/35 bg-sky-500/15 px-2 py-0.5 text-[10px] font-semibold text-sky-200">
                {person.Eselon}
              </span>
            )}
          </div>
          {person.Jabatan && (
            <p className="mt-1.5 text-slate-300">{person.Jabatan}</p>
          )}
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 border-t border-slate-800/70 pt-2 text-[11px] text-slate-400">
            {person['Unit Eselon II'] && <span>{person['Unit Eselon II']}</span>}
            {person['Pendidikan Terakhir (Th.)'] && (
              <span>Pendidikan: {person['Pendidikan Terakhir (Th.)']}</span>
            )}
            {person.Usia != null && <span>Usia: {person.Usia} th</span>}
          </div>
        </article>
      ))}
    </div>
  );
}

export function MobileRetirementCardList({ people }: { people: PbnDashboardRetirementPerson[] }) {
  if (people.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-slate-500">
        Tidak ada pegawai mendekati pensiun yang sesuai dengan kriteria pencarian atau filter.
      </p>
    );
  }
  return (
    <div className="space-y-2.5 p-3">
      {people.map((person, index) => (
        <article
          key={`${person.nip ?? 'no-nip'}-${index}`}
          className="mobile-card rounded-xl border border-slate-800 bg-slate-900/75 p-3.5 text-xs"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-bold text-slate-100">{person.nama_gelar ?? '—'}</p>
              <p className="mt-0.5 font-mono text-[11px] text-slate-400">{person.nip ?? '—'}</p>
            </div>
            <span className="shrink-0 rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
              {person.tanggal_pensiun}
            </span>
          </div>
          <p className="mt-1.5 text-slate-300">{person.jabatan ?? '—'}</p>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/70 pt-2 text-[11px] text-slate-400">
            <span>{person.unit_eselon_ii ?? '—'}</span>
            <span>
              {person.eselon ?? '—'} · Usia <strong className="text-amber-300">{person.age}</strong>
            </span>
          </div>
        </article>
      ))}
    </div>
  );
}

export function MobileRotationCardList({
  people,
  thresholdYears,
}: {
  people: PbnDashboardRotationPerson[];
  thresholdYears: number;
}) {
  if (people.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-slate-500">
        Tidak ada pegawai dengan masa jabatan ≥ {thresholdYears} tahun pada filter ini.
      </p>
    );
  }
  return (
    <div className="space-y-2.5 p-3">
      {people.map((person, index) => (
        <article
          key={`${person.nip ?? 'no-nip'}-${index}`}
          className="mobile-card rounded-xl border border-slate-800 bg-slate-900/75 p-3.5 text-xs"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-bold text-slate-100">{person.nama_gelar ?? '—'}</p>
              <p className="mt-0.5 font-mono text-[11px] text-slate-400">{person.nip ?? '—'}</p>
            </div>
            <span className="shrink-0 rounded-full border border-rose-500/40 bg-rose-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-200">
              {person.masa_jabatan}
            </span>
          </div>
          <p className="mt-1.5 text-slate-300">{person.jabatan ?? '—'}</p>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/70 pt-2 text-[11px] text-slate-400">
            <span>{person.unit_eselon_ii ?? '—'}</span>
            <span>TMT: {person.tmt_jabatan ?? '—'}</span>
          </div>
        </article>
      ))}
    </div>
  );
}
