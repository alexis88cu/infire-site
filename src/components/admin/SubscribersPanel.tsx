'use client';

import { useEffect, useState } from 'react';
import { adminFetch, isAuthError } from './api';

type Subscriber = {
  id: string;
  email: string;
  name: string;
  industry: string;
  status: string;
  paypalSubscriptionId: string;
  createdAt: string;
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

export default function SubscribersPanel({ onAuthError }: { onAuthError: () => void }) {
  const [rows, setRows] = useState<Subscriber[]>([]);
  const [query, setQuery] = useState('');
  const [form, setForm] = useState({ name: '', email: '', status: 'active' });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = () => adminFetch('/api/admin/subscribers').then(setRows).catch(fail);
  useEffect(() => { load(); }, []);

  function fail(err: unknown) {
    if (isAuthError(err)) onAuthError();
    else setError(err instanceof Error ? err.message : 'Error');
  }

  const shown = rows.filter(row => `${row.email} ${row.name} ${row.status}`.toLowerCase().includes(query.toLowerCase()));
  const active = rows.filter(row => row.status === 'active').length;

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

  async function remove(row: Subscriber) {
    if (!confirm(`¿Quitar a ${row.email}?`)) return;
    try {
      await adminFetch(`/api/admin/subscribers/${row.id}`, { method: 'DELETE' });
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

  return (
    <div>
      {error && <p className="admin-error">{error}</p>}
      {message && <p className="admin-ok">{message}</p>}
      <div className="admin-row" style={{ marginBottom: '0.8rem' }}>
        <span className="badge badge-orange">{active} activos</span>
        <span className="badge badge-gray">{rows.length} en total</span>
        <button className="ghost" onClick={download}>Exportar CSV</button>
      </div>
      <form className="admin-form" onSubmit={add} style={{ marginBottom: '0.8rem' }}>
        <strong>Añadir a mano</strong>
        <label>Nombre<input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required /></label>
        <label>Correo<input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required /></label>
        <label>Estado
          <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
            <option value="active">Activo (recibe el boletín)</option>
            <option value="free">Gratis (no recibe correo)</option>
            <option value="cancelled">Cancelado</option>
            <option value="unsubscribed">Dado de baja</option>
          </select>
        </label>
        <button className="primary" style={{ marginTop: '0.8rem' }} type="submit">Guardar</button>
      </form>
      <input placeholder="Buscar" value={query} onChange={e => setQuery(e.target.value)} />
      <div className="admin-list" style={{ marginTop: '0.8rem' }}>
        {shown.map(row => (
          <div key={row.id} className="admin-card">
            <strong>{row.name || row.email}</strong>
            <div className="admin-note">{row.email}</div>
            <div className="admin-row" style={{ marginTop: '0.4rem' }}>
              <span className={row.status === 'active' ? 'badge badge-green' : 'badge badge-gray'}>{labels[row.status] || row.status}</span>
              {row.paypalSubscriptionId && <span className="badge badge-orange">PayPal</span>}
            </div>
            <button className="danger" style={{ marginTop: '0.6rem' }} onClick={() => remove(row)}>Quitar</button>
          </div>
        ))}
        {shown.length === 0 && <p className="admin-note">No hay suscriptores.</p>}
      </div>
    </div>
  );
}
