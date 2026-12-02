import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import PhotoLightbox from '../components/PhotoLightbox';
import { PhotoPlaceholder } from '../components/PhotoCard';
import { IconExternal } from '../components/icons';
import { PLACES } from '../lib/data';
import { useCreditLine } from '../lib/credit';
import { useL } from '../lib/l10n';
import { PHOTOS, photoProblem, photoSrc, photoUsable } from '../lib/photos';
import s from './PhotosPage.module.css';

/** Photo credits: every photograph with author, collection, source and licence. */
export default function PhotosPage() {
  const { t } = useTranslation();
  const L = useL();
  const credit = useCreditLine();
  const [open, setOpen] = useState<number | null>(null);
  const usable = PHOTOS.filter(photoUsable);
  const without = PLACES.filter((p) => !PHOTOS.some((ph) => ph.placeId === p.id));

  return (
    <div className="page">
      <div className="page__inner">
        <header className="page__head">
          <span className="eyebrow">{t('photo.count', { count: PHOTOS.length })}</span>
          <h1>{t('photo.creditsTitle')}</h1>
          <p className="lead">{t('photo.creditsLead')}</p>
        </header>

        <ul className={s.list}>
          {PHOTOS.map((p) => {
            const ok = !photoProblem(p);
            const i = usable.findIndex((u) => u.id === p.id);
            return (
              <li key={p.id} className={`card ${s.item}`}>
                {ok ? (
                  <button type="button" className={s.thumb} onClick={() => setOpen(i)} aria-label={`${t('photo.enlarge')}: ${L(p.title)}`}>
                    <img src={photoSrc(p)} alt={L(p.title)} loading="lazy" decoding="async" />
                  </button>
                ) : (
                  <PhotoPlaceholder text={t('photo.pending')} />
                )}
                <div>
                  <h2 className={s.name}>{L(p.title)}</h2>
                  <p className={s.cap}>{L(p.caption)}</p>
                  <p className={s.credit}>{credit(p)}</p>
                  <p className="small muted">
                    {t('photo.usedIn')}: {p.usedIn.join(', ')}
                  </p>
                  {p.sourceUrl && (
                    <a href={p.sourceUrl} target="_blank" rel="noopener noreferrer" className="small">
                      {t('photo.openSource')} <IconExternal style={{ width: '0.9em', height: '0.9em' }} />
                    </a>
                  )}
                </div>
              </li>
            );
          })}
        </ul>

        <h2 className={s.h}>{t('photo.missingTitle')}</h2>
        <p>{t('photo.missingLead')}</p>
        <ul>
          {without.map((p) => (
            <li key={p.id}>{L(p.name)}</li>
          ))}
          <li>{t('photo.missingArchive')}</li>
        </ul>
      </div>
      {open !== null && <PhotoLightbox photos={usable} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />}
    </div>
  );
}
