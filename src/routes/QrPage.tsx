import { useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { useTranslation } from 'react-i18next';
import { IconDownload, IconPrint, IconReset } from '../components/icons';
import { defaultSiteUrl, saveSiteUrl, siteUrl } from '../lib/site';
import s from './QrPage.module.css';

/** Big QR code pointing to the deployed platform — for the projector slide or a printed poster. */
export default function QrPage() {
  const { t } = useTranslation();
  const [url, setUrl] = useState(siteUrl);
  const [draft, setDraft] = useState(url);
  const box = useRef<HTMLDivElement>(null);

  const save = () => {
    const v = draft.trim();
    saveSiteUrl(v || null);
    setUrl(v || defaultSiteUrl());
  };
  const reset = () => {
    saveSiteUrl(null);
    setUrl(defaultSiteUrl());
    setDraft(defaultSiteUrl());
  };
  const download = () => {
    const svg = box.current?.querySelector('svg');
    if (!svg) return;
    const blob = new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'satbayev-map-qr.svg';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  return (
    <div className="page">
      <div className={`page__narrow ${s.wrap}`}>
        <h1>{t('qr.title')}</h1>
        <p className="lead muted">{t('qr.lead')}</p>
        <div className={s.qr} ref={box}>
          <QRCodeSVG
            value={url}
            size={512}
            level="H"
            marginSize={2}
            bgColor="#f6efe0"
            fgColor="#0f2f57"
            title={t('qr.alt', { url })}
            imageSettings={{ src: `${import.meta.env.BASE_URL}favicon.svg`, height: 88, width: 88, excavate: true }}
          />
        </div>
        <p className={s.url}>{url.replace(/^https?:\/\//, '')}</p>
        <p className={s.slogan}>{t('hero.closing')}</p>

        <div className={`${s.form} no-print`}>
          <label htmlFor="site-url">{t('qr.urlLabel')}</label>
          <div className={s.row}>
            <input id="site-url" type="url" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="https://…" />
            <button type="button" className="btn btn--primary" onClick={save}>
              {t('qr.save')}
            </button>
            <button type="button" className="btn btn--ghost" onClick={reset}>
              <IconReset /> {t('qr.reset')}
            </button>
          </div>
          <p className="small muted">{t('qr.urlHint')}</p>
          <div className={s.row}>
            <button type="button" className="btn" onClick={() => window.print()}>
              <IconPrint /> {t('qr.print')}
            </button>
            <button type="button" className="btn" onClick={download}>
              <IconDownload /> {t('qr.download')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
