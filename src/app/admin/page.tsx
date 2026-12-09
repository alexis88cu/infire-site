'use client';

import { useEffect, useState } from 'react';
import ProjectsPanel from '@/components/admin/ProjectsPanel';
import BlogPanel from '@/components/admin/BlogPanel';
import SubscribersPanel from '@/components/admin/SubscribersPanel';
import TrainingPanel from '@/components/admin/TrainingPanel';
import StatusPanel from '@/components/admin/StatusPanel';

const tabs = [
  ['projects', 'Proyectos'],
  ['blog', 'Blog'],
  ['training', 'Training'],
  ['subscribers', 'Suscriptores'],
  ['status', 'Estado'],
] as const;

type Tab = typeof tabs[number][0];

export default function AdminPage() {
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [tab, setTab] = useState<Tab>('projects');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch('/api/admin/session').then(res => setAuthed(res.ok)).finally(() => setReady(true));
  }, []);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'No se pudo entrar.');
        return;
      }
      setPassword('');
      setAuthed(true);
    } catch {
      setError('No se pudo entrar.');
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    await fetch('/api/admin/logout', { method: 'POST' });
    setAuthed(false);
  }

  if (!ready) return <div className="admin"><p className="admin-note">Cargando…</p></div>;

  if (!authed) {
    return (
      <div className="admin" style={{ maxWidth: '420px' }}>
        <p className="section-label">Panel de administración</p>
        <h1 style={{ fontSize: '1.7rem', fontWeight: 900, marginBottom: '1rem' }}>Infire</h1>
        <form className="admin-form" onSubmit={login}>
          <label>Contraseña
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" />
          </label>
          {error && <p className="admin-error" style={{ marginTop: '0.8rem' }}>{error}</p>}
          <button className="primary" style={{ width: '100%', marginTop: '1rem' }} disabled={busy} type="submit">Entrar</button>
        </form>
      </div>
    );
  }

  return (
    <div className="admin">
      <div className="admin-row" style={{ justifyContent: 'space-between' }}>
        <div>
          <p className="section-label">Panel de administración</p>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 900 }}>Infire</h1>
        </div>
        <button className="ghost" onClick={logout}>Salir</button>
      </div>
      <div className="admin-tabs">
        {tabs.map(([key, label]) => (
          <button key={key} className={tab === key ? 'active' : ''} onClick={() => setTab(key)}>{label}</button>
        ))}
      </div>
      {tab === 'projects' && <ProjectsPanel onAuthError={() => setAuthed(false)} />}
      {tab === 'blog' && <BlogPanel onAuthError={() => setAuthed(false)} />}
      {tab === 'training' && <TrainingPanel onAuthError={() => setAuthed(false)} />}
      {tab === 'subscribers' && <SubscribersPanel onAuthError={() => setAuthed(false)} />}
      {tab === 'status' && <StatusPanel onAuthError={() => setAuthed(false)} />}
    </div>
  );
}
