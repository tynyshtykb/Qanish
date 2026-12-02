import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { QUIZ } from '../lib/data';
import { useL } from '../lib/l10n';
import { siteUrl } from '../lib/site';
import CitedText from './CitedText';
import { IconCheck, IconClose, IconDownload, IconReset, IconShare } from './icons';
import { RAM_HORN_D, Tumar } from './ornaments';
import s from './Quiz.module.css';

type Phase = 'intro' | 'question' | 'done';

const levelOf = (score: number, total: number) => (score / total >= 0.85 ? 3 : score / total >= 0.5 ? 2 : 1);

/** Draws the shareable result card (1080×1080) with the page's own web fonts. */
async function drawCard(opts: { title: string; score: string; level: string; app: string; closing: string; url: string }) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1080;
  const c = canvas.getContext('2d');
  if (!c) return null;
  const serif = '"Noto Serif Variable", "Noto Serif", Georgia, serif';
  const sans = '"Inter Variable", "Noto Sans", Arial, sans-serif';
  try {
    await Promise.all([document.fonts.load(`700 80px ${serif}`, opts.title), document.fonts.load(`600 40px ${sans}`, opts.level)]);
  } catch {
    /* fall back to system fonts */
  }
  c.fillStyle = '#0f2f57';
  c.fillRect(0, 0, 1080, 1080);
  c.strokeStyle = '#d9a441';
  c.lineWidth = 10;
  c.strokeRect(36, 36, 1008, 1008);
  c.lineWidth = 3;
  c.strokeRect(56, 56, 968, 968);
  // ram's-horn border
  const horn = new Path2D(RAM_HORN_D);
  c.lineWidth = 2.2;
  c.lineCap = 'round';
  for (let x = 80; x < 1000; x += 64) {
    for (const [y, flip] of [[70, 1], [1010, -1]] as const) {
      c.save();
      c.translate(x, y);
      c.scale(1.4, 1.4 * flip);
      c.stroke(horn);
      c.restore();
    }
  }
  // tumar
  c.save();
  c.translate(390, 250);
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(300, 0);
  c.lineTo(300, 80);
  c.lineTo(150, 380);
  c.lineTo(0, 80);
  c.closePath();
  const g = c.createLinearGradient(0, 0, 0, 380);
  g.addColorStop(0, '#f2cf7f');
  g.addColorStop(1, '#c58a25');
  c.fillStyle = g;
  c.fill();
  c.lineWidth = 6;
  c.strokeStyle = '#7a5310';
  c.stroke();
  c.restore();
  c.textAlign = 'center';
  c.fillStyle = '#0f2f57';
  c.font = `800 96px ${serif}`;
  c.fillText(opts.score, 540, 420);
  c.fillStyle = '#f6efe0';
  c.font = `700 72px ${serif}`;
  c.fillText(opts.title, 540, 190);
  c.fillStyle = '#d9a441';
  c.font = `700 54px ${serif}`;
  c.fillText(opts.level, 540, 720);
  c.fillStyle = '#f6efe0';
  c.font = `500 32px ${sans}`;
  wrap(c, opts.closing, 540, 800, 860, 42);
  c.font = `600 28px ${sans}`;
  c.fillStyle = '#d9a441';
  c.fillText(opts.app, 540, 935);
  c.font = `400 22px ${sans}`;
  c.fillStyle = '#c9bea9';
  c.fillText(opts.url.replace(/^https?:\/\//, '').slice(0, 60), 540, 972);
  return new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'));
}

function wrap(c: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, lh: number) {
  const words = text.split(' ');
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (c.measureText(test).width > max && line) {
      c.fillText(line, x, y);
      line = w;
      y += lh;
    } else line = test;
  }
  c.fillText(line, x, y);
}

