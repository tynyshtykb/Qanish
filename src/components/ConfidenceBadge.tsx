import { useTranslation } from 'react-i18next';
import type { Confidence } from '../types';
import { IconCheck, IconDiffer, IconQuestion } from './icons';

const ICONS = { confirmed: IconCheck, 'sources-differ': IconDiffer, unverified: IconQuestion };

/**
 * Text + icon + colour (never colour alone):
 *  green  "Расталған / Confirmed"
 *  orange "Дереккөздер әртүрлі / Sources differ"
 *  yellow "Тексеру қажет / Needs verification"
 */
export default function ConfidenceBadge({ level, compact = false }: { level: Confidence; compact?: boolean }) {
  const { t } = useTranslation();
  const Icon = ICONS[level];
  const label = t(`confidence.${level}`);
  return (
    <span className={`badge badge--${level}`} title={t(`confidence.hint.${level}`)}>
      <Icon />
      {compact ? <span className="visually-hidden">{label}</span> : label}
    </span>
  );
}
