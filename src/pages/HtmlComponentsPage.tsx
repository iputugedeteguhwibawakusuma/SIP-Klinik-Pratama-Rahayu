import { ArrowLeft, Check, Code2, Copy, Download, ExternalLink, Eye } from 'lucide-react';
import { useEffect, useState } from 'react';
import ClinicLogo from '../components/ClinicLogo';

interface HtmlComponentMeta {
  id: string;
  filename: string;
  title: string;
  category: 'Awal & Publik' | 'Operasional Petugas' | 'Administrator' | 'Komponen Bersama';
  description: string;
}

interface HtmlComponentsPageProps {
  onBack?: () => void;
}

const CATEGORIES = [
  'Semua',
  'Awal & Publik',
  'Operasional Petugas',
  'Administrator',
  'Komponen Bersama',
] as const;

export default function HtmlComponentsPage({ onBack }: HtmlComponentsPageProps) {
  const [items, setItems] = useState<HtmlComponentMeta[]>([]);
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('Semua');
  const [selected, setSelected] = useState<HtmlComponentMeta | null>(null);
  const [viewMode, setViewMode] = useState<'preview' | 'code'>('preview');
  const [htmlSource, setHtmlSource] = useState('');
  const [loadingSource, setLoadingSource] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch('/html/manifest.json')
      .then((res) => res.json())
      .then((list: HtmlComponentMeta[]) => {
        setItems(list);
        if (list.length > 0) {
          setSelected(list[0]);
        }
      })
      .catch(() => {
        setItems([]);
      });
  }, []);

  useEffect(() => {
    if (!selected) return;
    let active = true;
    setLoadingSource(true);
    setCopied(false);
    fetch(`/html/${selected.filename}`)
      .then((res) => res.text())
      .then((text) => {
        if (active) setHtmlSource(text);
      })
      .catch(() => {
        if (active) setHtmlSource('<!-- Gagal memuat berkas HTML -->');
      })
      .finally(() => {
        if (active) setLoadingSource(false);
      });
    return () => {
      active = false;
    };
  }, [selected]);

  const filteredItems =
    category === 'Semua' ? items : items.filter((item) => item.category === category);

  const handleCopy = async () => {
    if (!htmlSource) return;
    try {
      await navigator.clipboard.writeText(htmlSource);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <ClinicLogo className="w-11 h-11 border border-slate-200" />
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">
              Komponen Aplikasi dalam Bentuk HTML5
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Pratinjau langsung, salin kode sumber, atau unduh seluruh 15 komponen antarmuka dalam format HTML mandiri.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali</span>
            </button>
          )}
          <a
            href="/html/index.html"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap"
          >
            <ExternalLink className="w-4 h-4" />
            <span>Buka Indeks HTML</span>
          </a>
          <a
            href="/html/semua-komponen-lengkap.html"
            download="semua-komponen-lengkap.html"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Unduh Semua (1 File HTML)</span>
          </a>
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 border border-slate-200 rounded-xl w-fit">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              category === cat
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Component Selector + Preview / Source */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Daftar Komponen HTML
            </h2>
            <span className="text-xs text-slate-500 tabular-nums">{filteredItems.length} berkas</span>
          </div>
          <div className="divide-y divide-slate-200 max-h-[620px] overflow-y-auto">
            {filteredItems.map((item) => {
              const isSelected = selected?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelected(item)}
                  className={`w-full text-left px-4 py-3 transition-colors ${
                    isSelected ? 'bg-teal-50/80' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="text-xs font-semibold text-teal-700">{item.category}</div>
                  <div className="text-sm font-semibold text-slate-900 mt-0.5">{item.title}</div>
                  <div className="text-xs font-mono text-slate-500 mt-0.5">{item.filename}</div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
          {selected ? (
            <>
              <div className="px-5 py-3.5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="font-display text-base font-bold text-slate-900 truncate">
                    {selected.title}
                  </h2>
                  <p className="text-xs text-slate-500 truncate mt-0.5">{selected.description}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <div className="inline-flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setViewMode('preview')}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md ${
                        viewMode === 'preview'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Pratinjau</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('code')}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md ${
                        viewMode === 'code'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Code2 className="w-3.5 h-3.5" />
                      <span>Kode HTML</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopy}
                    disabled={loadingSource}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Tersalin' : 'Salin'}</span>
                  </button>

                  <a
                    href={`/html/${selected.filename}`}
                    download={selected.filename}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Unduh .html</span>
                  </a>
                </div>
              </div>

              {viewMode === 'preview' ? (
                <div className="bg-slate-50">
                  <iframe
                    key={selected.filename}
                    src={`/html/${selected.filename}`}
                    title={selected.title}
                    className="w-full h-[600px] border-0 bg-slate-50"
                  />
                </div>
              ) : (
                <div className="p-4 bg-slate-950 text-slate-100 max-h-[600px] overflow-auto">
                  {loadingSource ? (
                    <div className="text-xs text-slate-400">Memuat kode HTML...</div>
                  ) : (
                    <pre className="text-xs font-mono leading-relaxed whitespace-pre-wrap break-words">
                      <code>{htmlSource}</code>
                    </pre>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="p-10 text-center text-sm text-slate-500">
              Memuat daftar komponen HTML...
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
