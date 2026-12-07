'use client';

import { useEffect, useState } from 'react';
import { adminFetch, isAuthError } from './api';

type Lite = {
  slug: string;
  projectName: string;
  address: string;
  city: string;
  state: string;
  publishStatus: 'draft' | 'published';
  needsResearch: boolean;
  sector: string;
};

type Full = Lite & {
  zipCode?: string;
  projectType?: string;
  year?: number | null;
  systemsScope?: string;
  description?: string;
  narrative?: string;
  featuredImage?: string;
  sources?: { title: string; url: string }[];
};

const empty = {
  projectName: '', address: '', city: '', state: 'FL', zipCode: '', projectType: '', sector: '',
  year: '', systemsScope: '', description: '', narrative: '', featuredImage: '', imageUrl: '', needsResearch: true,
};

export default function ProjectsPanel({ onAuthError }: { onAuthError: () => void }) {
  const [projects, setProjects] = useState<Lite[]>([]);
  const [filter, setFilter] = useState<'all' | 'draft' | 'research' | 'published'>('all');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<Full | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(empty);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => adminFetch('/api/admin/projects').then(setProjects).catch(fail);
  useEffect(() => { load(); }, []);

  function fail(err: unknown) {
    if (isAuthError(err)) onAuthError();
    else setError(err instanceof Error ? err.message : 'Error');
  }

  const shown = projects.filter(project => {
    const text = `${project.projectName} ${project.city} ${project.address}`.toLowerCase();
    if (query && !text.includes(query.toLowerCase())) return false;
    if (filter === 'draft') return project.publishStatus === 'draft';
    if (filter === 'research') return project.needsResearch && project.publishStatus === 'draft';
    if (filter === 'published') return project.publishStatus === 'published';
    return true;
  });

  async function open(slug: string) {
    setError(''); setMessage('');
    try {
      const project = await adminFetch(`/api/admin/projects/${slug}`) as Full;
      setEditing(project);
      setCreating(false);
      setForm({
        projectName: project.projectName || '',
        address: project.address || '',
        city: project.city || '',
        state: project.state || '',
        zipCode: project.zipCode || '',
        projectType: project.projectType || '',
        sector: project.sector || '',
        year: project.year ? String(project.year) : '',
        systemsScope: project.systemsScope || '',
        description: project.description || '',
        narrative: project.narrative || '',
        featuredImage: project.featuredImage || '',
        imageUrl: '',
        needsResearch: project.needsResearch,
      });
    } catch (err) { fail(err); }
  }

  async function save(publishStatus?: 'draft' | 'published') {
    setBusy(true); setError(''); setMessage('');
    const payload = {
      projectName: form.projectName,
      address: form.address,
      city: form.city,
      state: form.state,
      zipCode: form.zipCode,
      projectType: form.projectType,
      sector: form.sector,
      year: form.year || undefined,
      systemsScope: form.systemsScope,
      description: form.description,
      narrative: form.narrative,
      needsResearch: form.needsResearch,
      imageUrl: form.imageUrl || undefined,
      publishStatus,
    };
    try {
      if (creating) {
        const created = await adminFetch('/api/admin/projects', { method: 'POST', body: JSON.stringify({ ...payload, name: form.projectName }) });
        if (publishStatus || form.imageUrl) {
          await adminFetch(`/api/admin/projects/${created.project.slug}`, { method: 'PATCH', body: JSON.stringify(payload) });
        }
        setMessage('Proyecto creado como borrador.');
      } else if (editing) {
        const result = await adminFetch(`/api/admin/projects/${editing.slug}`, { method: 'PATCH', body: JSON.stringify(payload) });
        const imageErrors = result.imageErrors || [];
        setMessage(imageErrors.length ? `Guardado. Imagen: ${imageErrors[0]}` : 'Cambios guardados. El sitio se actualiza cuando Vercel termina el deploy.');
      }
      setCreating(false); setEditing(null);
      await load();
    } catch (err) { fail(err); } finally { setBusy(false); }
  }

  async function remove() {
    if (!editing || !confirm(`¿Eliminar ${editing.projectName}?`)) return;
    setBusy(true);
    try {
      await adminFetch(`/api/admin/projects/${editing.slug}`, { method: 'DELETE' });
      setEditing(null);
      setMessage('Proyecto eliminado.');
      await load();
    } catch (err) { fail(err); } finally { setBusy(false); }
  }

  async function upload(file: File) {
    setBusy(true); setError(''); setMessage('');
    const body = new FormData();
    body.set('file', file);
    try {
      const result = await adminFetch('/api/admin/projects/upload', { method: 'POST', body });
      const issues = [...(result.issues || []), ...(result.skipped || []).map((item: { name: string; message: string }) => ({ row: item.name, message: item.message }))];
      setMessage(`Se crearon ${result.created} borradores.${issues.length ? ` ${issues.length} filas no se importaron.` : ''}`);
      await load();
    } catch (err) { fail(err); } finally { setBusy(false); }
  }

  if (creating || editing) {
    return (
      <div className="admin-form">
        <button className="ghost" onClick={() => { setCreating(false); setEditing(null); }}>← Volver a la lista</button>
        <h2 style={{ fontSize: '1.2rem', margin: '0.8rem 0' }}>{creating ? 'Nuevo proyecto' : form.projectName}</h2>
        <Field label="Nombre" value={form.projectName} onChange={value => setForm({ ...form, projectName: value })} />
        <Field label="Dirección" value={form.address} onChange={value => setForm({ ...form, address: value })} />
        <Field label="Ciudad" value={form.city} onChange={value => setForm({ ...form, city: value })} />
        <Field label="Estado" value={form.state} onChange={value => setForm({ ...form, state: value })} />
        <Field label="Código postal" value={form.zipCode} onChange={value => setForm({ ...form, zipCode: value })} />
        <Field label="Tipo de edificio" value={form.projectType} onChange={value => setForm({ ...form, projectType: value })} />
        <Field label="Sector" value={form.sector} onChange={value => setForm({ ...form, sector: value })} />
        <Field label="Año" value={form.year} onChange={value => setForm({ ...form, year: value })} />
        <Field label="Alcance" value={form.systemsScope} onChange={value => setForm({ ...form, systemsScope: value })} area />
        <Field label="Descripción corta" value={form.description} onChange={value => setForm({ ...form, description: value })} area />
        <Field label="Narrativa" value={form.narrative} onChange={value => setForm({ ...form, narrative: value })} area />
        <Field label="Imagen (URL para descargar y guardar)" value={form.imageUrl} onChange={value => setForm({ ...form, imageUrl: value })} />
        {form.featuredImage && <img src={form.featuredImage} alt="" style={{ width: '100%', height: '140px', objectFit: 'cover', borderRadius: '8px', marginTop: '0.6rem' }} />}
        <label style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', textTransform: 'none', letterSpacing: 0 }}>
          <input type="checkbox" checked={form.needsResearch} onChange={e => setForm({ ...form, needsResearch: e.target.checked })} style={{ width: 'auto' }} />
          Necesita investigación
        </label>
        <div className="admin-actions" style={{ marginTop: '1rem' }}>
          <button className="primary" disabled={busy} onClick={() => save()}>Guardar</button>
          <button className="primary" disabled={busy} onClick={() => save('published')}>Publicar</button>
          <button className="ghost" disabled={busy} onClick={() => save('draft')}>Pasar a borrador</button>
          {editing && <button className="danger" disabled={busy} onClick={remove}>Eliminar</button>}
          {editing && <a href={`/portfolio/${editing.slug}`} target="_blank" rel="noreferrer">Ver</a>}
        </div>
      </div>
    );
  }

  return (
    <div>
      {error && <p className="admin-error">{error}</p>}
      {message && <p className={message.includes('Imagen') || message.includes('no se importaron') ? 'admin-warn' : 'admin-ok'}>{message}</p>}
      <p className="admin-note">Sube un Excel o CSV con nombre del proyecto y dirección. Cada fila queda como borrador. La investigación (fotos y datos) la envía el asistente por la API; aquí la revisas y publicas.</p>
      <div className="admin-actions" style={{ margin: '0.8rem 0' }}>
        <label className="primary" style={{ textTransform: 'none', letterSpacing: 0, margin: 0, color: '#fff', background: 'var(--orange)', borderRadius: '8px', minHeight: '44px', display: 'inline-flex', alignItems: 'center', padding: '0.7rem 0.9rem' }}>
          Subir Excel
          <input type="file" accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden disabled={busy} onChange={e => { const file = e.target.files?.[0]; if (file) upload(file); e.target.value = ''; }} />
        </label>
        <button className="ghost" onClick={() => { setCreating(true); setForm(empty); setEditing(null); }}>Crear proyecto</button>
      </div>
      <input placeholder="Buscar por nombre, ciudad o dirección" value={query} onChange={e => setQuery(e.target.value)} />
      <div className="chips" style={{ margin: '0.8rem 0' }}>
        {([['research', 'Por investigar'], ['draft', 'Borradores'], ['published', 'Publicados'], ['all', 'Todos']] as const).map(([key, label]) => (
          <button key={key} className={filter === key ? 'active' : ''} onClick={() => setFilter(key)}>{label}</button>
        ))}
      </div>
      <div className="admin-list">
        {shown.map(project => (
          <button key={project.slug} className="admin-card admin-item" onClick={() => open(project.slug)}>
            <strong>{project.projectName}</strong>
            <div className="admin-note">{project.address}{project.city ? ` · ${project.city}` : ''}</div>
            <div className="admin-row" style={{ marginTop: '0.35rem' }}>
              <span className="badge badge-gray">{project.publishStatus === 'draft' ? 'Borrador' : 'Publicado'}</span>
              {project.needsResearch && <span className="badge badge-orange">Por investigar</span>}
            </div>
          </button>
        ))}
        {shown.length === 0 && <p className="admin-note">No hay proyectos en esta vista.</p>}
      </div>
    </div>
  );
}

function Field({ label, value, onChange, area = false }: { label: string; value: string; onChange: (value: string) => void; area?: boolean }) {
  return (
    <label>
      {label}
      {area
        ? <textarea rows={4} value={value} onChange={e => onChange(e.target.value)} />
        : <input value={value} onChange={e => onChange(e.target.value)} />}
    </label>
  );
}
