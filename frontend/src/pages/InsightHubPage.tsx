import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { UnitStandardsTab } from '../components/admin/UnitStandardsTab';
import { AbkMapPanel } from '../components/insight/AbkMapPanel';
import { DownloadDataPanel } from '../components/insight/DownloadDataPanel';
import { CHART_PALETTE } from '../components/insight/chartConstants';
import {
  DonutDistributionChart,
  InteractiveBarCard,
  VerticalColumnChart,
} from '../components/insight/InsightCharts';
import { CheckboxFilter, RangeFilter } from '../components/insight/InsightFilters';
import { EmployeeTableModal, RetirementTableModal } from '../components/insight/InsightModals';
import { InsightRefreshBar, InsightStaleOverlay } from '../components/insight/InsightDataStatus';
import { RetirementForecastPanel, RotationPeopleModal } from '../components/insight/WorkforceOutlook';
import { BottomSheet } from '../components/mobile/BottomSheet';
import { FlightEstimateTab } from '../features/flight_estimate';
import { useAuth } from '../contexts/AuthContext';
import { useMenuAccess } from '../contexts/MenuAccessContext';
import { useInsightHub } from '../hooks/useInsightHub';
import { useViewport } from '../hooks/useViewport';

interface InsightHubPageProps {
  source?: 'dataset' | 'database';
}

type InsightHubTab = 'overview' | 'retirement' | 'standardization' | 'flight-estimate' | 'download';

/**
 * Insight Hub page: supports both live database (`source="database"`)
 * and cleaned in-memory datasets (`source="dataset"`).
 */
