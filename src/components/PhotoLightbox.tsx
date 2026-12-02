import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { useCreditLine } from '../lib/credit';
import { photoSrc, photoSrcSet, photoUsable } from '../lib/photos';
import { useL } from '../lib/l10n';
import type { Photo } from '../types';
import { IconClose, IconLeft, IconRight } from './icons';
import s from './PhotoLightbox.module.css';

/** Full-screen viewer: zoom (+ / − / 0, wheel), drag to pan, ← → between photos, Esc closes, sepia toggle. */
export default function PhotoLightbox({ photos, index, onIndex, onClose }: { photos: Photo[]; index: number; onIndex: (i: number) => void; onClose: () => void }) {
  const { t } = useTranslation();
  const L = useL();
  const credit = useCreditLine();
  const root = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [archive, setArchive] = useState(false);
  const photo = photos[index];

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    root.current?.focus();
    return () => prev?.focus?.();
  }, []);
  useEffect(() => {
    setZoom(1);
    setPos({ x: 0, y: 0 });
  }, [index]);

  const go = (d: number) => onIndex((index + d + photos.length) % photos.length);
  const z = (v: number) => {
    const n = Math.max(1, Math.min(5, v));
    setZoom(n);
    if (n === 1) setPos({ x: 0, y: 0 });
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      onClose();
    } else if (e.key === 'ArrowLeft' && photos.length > 1) go(-1);
    else if (e.key === 'ArrowRight' && photos.length > 1) go(1);
    else if (e.key === '+' || e.key === '=') z(zoom + 0.5);
    else if (e.key === '-') z(zoom - 0.5);
    else if (e.key === '0') z(1);
    else if (e.key === 'Tab') {
      const nodes = [...(root.current?.querySelectorAll<HTMLElement>('button, a[href]') ?? [])];
      if (!nodes.length) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };
  const down = (e: PointerEvent) => {
    if (zoom <= 1) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, ox: pos.x, oy: pos.y };
  };
  const move = (e: PointerEvent) => {
    if (drag.current) setPos({ x: drag.current.ox + e.clientX - drag.current.x, y: drag.current.oy + e.clientY - drag.current.y });
  };

  if (!photoUsable(photo)) return null;

  return createPortal(
    <div className={s.root} role="dialog" aria-modal="true" aria-label={L(photo.title)} tabIndex={-1} ref={root} onKeyDown={onKey}>
      <div className={s.bar}>
        <span className={s.count}>
          {index + 1} / {photos.length}
        </span>
        <div className={s.btns}>
          <button type="button" className="btn btn--small" onClick={() => z(zoom - 0.5)} aria-label={t('photo.zoomOut')}>
            −
          </button>
          <button type="button" className="btn btn--small" onClick={() => z(zoom + 0.5)} aria-label={t('photo.zoomIn')}>
            +
          </button>
          <button type="button" className="chip" aria-pressed={archive} onClick={() => setArchive((v) => !v)}>
            {t('photo.archive')}
          </button>
          <button type="button" className="btn btn--small btn--icon" onClick={onClose} aria-label={t('common.close')}>
            <IconClose />
          </button>
        </div>
      </div>
      <div
        className={s.stage}
        onWheel={(e) => z(zoom + (e.deltaY < 0 ? 0.3 : -0.3))}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={() => (drag.current = null)}
        style={{ cursor: zoom > 1 ? 'grab' : 'default' }}
      >
        {photos.length > 1 && (
          <button type="button" className={`${s.nav} ${s.prev}`} onClick={() => go(-1)} aria-label={t('place.prev')}>
            <IconLeft />
          </button>
        )}
        <img
          src={photoSrc(photo)}
          srcSet={photoSrcSet(photo)}
          alt={L(photo.title)}
          draggable={false}
          style={{ transform: `translate(${pos.x}px, ${pos.y}px) scale(${zoom})`, filter: archive ? 'sepia(0.85) contrast(0.95)' : undefined }}
        />
        {photos.length > 1 && (
          <button type="button" className={`${s.nav} ${s.next}`} onClick={() => go(1)} aria-label={t('place.next')}>
            <IconRight />
          </button>
        )}
      </div>
      <p className={s.cap}>
        <strong>{L(photo.title)}.</strong> {L(photo.caption)} <span>{credit(photo)}</span>
        {photo.sourceUrl && (
          <>
            {' '}
            <a href={photo.sourceUrl} target="_blank" rel="noopener noreferrer">
              {t('photo.openSource')}
            </a>
          </>
        )}
      </p>
    </div>,
    document.body,
  );
}
