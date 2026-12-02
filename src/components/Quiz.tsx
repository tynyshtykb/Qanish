import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { QUIZ } from '../lib/data';
import { useL } from '../lib/l10n';
import { photoById } from '../lib/photos';
import { siteUrl } from '../lib/site';
import type { QuizQ, QuizTier } from '../types';
import CitedText from './CitedText';
import PhotoCard from './PhotoCard';
import { IconCheck, IconClose, IconDownload, IconReset, IconShare } from './icons';
import { RAM_HORN_D, Tumar } from './ornaments';
import s from './Quiz.module.css';

const PER_RUN: Record<QuizTier, number> = { easy: 3, medium: 4, hard: 3 };
const TIER_ORDER: QuizTier[] = ['easy', 'medium', 'hard'];
const SECONDS = 30;

type Prepared = { q: QuizQ; order: number[] };
type Result = { id: string; ok: boolean; retried: boolean; timedOut: boolean; chosen: number[] };
type Phase = 'intro' | 'run' | 'done';
type Status = 'answering' | 'right' | 'wrong' | 'timeout';

const shuffle = <T,>(a: T[]) => {
  const x = [...a];
  for (let i = x.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [x[i], x[j]] = [x[j], x[i]];
  }
  return x;
};

/** 10 random questions: 3 easy, 4 medium, 3 hard (easy → hard). Options are shuffled; `order` items are scrambled. */
function buildRun(): Prepared[] {
  const out: Prepared[] = [];
  for (const tier of TIER_ORDER) {
    const pool = shuffle(QUIZ.filter((q) => q.tier === tier));
    for (const q of pool.slice(0, PER_RUN[tier])) {
      const n = q.type === 'order' ? q.events!.length : q.o!.length;
      let order = shuffle([...Array(n).keys()]);
      if (q.type === 'order' && order.every((v, i) => v === i)) order = order.reverse();
      out.push({ q, order });
    }
  }
  return out;
}

const rankOf = (score: number) => (score >= 9 ? 1 : score >= 7 ? 2 : score >= 4 ? 3 : 4);