export default function InsightHubPage({ source = 'dataset' }: InsightHubPageProps) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { canEdit } = useMenuAccess();
  const { isMobile } = useViewport();

  const isDatabaseSource = source === 'database';
  const isVisitor = user?.auth_level === 5;
  const canDownloadData =
    user !== null && (user.auth_level === 2 || user.auth_level === 3 || user.auth_level === 4);
  const canEditParameters = canEdit('insights-beta');
  const canManageStandards = user?.auth_level === 3 || user?.auth_level === 4;
  const datasetId = isDatabaseSource ? 'pbncleaner.fetch_pbnopen' : searchParams.get('dataset_id');
  const sheetName = isDatabaseSource ? 'fetch_pbnopen' : searchParams.get('sheet_name') ?? 'Sheet1';

  const [activeTab, setActiveTab] = useState<InsightHubTab>('overview');
  const isFlightEstimateTab = isDatabaseSource && activeTab === 'flight-estimate';
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);
  const [showPeople, setShowPeople] = useState(false);
  const [showRetirementPeople, setShowRetirementPeople] = useState(false);
  const [retirementHorizon, setRetirementHorizon] = useState(3);
  const [showRotationPeople, setShowRotationPeople] = useState(false);
  const [showStandardModal, setShowStandardModal] = useState(false);
  const [standardsRefreshNonce, setStandardsRefreshNonce] = useState(0);

  const closeStandardModal = () => {
    setShowStandardModal(false);
    setStandardsRefreshNonce((n) => n + 1);
  };

  const {
    dashboard,
    isLoading,
    isRefreshing,
    error,
    activeFilters,
    ageBounds,
    tenureBounds,
    effectiveAgeRange,
    effectiveTenureRange,
    hasAgeFilter,
    hasTenureFilter,
    activeFilterCount,
    setAgeRange,
    setTenureRange,
    selectedEselon,
    setSelectedEselon,
    selectedEducation,
    setSelectedEducation,
    selectedRegion,
    setSelectedRegion,
    selectedUnit,
    setSelectedUnit,
    selectedRumpun,
    setSelectedRumpun,
    selectedZona,
    setSelectedZona,
    selectedUnitRegion,
    setSelectedUnitRegion,
    employeeNameSearch,
    setEmployeeNameSearch,
    resetAllFilters,
    toggleCategoryFilter,
  } = useInsightHub({ datasetId, sheetName, isDatabaseSource });

  // Reset modal states when dataset changes
  useEffect(() => {
    setShowPeople(false);
    setShowRetirementPeople(false);
    setRetirementHorizon(3);
    setShowRotationPeople(false);
    setShowStandardModal(false);
  }, [datasetId, sheetName]);

  // Keep Download Data tab unreachable for Guest, Visitor, and Level 1 users
  useEffect(() => {
    if (!canDownloadData && activeTab === 'download') {
      setActiveTab('overview');
    }
  }, [canDownloadData, activeTab]);

  // Close open modals on Escape
  useEffect(() => {
    if (!showPeople && !showRetirementPeople && !showRotationPeople && !showStandardModal) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowPeople(false);
        setShowRetirementPeople(false);
        setShowRotationPeople(false);
        if (showStandardModal) closeStandardModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showPeople, showRetirementPeople, showRotationPeople, showStandardModal]);

  const topUnit = useMemo(() => {
    if (!dashboard?.unit_distribution.length) return null;
    return [...dashboard.unit_distribution].sort((a, b) => b.count - a.count)[0];
  }, [dashboard?.unit_distribution]);

  return (
    <div className="insight-hub-page relative isolate min-h-screen bg-surface-950 text-slate-100">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_80%_40%_at_50%_-5%,rgba(14,165,233,0.10),transparent)]"
      />

      {/* Header */}
      <header className="ih-header border-b border-slate-800 bg-slate-900/95 px-4 pb-4 pt-4 backdrop-blur-xs sm:px-6 md:pt-[4.5rem] xl:pr-[360px] xl:pt-4">
        <div className="mx-auto flex max-w-[1800px] flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {!isMobile && (
              <button
                type="button"
                onClick={() => navigate(isDatabaseSource ? '/' : '/pbn-analytics')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-2 text-xs font-medium text-brand-300 transition hover:bg-slate-800 hover:text-brand-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-3.5">
                  <path d="M19 12H5m0 0 6 6m-6-6 6-6" />
                </svg>
                <span>{isDatabaseSource ? 'Menu utama' : 'PBN Analytics'}</span>
              </button>
            )}

            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-brand-500/30 bg-brand-500/15 text-brand-300">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-5">
                <path d="M3 3v18h18" />
                <path d="m7 15 4-4 3 3 5-6" />
              </svg>
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight sm:text-xl">
                  {isDatabaseSource ? 'Insight Hub' : 'PBN Open + Edu + HB Dashboard'}
                </h1>
                <span className="rounded-full border border-sky-500/35 bg-sky-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sky-300">
                  {isDatabaseSource ? 'Live Database' : 'Cleaned Dataset'}
                </span>
              </div>
              {dashboard && (
                <p className="mt-0.5 text-xs text-slate-400">
                  Sumber: <span className="font-mono text-slate-300">{dashboard.sheet_name}</span>
                  {canEditParameters && ' · Klik batang grafik untuk cross-filter'}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {dashboard && !isFlightEstimateTab && (
              <button
                type="button"
                onClick={() => setIsMobileFiltersOpen((open) => !open)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-800 xl:hidden"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="size-3.5">
                  <path d="M4 6h16M7 12h10M10 18h4" />
                </svg>
                <span>Filter {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}</span>
              </button>
            )}

            {(isLoading || isRefreshing) && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/35 bg-sky-500/15 px-3 py-1 text-xs font-medium text-sky-300">
                <span className="size-1.5 animate-pulse rounded-full bg-sky-400" />
                <span>Memperbarui…</span>
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-[1800px] space-y-5 p-4 sm:p-6">
        {isRefreshing && dashboard && <InsightRefreshBar />}

        {!isDatabaseSource && !datasetId && (
          <section className="ih-panel mx-auto max-w-xl rounded-2xl border border-slate-800 bg-slate-900/75 p-8 text-center">
            <h2 className="text-lg font-bold">No cleaned dataset selected</h2>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              Open PBN Analytics, upload a file, and apply the PBN Open + Edu + HB cleaning method to view its dashboard.
            </p>
            <button
              type="button"
              onClick={() => navigate('/pbn-analytics')}
              className="btn-primary mt-5 justify-center"
            >
              Go to PBN Analytics
            </button>
          </section>
        )}

        {error && (
          <div role="alert" className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
            Could not update the dashboard: {error}
          </div>
        )}

        {datasetId && !dashboard && isLoading && (
          <div className="ih-panel rounded-2xl border border-slate-800 bg-slate-900/75 p-10 text-center text-sm text-slate-400">
            Memuat data demografi…
          </div>
        )}

        {dashboard && (
          <>
            {isDatabaseSource && (
              <nav
                className="ih-panel no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/75 p-1.5 md:flex-wrap"
                role="tablist"
                aria-label="Bagian Insight Hub"
              >
                {([
                  ['overview', 'Overview'],
                  ['retirement', 'Proyeksi Pensiun'],
                  ['standardization', 'Standardisasi Unit'],
                  ['flight-estimate', 'Estimasi Biaya Mutasi'],
                  ...(canDownloadData ? [['download', 'Download Data'] as [InsightHubTab, string]] : []),
                ] as Array<[InsightHubTab, string]>).map(([tab, label]) => (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === tab}
                    onClick={() => setActiveTab(tab)}
                    className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-xl px-4 py-2 text-xs font-bold transition ${
                      activeTab === tab
                        ? 'bg-sky-500 text-white shadow-sm'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-slate-100'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </nav>
            )}

            {/* Active Filter Chips Strip */}
            {!isFlightEstimateTab && activeFilterCount > 0 && (
              <div className="ih-panel no-scrollbar flex flex-nowrap items-center gap-2 overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/75 px-4 py-3 text-xs md:flex-wrap">
                <span className="font-semibold text-slate-400">Filter aktif:</span>

                {hasAgeFilter && effectiveAgeRange && (
                  <button
                    type="button"
                    disabled={!canEditParameters}
                    onClick={() => setAgeRange(null)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/35 bg-sky-500/15 px-2.5 py-1 font-medium text-sky-200 hover:bg-sky-500/25 disabled:opacity-50"
                  >
                    <span>Usia: {effectiveAgeRange.min}–{effectiveAgeRange.max} th</span>
                    <span aria-hidden="true">×</span>
                  </button>
                )}

                {hasTenureFilter && effectiveTenureRange && (
                  <button
                    type="button"
                    disabled={!canEditParameters}
                    onClick={() => setTenureRange(null)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/35 bg-sky-500/15 px-2.5 py-1 font-medium text-sky-200 hover:bg-sky-500/25 disabled:opacity-50"
                  >
                    <span>Masa Jabatan: {effectiveTenureRange.min}–{effectiveTenureRange.max} th</span>
                    <span aria-hidden="true">×</span>
                  </button>
                )}

                {isDatabaseSource && employeeNameSearch.trim() && (
                  <button
                    type="button"
                    disabled={!canEditParameters}
                    onClick={() => setEmployeeNameSearch('')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/35 bg-sky-500/15 px-2.5 py-1 font-medium text-sky-200 hover:bg-sky-500/25 disabled:opacity-50"
                  >
                    <span>Nama: {employeeNameSearch.trim()}</span>
                    <span aria-hidden="true">×</span>
                  </button>
                )}

                {[
                  { prefix: 'Eselon', list: selectedEselon, setter: setSelectedEselon },
                  { prefix: 'Pendidikan', list: selectedEducation, setter: setSelectedEducation },
                  { prefix: 'Region', list: selectedRegion, setter: setSelectedRegion },
                  { prefix: 'Unit', list: selectedUnit, setter: setSelectedUnit },
                  { prefix: 'Rumpun', list: selectedRumpun, setter: setSelectedRumpun },
                  { prefix: 'Zona', list: selectedZona, setter: setSelectedZona },
                  { prefix: 'Region Unit', list: selectedUnitRegion, setter: setSelectedUnitRegion },
                ].flatMap(({ prefix, list, setter }) => list.map((val) => (
                  <button
                    key={`${prefix}-${val}`}
                    type="button"
                    disabled={!canEditParameters}
                    onClick={() => setter((prev) => prev.filter((item) => item !== val))}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-slate-200 hover:bg-slate-700 disabled:opacity-50"
                  >
                    <span>{prefix}: {val}</span>
                    <span aria-hidden="true">×</span>
                  </button>
                )))}

                {canEditParameters && (
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="ml-auto font-semibold text-rose-300 hover:text-rose-200"
                  >
                    Reset semua filter
                  </button>
                )}
              </div>
            )}

            {isFlightEstimateTab ? (
              <FlightEstimateTab />
            ) : (
            <div className="relative grid gap-5 xl:grid-cols-[300px_minmax(0,1fr)]">
              {isRefreshing && <InsightStaleOverlay />}
              {/* Filter Sidebar */}
              {!isMobile && (
              <aside
                className={`ih-panel h-fit space-y-3 rounded-2xl border border-slate-800 bg-slate-900/75 p-4 ${
                  isMobileFiltersOpen ? 'block' : 'hidden xl:block'
                }`}
              >
                <div className="flex items-start justify-between gap-2 border-b border-slate-800 pb-3">
                  <div>
                    <h2 className="text-sm font-bold text-slate-100">Filter Parameter</h2>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {canEditParameters
                        ? 'Seluruh grafik diperbarui otomatis.'
                        : 'Mode baca saja (akses edit diperlukan).'}
                    </p>
                  </div>

                  {canEditParameters && activeFilterCount > 0 && (
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="rounded-lg border border-slate-700 px-2 py-1 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/10"
                    >
                      Reset
                    </button>
                  )}
                </div>

                {isDatabaseSource && (
                  <label className="block text-xs font-medium text-slate-300">
                    Cari Nama Pegawai
                    <input
                      type="search"
                      value={employeeNameSearch}
                      onChange={(event) => setEmployeeNameSearch(event.target.value)}
                      placeholder="Kata kunci Nama Gelar..."
                      disabled={!canEditParameters}
                      aria-label="Cari nama pegawai Nama Gelar"
                      className="input mt-1.5 w-full py-2 text-xs"
                    />
                  </label>
                )}

                {ageBounds && effectiveAgeRange && (
                  <RangeFilter
                    title="Usia"
                    unitLabel="th"
                    value={effectiveAgeRange}
                    bounds={ageBounds}
                    onChange={setAgeRange}
                    disabled={!canEditParameters}
                  />
                )}
                {tenureBounds && effectiveTenureRange && (
                  <RangeFilter
                    title="Lama Menjabat"
                    unitLabel="th"
                    value={effectiveTenureRange}
                    bounds={tenureBounds}
                    onChange={setTenureRange}
                    disabled={!canEditParameters}
                  />
                )}
                <CheckboxFilter
                  title="Eselon"
                  options={dashboard.available_filters.eselon}
                  selected={selectedEselon}
                  onChange={setSelectedEselon}
                  disabled={!canEditParameters}
                />
                <CheckboxFilter
                  title="Pendidikan"
                  options={dashboard.available_filters.education}
                  selected={selectedEducation}
                  onChange={setSelectedEducation}
                  disabled={!canEditParameters}
                />
                <CheckboxFilter
                  title="Region"
                  options={dashboard.available_filters.region}
                  selected={selectedRegion}
                  onChange={setSelectedRegion}
                  disabled={!canEditParameters}
                />
                <CheckboxFilter
                  title="Unit Eselon II"
                  options={dashboard.available_filters.unit}
                  selected={selectedUnit}
                  onChange={setSelectedUnit}
                  disabled={!canEditParameters}
                  defaultOpen={false}
                />
                <CheckboxFilter
                  title="Rumpun"
                  options={dashboard.available_filters.rumpun}
                  selected={selectedRumpun}
                  onChange={setSelectedRumpun}
                  disabled={!canEditParameters}
                  defaultOpen={false}
                />
                {isDatabaseSource && (dashboard.available_filters.zona?.length ?? 0) > 0 && (
                  <CheckboxFilter
                    title="Zona Unit"
                    options={dashboard.available_filters.zona ?? []}
                    selected={selectedZona}
                    onChange={setSelectedZona}
                    disabled={!canEditParameters}
                  />
                )}
                {isDatabaseSource && (dashboard.available_filters.unit_region?.length ?? 0) > 0 && (
                  <CheckboxFilter
                    title="Region Unit"
                    options={dashboard.available_filters.unit_region ?? []}
                    selected={selectedUnitRegion}
                    onChange={setSelectedUnitRegion}
                    disabled={!canEditParameters}
                  />
                )}
              </aside>
              )}

              {/* Analytics Canvas */}
              <div className="min-w-0 space-y-5">
                {(activeTab === 'overview' || !isDatabaseSource) && (
                  <>
                    {/* Executive KPI Strip */}
                    <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-3">
                      <div className="rounded-2xl border border-sky-500/35 bg-gradient-to-br from-sky-500/15 via-sky-500/10 to-slate-900/75 p-4">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                          Jumlah Pegawai
                        </p>
                        <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-white">
                          {dashboard.total_employees.toLocaleString()}
                        </p>
                        <div className="mt-3 flex items-center justify-between gap-2">
                          <span className="text-xs text-slate-400">Sesuai filter aktif</span>
                          {!isVisitor && (
                            <button
                              type="button"
                              onClick={() => setShowPeople(true)}
                              disabled={dashboard.total_employees === 0}
                              className="rounded-lg border border-sky-400/40 bg-sky-500/15 px-2.5 py-1 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              Lihat tabel
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="ih-panel rounded-2xl border border-slate-800 bg-slate-900/75 p-4">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Komposisi Gender
                        </p>
                        {dashboard.sex_distribution.length === 0 ? (
                          <p className="mt-3 text-xs text-slate-500">Tidak ada data</p>
                        ) : (
                          <>
                            <div className="mt-2 flex items-baseline justify-between gap-2">
                              {dashboard.sex_distribution.map((item) => (
                                <div key={item.label}>
                                  <span className="font-mono text-lg font-bold tabular-nums text-slate-100">
                                    {item.count.toLocaleString()}
                                  </span>
                                  <span className="ml-1 text-[11px] text-slate-400">
                                    {item.label} ({item.percentage}%)
                                  </span>
                                </div>
                              ))}
                            </div>
                            <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-slate-800">
                              {dashboard.sex_distribution.map((item, idx) => (
                                <div
                                  key={item.label}
                                  style={{
                                    width: `${item.percentage}%`,
                                    backgroundColor: CHART_PALETTE[idx % CHART_PALETTE.length],
                                  }}
                                  title={`${item.label}: ${item.count.toLocaleString()} (${item.percentage}%)`}
                                />
                              ))}
                            </div>
                          </>
                        )}
                      </div>

                      <div className="ih-panel col-span-2 rounded-2xl border border-slate-800 bg-slate-900/75 p-4 lg:col-span-1">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Unit Eselon II Terbesar
                        </p>
                        {topUnit ? (
                          <>
                            <p className="mt-2 line-clamp-1 text-sm font-bold text-slate-100" title={topUnit.label}>
                              {topUnit.label}
                            </p>
                            <p className="mt-1.5 font-mono text-xs text-emerald-300">
                              {topUnit.count.toLocaleString()} pegawai ({topUnit.percentage}%)
                            </p>
                          </>
                        ) : (
                          <p className="mt-3 text-xs text-slate-500">Tidak ada data</p>
                        )}
                      </div>
                    </section>

                    {/* Primary Visual Row */}
                    <section className="grid gap-4 lg:grid-cols-[1.3fr_0.9fr]">
                      <VerticalColumnChart
                        title="Distribusi Kelompok Usia"
                        subtitle="Sebaran demografi usia pegawai berdasarkan rentang tahun"
                        items={dashboard.age_group_distribution}
                      />
                      <DonutDistributionChart
                        title="Distribusi Agama"
                        subtitle="Proporsi pemeluk agama pada hasil filter"
                        items={dashboard.religion_distribution}
                      />
                    </section>

                    {/* Cross-Filterable Breakdown Row */}
                    <section className="grid gap-4 lg:grid-cols-2">
                      <InteractiveBarCard
                        title="Distribusi per Region Homebase"
                        subtitle={canEditParameters ? 'Klik wilayah untuk menyaring data' : undefined}
                        items={dashboard.region_distribution}
                        selectedValues={selectedRegion}
                        availableOptions={dashboard.available_filters.region}
                        canCrossFilter={canEditParameters}
                        onToggleValue={(val) => toggleCategoryFilter(
                          val,
                          selectedRegion,
                          dashboard.available_filters.region,
                          setSelectedRegion,
                        )}
                        accentClass="bg-sky-500"
                      />
                      <InteractiveBarCard
                        title="Distribusi Tingkat Pendidikan"
                        subtitle={canEditParameters ? 'Klik jenjang pendidikan untuk menyaring data' : undefined}
                        items={dashboard.education_level_distribution}
                        selectedValues={selectedEducation}
                        availableOptions={dashboard.available_filters.education}
                        canCrossFilter={canEditParameters}
                        onToggleValue={(val) => toggleCategoryFilter(
                          val,
                          selectedEducation,
                          dashboard.available_filters.education,
                          setSelectedEducation,
                        )}
                        accentClass="bg-emerald-500"
                      />
                    </section>

                    {/* Secondary Breakdown Row */}
                    <section className="grid gap-4 lg:grid-cols-2">
                      <InteractiveBarCard
                        title="Distribusi Rumpun Pendidikan"
                        subtitle={canEditParameters ? 'Klik rumpun untuk menyaring data' : undefined}
                        items={dashboard.education_group_distribution}
                        selectedValues={selectedRumpun}
                        availableOptions={dashboard.available_filters.rumpun}
                        canCrossFilter={canEditParameters}
                        onToggleValue={(val) => toggleCategoryFilter(
                          val,
                          selectedRumpun,
                          dashboard.available_filters.rumpun,
                          setSelectedRumpun,
                        )}
                        accentClass="bg-violet-500"
                      />
                      <InteractiveBarCard
                        title="Distribusi per Unit Eselon II"
                        subtitle={canEditParameters ? 'Klik unit kerja untuk menyaring data' : undefined}
                        items={dashboard.unit_distribution}
                        selectedValues={selectedUnit}
                        availableOptions={dashboard.available_filters.unit}
                        canCrossFilter={canEditParameters}
                        onToggleValue={(val) => toggleCategoryFilter(
                          val,
                          selectedUnit,
                          dashboard.available_filters.unit,
                          setSelectedUnit,
                        )}
                        accentClass="bg-amber-500"
                      />
                    </section>
                  </>
                )}

                {isDatabaseSource && activeTab === 'retirement' && (
                  <div className="space-y-5">
                    <section className="grid gap-3.5 sm:grid-cols-2">
                      <div className="ih-panel rounded-2xl border border-slate-800 bg-slate-900/75 p-4">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Pegawai Mendekati Pensiun
                        </p>
                        <p className="mt-2 font-mono text-2xl font-bold text-amber-300">
                          {(dashboard.retirement_count ?? 0).toLocaleString()}
                        </p>
                        <div className="mt-3 flex items-center justify-between gap-2">
                          <span className="text-xs text-slate-400">Pensiun dalam 3 bulan</span>
                          <button
                            type="button"
                            onClick={() => {
                              setRetirementHorizon(3);
                              setShowRetirementPeople(true);
                            }}
                            disabled={(dashboard.retirement_count ?? 0) === 0}
                            className="rounded-lg border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            Lihat tabel
                          </button>
                        </div>
                      </div>

                      <div className="ih-panel rounded-2xl border border-slate-800 bg-slate-900/75 p-4">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Perlu Evaluasi Rotasi
                        </p>
                        <p className="mt-2 font-mono text-2xl font-bold text-rose-300">
                          {(dashboard.rotation_count ?? 0).toLocaleString()}
                        </p>
                        <div className="mt-3 flex items-center justify-between gap-2">
                          <span className="text-xs text-slate-400">Masa jabatan ≥ 4 tahun</span>
                          <button
                            type="button"
                            onClick={() => setShowRotationPeople(true)}
                            disabled={(dashboard.rotation_count ?? 0) === 0}
                            className="rounded-lg border border-rose-400/40 bg-rose-500/15 px-2.5 py-1 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/25 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            Lihat tabel
                          </button>
                        </div>
                      </div>
                    </section>

                    <section className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
                      <RetirementForecastPanel
                        forecast={dashboard.retirement_forecast ?? []}
                        selectedMonths={retirementHorizon}
                        onSelect={setRetirementHorizon}
                        onOpenTable={(months) => {
                          setRetirementHorizon(months);
                          setShowRetirementPeople(true);
                        }}
                      />
                      <VerticalColumnChart
                        title="Distribusi Masa Jabatan"
                        subtitle="Lama menjabat pada jabatan saat ini (tahun penuh sejak TMT Jabatan)"
                        items={dashboard.tenure_distribution ?? []}
                      />
                    </section>
                  </div>
                )}

                {isDatabaseSource && activeTab === 'standardization' && (
                  <AbkMapPanel
                    filters={activeFilters}
                    canManageStandards={canManageStandards}
                    canSimulateMutation={canEditParameters && !isVisitor}
                    refreshNonce={standardsRefreshNonce}
                    onOpenStandards={() => setShowStandardModal(true)}
                  />
                )}

                {isDatabaseSource && canDownloadData && activeTab === 'download' && (
                  <DownloadDataPanel filters={activeFilters} />
                )}
              </div>
            </div>
            )}

            <p className="text-right font-mono text-[11px] text-slate-500">
              {isDatabaseSource
                ? `Dashboard source: ${dashboard.dataset_id}`
                : `Dashboard aggregates the full cleaned dataset · ID: ${dashboard.dataset_id.slice(0, 8)}…`}
            </p>
          </>
        )}
      </main>

      {isMobile && dashboard && !isFlightEstimateTab && (
        <BottomSheet
          isOpen={isMobileFiltersOpen}
          onClose={() => setIsMobileFiltersOpen(false)}
          title="Filter Parameter"
          subtitle={canEditParameters ? 'Seluruh grafik diperbarui otomatis.' : 'Mode baca saja.'}
          footer={(
            <div className="flex items-center gap-2">
              {canEditParameters && activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="min-h-[44px] rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 text-xs font-semibold text-rose-200"
                >
                  Reset ({activeFilterCount})
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsMobileFiltersOpen(false)}
                className="btn-primary min-h-[44px] flex-1 justify-center rounded-xl text-xs font-semibold"
              >
                Terapkan Filter
              </button>
            </div>
          )}
        >
          <div className="space-y-3">
            {isDatabaseSource && (
              <label className="block text-xs font-medium text-slate-300">
                Cari Nama Pegawai
                <input
                  type="search"
                  value={employeeNameSearch}
                  onChange={(event) => setEmployeeNameSearch(event.target.value)}
                  placeholder="Kata kunci Nama Gelar..."
                  disabled={!canEditParameters}
                  aria-label="Cari nama pegawai Nama Gelar"
                  className="input mt-1.5 w-full py-2 text-xs"
                />
              </label>
            )}
            {ageBounds && effectiveAgeRange && (
              <RangeFilter
                title="Usia"
                unitLabel="th"
                value={effectiveAgeRange}
                bounds={ageBounds}
                onChange={setAgeRange}
                disabled={!canEditParameters}
              />
            )}
            {tenureBounds && effectiveTenureRange && (
              <RangeFilter
                title="Lama Menjabat"
                unitLabel="th"
                value={effectiveTenureRange}
                bounds={tenureBounds}
                onChange={setTenureRange}
                disabled={!canEditParameters}
              />
            )}
            <CheckboxFilter
              title="Eselon"
              options={dashboard.available_filters.eselon}
              selected={selectedEselon}
              onChange={setSelectedEselon}
              disabled={!canEditParameters}
            />
            <CheckboxFilter
              title="Pendidikan"
              options={dashboard.available_filters.education}
              selected={selectedEducation}
              onChange={setSelectedEducation}
              disabled={!canEditParameters}
            />
            <CheckboxFilter
              title="Region"
              options={dashboard.available_filters.region}
              selected={selectedRegion}
              onChange={setSelectedRegion}
              disabled={!canEditParameters}
            />
            <CheckboxFilter
              title="Unit Eselon II"
              options={dashboard.available_filters.unit}
              selected={selectedUnit}
              onChange={setSelectedUnit}
              disabled={!canEditParameters}
              defaultOpen={false}
            />
            <CheckboxFilter
              title="Rumpun"
              options={dashboard.available_filters.rumpun}
              selected={selectedRumpun}
              onChange={setSelectedRumpun}
              disabled={!canEditParameters}
              defaultOpen={false}
            />
            {isDatabaseSource && (dashboard.available_filters.zona?.length ?? 0) > 0 && (
              <CheckboxFilter
                title="Zona Unit"
                options={dashboard.available_filters.zona ?? []}
                selected={selectedZona}
                onChange={setSelectedZona}
                disabled={!canEditParameters}
              />
            )}
            {isDatabaseSource && (dashboard.available_filters.unit_region?.length ?? 0) > 0 && (
              <CheckboxFilter
                title="Region Unit"
                options={dashboard.available_filters.unit_region ?? []}
                selected={selectedUnitRegion}
                onChange={setSelectedUnitRegion}
                disabled={!canEditParameters}
              />
            )}
          </div>
        </BottomSheet>
      )}

      {showStandardModal && canManageStandards && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-xs sm:p-6"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeStandardModal();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="insight-standard-title"
            className="ih-modal flex max-h-[92vh] w-full max-w-[1500px] flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl"
          >
            <header className="flex items-center justify-between gap-3 border-b border-slate-800 px-5 py-3.5">
              <div>
                <h2 id="insight-standard-title" className="text-base font-bold text-slate-100">
                  Standar Unit (ABK)
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  Pengaturan standar total, staf, dan zona Unit Kerja
                </p>
              </div>
              <button
                type="button"
                onClick={closeStandardModal}
                aria-label="Tutup pengaturan standar unit"
                className="rounded-xl border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-800"
              >
                Tutup
              </button>
            </header>
            <div className="min-h-0 flex-1 overflow-auto p-3 sm:p-4">
              <UnitStandardsTab canEdit={true} />
            </div>
          </section>
        </div>
      )}

      {!isVisitor && showPeople && datasetId && (
        <EmployeeTableModal
          datasetId={datasetId}
          sheetName={sheetName}
          isDatabaseSource={isDatabaseSource}
          filters={activeFilters}
          onClose={() => setShowPeople(false)}
        />
      )}

      {showRetirementPeople && isDatabaseSource && (
        <RetirementTableModal
          filters={activeFilters}
          horizon={retirementHorizon}
          forecastHorizons={dashboard?.retirement_forecast ?? []}
          onChangeHorizon={setRetirementHorizon}
          onClose={() => setShowRetirementPeople(false)}
        />
      )}

      {showRotationPeople && isDatabaseSource && (
        <RotationPeopleModal
          filters={activeFilters}
          onClose={() => setShowRotationPeople(false)}
        />
      )}
    </div>
  );
}
