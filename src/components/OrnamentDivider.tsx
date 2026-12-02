import { RamHorn, TuyeTaban } from './ornaments';
import s from './OrnamentDivider.module.css';

/** Section divider: line — ram's horn — camel-foot — ram's horn — line. */
export default function OrnamentDivider({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`${s.divider} ${compact ? s.compact : ''}`} role="presentation">
      <span className={s.line} />
      <RamHorn className={s.horn} />
      <TuyeTaban className={s.foot} />
      <RamHorn className={`${s.horn} ${s.flip}`} />
      <span className={s.line} />
    </div>
  );
}
