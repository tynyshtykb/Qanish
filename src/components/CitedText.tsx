import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { SOURCE_BY_ID } from '../lib/data';
import { useApp } from '../store';

/** One numbered citation. Interactive ones open the Sources drawer at that source. */
export function Cite({ id, interactive = true }: { id: number; interactive?: boolean }) {
  const { t } = useTranslation();
  const openSources = useApp((s) => s.openSources);
  const src = SOURCE_BY_ID.get(id);
  const label = t('sources.cite', { n: id, title: src?.title ?? '?' });
  if (!interactive) {
    return (
      <sup className="cite cite--static" aria-label={label}>
        [{id}]
      </sup>
    );
  }
  return (
    <sup className="cite">
      <button type="button" onClick={() => openSources(id)} aria-label={label} title={src ? `${src.title} — ${src.publisher}` : undefined}>
        [{id}]
      </button>
    </sup>
  );
}

/** Renders text, turning every "[n]" into a citation that points to sources.json. */
export default function CitedText({ text, interactive = true }: { text: string; interactive?: boolean }) {
  const parts = text.split(/(\[\d+\])/g);
  return (
    <>
      {parts.map((part, i) => {
        const m = /^\[(\d+)\]$/.exec(part);
        return m ? <Cite key={i} id={Number(m[1])} interactive={interactive} /> : <Fragment key={i}>{part}</Fragment>;
      })}
    </>
  );
}
