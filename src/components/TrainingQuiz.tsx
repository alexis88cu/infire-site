'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { PASS_PERCENT, QUIZ_LENGTH, TRAINING_STANDARDS, citationLine, displayExplanation, monthKey, monthLabel, monthPool, pickQuiz, shuffledOptions, standardLabel } from '@/lib/training';
import type { TrainingQuestion } from '@/lib/types';

type Item = { q: TrainingQuestion; options: string[]; correctIndex: number };

function buildQuiz(pool: TrainingQuestion[], avoid: string[] = []): Item[] {
  return pickQuiz(pool, QUIZ_LENGTH, Math.random, avoid).map(q => ({ q, ...shuffledOptions(q) }));
}

const LETTERS = ['A', 'B', 'C', 'D'];

export default function TrainingQuiz() {
  const [bank, setBank] = useState<TrainingQuestion[] | null>(null);
  const [loadError, setLoadError] = useState('');
  const [month, setMonth] = useState('');
  const [items, setItems] = useState<Item[]>([]);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [done, setDone] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);

  const pool = useMemo(() => (month && bank ? monthPool(bank, month) : null), [bank, month]);

  useEffect(() => {
    let cancel = false;
    fetch('/api/training')
      .then(async res => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Could not load the quiz.');
        if (!cancel) setBank(Array.isArray(data.questions) ? data.questions : []);
      })
      .catch(err => { if (!cancel) setLoadError(err instanceof Error ? err.message : 'Could not load the quiz.'); });
    return () => { cancel = true; };
  }, []);

  function start(avoid: string[] = []) {
    if (!pool) return;
    const next = buildQuiz(pool.questions, avoid);
    setItems(next);
    setAnswers(next.map(() => null));
    setDone(false);
  }

  // Month and random picks are decided in the browser so every visitor gets this calendar month's pool.
  useEffect(() => { setMonth(monthKey()); }, []);
  useEffect(() => { if (pool && items.length === 0) start(); }, [pool]); // eslint-disable-line react-hooks/exhaustive-deps

  const answered = answers.filter(a => a !== null).length;
  const score = items.reduce((n, it, i) => n + (answers[i] === it.correctIndex ? 1 : 0), 0);
  const percent = items.length ? Math.round((score / items.length) * 100) : 0;
  const passed = percent >= PASS_PERCENT;

  function choose(i: number, option: number) {
    if (done) return;
    setAnswers(prev => prev.map((a, idx) => (idx === i ? option : a)));
  }

  function showResult() {
    setDone(true);
    setTimeout(() => topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }

  function tryAgain() {
    start(items.map(it => it.q.id));
    setTimeout(() => topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }

  if (loadError) {
    return <p style={{ color: '#f08080', padding: '2rem 0' }}>{loadError}</p>;
  }
  if (bank && pool && pool.questions.length === 0) {
    return <p style={{ color: 'var(--gray)', padding: '2rem 0' }}>No questions are available this month.</p>;
  }
  if (!pool || items.length === 0) {
    return <p style={{ color: 'var(--gray)', padding: '2rem 0' }}>Loading this month's quiz…</p>;
  }

  return (
    <div>
      <div ref={topRef} />
      {done && (
        <div
          role="status"
          data-testid="quiz-result"
          style={{
            border: `2px solid ${passed ? '#3fb950' : '#f08080'}`,
            background: passed ? 'rgba(63,185,80,0.08)' : 'rgba(220,53,69,0.08)',
            borderRadius: '14px', padding: '1.5rem', marginBottom: '1.75rem', textAlign: 'center',
          }}
        >
          <div style={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#adb5bd' }}>Your result</div>
          <div data-testid="quiz-verdict" style={{ fontSize: '2.4rem', fontWeight: 900, color: passed ? '#3fb950' : '#f08080', margin: '0.25rem 0' }}>
            {passed ? 'PASS' : 'FAIL'}
          </div>
          <div data-testid="quiz-score" style={{ fontSize: '1.15rem', fontWeight: 700 }}>{score} / {items.length} correct · {percent}%</div>
          <p style={{ color: 'var(--gray)', fontSize: '0.85rem', margin: '0.5rem 0 1rem' }}>
            Passing score is {PASS_PERCENT}% or more. Review the correct answers and explanations below each question.
          </p>
          <button onClick={tryAgain} className="quiz-btn">Try again with new questions</button>
        </div>
      )}

      {!done && (
        <div className="quiz-progress" style={{ position: 'sticky', top: '64px', zIndex: 5, background: 'rgba(13,17,23,0.96)', padding: '0.6rem 0', marginBottom: '1rem', borderBottom: '1px solid var(--border)', color: '#adb5bd', fontSize: '0.85rem', display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
          <span data-testid="quiz-progress"><strong style={{ color: '#e6edf3' }}>{answered}</strong> of {items.length} answered</span>
          <span>{monthLabel(month)} question set</span>
        </div>
      )}

      <ol style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {items.map((it, i) => {
          const picked = answers[i];
          const correct = picked === it.correctIndex;
          return (
            <li key={it.q.id} data-testid="quiz-question" style={{ background: 'var(--dark2)', border: `1px solid ${done ? (correct ? 'rgba(63,185,80,0.5)' : 'rgba(240,128,128,0.5)') : 'var(--border)'}`, borderRadius: '14px', padding: '1.25rem' }}>
              <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', marginBottom: '0.6rem', flexWrap: 'wrap' }}>
                <span className="badge badge-orange">Question {i + 1}</span>
                <span className="badge badge-gray">{standardLabel(it.q)}</span>
                {done && <span className={correct ? 'badge badge-green' : 'badge'} style={correct ? undefined : { background: 'rgba(220,53,69,0.12)', color: '#f08080' }}>{correct ? 'Correct' : picked === null ? 'Not answered' : 'Incorrect'}</span>}
              </div>
              <fieldset style={{ border: 'none', margin: 0, padding: 0 }}>
                <legend style={{ fontWeight: 700, lineHeight: 1.5, marginBottom: '0.8rem', fontSize: '1rem', padding: 0 }}>{it.q.question}</legend>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {it.options.map((opt, o) => {
                    const isPicked = picked === o;
                    const isRight = o === it.correctIndex;
                    let border = 'var(--border)';
                    let bg = 'rgba(255,255,255,0.03)';
                    if (!done && isPicked) { border = 'var(--orange)'; bg = 'rgba(243,121,61,0.1)'; }
                    if (done && isRight) { border = '#3fb950'; bg = 'rgba(63,185,80,0.1)'; }
                    if (done && isPicked && !isRight) { border = '#f08080'; bg = 'rgba(220,53,69,0.1)'; }
                    return (
                      <label key={o} style={{ display: 'flex', gap: '0.7rem', alignItems: 'flex-start', border: `1px solid ${border}`, background: bg, borderRadius: '10px', padding: '0.75rem 0.9rem', cursor: done ? 'default' : 'pointer', minHeight: '44px', lineHeight: 1.45, fontSize: '0.92rem' }}>
                        <input type="radio" name={`q-${it.q.id}`} checked={isPicked} disabled={done} onChange={() => choose(i, o)} style={{ marginTop: '0.2rem', accentColor: '#f3793d' }} />
                        <span><strong style={{ color: '#8a94a6', marginRight: '0.4rem' }}>{LETTERS[o]}.</strong>{opt}{done && isRight && <strong style={{ color: '#3fb950' }}>  ✓ Correct answer</strong>}{done && isPicked && !isRight && <strong style={{ color: '#f08080' }}>  ✗ Your answer</strong>}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
              {done && (
                <div data-testid="quiz-explanation" style={{ marginTop: '1rem', paddingTop: '0.9rem', borderTop: '1px solid var(--border)', fontSize: '0.9rem', lineHeight: 1.65, color: '#c9d1d9' }}>
                  <div><strong style={{ color: '#3fb950' }}>Correct answer:</strong> {LETTERS[it.correctIndex]}. {it.options[it.correctIndex]}</div>
                  <div style={{ marginTop: '0.4rem' }}><strong style={{ color: 'var(--orange)' }}>Why:</strong> {displayExplanation(it.q.explanation)}</div>
                  {citationLine(it.q) && <div style={{ marginTop: '0.4rem', color: '#8a94a6', fontSize: '0.8rem' }}>{citationLine(it.q)}</div>}
                </div>
              )}
            </li>
          );
        })}
      </ol>

      <div style={{ marginTop: '1.75rem', textAlign: 'center' }}>
        {!done ? (
          <>
            <button onClick={showResult} disabled={answered < items.length} className="quiz-btn" data-testid="quiz-result-btn">Result</button>
            {answered < items.length && <p style={{ color: 'var(--gray)', fontSize: '0.8rem', marginTop: '0.6rem' }}>Answer all {items.length} questions to see your result.</p>}
          </>
        ) : (
          <button onClick={tryAgain} className="quiz-btn">Try again with new questions</button>
        )}
      </div>
      <p style={{ color: '#636e7b', fontSize: '0.74rem', textAlign: 'center', marginTop: '2rem' }}>
        Standards covered: {TRAINING_STANDARDS.map(s => 'NFPA ' + s).join(', ')}. Questions are for study and are not a substitute for the adopted code or your AHJ.
      </p>
    </div>
  );
}
