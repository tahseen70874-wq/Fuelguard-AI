import { useState, type ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info, Loader2, Sparkles } from 'lucide-react';
import { requestAiAnalysis, type AiAnalysisResponse } from '../../lib/recordsStore';
import { isSupabaseConfigured } from '../../lib/supabaseClient';

export function KpiCard({
  label,
  value,
  hint,
  icon,
  tone = 'default',
}: {
  label: string;
  value: string;
  hint?: string;
  icon?: ReactNode;
  tone?: 'default' | 'emerald' | 'amber' | 'red';
}) {
  const accent =
    tone === 'emerald'
      ? 'border-t-2 border-t-[#047857]'
      : tone === 'amber'
        ? 'border-t-2 border-t-amber-600'
        : tone === 'red'
          ? 'border-t-2 border-t-red-600'
          : '';

  return (
    <article className={`rounded-md border border-slate-200 bg-white p-4 sm:p-5 ${accent}`}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[12.5px] font-medium text-slate-600">{label}</p>
        {icon && <span className="shrink-0 text-[#0B1F3A]">{icon}</span>}
      </div>
      <p className="mt-2 font-display text-[22px] font-bold tracking-[-0.02em] text-[#0B1F3A] tabular-nums sm:text-[24px]">
        {value}
      </p>
      {hint && <p className="mt-1 text-[12px] text-slate-500">{hint}</p>}
    </article>
  );
}

export type BadgeTone = 'ok' | 'warn' | 'alert' | 'neutral';

