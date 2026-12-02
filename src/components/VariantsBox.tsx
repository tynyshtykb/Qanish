import { useTranslation } from 'react-i18next';
import { DISPUTE_BY_ID } from '../lib/data';
import { useL } from '../lib/l10n';
import CitedText, { Cite } from './CitedText';
import { IconDiffer } from './icons';
import s from './VariantsBox.module.css';

/** Orange "Sources differ" box listing EVERY variant with its sources. */
export default function VariantsBox({ ids }: { ids: string[] }) {
  const { t } = useTranslation();
  const L = useL();
  return (
    <div className={`callout callout--differ ${s.box}`}>
      <h3>
        <IconDiffer /> {t('confidence.sources-differ')}
      </h3>
      {ids.map((id) => {
        const d = DISPUTE_BY_ID.get(id);
        if (!d) return null;
        return (
          <div key={id} className={s.variant}>
            <p className={s.topic}>{L(d.topic)}</p>
            <ul>
              {d.variants.map((v, i) => (
                <li key={i}>
                  {L(v.value)}{' '}
                  {v.sourceIds.map((n) => (
                    <Cite key={n} id={n} />
                  ))}
                </li>
              ))}
            </ul>
            {d.note && (
              <p className={s.note}>
                <CitedText text={L(d.note)} />
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
