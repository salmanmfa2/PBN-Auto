import { useEffect, useRef, useState, type DragEvent } from 'react';
import { Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { summarizePdf } from '../services/api';
import type { PdfSummaryResponse } from '../types';
import { Spinner } from '../components/Spinner';
import { useViewport } from '../hooks/useViewport';

const INSTRUCTION_PRESETS = [
  {
    label: 'Operasional Umum',
    text: 'Ringkas dokumen ini untuk kebutuhan kerja operasional. Sajikan poin utama, ketentuan penting, dan hal yang perlu diperhatikan secara terstruktur.',
  },
  {
    label: 'Bedah Peraturan / PMK',
    text: 'Analisis peraturan/kebijakan ini: identifikasi latar belakang, pokok-pokok perubahan utama, pasal krusial, pengecualian, serta tanggal mulai berlaku.',
  },
  {
    label: 'Action Items & PIC',
    text: 'Ekstrak seluruh kewajiban, tindak lanjut (action items), tenggat waktu, dan unit/pihak yang bertanggung jawab dari dokumen ini dalam bentuk daftar terstruktur.',
  },
  {
    label: 'Bahan Rapat Pimpinan',
    text: 'Susun ringkasan eksekutif singkat untuk bahan rapat pimpinan: isu strategis, angka/data kunci, risiko, dan rekomendasi langkah.',
  },
] as const;

const DEFAULT_INSTRUCTION = INSTRUCTION_PRESETS[0].text;

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function downloadTextFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

export default function PdfSummaryPage() {
  const { isMobile } = useViewport();
  const [file, setFile] = useState<File | null>(null);
  const [instruction, setInstruction] = useState<string>(DEFAULT_INSTRUCTION);
  const [isDragging, setIsDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [result, setResult] = useState<PdfSummaryResponse | null>(null);
  const [copied, setCopied] = useState(false);
  const [viewMode, setViewMode] = useState<'preview' | 'raw'>('preview');
  const [showMobileConfig, setShowMobileConfig] = useState(true);

  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const selectPdfFile = (selected: File | null) => {
    setError(null);
    setNotice(null);
    setResult(null);
    setCopied(false);

    if (!selected) {
      setFile(null);
      return;
    }

    const isPdf =
      selected.type === 'application/pdf' ||
      selected.name.toLowerCase().endsWith('.pdf');

    if (!isPdf) {
      setError('Format file harus berupa PDF (.pdf).');
      setFile(null);
      return;
    }

    if (selected.size > 25 * 1024 * 1024) {
      setError('Ukuran PDF melebihi batas 25 MB.');
      setFile(null);
      return;
    }

    setFile(selected);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (!busy) {
      selectPdfFile(event.dataTransfer.files?.[0] ?? null);
    }
  };

  const clearSelectedFile = () => {
    setFile(null);
    setResult(null);
    setError(null);
    setNotice(null);
    setCopied(false);
    if (fileInput.current) fileInput.current.value = '';
  };

  const generateSummary = async () => {
    if (!file) {
      setError('Pilih PDF terlebih dahulu.');
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    setResult(null);
    setCopied(false);

    try {
      const response = await summarizePdf(file, instruction.trim());
      setResult(response);
      setViewMode('preview');
      if (isMobile) setShowMobileConfig(false);
      setNotice(
        `Ringkasan ${response.page_count} halaman berhasil dibuat${
          response.chunk_count > 1
            ? ` dari ${response.chunk_count} bagian teks`
            : ''
        }.`,
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught));
    } finally {
      setBusy(false);
    }
  };

  const copySummary = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.summary);
      setCopied(true);
    } catch {
      setError('Ringkasan tidak dapat disalin ke clipboard.');
    }
  };

  const downloadSummary = () => {
    if (!result) return;
    const baseName =
      result.filename
        .replace(/\.pdf$/i, '')
        .replace(/[<>:"/\\|?*]/g, '_')
        .trim() || 'ringkasan-pdf';
    downloadTextFile(`${baseName}-ringkasan.md`, result.summary);
  };

  const estimatedReadMinutes = result
    ? Math.max(1, Math.round(result.summary.split(/\s+/).length / 200))
    : 0;

  return (
    <main className="relative isolate min-h-screen bg-surface-950 px-3 pb-14 pt-4 text-slate-100 sm:px-6 md:pt-24 lg:pt-28">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_80%_40%_at_50%_-5%,rgba(14,165,233,0.12),transparent)]"
      />

      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header */}
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800/80 pb-5">
          <div className="flex items-start gap-3.5">
            <Link
              to="/"
              className="mt-1 hidden items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/90 px-3.5 py-2 text-xs font-medium text-brand-300 transition hover:border-slate-600 hover:bg-slate-800 hover:text-brand-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 md:inline-flex"
            >
              <span aria-hidden="true">←</span>
              <span>Menu utama</span>
            </Link>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-300">
                  Operasional · Ringkasan Dokumen
                </p>
                <span className="rounded-full border border-brand-500/30 bg-brand-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-brand-300">
                  Groq AI
                </span>
              </div>
              <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                Summary PDF by Groq
              </h1>
              <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-400">
                Ekstrak teks dari dokumen PDF operasional maupun regulasi, lalu susun ringkasan terstruktur siap pakai.
              </p>
            </div>
          </div>
        </header>

        {/* Main Two-Column Layout */}
        <div className="grid items-start gap-6 lg:grid-cols-[400px_1fr] xl:grid-cols-[430px_1fr]">
          {/* Left Panel: Controls (collapsible on mobile once summary exists) */}
          {isMobile && result && !showMobileConfig ? (
            <button
              type="button"
              onClick={() => setShowMobileConfig(true)}
              className="mobile-pill flex min-h-[44px] w-full items-center justify-between rounded-2xl border border-slate-800 bg-slate-900/80 px-4 text-xs font-semibold text-slate-200"
            >
              <span className="truncate">PDF: {result.filename}</span>
              <span className="shrink-0 text-sky-300">Ubah PDF / Instruksi ▾</span>
            </button>
          ) : (
          <section className="space-y-5 rounded-2xl border border-slate-800 bg-slate-900/75 p-4 shadow-xl shadow-black/20 backdrop-blur-sm sm:p-6 lg:sticky lg:top-24">
            {isMobile && result && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowMobileConfig(false)}
                  className="text-xs font-semibold text-sky-300"
                >
                  Tutup Panel Input ▴
                </button>
              </div>
            )}
            {/* Step 1: File Upload */}
            <div>
              <div className="mb-2.5 flex items-center justify-between">
                <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
                  <span className="flex size-5 items-center justify-center rounded-full bg-brand-500/20 text-[11px] font-bold text-brand-300">
                    1
                  </span>
                  Dokumen PDF
                </span>
                {file && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={clearSelectedFile}
                    className="text-xs font-medium text-rose-300 transition hover:text-rose-200 disabled:opacity-50"
                  >
                    Hapus file
                  </button>
                )}
              </div>

              <div
                onDragOver={(event) => {
                  event.preventDefault();
                  if (!busy) setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => {
                  if (!busy && !file) fileInput.current?.click();
                }}
                className={`group relative rounded-2xl border-2 border-dashed transition ${
                  !file && !busy ? 'cursor-pointer' : ''
                } ${
                  isDragging
                    ? 'border-brand-400 bg-brand-500/10'
                    : file
                      ? 'border-slate-700 bg-slate-950/70 p-4'
                      : 'border-slate-700/90 bg-slate-950/50 p-6 hover:border-brand-500/60 hover:bg-slate-950/80'
                }`}
              >
                <input
                  ref={fileInput}
                  id="pdf-summary-input"
                  type="file"
                  accept=".pdf,application/pdf"
                  disabled={busy}
                  onChange={(event) =>
                    selectPdfFile(event.target.files?.[0] ?? null)
                  }
                  className="sr-only"
                />

                {!file ? (
                  <div className="flex flex-col items-center justify-center text-center">
                    <div className="flex size-12 items-center justify-center rounded-2xl border border-slate-700/80 bg-slate-900 text-brand-300 shadow-inner transition group-hover:scale-105 group-hover:border-brand-500/40">
                      <svg
                        className="size-6"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={1.75}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m6.75 12-3-3m0 0-3 3m3-3v6m-1.5-15H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z"
                        />
                      </svg>
                    </div>
                    <p className="mt-3 text-sm font-semibold text-slate-200">
                      Tarik &amp; lepas PDF di sini, atau{' '}
                      <span className="text-brand-300 underline decoration-brand-400/60 underline-offset-4">
                        pilih file
                      </span>
                    </p>
                    <p className="mt-1.5 text-xs text-slate-400">
                      Maksimal 25 MB · Hingga 300 halaman (teks terbaca)
                    </p>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-rose-500/30 bg-rose-500/15 text-xs font-bold tracking-wider text-rose-300">
                        PDF
                      </div>
                      <div className="min-w-0">
                        <p
                          title={file.name}
                          className="truncate text-sm font-semibold text-slate-100"
                        >
                          {file.name}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-400">
                          {formatFileSize(file.size)} · Siap diringkas
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={(e) => {
                        e.stopPropagation();
                        fileInput.current?.click();
                      }}
                      className="shrink-0 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-600 hover:bg-slate-800 hover:text-white disabled:opacity-50"
                    >
                      Ganti
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Step 2: Instruction & Presets */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
                  <span className="flex size-5 items-center justify-center rounded-full bg-brand-500/20 text-[11px] font-bold text-brand-300">
                    2
                  </span>
                  Instruksi Ringkas
                </span>
                <span className="text-[11px] tabular-nums text-slate-500">
                  {instruction.length}/2000
                </span>
              </div>

              {/* Preset Chips */}
              <div className="flex flex-wrap gap-1.5">
                {INSTRUCTION_PRESETS.map((preset) => {
                  const isActive = instruction.trim() === preset.text;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      disabled={busy}
                      onClick={() => setInstruction(preset.text)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition disabled:opacity-50 ${
                        isActive
                          ? 'border-brand-400/60 bg-brand-500/15 text-brand-200'
                          : 'border-slate-700/80 bg-slate-950/60 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              <textarea
                aria-label="Instruksi ringkasan"
                value={instruction}
                onChange={(event) => setInstruction(event.target.value)}
                maxLength={2000}
                rows={4}
                disabled={busy}
                placeholder="Tuliskan fokus ringkasan yang diinginkan..."
                className="w-full resize-y rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-3 text-sm leading-relaxed text-slate-100 placeholder-slate-500 outline-none transition focus:border-brand-400 focus:ring-2 focus:ring-brand-400/20 disabled:opacity-60"
              />
            </div>

            {/* Feedback Alerts */}
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-rose-700/50 bg-rose-950/40 px-3.5 py-3 text-xs leading-relaxed text-rose-200"
              >
                <span className="mt-0.5 text-rose-400">⚠</span>
                <span>{error}</span>
              </div>
            )}
            {notice && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-xl border border-emerald-700/50 bg-emerald-950/40 px-3.5 py-3 text-xs leading-relaxed text-emerald-200"
              >
                <span className="mt-0.5 text-emerald-400">✓</span>
                <span>{notice}</span>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="button"
              onClick={() => void generateSummary()}
              disabled={busy || !file}
              className="btn-primary w-full justify-center py-2.5 text-sm font-semibold shadow-lg shadow-brand-500/10 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy ? (
                <Spinner size="sm" label="Mengekstrak & meringkas…" />
              ) : (
                'Ringkas dengan Groq'
              )}
            </button>
          </section>
          )}

          {/* Right Panel: Output Reader */}
          <section className="flex min-h-[360px] flex-col rounded-2xl border border-slate-800 bg-slate-900/75 shadow-xl shadow-black/20 lg:min-h-[600px]">
            {/* Sticky Toolbar */}
            <div className="sticky top-14 z-10 flex flex-wrap items-center justify-between gap-3 rounded-t-2xl border-b border-slate-800 bg-slate-900/95 px-4 py-3.5 backdrop-blur-md sm:px-6 md:top-0">
              <div>
                <h2 className="text-sm font-semibold text-slate-100">
                  Hasil Ringkasan
                </h2>
                {result ? (
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                    <span>{result.page_count} hal</span>
                    <span>·</span>
                    <span>
                      {result.extracted_char_count.toLocaleString('id-ID')}{' '}
                      karakter
                    </span>
                    <span>·</span>
                    <span>{result.chunk_count} bagian</span>
                    <span>·</span>
                    <span className="text-brand-300">
                      ~{estimatedReadMinutes} mnt baca
                    </span>
                  </div>
                ) : (
                  <p className="mt-0.5 text-xs text-slate-500">
                    Menunggu dokumen diproses
                  </p>
                )}
              </div>

              {result && (
                <div className="flex flex-wrap items-center gap-2">
                  {/* Preview / Raw Toggle */}
                  <div className="inline-flex rounded-xl border border-slate-700/80 bg-slate-950 p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setViewMode('preview')}
                      className={`rounded-lg px-2.5 py-1 font-medium transition ${
                        viewMode === 'preview'
                          ? 'bg-slate-800 text-slate-100 shadow-sm'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Tampilan
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('raw')}
                      className={`rounded-lg px-2.5 py-1 font-medium transition ${
                        viewMode === 'raw'
                          ? 'bg-slate-800 text-slate-100 shadow-sm'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Markdown
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => void copySummary()}
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    {copied ? '✓ Tersalin' : 'Salin'}
                  </button>
                  <button
                    type="button"
                    onClick={downloadSummary}
                    className="btn-primary px-3 py-1.5 text-xs"
                  >
                    Unduh .md
                  </button>
                </div>
              )}
            </div>

            {/* Body Content */}
            <div className="flex-1 p-5 sm:p-6">
              {busy ? (
                <div className="space-y-4 py-4">
                  <div className="flex items-center gap-3 text-sm text-brand-300">
                    <Spinner size="sm" />
                    <span>
                      Membaca teks PDF dan menyusun ringkasan per bagian…
                    </span>
                  </div>
                  <div className="space-y-3 pt-2">
                    <div className="h-5 w-1/3 animate-pulse rounded-lg bg-slate-800" />
                    <div className="h-4 w-full animate-pulse rounded bg-slate-800/70" />
                    <div className="h-4 w-5/6 animate-pulse rounded bg-slate-800/70" />
                    <div className="h-4 w-4/6 animate-pulse rounded bg-slate-800/70" />
                    <div className="mt-6 h-5 w-1/4 animate-pulse rounded-lg bg-slate-800" />
                    <div className="h-4 w-full animate-pulse rounded bg-slate-800/70" />
                    <div className="h-4 w-11/12 animate-pulse rounded bg-slate-800/70" />
                  </div>
                </div>
              ) : !result ? (
                <div className="flex h-full min-h-[460px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-800/90 bg-slate-950/30 p-8 text-center">
                  <div className="flex size-12 items-center justify-center rounded-2xl border border-slate-800 bg-slate-900 text-slate-400">
                    <svg
                      className="size-6"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={1.5}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25H12"
                      />
                    </svg>
                  </div>
                  <p className="mt-4 text-sm font-semibold text-slate-300">
                    Belum ada ringkasan yang ditampilkan
                  </p>
                  <p className="mt-1 max-w-md text-xs leading-5 text-slate-500">
                    Unggah file PDF di panel kiri, pilih preset instruksi yang sesuai, lalu klik{' '}
                    <span className="font-medium text-slate-400">
                      Ringkas dengan Groq
                    </span>
                    .
                  </p>
                </div>
              ) : viewMode === 'raw' ? (
                <pre className="overflow-x-auto whitespace-pre-wrap rounded-xl border border-slate-800 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-300">
                  {result.summary}
                </pre>
              ) : (
                <article className="pdf-summary-markdown chat-markdown max-w-none leading-relaxed">
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={{
                      table: ({ children }) => (
                        <div className="my-4 max-w-full overflow-x-auto rounded-xl border border-slate-700/90">
                          <table>{children}</table>
                        </div>
                      ),
                      a: ({ children, href }) => (
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {children}
                        </a>
                      ),
                    }}
                  >
                    {result.summary}
                  </ReactMarkdown>
                </article>
              )}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}