async function drawCard(o: { title: string; score: string; rank: string; app: string; closing: string; url: string }) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1080;
  const c = canvas.getContext('2d');
  if (!c) return null;
  const serif = '"Noto Serif Variable", "Noto Serif", Georgia, serif';
  const sans = '"Inter Variable", "Noto Sans", Arial, sans-serif';
  try {
    await Promise.all([document.fonts.load(`700 80px ${serif}`, o.title + o.rank), document.fonts.load(`600 40px ${sans}`, o.closing)]);
  } catch {
    /* system fonts */
  }
  c.fillStyle = '#0f2f57';
  c.fillRect(0, 0, 1080, 1080);
  c.strokeStyle = '#d9a441';
  c.lineWidth = 10;
  c.strokeRect(36, 36, 1008, 1008);
  c.lineWidth = 3;
  c.strokeRect(56, 56, 968, 968);
  const horn = new Path2D(RAM_HORN_D);
  c.lineWidth = 2.2;
  c.lineCap = 'round';
  for (let x = 80; x < 1000; x += 64)
    for (const [y, f] of [[70, 1], [1010, -1]] as const) {
      c.save();
      c.translate(x, y);
      c.scale(1.4, 1.4 * f);
      c.stroke(horn);
      c.restore();
    }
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
  c.fillText(o.score, 540, 420);
  c.fillStyle = '#f6efe0';
  c.font = `700 68px ${serif}`;
  c.fillText(o.title, 540, 190);
  c.fillStyle = '#d9a441';
  c.font = `700 52px ${serif}`;
  wrapText(c, o.rank, 540, 720, 880, 60);
  c.fillStyle = '#f6efe0';
  c.font = `500 30px ${sans}`;
  wrapText(c, o.closing, 540, 840, 860, 40);
  c.font = `600 28px ${sans}`;
  c.fillStyle = '#d9a441';
  c.fillText(o.app, 540, 945);
  c.font = `400 22px ${sans}`;
  c.fillStyle = '#c9bea9';
  c.fillText(o.url.replace(/^https?:\/\//, '').slice(0, 60), 540, 980);
  return new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'));
}
function wrapText(c: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, lh: number) {
  let line = '';
  for (const w of text.split(' ')) {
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
  const [timerOn, setTimerOn] = useState(false);
  const [run, setRun] = useState<Prepared[]>([]);
  const [idx, setIdx] = useState(0);
  const [status, setStatus] = useState<Status>('answering');
  const [picked, setPicked] = useState<number[]>([]); // display indexes already tried on this question
  const [retryUsed, setRetryUsed] = useState(false);
  const [retriedHere, setRetriedHere] = useState(false);
  const [declined, setDeclined] = useState(false);
  const [results, setResults] = useState<Result[]>([]);
  const [left, setLeft] = useState(SECONDS);
  const [seq, setSeq] = useState<number[]>([]); // current arrangement for `order` questions
  const [note, setNote] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  const nextBtn = useRef<HTMLButtonElement>(null);
  const dragFrom = useRef<number | null>(null);

  const cur = run[idx];
  const total = run.length;
  const score = results.filter((r) => r.ok).length;
  const rank = rankOf(score);

  const start = () => {
    const r = buildRun();
    setRun(r);
    setIdx(0);
    setResults([]);
    setRetryUsed(false);
    setRetriedHere(false);
    setDeclined(false);
    setPicked([]);
    setStatus('answering');
    setLeft(SECONDS);
    setSeq(r[0].q.type === 'order' ? r[0].order : []);
    setNote('');
    setPhase('run');
  };

  // focus management
  useEffect(() => {
    if (phase !== 'intro') heading.current?.focus();
  }, [phase, idx]);
  useEffect(() => {
    if (status !== 'answering' && phase === 'run') nextBtn.current?.focus();
  }, [status, phase]);

  // 30-second timer (optional)
  useEffect(() => {
    if (phase !== 'run' || !timerOn || status !== 'answering') return;
    const id = window.setInterval(() => setLeft((v) => Math.max(0, v - 0.25)), 250);
    return () => window.clearInterval(id);
  }, [phase, timerOn, status, idx]);
  useEffect(() => {
    if (phase === 'run' && timerOn && status === 'answering' && left <= 0) finish('timeout', []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left]);

  const finish = (st: Status, chosen: number[]) => {
    if (!cur) return;
    setStatus(st);
    setResults((r) => [...r, { id: cur.q.id, ok: st === 'right', retried: retriedHere, timedOut: st === 'timeout', chosen }]);
  };

  const chooseOption = (displayIdx: number) => {
    if (status !== 'answering' || picked.includes(displayIdx)) return;
    const orig = cur.order[displayIdx];
    const ok = orig === cur.q.a;
    setPicked((p) => [...p, displayIdx]);
    finish(ok ? 'right' : 'wrong', [...picked, displayIdx].map((d) => cur.order[d]));
  };

  const checkOrder = () => {
    const ok = seq.every((v, i) => v === i);
    finish(ok ? 'right' : 'wrong', seq);
  };

  const retry = () => {
    // one retry per run: undo the recorded wrong result and try the same question again
    setResults((r) => r.slice(0, -1));
    setRetryUsed(true);
    setRetriedHere(true);
    setStatus('answering');
    setLeft(SECONDS);
    if (cur.q.type === 'order') setSeq(cur.order);
  };

  const next = () => {
    if (idx + 1 >= total) {
      setPhase('done');
      return;
    }
    const n = run[idx + 1];
    setIdx(idx + 1);
    setStatus('answering');
    setPicked([]);
    setRetriedHere(false);
    setDeclined(false);
    setLeft(SECONDS);
    setSeq(n.q.type === 'order' ? n.order : []);
  };

  const move = (from: number, to: number) => {
    if (to < 0 || to >= seq.length || from === to) return;
    const a = [...seq];
    const [x] = a.splice(from, 1);
    a.splice(to, 0, x);
    setSeq(a);
  };

  const rankTitle = t(`quiz.rank.r${rank}`);
  const shareText = t('quiz.shareText', { score, total, level: rankTitle });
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
      /* cancelled */
    }
  };
  const download = async () => {
    const blob = await drawCard({ title: t('quiz.title'), score: `${score} / ${total}`, rank: rankTitle, app: t('app.title'), closing: t('hero.closing'), url: siteUrl() });
    if (!blob) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `satbayev-quiz-${score}-${total}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  const portrait = photoById('ph-satbayev-1946');
  const optionLabel = (q: QuizQ, orig: number) => L(q.o![orig]);

  /* ---------- intro ---------- */
  if (phase === 'intro') {
    return (
      <div className={`card card--corners ${s.intro}`}>
        <Tumar className={s.introTumar} />
        <h1>{t('quiz.title')}</h1>
        <p className="lead">{t('quiz.leadHard', { bank: QUIZ.length })}</p>
        <ul className={s.rules}>
          <li>{t('quiz.rule1')}</li>
          <li>{t('quiz.rule2')}</li>
          <li>{t('quiz.rule3')}</li>
          <li>{t('quiz.rule4')}</li>
        </ul>
        <label className={s.timerToggle}>
          <input type="checkbox" checked={timerOn} onChange={(e) => setTimerOn(e.target.checked)} />
          {t('quiz.timerOption', { s: SECONDS })}
        </label>
        <button type="button" className="btn btn--primary" onClick={start}>
          {t('quiz.start')}
        </button>
      </div>
    );
  }

  /* ---------- result + review ---------- */
  if (phase === 'done') {
    const mistakes = results.map((r, i) => ({ r, p: run[i] })).filter((x) => !x.r.ok);
    return (
      <motion.div className={`card card--corners ${s.done}`} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}>
        <h1 ref={heading} tabIndex={-1} className={s.focusHeading}>
          {t('quiz.title')}
        </h1>
        <div className={s.resultRow}>
          {portrait && <PhotoCard photo={portrait} compact className={s.resultPhoto} />}
          <motion.div className={s.badge} initial={{ rotate: -12, y: 30, opacity: 0 }} animate={{ rotate: 0, y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 140, damping: 12 }}>
            <Tumar title={`${rankTitle} — ${score}/${total}`}>
              <text x="100" y="128" textAnchor="middle" fontSize="40" fontWeight="800" fill="#0f2f57" style={{ fontFamily: 'var(--font-display)' }}>
                {score}/{total}
              </text>
            </Tumar>
          </motion.div>
        </div>
        <p className={s.result}>{t('quiz.result', { score, total })}</p>
        <h2 className={s.level}>{rankTitle}</h2>
        <p>{t(`quiz.rank.t${rank}`)}</p>
        <div className={s.actions}>
          <button type="button" className="btn btn--gold" onClick={() => void share()}>
            <IconShare /> {t('quiz.share')}
          </button>
          <button type="button" className="btn" onClick={() => void download()}>
            <IconDownload /> {t('quiz.download')}
          </button>
          <button type="button" className="btn" onClick={start}>
            <IconReset /> {t('quiz.again')}
          </button>
        </div>
        <p className="small muted" role="status">
          {note}
        </p>

        <section className={s.review} aria-labelledby="review-h">
          <h2 id="review-h">{mistakes.length ? t('quiz.reviewTitle', { n: mistakes.length }) : t('quiz.noMistakes')}</h2>
          <ol>
            {mistakes.map(({ r, p }) => (
              <li key={p.q.id} className="card">
                <p className={s.revQ}>
                  <span className="badge badge--neutral">{t(`quiz.tier.${p.q.tier}`)}</span> {L(p.q.q)}
                </p>
                <p className={s.revWrong}>
                  <IconClose /> {r.timedOut ? t('quiz.timedOut') : p.q.type === 'order' ? t('quiz.yourOrder') : `${t('quiz.yourAnswer')}: ${r.chosen.map((c) => optionLabel(p.q, c)).join(' / ')}`}
                </p>
                <p className={s.revRight}>
                  <IconCheck />{' '}
                  {p.q.type === 'order' ? (
                    <>{p.q.events!.map((e) => L(e)).join(' → ')}</>
                  ) : (
                    <>
                      {t('quiz.rightLabel')}: {L(p.q.o![p.q.a!])}
                    </>
                  )}
                </p>
                <p className="small">
                  <CitedText text={`${L(p.q.e)} ${p.q.s.map((n) => `[${n}]`).join('')}`} />
                </p>
              </li>
            ))}
          </ol>
        </section>
      </motion.div>
    );
  }

  /* ---------- a question ---------- */
  const q = cur.q;
  const answered = status !== 'answering';
  const right = status === 'right';
  const canRetry = status === 'wrong' && !retryUsed && !declined;
  const reveal = right || status === 'timeout' || (status === 'wrong' && !canRetry);

  return (
    <div className={`card ${s.quiz}`}>
      <div className={s.progressRow}>
        <span className={s.counter}>{t('quiz.question', { n: idx + 1, total })}</span>
        <span className={`badge badge--neutral ${s.tier}`}>{t(`quiz.tier.${q.tier}`)}</span>
        <span className={`badge badge--neutral`}>{t(`quiz.type.${q.type}`)}</span>
        <ol className={s.dots} aria-hidden="true">
          {run.map((x, i) => (
            <li key={x.q.id} className={i < idx ? s.past : i === idx ? s.now : ''} />
          ))}
        </ol>
      </div>
      {timerOn && (
        <div className={s.timerRow} role="timer" aria-label={t('quiz.timer')}>
          <div className={s.bar}>
            <span style={{ transform: `scaleX(${left / SECONDS})` }} className={left <= 8 ? s.barLow : ''} />
          </div>
          <span className={s.secs}>{Math.ceil(left)} {t('quiz.sec')}</span>
        </div>
      )}

      <AnimatePresence mode="wait">
        <motion.div key={q.id} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.3 }}>
          <h2 ref={heading} tabIndex={-1} className={`${s.question} ${s.focusHeading}`} id="quiz-q">
            {L(q.q)}
          </h2>

          {q.type === 'order' ? (
            <>
              <p className="small muted">{t('quiz.orderHint')}</p>
              <ol className={s.orderList} aria-labelledby="quiz-q">
                {seq.map((evIdx, pos) => (
                  <li
                    key={evIdx}
                    draggable={!answered}
                    onDragStart={() => (dragFrom.current = pos)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragFrom.current !== null) move(dragFrom.current, pos);
                      dragFrom.current = null;
                    }}
                    className={`${s.orderItem} ${answered ? (seq[pos] === pos ? s.right : s.wrong) : ''}`}
                  >
                    <span className={s.letter}>{pos + 1}</span>
                    <span className={s.optText}>{L(q.events![evIdx])}</span>
                    {!answered && (
                      <span className={s.moves}>
                        <button type="button" className="btn btn--small btn--icon" onClick={() => move(pos, pos - 1)} disabled={pos === 0} aria-label={`${t('quiz.moveUp')}: ${L(q.events![evIdx])}`}>
                          ↑
                        </button>
                        <button type="button" className="btn btn--small btn--icon" onClick={() => move(pos, pos + 1)} disabled={pos === seq.length - 1} aria-label={`${t('quiz.moveDown')}: ${L(q.events![evIdx])}`}>
                          ↓
                        </button>
                      </span>
                    )}
                  </li>
                ))}
              </ol>
              {!answered && (
                <button type="button" className="btn btn--primary" onClick={checkOrder}>
                  {t('quiz.check')}
                </button>
              )}
            </>
          ) : (
            <ul className={s.options} aria-labelledby="quiz-q">
              {cur.order.map((orig, d) => {
                const isRight = orig === q.a;
                const tried = picked.includes(d);
                const state = !answered ? (tried ? s.wrong : '') : isRight && reveal ? s.right : tried ? s.wrong : s.dim;
                return (
                  <li key={orig}>
                    <motion.button
                      type="button"
                      className={`${s.option} ${state}`}
                      onClick={() => chooseOption(d)}
                      aria-disabled={answered || tried}
                      animate={tried && !isRight ? { x: [0, -8, 8, -5, 5, 0] } : tried ? { scale: [1, 1.04, 1] } : {}}
                      transition={{ duration: 0.45 }}
                    >
                      <span className={s.letter}>{String.fromCharCode(65 + d)}</span>
                      <span className={s.optText}>{L(q.o![orig])}</span>
                    </motion.button>
                  </li>
                );
              })}
            </ul>
          )}
        </motion.div>
      </AnimatePresence>

      <div aria-live="polite">
        {answered && (
          <motion.div className={`${s.feedback} ${right ? s.fbRight : s.fbWrong}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <p className={s.verdict}>
              {right ? (retriedHere ? t('quiz.correctRetry') : t('quiz.correct')) : status === 'timeout' ? t('quiz.timeUp') : t('quiz.wrong')}
            </p>
            {/* No hints: the explanation (and the right answer) appear only once the question is closed */}
            {reveal && (
              <>
                {!right && q.type !== 'order' && (
                  <p>
                    {t('quiz.rightAnswer', { answer: L(q.o![q.a!]) })}
                  </p>
                )}
                <p>
                  <CitedText text={`${L(q.e)} ${q.s.map((n) => `[${n}]`).join('')}`} />
                </p>
              </>
            )}
            {canRetry && <p className="small">{t('quiz.retryOffer')}</p>}
            <div className={s.fbBtns}>
              {canRetry && (
                <>
                  <button ref={nextBtn} type="button" className="btn btn--gold" onClick={retry}>
                    {t('quiz.retry')}
                  </button>
                  <button type="button" className="btn" onClick={() => setDeclined(true)}>
                    {t('quiz.showAnswer')}
                  </button>
                </>
              )}
              {!canRetry && (
                <button ref={nextBtn} type="button" className="btn btn--primary" onClick={next}>
                  {idx + 1 < total ? t('quiz.next') : t('quiz.finish')}
                </button>
              )}
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}

