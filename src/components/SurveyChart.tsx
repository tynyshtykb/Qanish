import { useEffect, useMemo, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { Bar, CartesianGrid, ComposedChart, LabelList, Line, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipProps } from 'recharts';
import { useTranslation } from 'react-i18next';
import { SURVEY_DEFAULT } from '../lib/data';
import { useL } from '../lib/l10n';
import { useApp } from '../store';
import type { Survey } from '../types';
import { IconDownload, IconReset } from './icons';
import s from './SurveyChart.module.css';

const KEY = 'satbayev-survey';

/* One hue, two shades (before = muted, after = strong); validated with the
   dataviz palette checker against each theme's surface. */
const SERIES = {
  light: { before: '#5b8fd0', after: '#0f3f7a', grid: '#e6dcc6', text: '#574f43', surface: '#fffcf5' },
  dark: { before: '#4f86c9', after: '#bcd8f7', grid: '#29466a', text: '#c9bea9', surface: '#10233b' },
};

function load(): Survey {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...SURVEY_DEFAULT, ...(JSON.parse(raw) as Survey) };
  } catch {
    /* ignore */
  }
  return SURVEY_DEFAULT;
}

const pct = (v: number | null) => (v == null ? '—' : `${v}%`);

/** Wraps long Y-axis labels onto several lines. */
function WrappedTick({ x, y, payload, fill }: { x?: number; y?: number; payload?: { value: string }; fill: string }) {
  const words = String(payload?.value ?? '').split(' ');
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    if ((line + ' ' + w).trim().length > 26 && line) {
      lines.push(line);
      line = w;
    } else line = (line + ' ' + w).trim();
  }
  lines.push(line);
  const start = -((lines.length - 1) * 15) / 2;
  return (
    <text x={x} y={y} textAnchor="end" fill={fill} fontSize={13} fontFamily="var(--font-body)">
      {lines.map((l, i) => (
        <tspan key={i} x={(x ?? 0) - 8} dy={i === 0 ? start + 4 : 15}>
          {l}
        </tspan>
      ))}
    </text>
  );
}

