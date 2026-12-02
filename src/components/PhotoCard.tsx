import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCreditLine } from '../lib/credit';
import { photoSrc, photoSrcSet, photoUsable } from '../lib/photos';
import { useL } from '../lib/l10n';
import type { Photo } from '../types';
import { IconExternal } from './icons';
import { Shanyrak } from './ornaments';
import PhotoLightbox from './PhotoLightbox';
import s from './PhotoCard.module.css';

/** The photo's licence details + link to the original, opened by the small "i" button. */
function InfoPanel({ photo, id }: { photo: Photo; id: string }) {
  const { t } = useTranslation();
  const label = photo.licenseLabel ?? t(`photo.license.${photo.license}`);
  return (
    <dl className={s.info} id={id}>
      <dt>{t('photo.author')}</dt>
      <dd>{photo.author}</dd>
      <dt>{t('photo.collection')}</dt>
      <dd>{photo.collection}</dd>
      {photo.year && (
        <>
          <dt>{t('photo.year')}</dt>
          <dd>
            {photo.yearApproximate ? '~' : ''}
            {photo.year}
          </dd>
        </>
      )}
      <dt>{t('photo.licence')}</dt>
      <dd>
        {photo.licenseUrl ? (
          <a href={photo.licenseUrl} target="_blank" rel="noopener noreferrer">
            {label}
          </a>
        ) : (
          label
        )}
        <span className={s.licKind}> ({t(`photo.license.${photo.license}`)})</span>
      </dd>
      {photo.permissionNote && (
        <>
          <dt>{t('photo.permission')}</dt>
          <dd>{photo.permissionNote}</dd>
        </>
      )}
      {photo.sourceUrl && (
        <>
          <dt>{t('photo.source')}</dt>
          <dd>
            <a href={photo.sourceUrl} target="_blank" rel="noopener noreferrer">
              {t('photo.openSource')} <IconExternal className={s.ext} />
            </a>
          </dd>
        </>
      )}
    </dl>
  );
}

/** Labelled placeholder: shown when a photo is missing or lacks author / licence. */
export function PhotoPlaceholder({ text }: { text: string }) {
  return (
    <figure className={s.placeholder}>
      <Shanyrak className={s.phIcon} />
      <figcaption>{text}</figcaption>
    </figure>
  );
}

/**
 * Photo with a visible credit line, an "i" button (source + licence), an archive (sepia) toggle with grain,
 * lazy loading, and a lightbox on click. Never renders without author + licence.
 */
export default function PhotoCard({
  photo,
  gallery,
  sepia = false,
  compact = false,
  className = '',
}: {
  photo: Photo;
  /** Photos the lightbox can step through (defaults to just this one). */
  gallery?: Photo[];
  sepia?: boolean;
  compact?: boolean;
  className?: string;
}) {
  const { t } = useTranslation();
  const L = useL();
  const credit = useCreditLine();
  const [archive, setArchive] = useState(sepia);
  const [info, setInfo] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const list = gallery?.length ? gallery : [photo];
  const infoId = `photo-info-${photo.id}`;

  if (!photoUsable(photo)) return <PhotoPlaceholder text={t('photo.pending')} />;

  return (
    <figure className={`${s.card} ${compact ? s.compact : ''} ${className}`}>
      <div className={s.frame}>
        <button type="button" className={s.imgBtn} onClick={() => setOpen(Math.max(0, list.findIndex((p) => p.id === photo.id)))} aria-label={`${t('photo.enlarge')}: ${L(photo.title)}`}>
          <img
            src={photoSrc(photo)}
            srcSet={photoSrcSet(photo)}
            sizes="(max-width: 767px) 92vw, 420px"
            alt={L(photo.title)}
            loading="lazy"
            decoding="async"
            className={archive ? s.sepia : ''}
          />
          <span className={s.grain} aria-hidden="true" />
        </button>
        <div className={s.tools}>
          <button type="button" className={s.tool} aria-pressed={archive} onClick={() => setArchive((v) => !v)} title={t('photo.archiveHint')}>
            {t('photo.archive')}
          </button>
          <button type="button" className={`${s.tool} ${s.iBtn}`} aria-expanded={info} aria-controls={infoId} onClick={() => setInfo((v) => !v)} aria-label={t('photo.info')} title={t('photo.info')}>
            i
          </button>
        </div>
      </div>
      <figcaption className={s.caption}>
        {!compact && <span className={s.capText}>{L(photo.caption)} </span>}
        <span className={s.credit}>{credit(photo)}</span>
      </figcaption>
      {info && <InfoPanel photo={photo} id={infoId} />}
      {open !== null && <PhotoLightbox photos={list} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />}
    </figure>
  );
}