export default function Quiz() {
  const { t } = useTranslation();
  const L = useL();
  const [phase, setPhase] = useState<Phase>('intro');
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [note, setNote] = useState('');
  const nextBtn = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const q = QUIZ[idx];
  const total = QUIZ.length;
  const level = levelOf(score, total);

  useEffect(() => {
    if (picked !== null) nextBtn.current?.focus();
  }, [picked]);
  useEffect(() => {
    if (phase !== 'intro') heading.current?.focus();
  }, [phase, idx]);

  const answer = (i: number) => {
    if (picked !== null) return;
    setPicked(i);
    if (i === q.correct) setScore((x) => x + 1);
  };
  const next = () => {
    if (idx + 1 < total) {
      setIdx(idx + 1);
      setPicked(null);
    } else setPhase('done');
  };
  const restart = () => {
    setIdx(0);
    setPicked(null);
    setScore(0);
    setNote('');
    setPhase('question');
  };

  const shareText = t('quiz.shareText', { score, total, level: t(`quiz.level${level}`) });
  const share = async () => {
    const url = siteUrl();
    try {
      if (navigator.share) {
        await navigator.share({ title: t('quiz.title'), text: shareText, url });
        return;
      }
      await navigator.clipboard.writeText(`${shareText} ${url}`);
      setNote(t('quiz.copied'));
    } catch {
      /* user cancelled */
    }
  };
  const download = async () => {
    const blob = await drawCard({
      title: t('quiz.title'),
      score: `${score} / ${total}`,
      level: t(`quiz.level${level}`),
      app: t('app.title'),
      closing: t('hero.closing'),
      url: siteUrl(),
    });
    if (!blob) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `satbayev-quiz-${score}-${total}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  if (phase === 'intro') {
    return (
      <div className={`card card--corners ${s.intro}`}>
        <Tumar className={s.introTumar} />
        <h1>{t('quiz.title')}</h1>
        <p className="lead">{t('quiz.lead', { count: total })}</p>
        <button type="button" className="btn btn--primary" onClick={() => setPhase('question')}>
          {t('quiz.start')}
        </button>
      </div>
    );
  }

  if (phase === 'done') {
    return (
      <motion.div className={`card card--corners ${s.done}`} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}>
        <h1 ref={heading} tabIndex={-1} className={s.focusHeading}>
          {t('quiz.title')}
        </h1>
        <motion.div className={s.badge} initial={{ rotate: -12, y: 30, opacity: 0 }} animate={{ rotate: 0, y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 140, damping: 12 }}>
          <Tumar title={`${t(`quiz.level${level}`)} — ${score}/${total}`}>
            <text x="100" y="128" textAnchor="middle" fontSize="40" fontWeight="800" fill="#0f2f57" style={{ fontFamily: 'var(--font-display)' }}>
              {score}/{total}
            </text>
          </Tumar>
        </motion.div>
        <p className={s.result}>{t('quiz.result', { score, total })}</p>
        <h2 className={s.level}>{t(`quiz.level${level}`)}</h2>
        <p>{t(`quiz.levelText${level}`)}</p>
        <div className={s.actions}>
          <button type="button" className="btn btn--gold" onClick={() => void share()}>
            <IconShare /> {t('quiz.share')}
          </button>
          <button type="button" className="btn" onClick={() => void download()}>
            <IconDownload /> {t('quiz.download')}
          </button>
          <button type="button" className="btn" onClick={restart}>
            <IconReset /> {t('quiz.again')}
          </button>
        </div>
        <p className="small muted" role="status">
          {note}
        </p>
      </motion.div>
    );
  }

  const correct = picked !== null && picked === q.correct;
  return (
    <div className={`card ${s.quiz}`}>
      <div className={s.progressRow}>
        <span className={s.counter}>{t('quiz.question', { n: idx + 1, total })}</span>
        <ol className={s.dots} aria-hidden="true">
          {QUIZ.map((x, i) => (
            <li key={x.id} className={i < idx ? s.past : i === idx ? s.now : ''} />
          ))}
        </ol>
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={q.id} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.3 }}>
          <h2 ref={heading} tabIndex={-1} className={`${s.question} ${s.focusHeading}`} id="quiz-q">
            {L(q.question)}
          </h2>
          <ul className={s.options} aria-labelledby="quiz-q">
            {q.options.map((o, i) => {
              const state = picked === null ? '' : i === q.correct ? s.right : i === picked ? s.wrong : s.dim;
              return (
                <li key={i}>
                  <motion.button
                    type="button"
                    className={`${s.option} ${state}`}
                    onClick={() => answer(i)}
                    aria-disabled={picked !== null}
                    animate={picked === i && i !== q.correct ? { x: [0, -8, 8, -5, 5, 0] } : picked === i ? { scale: [1, 1.04, 1] } : {}}
                    transition={{ duration: 0.45 }}
                  >
                    <span className={s.letter}>{String.fromCharCode(65 + i)}</span>
                    <span className={s.optText}>{L(o)}</span>
                    {picked !== null && i === q.correct && <IconCheck className={s.mark} aria-label={t('quiz.correct')} />}
                    {picked !== null && i === picked && i !== q.correct && <IconClose className={s.mark} aria-label={t('quiz.wrong')} />}
                  </motion.button>
                </li>
              );
            })}
          </ul>
        </motion.div>
      </AnimatePresence>

      <div aria-live="polite">
        {picked !== null && (
          <motion.div className={`${s.feedback} ${correct ? s.fbRight : s.fbWrong}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <p className={s.verdict}>
              {correct ? t('quiz.correct') : `${t('quiz.wrong')} ${t('quiz.rightAnswer', { answer: L(q.options[q.correct]) })}`}
            </p>
            <p>
              <CitedText text={L(q.explain)} />
            </p>
            <button ref={nextBtn} type="button" className="btn btn--primary" onClick={next}>
              {idx + 1 < total ? t('quiz.next') : t('quiz.finish')}
            </button>
          </motion.div>
        )}
      </div>
    </div>
  );
}