export default function SurveyChart() {
  const { t } = useTranslation();
  const L = useL();
  const theme = useApp((st) => st.theme);
  const reduced = useReducedMotion();
  const [data, setData] = useState<Survey>(load);
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);
  const c = SERIES[theme];

  useEffect(() => {
    if (data === SURVEY_DEFAULT) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
      setSaved(true);
    } catch {
      /* ignore */
    }
  }, [data]);

  const rows = useMemo(
    () =>
      data.items.map((it) => ({
        id: it.id,
        label: L(it.label),
        before: it.before,
        after: it.after,
        range: it.before != null && it.after != null ? [Math.min(it.before, it.after), Math.max(it.before, it.after)] : null,
      })),
    [data, L],
  );
  const hasData = rows.some((r) => r.before != null || r.after != null);

  const setValue = (id: string, key: 'before' | 'after', raw: string) => {
    const v = raw === '' ? null : Math.max(0, Math.min(100, Math.round(Number(raw) * 10) / 10));
    setData((d) => ({ ...d, items: d.items.map((it) => (it.id === id ? { ...it, [key]: Number.isFinite(v as number) || v === null ? v : null } : it)) }));
  };
  const setMeta = (key: 'respondentsBefore' | 'respondentsAfter' | 'collectedOn', raw: string) => {
    setData((d) => ({ ...d, [key]: raw === '' ? null : key === 'collectedOn' ? raw : Math.max(0, Math.round(Number(raw))) }));
  };
  const exportJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2) + '\n'], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'survey.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  const reset = () => {
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
    setData(SURVEY_DEFAULT);
    setSaved(false);
  };

  const summary = rows.map((r) => `${r.label}: ${t('survey.before')} ${pct(r.before)}, ${t('survey.after')} ${pct(r.after)}`).join('; ');

  const TooltipBox = ({ active, payload }: TooltipProps<number, string>) => {
    if (!active || !payload?.length) return null;
    const row = payload[0].payload as (typeof rows)[number];
    return (
      <div className={s.tooltip}>
        <p className={s.ttLabel}>{row.label}</p>
        <p>
          <span className={s.swatch} style={{ background: c.before }} /> {t('survey.before')}: <b>{pct(row.before)}</b>
        </p>
        <p>
          <span className={s.swatch} style={{ background: c.after }} /> {t('survey.after')}: <b>{pct(row.after)}</b>
        </p>
      </div>
    );
  };

  return (
    <section className={`card ${s.wrap}`} aria-labelledby="survey-title">
      <header className={s.head}>
        <h2 id="survey-title">{t('survey.title')}</h2>
        <span className={s.badge}>{t('survey.badge')}</span>
      </header>
      <p className="muted small">{t('survey.lead')}</p>
      {(data.respondentsBefore != null || data.respondentsAfter != null) && (
        <p className="small">
          {t('survey.respondents', { before: data.respondentsBefore ?? '—', after: data.respondentsAfter ?? '—' })}
          {data.collectedOn ? ` · ${data.collectedOn}` : ''}
        </p>
      )}

      {hasData ? (
        <figure className={s.figure}>
          <div className={s.legend} aria-hidden="true">
            <span>
              <span className={s.dot} style={{ background: c.before }} /> {t('survey.before')}
            </span>
            <span>
              <span className={s.dot} style={{ background: c.after }} /> {t('survey.after')}
            </span>
          </div>
          <div role="img" aria-label={`${t('survey.chartLabel')}. ${summary}`} style={{ height: rows.length * 72 + 48 }}>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart layout="vertical" data={rows} margin={{ top: 8, right: 48, bottom: 8, left: 8 }}>
                <CartesianGrid horizontal={false} stroke={c.grid} strokeWidth={1} />
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  ticks={[0, 25, 50, 75, 100]}
                  tickFormatter={(v: number) => `${v}%`}
                  tick={{ fill: c.text, fontSize: 12 }}
                  axisLine={{ stroke: c.grid }}
                  tickLine={false}
                />
                <YAxis type="category" dataKey="label" width={210} tickLine={false} axisLine={false} tick={<WrappedTick fill={c.text} />} />
                <Tooltip content={<TooltipBox />} cursor={{ fill: theme === 'dark' ? 'rgba(141,189,245,0.08)' : 'rgba(15,63,122,0.06)' }} />
                <Bar dataKey="range" barSize={4} fill={c.before} fillOpacity={0.55} radius={2} isAnimationActive={!reduced} animationDuration={900} />
                <Line dataKey="before" stroke="none" isAnimationActive={!reduced} legendType="none"
                  dot={{ r: 7, fill: c.before, stroke: c.surface, strokeWidth: 2 }}
                  activeDot={{ r: 9, fill: c.before, stroke: c.surface, strokeWidth: 2 }} />
                <Line dataKey="after" stroke="none" isAnimationActive={!reduced} animationBegin={300} legendType="none"
                  dot={{ r: 7, fill: c.after, stroke: c.surface, strokeWidth: 2 }}
                  activeDot={{ r: 9, fill: c.after, stroke: c.surface, strokeWidth: 2 }}>
                  <LabelList dataKey="after" position="right" offset={12} formatter={(v: number | null) => (v == null ? '' : `${v}%`)} fill={c.text} fontSize={13} fontWeight={700} />
                </Line>
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </figure>
      ) : (
        <p className={s.empty}>{t('survey.empty')}</p>
      )}

      <div className="table-scroll">
        <table className="data">
          <caption>{t('survey.table')}</caption>
          <thead>
            <tr>
              <th scope="col">{t('survey.item')}</th>
              <th scope="col">{t('survey.before')}</th>
              <th scope="col">{t('survey.after')}</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((it) => (
              <tr key={it.id}>
                <th scope="row">{L(it.label)}</th>
                {(['before', 'after'] as const).map((k) => (
                  <td key={k}>
                    {editing ? (
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step={0.1}
                        inputMode="decimal"
                        className={s.num}
                        value={it[k] ?? ''}
                        onChange={(e) => setValue(it.id, k, e.target.value)}
                        aria-label={`${L(it.label)} — ${t(`survey.${k}`)}`}
                      />
                    ) : (
                      pct(it[k])
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className={s.meta}>
          <label>
            {t('survey.respondentsBefore')}
            <input type="number" min={0} value={data.respondentsBefore ?? ''} onChange={(e) => setMeta('respondentsBefore', e.target.value)} />
          </label>
          <label>
            {t('survey.respondentsAfter')}
            <input type="number" min={0} value={data.respondentsAfter ?? ''} onChange={(e) => setMeta('respondentsAfter', e.target.value)} />
          </label>
          <label>
            {t('survey.collectedOn')}
            <input type="date" value={data.collectedOn ?? ''} onChange={(e) => setMeta('collectedOn', e.target.value)} />
          </label>
        </div>
      )}

      <div className={s.actions}>
        <button type="button" className="btn btn--small" aria-expanded={editing} onClick={() => setEditing((v) => !v)}>
          {editing ? t('survey.hideEdit') : t('survey.edit')}
        </button>
        <button type="button" className="btn btn--small" onClick={exportJson}>
          <IconDownload /> {t('survey.export')}
        </button>
        <button type="button" className="btn btn--small btn--ghost" onClick={reset}>
          <IconReset /> {t('survey.reset')}
        </button>
        <span className="small muted" role="status">
          {saved ? t('survey.saved') : ''}
        </span>
      </div>
      <p className="small muted">{t('survey.exportHint')}</p>
    </section>
  );
}
