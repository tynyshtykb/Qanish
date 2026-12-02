import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import SourceList from '../components/SourceList';
import OrnamentDivider from '../components/OrnamentDivider';
import { SOURCES } from '../lib/data';
import type { SourceType } from '../types';

const TYPES: (SourceType | 'all')[] = ['all', 'academic', 'state', 'museum', 'press', 'encyclopedia', 'print'];

export default function SourcesPage() {
  const { t } = useTranslation();
  const [filter, setFilter] = useState<SourceType | 'all'>('all');
  const count = (ty: SourceType | 'all') => (ty === 'all' ? SOURCES.length : SOURCES.filter((x) => x.type === ty).length);

  return (
    <div className="page">
      <div className="page__narrow">
        <header className="page__head">
          <span className="eyebrow">{t('sources.count', { count: SOURCES.length })}</span>
          <h1>{t('sources.title')}</h1>
          <p className="lead">{t('sources.lead')}</p>
        </header>
        <p className="callout">{t('sources.rule')}</p>
        <OrnamentDivider compact />
        <div role="group" aria-label={t('sources.filter')} style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '1rem' }}>
          {TYPES.map((ty) => (
            <button key={ty} type="button" className="chip" aria-pressed={filter === ty} onClick={() => setFilter(ty)}>
              {ty === 'all' ? t('sources.all') : t(`sources.type.${ty}`)} ({count(ty)})
            </button>
          ))}
        </div>
        <SourceList idPrefix="page-src" filter={filter} />
      </div>
    </div>
  );
}
