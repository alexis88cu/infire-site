'use client';

import { useEffect, useMemo, useState } from 'react';
import { adminFetch, isAuthError } from './api';
import { NFPA_STANDARDS } from '@/lib/nfpa';
import { MONTH_RE, TRAINING_STANDARDS, monthKey, monthLabel, monthPool, referenceLine, standardLabel } from '@/lib/training';
import type { TrainingQuestion } from '@/lib/types';

const blank = {
  standard: '13', edition: '2025', question: '', options: ['', '', '', ''], correctIndex: 0,
  explanation: '', section: '', active: true, months: '', monthOnly: false,
};

const LETTERS = ['A', 'B', 'C', 'D'];

export default function TrainingPanel({ onAuthError }: { onAuthError: () => void }) {
  const [bank, setBank] = useState<TrainingQuestion[]>([]);
  const [view, setView] = useState<'bank' | 'month'>('month');
  const [std, setStd] = useState('all');
  const [query, setQuery] = useState('');
  const [month, setMonth] = useState(monthKey());
  const [editing, setEditing] = useState<TrainingQuestion | 'new' | null>(null);
  const [form, setForm] = useState(blank);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const load = () => adminFetch('/api/admin/training').then(rows => { setBank(rows); setLoaded(true); }).catch(fail);
  useEffect(() => { load(); }, []);

  function fail(err: unknown) {
    if (isAuthError(err)) onAuthError();
    else setError(err instanceof Error ? err.message : 'Error');
  }

  const pool = useMemo(() => (MONTH_RE.test(month) ? monthPool(bank, month) : null), [bank, month]);
  const perStd = useMemo(() => {
    const c: Record<string, number> = {};
    for (const q of bank) c[q.standard] = (c[q.standard] || 0) + 1;
    return c;
  }, [bank]);

  function open(q: TrainingQuestion) {
    setEditing(q); setError(''); setMessage('');
    setForm({
      standard: q.standard, edition: String(q.edition), question: q.question, options: [...q.options], correctIndex: q.correctIndex,
      explanation: q.explanation, section: q.section || '', active: q.active !== false, months: (q.months || []).join(', '), monthOnly: Boolean(q.monthOnly),
    });
  }

  function openNew() {
    setEditing('new'); setError(''); setMessage('');
    setForm({ ...blank, months: MONTH_RE.test(month) && view === 'month' ? month : '', monthOnly: view === 'month' });
  }

  function payload() {
    return {
      standard: form.standard,
      edition: Number(form.edition),
      question: form.question,
      options: form.options,
      correctIndex: form.correctIndex,
      explanation: form.explanation,
      section: form.section,
      active: form.active,
      months: form.months.split(/[,\s]+/).map(m => m.trim()).filter(Boolean),
      monthOnly: form.monthOnly,
    };
  }

  async function save() {
    setBusy(true); setError(''); setMessage('');
    try {
      if (editing === 'new') await adminFetch('/api/admin/training', { method: 'POST', body: JSON.stringify(payload()) });
      else if (editing) await adminFetch(`/api/admin/training/${editing.id}`, { method: 'PATCH', body: JSON.stringify(payload()) });
      setEditing(null);
      setMessage('Pregunta guardada. El sitio se actualiza cuando Vercel termina el deploy.');
      await load();
    } catch (err) { fail(err); } finally { setBusy(false); }
  }

  async function remove(q: TrainingQuestion) {
    if (!confirm('¿Seguro que quieres eliminar esta pregunta? No se puede deshacer desde aquí.')) return;
    setBusy(true); setError('');
    try {
      await adminFetch(`/api/admin/training/${q.id}`, { method: 'DELETE' });
      setEditing(null);
      setMessage('Pregunta eliminada.');
      await load();
    } catch (err) { fail(err); } finally { setBusy(false); }
  }

  async function toggleMonth(q: TrainingQuestion, on: boolean) {
    setBusy(true); setError(''); setMessage('');
    const months = on ? Array.from(new Set([...(q.months || []), month])) : (q.months || []).filter(m => m !== month);
    try {
      await adminFetch(`/api/admin/training/${q.id}`, { method: 'PATCH', body: JSON.stringify({ months }) });
      await load();
    } catch (err) { fail(err); } finally { setBusy(false); }
  }

  if (editing) {
    return (
      <div className="admin-form">
        <button className="ghost" onClick={() => setEditing(null)}>← Volver</button>
        <h2 style={{ fontSize: '1.15rem', margin: '0.8rem 0' }}>{editing === 'new' ? 'Nueva pregunta' : 'Editar pregunta'}</h2>
        <label>Norma NFPA
          <select value={form.standard} onChange={e => setForm({ ...form, standard: e.target.value, edition: editing === 'new' ? String(NFPA_STANDARDS[e.target.value]?.edition || form.edition) : form.edition })}>
            {TRAINING_STANDARDS.map(s => <option key={s} value={s}>NFPA {s}</option>)}
          </select>
        </label>
        <label>Edición que cita la pregunta (año)<input inputMode="numeric" value={form.edition} onChange={e => setForm({ ...form, edition: e.target.value })} /></label>
        <label>Pregunta<textarea rows={3} value={form.question} onChange={e => setForm({ ...form, question: e.target.value })} /></label>
        <p className="admin-note" style={{ marginTop: '0.8rem' }}>Cuatro respuestas. Marca la correcta.</p>
        {form.options.map((opt, i) => (
          <div key={i} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginTop: '0.45rem' }}>
            <input type="radio" name="correct" aria-label={`Respuesta correcta ${LETTERS[i]}`} checked={form.correctIndex === i} onChange={() => setForm({ ...form, correctIndex: i })} style={{ width: 'auto' }} />
            <input placeholder={`Respuesta ${LETTERS[i]}`} value={opt} onChange={e => { const options = [...form.options]; options[i] = e.target.value; setForm({ ...form, options }); }} />
          </div>
        ))}
        <label>Explicación (por qué es correcta)<textarea rows={4} value={form.explanation} onChange={e => setForm({ ...form, explanation: e.target.value })} /></label>
        <label>Sección (opcional, solo si la verificaste en esa edición)<input value={form.section} onChange={e => setForm({ ...form, section: e.target.value })} placeholder="Section 8.2" /></label>
        <label>Meses asignados (AAAA-MM, separados por coma)<input value={form.months} onChange={e => setForm({ ...form, months: e.target.value })} placeholder="2027-01, 2027-02" /></label>
        <label style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', textTransform: 'none', letterSpacing: 0 }}>
          <input type="checkbox" checked={form.monthOnly} onChange={e => setForm({ ...form, monthOnly: e.target.checked })} style={{ width: 'auto' }} />
          Solo para esos meses (no entra en la selección automática)
        </label>
        <label style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', textTransform: 'none', letterSpacing: 0 }}>
          <input type="checkbox" checked={form.active} onChange={e => setForm({ ...form, active: e.target.checked })} style={{ width: 'auto' }} />
          Activa (si la desmarcas, no aparece en ningún examen)
        </label>
        {error && <p className="admin-error" style={{ marginTop: '0.8rem' }}>{error}</p>}
        <div className="admin-actions" style={{ marginTop: '1rem' }}>
          <button className="primary" disabled={busy} onClick={save}>Guardar</button>
          {editing !== 'new' && <button className="danger" disabled={busy} onClick={() => remove(editing)}>Eliminar</button>}
        </div>
      </div>
    );
  }

  const filtered = bank.filter(q => (std === 'all' || q.standard === std) && (!query || `${q.question} ${q.explanation}`.toLowerCase().includes(query.toLowerCase())));
  const sourceText = pool?.source === 'assigned'
    ? 'Este mes usa las preguntas que tú o el asistente le asignaron.'
    : pool?.source === 'mixed'
      ? 'Este mes tiene pocas preguntas asignadas (menos de 10). Se completan con la selección automática.'
      : 'Este mes no tiene preguntas asignadas. Usa la selección automática (3 por norma, cambia cada mes).';

  return (
    <div>
      {error && <p className="admin-error">{error}</p>}
      {message && <p className="admin-ok">{message}</p>}
      <div className="admin-row" style={{ marginBottom: '0.8rem' }}>
        <span className="badge badge-orange">{bank.length} preguntas</span>
        <span className="badge badge-gray">{bank.filter(q => q.active === false).length} inactivas</span>
        <button className="primary" onClick={openNew}>Nueva pregunta</button>
      </div>
      <div className="chips" style={{ marginBottom: '0.8rem' }}>
        <button className={view === 'month' ? 'active' : ''} onClick={() => setView('month')}>Examen del mes</button>
        <button className={view === 'bank' ? 'active' : ''} onClick={() => setView('bank')}>Todas las preguntas</button>
      </div>

      {view === 'month' && (
        <div>
          <label>Mes<input type="month" value={month} onChange={e => setMonth(e.target.value)} /></label>
          {pool && (
            <>
              <p className="admin-note" style={{ margin: '0.6rem 0' }}>
                <strong style={{ color: '#e6edf3' }}>{monthLabel(month)}</strong>: {pool.questions.length} preguntas en el grupo del mes ({pool.assignedCount} asignadas). {sourceText} Cada intento toma 10 de este grupo.
              </p>
              <div className="admin-list">
                {pool.questions.map(q => {
                  const assigned = (q.months || []).includes(month);
                  return (
                    <div key={q.id} className="admin-card">
                      <div className="admin-row"><span className="badge badge-orange">{standardLabel(q)}</span><span className={assigned ? 'badge badge-green' : 'badge badge-gray'}>{assigned ? 'Asignada al mes' : 'Automática'}</span></div>
                      <div style={{ marginTop: '0.4rem', fontSize: '0.92rem' }}>{q.question}</div>
                      <div className="admin-actions" style={{ marginTop: '0.6rem' }}>
                        {assigned
                          ? <button className="ghost" disabled={busy} onClick={() => toggleMonth(q, false)}>Quitar de este mes</button>
                          : <button className="ghost" disabled={busy} onClick={() => toggleMonth(q, true)}>Fijar en este mes</button>}
                        <button className="ghost" onClick={() => open(q)}>Editar</button>
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="admin-note" style={{ marginTop: '0.8rem' }}>Para añadir otra pregunta existente a este mes, búscala en "Todas las preguntas" y usa Editar → Meses asignados.</p>
            </>
          )}
          {!pool && <p className="admin-note">Escribe el mes como AAAA-MM.</p>}
        </div>
      )}

      {view === 'bank' && (
        <div>
          <input placeholder="Buscar en las preguntas" value={query} onChange={e => setQuery(e.target.value)} />
          <div className="chips" style={{ margin: '0.8rem 0' }}>
            <button className={std === 'all' ? 'active' : ''} onClick={() => setStd('all')}>Todas</button>
            {TRAINING_STANDARDS.map(s => <button key={s} className={std === s ? 'active' : ''} onClick={() => setStd(s)}>{s} ({perStd[s] || 0})</button>)}
          </div>
          <div className="admin-list">
            {filtered.map(q => (
              <button key={q.id} className="admin-card admin-item" onClick={() => open(q)}>
                <div className="admin-row">
                  <span className="badge badge-orange">{standardLabel(q)}</span>
                  {q.active === false && <span className="badge badge-gray">Inactiva</span>}
                  {(q.months || []).map(m => <span key={m} className="badge badge-green">{m}</span>)}
                </div>
                <div style={{ marginTop: '0.4rem', fontSize: '0.92rem' }}>{q.question}</div>
                <div className="admin-note" style={{ marginTop: '0.3rem' }}>Correcta: {LETTERS[q.correctIndex]}. {q.options[q.correctIndex]} · {referenceLine(q)}</div>
              </button>
            ))}
            {loaded && filtered.length === 0 && <p className="admin-note">No hay preguntas en esta vista.</p>}
          </div>
        </div>
      )}
    </div>
  );
}
