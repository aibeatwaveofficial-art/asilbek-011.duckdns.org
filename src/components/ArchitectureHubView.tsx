import React, { useEffect, useState } from 'react';
import { Check, Copy, Layers } from 'lucide-react';
import type { TranslationDict } from '../i18n/translations';
import { api } from '../lib/api';
import type { BlueprintFile } from '../types/gios';

interface ArchitectureHubViewProps {
  t: TranslationDict;
}

export const ArchitectureHubView: React.FC<ArchitectureHubViewProps> = ({ t }) => {
  const [files, setFiles] = useState<BlueprintFile[]>([]);
  const [activeId, setActiveId] = useState<string>('postgres');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    api
      .getBlueprints()
      .then((res) => {
        setFiles(res.files);
        if (res.files.length > 0) setActiveId(res.files[0].id);
      })
      .catch(() => undefined);
  }, []);

  const activeFile = files.find((f) => f.id === activeId) ?? files[0];

  const handleCopy = async () => {
    if (!activeFile) return;
    await navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 pb-24 md:px-8 md:py-10">
      <div className="border-b border-[var(--border-hairline)] pb-5">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-balance">{t.arch.title}</h1>
        <p className="mt-1.5 text-sm text-[var(--text-muted)]">{t.arch.subtitle}</p>
      </div>

      {/* Open Source vs Commercial Modular Separation */}
      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-muted)]">
            <Layers className="h-4 w-4" />
            <span>{t.account.openSourceTier}</span>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-ink)]">{t.arch.openSourceDesc}</p>
        </div>

        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-muted)]">
            <Layers className="h-4 w-4" />
            <span>{t.account.commercialTier}</span>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-ink)]">{t.arch.commercialDesc}</p>
        </div>
      </div>

      {/* System Diagram */}
      <div className="mt-6 overflow-x-auto rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5">
        <pre className="font-mono-tabular text-xs leading-relaxed text-[var(--text-ink)]">{`[ Browser / Mobile / Android APK WebView ]
                   │  https://asilbek-011.duckdns.org (Caddy SSL 80/443)
                   ▼
     [ GIO.S Full-Stack Server :3000  |  Optional Go API :8080 ]
       ├── Auth & Mutable UNIQUE Username
       ├── Anti-Fatigue Feed + Author Diversity
       ├── Honest 1-Like & 1-View Deduplication
       └── YouTube Studio Monetization Engine (AdSense / Monetag / Ad Plugins)
         │                        │
         ▼                        ▼
[ PostgreSQL 18 ]          [ Redis Cache ]
         ▲
         │  video_id / report.json / thumb.jpg
[ Python 3.14 FastAPI Worker :8001 ]
  └── /home/ubuntu/platforma/video_inspect.py (ffmpeg 8.0.1 + mediainfo 26.01 + scenedetect)`}</pre>
      </div>

      {/* Blueprint Code Explorer */}
      <div className="mt-6 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {files.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setActiveId(f.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  activeId === f.id
                    ? 'bg-[var(--accent-ink)] text-[var(--accent-contrast)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-ink)]'
                }`}
              >
                {f.title}
              </button>
            ))}
          </div>

          {activeFile && (
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium hover:border-[var(--text-ink)] whitespace-nowrap"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? t.arch.copiedCode : t.arch.copyCode}</span>
            </button>
          )}
        </div>

        {activeFile && (
          <div>
            <div className="border-b border-[var(--border-hairline)] px-4 py-2 font-mono-tabular text-[11px] text-[var(--text-muted)]">
              {activeFile.path}
            </div>
            <pre className="max-h-[540px] overflow-auto p-4 font-mono-tabular text-xs leading-relaxed text-[var(--text-ink)]">
              <code>{activeFile.content}</code>
            </pre>
          </div>
        )}
      </div>
    </div>
  );
};
