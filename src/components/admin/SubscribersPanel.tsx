'use client';

import { useEffect, useState } from 'react';
import { adminFetch, isAuthError } from './api';

type Subscriber = {
  id: string;
  email: string;
  name: string;
  industry: string;
  plan: 'paid' | 'free';
  status: string;
  paypalSubscriptionId: string;
  paypalPlanId: string;
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: string;
};

const labels: Record<string, string> = {
  active: 'Activo',
  pending: 'Pendiente',
  free: 'Gratis',
  cancelled: 'Cancelado',
  expired: 'Vencido',
  suspended: 'Suspendido',
  unsubscribed: 'Dado de baja',
};

const STATUS_OPTIONS = ['active', 'pending', 'free', 'cancelled', 'expired', 'suspended', 'unsubscribed'];

function fmt(value: string) {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleString('es-US', { dateStyle: 'medium', timeStyle: 'short' });
}

export default function SubscribersPanel({ onAuthError }: { onAuthError: () => void }) {
  const [rows, setRows] = useState<Subscriber[]>([]);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'paid' | 'free' | 'active' | 'inactive'>('all');
  const [form, setForm] = useState({ name: '', email: '', status: 'active' });
  const [editing, setEditing] = useState<Subscriber | null>(null);
  const [edit, setEdit] = useState({ name: '', email: '', industry: '', status: 'free', paypalSubscriptionId: '' });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => adminFetch('/api/admin/subscribers').then(setRows).catch(fail);
  useEffect(() => { load(); }, []);

  function fail(err: unknown) {
    if (isAuthError(err)) onAuthError();
    else setError(err instanceof Error ? err.message : 'Error');
  }

  const shown = rows.filter(row => {
    const hay = `${row.email} ${row.name} ${row.industry} ${row.status} ${row.paypalSubscriptionId}`.toLowerCase();
    if (query && !hay.includes(query.toLowerCase())) return false;
    if (filter === 'paid') return row.plan === 'paid';
    if (filter === 'free') return row.plan === 'free';
    if (filter === 'active') return row.status === 'active';
    if (filter === 'inactive') return ['cancelled', 'expired', 'suspended', 'unsubscribed'].includes(row.status);
    return true;
  });
  const active = rows.filter(row => row.status === 'active').length;
  const paid = rows.filter(row => row.plan === 'paid').length;

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setError(''); setMessage('');
    try {
      await adminFetch('/api/admin/subscribers', { method: 'POST', body: JSON.stringify(form) });
      setForm({ name: '', email: '', status: 'active' });
      setMessage('Suscriptor guardado.');
      await load();
    } catch (err) { fail(err); }
  }

  function open(row: Subscriber) {
    setEditing(row); setError(''); setMessage('');
    setEdit({ name: row.name, email: row.email, industry: row.industry, status: row.status, paypalSubscriptionId: row.paypalSubscriptionId });
  }

  async function saveEdit() {
    if (!editing) return;
    setBusy(true); setError(''); setMessage('');
    try {
      await adminFetch(`/api/admin/subscribers/${editing.id}`, { method: 'PATCH', body: JSON.stringify(edit) });
      setEditing(null);
      setMessage('Cambios guardados.');
      await load();
    } catch (err) { fail(err); } finally { setBusy(false); }
  }

  async function remove(row: Subscriber) {
    if (!confirm(`¿Seguro que quieres eliminar a ${row.email}? Esto no cancela su suscripción en PayPal.`)) return;
    try {
      await adminFetch(`/api/admin/subscribers/${row.id}`, { method: 'DELETE' });
      setEditing(null);
      setMessage('Suscriptor eliminado.');
      await load();
    } catch (err) { fail(err); }
  }

  async function download() {
    setError('');
    const res = await fetch('/api/admin/subscribers/export');
    if (res.status === 401) return onAuthError();
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || 'No se pudo exportar.');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'suscriptores.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  if (editing) {
    return (
      <div className="admin-form">
        <button className="ghost" onClick={() => setEditing(null)}>← Volver a la lista</button>
        <h2 style={{ fontSize: '1.15rem', margin: '0.8rem 0' }}>Editar suscriptor</h2>
        <label>Nombre<input value={edit.name} onChange={e => setEdit({ ...edit, name: e.target.value })} /></label>
        <label>Correo<input type="email" value={edit.email} onChange={e => setEdit({ ...edit, email: e.target.value })} /></label>
        <label>Industria<input value={edit.industry} onChange={e => setEdit({ ...edit, industry: e.target.value })} /></label>
        <label>Estado
          <select value={edit.status} onChange={e => setEdit({ ...edit, status: e.target.value })}>
            {STATUS_OPTIONS.map(s => <option key={s} value={s}>{labels[s]}{s === 'active' ? ' (boletín y Training si tiene PayPal)' : ''}</option>)}
          </select>
        </label>
        <label>ID de suscripción de PayPal<input value={edit.paypalSubscriptionId} onChange={e => setEdit({ ...edit, paypalSubscriptionId: e.target.value })} placeholder="I-XXXXXXXXXXXX" /></label>
        <p className="admin-note" style={{ marginTop: '0.8rem' }}>
          Plan: {editing.plan === 'paid' ? 'De pago' : 'Gratis'} · ID del plan de PayPal: {editing.paypalPlanId || '—'}<br />
              Alta: {fmt(editing.createdAt)} · Última actualización: {fmt(editing.updatedAt)} · Último acceso: {fmt(editing.lastLoginAt || '')}
        </p>
        {error && <p className="admin-error" style={{ marginTop: '0.8rem' }}>{error}</p>}
        <div className="admin-actions" style={{ marginTop: '1rem' }}>
          <button className="primary" disabled={busy} onClick={saveEdit}>Guardar cambios</button>
          <button className="danger" disabled={busy} onClick={() => remove(editing)}>Eliminar</button>
        </div>
      </div>
    );
  }

  return (
    <div>
      {error && <p className="admin-error">{error}</p>}
      {message && <p className="admin-ok">{message}</p>}
      <div className="admin-row" style={{ marginBottom: '0.8rem' }}>
        <span className="badge badge-orange">{active} activos</span>
        <span className="badge badge-green">{paid} de pago</span>
        <span className="badge badge-gray">{rows.length} en total</span>
        <button className="ghost" onClick={download}>Exportar CSV</button>
      </div>
      <form className="admin-form" onSubmit={add} style={{ marginBottom: '0.8rem' }}>
        <strong>Añadir a mano</strong>
        <label>Nombre<input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required /></label>
        <label>Correo<input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required /></label>
        <label>Estado
          <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
            <option value="active">Activo (boletín y Training si tiene PayPal)</option>
            <option value="free">Gratis (no recibe correo)</option>
            <option value="cancelled">Cancelado</option>
            <option value="unsubscribed">Dado de baja</option>
          </select>
        </label>
        <button className="primary" style={{ marginTop: '0.8rem' }} type="submit">Guardar</button>
      </form>
      <input placeholder="Buscar por nombre, correo, industria o PayPal" value={query} onChange={e => setQuery(e.target.value)} />
      <div className="chips" style={{ margin: '0.8rem 0' }}>
        {([['all', 'Todos'], ['paid', 'De pago'], ['free', 'Gratis'], ['active', 'Activos'], ['inactive', 'Cancelados / baja']] as const).map(([key, label]) => (
          <button key={key} className={filter === key ? 'active' : ''} onClick={() => setFilter(key)}>{label}</button>
        ))}
      </div>
      <div className="admin-list">
        {shown.map(row => (
          <div key={row.id} className="admin-card">
            <strong>{row.name || row.email}</strong>
            <div className="admin-note">{row.email}{row.industry ? ` · ${row.industry}` : ''}</div>
            <div className="admin-row" style={{ marginTop: '0.4rem' }}>
              <span className={row.plan === 'paid' ? 'badge badge-orange' : 'badge badge-gray'}>{row.plan === 'paid' ? 'De pago' : 'Gratis'}</span>
              <span className={row.status === 'active' ? 'badge badge-green' : 'badge badge-gray'}>{labels[row.status] || row.status}</span>
            </div>
            <div className="admin-note" style={{ marginTop: '0.4rem' }}>
              {row.paypalSubscriptionId ? `PayPal: ${row.paypalSubscriptionId}` : 'Sin suscripción de PayPal'}<br />
              Alta: {fmt(row.createdAt)}{row.lastLoginAt ? ` · Último acceso: ${fmt(row.lastLoginAt)}` : ''}
            </div>
            <div className="admin-actions" style={{ marginTop: '0.6rem' }}>
              <button className="ghost" onClick={() => open(row)}>Editar</button>
              <button className="danger" onClick={() => remove(row)}>Eliminar</button>
            </div>
          </div>
        ))}
        {shown.length === 0 && <p className="admin-note">No hay suscriptores.</p>}
      </div>
    </div>
  );
}
