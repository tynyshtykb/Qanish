import { useTranslation } from 'react-i18next';
import { SOURCES } from '../lib/data';
import { useL, useLang } from '../lib/l10n';
import type { Source, SourceType } from '../types';
import { IconExternal } from './icons';
import s from './SourceList.module.css';

const KK_MONTHS = ['қаңтар', 'ақпан', 'наурыз', 'сәуір', 'мамыр', 'маусым', 'шілде', 'тамыз', 'қыркүйек', 'қазан', 'қараша', 'желтоқсан'];

export function formatDate(iso: string, lang: string) {
  const [y, m, d] = iso.split('-').map(Number);
  // Browser ICU data for Kazakh is often incomplete ("2026 M12 2"), so format kk by hand.
  if (lang === 'kk' && y && m && d) return `${y} жылғы ${d} ${KK_MONTHS[m - 1]}`;
  try {
    return new Intl.DateTimeFormat(lang === 'kk' ? 'kk-KZ' : lang === 'ru' ? 'ru-RU' : 'en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date(`${iso}T12:00:00`));
  } catch {
    return iso;
  }
}

const host = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};

export default function SourceList({
  idPrefix,
  highlightId = null,
  filter = 'all',
}: {
  idPrefix: string;
  highlightId?: number | null;
  filter?: SourceType | 'all';
}) {
  const { t } = useTranslation();
  const L = useL();
  const lang = useLang();
  const items: Source[] = filter === 'all' ? SOURCES : SOURCES.filter((x) => x.type === filter);

  return (
    <ol className={s.list}>
      {items.map((src) => (
        <li
          key={src.id}
          id={`${idPrefix}-${src.id}`}
          tabIndex={-1}
          className={`${s.item} ${highlightId === src.id ? s.highlight : ''}`}
        >
          <span className={s.num} aria-hidden="true">
            [{src.id}]
          </span>
          <div className={s.body}>
            <p className={s.title} lang={src.lang}>
              <span className="visually-hidden">[{src.id}] </span>
              {src.url ? (
                <a href={src.url} target="_blank" rel="noopener noreferrer">
                  {src.title}
                  <IconExternal className={s.ext} />
                </a>
              ) : (
                src.title
              )}
            </p>
            <p className={s.meta}>
              {src.author ? <>{src.author} · </> : null}
              {src.publisher}
              {src.url ? <span className={s.host}> · {host(src.url)}</span> : <> · {t('sources.noUrl')}</>}
            </p>
            <p className={s.tags}>
              <span className={`${s.type} ${s[`t_${src.type}`]}`}>{t(`sources.type.${src.type}`)}</span>
              <span>
                {t('sources.lang')}: {src.lang.toUpperCase()}
              </span>
              <span>
                {t('sources.accessed')}: <time dateTime={src.accessed}>{formatDate(src.accessed, lang)}</time>
              </span>
            </p>
            <p className={s.note}>
              {t(`sources.reliability.${src.type}`)}
              {src.note ? <> {L(src.note)}</> : null}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}