export function StatusBadge({
  label,
  tone,
}: {
  label: string;
  tone: BadgeTone;
}) {
  const classes =
    tone === 'ok'
      ? 'border-emerald-200 bg-emerald-50 text-[#047857]'
      : tone === 'warn'
        ? 'border-amber-200 bg-amber-50 text-amber-800'
        : tone === 'alert'
          ? 'border-red-200 bg-red-50 text-red-700'
          : 'border-slate-200 bg-slate-50 text-slate-700';

  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded border px-2 py-0.5 text-[11.5px] font-semibold ${classes}`}>
      {label}
    </span>
  );
}

export function ModuleSectionCard({
  title,
  subtitle,
  rightSlot,
  children,
}: {
  title: string;
  subtitle?: string;
  rightSlot?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="min-w-0">
          <h2 className="font-display text-[17px] font-bold tracking-[-0.015em] text-[#0B1F3A]">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-0.5 text-[13px] text-slate-600">{subtitle}</p>
          )}
        </div>
        {rightSlot && <div className="shrink-0">{rightSlot}</div>}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

export interface SimpleBarDatum {
  label: string;
  value: number;
  secondaryValue?: number;
  hint?: string;
  highlight?: 'navy' | 'emerald' | 'amber' | 'red';
}

export function SimpleBarChart({
  data,
  unit = '',
  primaryLabel = 'Value',
  secondaryLabel,
  heightClass = 'h-[190px]',
}: {
  data: readonly SimpleBarDatum[];
  unit?: string;
  primaryLabel?: string;
  secondaryLabel?: string;
  heightClass?: string;
}) {
  const [activeIndex, setActiveIndex] = useState<number>(Math.max(0, data.length - 1));
  const maxVal = Math.max(
    1,
    ...data.flatMap((d) => [Math.abs(d.value), Math.abs(d.secondaryValue ?? 0)]),
  );
  const current = data[Math.min(activeIndex, Math.max(0, data.length - 1))];

  const barBg = (highlight?: SimpleBarDatum['highlight']) => {
    switch (highlight) {
      case 'emerald':
        return 'bg-[#047857]';
      case 'amber':
        return 'bg-amber-500';
      case 'red':
        return 'bg-red-600';
      default:
        return 'bg-[#0B1F3A]';
    }
  };

  if (data.length === 0) {
    return (
      <p className="py-8 text-center text-[13.5px] text-slate-500">
        No chart records to display.
      </p>
    );
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[13px]">
        <div className="flex flex-wrap items-center gap-4 text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#0B1F3A]" aria-hidden="true" />
            {primaryLabel}
          </span>
          {secondaryLabel && (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#047857]" aria-hidden="true" />
              {secondaryLabel}
            </span>
          )}
        </div>
        {current && (
          <div className="font-medium text-[#0B1F3A] tabular-nums">
            <span className="text-slate-500">{current.label}: </span>
            <span>
              {current.value.toLocaleString('en-US')}
              {unit ? ` ${unit}` : ''}
            </span>
            {secondaryLabel && current.secondaryValue !== undefined && (
              <span className="ml-2 text-[#047857]">
                / {current.secondaryValue.toLocaleString('en-US')}
                {unit ? ` ${unit}` : ''}
              </span>
            )}
            {current.hint && (
              <span className="ml-2 text-slate-500">({current.hint})</span>
            )}
          </div>
        )}
      </div>

      <div className={`flex items-end gap-2 border-b border-slate-200 px-1 pt-3 ${heightClass}`}>
        {data.map((item, idx) => {
          const primaryPct = Math.max(4, Math.round((Math.abs(item.value) / maxVal) * 100));
          const secondaryPct =
            item.secondaryValue !== undefined
              ? Math.max(4, Math.round((Math.abs(item.secondaryValue) / maxVal) * 100))
              : 0;
          const isSelected = idx === activeIndex;

          return (
            <button
              key={`${item.label}-${idx}`}
              type="button"
              onMouseEnter={() => setActiveIndex(idx)}
              onFocus={() => setActiveIndex(idx)}
              onClick={() => setActiveIndex(idx)}
              aria-label={`${item.label}: ${item.value} ${unit}`}
              className={`group flex h-full flex-1 cursor-pointer items-end justify-center gap-1 rounded-t px-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-[#047857] ${
                isSelected ? 'bg-slate-50' : 'hover:bg-slate-50/70'
              }`}
            >
              <span
                className={`block w-full max-w-[30px] rounded-t-xs transition-opacity ${barBg(
                  item.highlight,
                )} ${isSelected ? 'opacity-100' : 'opacity-80 group-hover:opacity-100'}`}
                style={{ height: `${primaryPct}%` }}
              />
              {secondaryLabel && item.secondaryValue !== undefined && (
                <span
                  className={`block w-full max-w-[30px] rounded-t-xs bg-[#047857] transition-opacity ${
                    isSelected ? 'opacity-100' : 'opacity-75 group-hover:opacity-100'
                  }`}
                  style={{ height: `${secondaryPct}%` }}
                />
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-2 flex gap-2 px-1">
        {data.map((item, idx) => (
          <span
            key={`${item.label}-lbl-${idx}`}
            className={`flex-1 truncate text-center text-[11px] tabular-nums ${
              idx === activeIndex ? 'font-semibold text-[#0B1F3A]' : 'text-slate-500'
            }`}
          >
            {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export function PersistenceNotice({ lastMessage }: { lastMessage: string | null }) {
  if (lastMessage) {
    const isLive = lastMessage.includes('Saved to Supabase') || lastMessage.includes('Record saved to Supabase');
    return (
      <p
        role="status"
        className={`mt-3 flex items-center gap-1.5 text-[12.5px] font-medium ${
          isLive ? 'text-[#047857]' : 'text-amber-800'
        }`}
      >
        {isLive ? (
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        ) : (
          <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        )}
        <span>{lastMessage}</span>
      </p>
    );
  }
  return (
    <p className="mt-3 text-[12px] text-slate-500">
      {isSupabaseConfigured
        ? 'Connected to Supabase database — new entries will attempt live persistence.'
        : 'Demo session only — connect Supabase to save records permanently.'}
    </p>
  );
}

export function GeminiAnalysisPanel({
  moduleId,
  title = 'Gemini AI Analysis',
  description,
  dataset,
  isDemoData = true,
  geminiConfigured,
  defaultQuestion,
}: {
  moduleId: string;
  title?: string;
  description: string;
  dataset: unknown;
  isDemoData?: boolean;
  geminiConfigured: boolean;
  defaultQuestion: string;
}) {
  const [question, setQuestion] = useState(defaultQuestion);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiAnalysisResponse | null>(null);

  const handleRun = async () => {
    setLoading(true);
    setError(null);
    const res = await requestAiAnalysis({
      moduleId,
      question,
      data: dataset,
      isDemoData,
    });
    setLoading(false);
    if (!res.ok) {
      setResult(null);
      setError(res.error);
      return;
    }
    setResult(res.result);
  };

  return (
    <section className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#047857]" strokeWidth={2} aria-hidden="true" />
            <h2 className="font-display text-[16px] font-bold text-[#0B1F3A]">{title}</h2>
          </div>
          <p className="mt-1 max-w-[68ch] text-[13px] text-slate-600">{description}</p>
        </div>
        <StatusBadge
          label={geminiConfigured ? 'Gemini Live' : 'Key Required'}
          tone={geminiConfigured ? 'ok' : 'warn'}
        />
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          aria-label="Analysis question for Gemini AI"
          className="min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-[13.5px] text-[#0B1F3A] focus:border-[#047857] focus:outline-2 focus:outline-[#047857]/20"
        />
        <button
          type="button"
          onClick={handleRun}
          disabled={loading}
          className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md bg-[#0B1F3A] px-4 py-2 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#132d54] disabled:cursor-not-allowed disabled:opacity-65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857]"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Analyzing...</span>
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>Analyze with Gemini</span>
            </>
          )}
        </button>
      </div>

      {!geminiConfigured && !error && !result && (
        <p className="mt-3 text-[12.5px] text-slate-600">
          Live Gemini analysis activates once <strong className="font-semibold text-[#0B1F3A]">GEMINI_API_KEY</strong> is set in Settings &gt; Secrets. No simulated AI output is generated.
        </p>
      )}

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {result && (
        <div className="mt-4 rounded-md border border-emerald-200 bg-white p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2 text-[11.5px] text-slate-500">
            <span>
              Model: <strong className="font-semibold text-[#0B1F3A]">{result.model}</strong> · Source: {result.dataSource}
            </span>
            <span>{new Date(result.analyzedAt).toLocaleString()}</span>
          </div>
          <div className="whitespace-pre-line text-[13.5px] leading-relaxed text-[#0B1F3A]">
            {result.analysis}
          </div>
        </div>
      )}
    </section>
  );
}
