'use client';

import { useEffect, useState } from 'react';
import { adminFetch, isAuthError } from './api';

type Post = {
  slug: string;
  title: string;
  summary?: string;
  hook?: string;
  body?: string;
  category?: string;
  tags?: string[] | string;
  sources?: { title: string; url: string }[];
  featuredImage?: string;
  publishStatus?: 'draft' | 'published';
  publishedOnSite?: boolean;
  publishDate?: string;
  newsletterSentAt?: string;
};

const blank = { slug: '', publishDate: '', title: '', summary: '', body: '', category: 'Engineering Insight', tags: '', coverImage: '', sources: [{ title: '', url: '' }] };

export default function BlogPanel({ onAuthError }: { onAuthError: () => void }) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [filter, setFilter] = useState<'all' | 'draft' | 'published'>('all');
  const [editing, setEditing] = useState<Post | 'new' | null>(null);
  const [form, setForm] = useState(blank);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => adminFetch('/api/admin/posts').then(setPosts).catch(fail);
  useEffect(() => { load(); }, []);

  function fail(err: unknown) {
    if (isAuthError(err)) onAuthError();
    else setError(err instanceof Error ? err.message : 'Error');
  }

  function published(post: Post) {
    return post.publishStatus === 'published' || (post.publishStatus !== 'draft' && post.publishedOnSite !== false);
  }

  function open(post: Post) {
    setEditing(post);
    setError(''); setMessage('');
    const tags = Array.isArray(post.tags) ? post.tags.join(', ') : (post.tags || '');
    setForm({
      slug: post.slug,
      publishDate: post.publishDate ? post.publishDate.slice(0, 10) : '',
      title: post.title || '',
      summary: post.summary || post.hook || '',
      body: post.body || '',
      category: post.category || 'Engineering Insight',
      tags,
      coverImage: '',
      sources: post.sources?.length ? post.sources : [{ title: '', url: '' }],
    });
  }

  function payload(status: 'draft' | 'published') {
    return {
      ...(editing === 'new' && form.slug.trim() ? { slug: form.slug.trim() } : {}),
      ...(form.publishDate ? { publishDate: form.publishDate } : {}),
      title: form.title,
      summary: form.summary,
      body: form.body,
      category: form.category,
      tags: form.tags.split(',').map(tag => tag.trim()).filter(Boolean),
      sources: form.sources.filter(source => source.title.trim() && source.url.trim()),
      coverImage: form.coverImage || undefined,
      status,
    };
  }

  async function save(status: 'draft' | 'published', send = false) {
    setBusy(true); setError(''); setMessage('');
    try {
      const path = editing && editing !== 'new' ? `/api/admin/posts/${editing.slug}` : '/api/admin/posts';
      const method = editing && editing !== 'new' ? 'PATCH' : 'POST';
      const result = await adminFetch(path, { method, body: JSON.stringify({ ...payload(status), sendNewsletter: send }) });
      if (result.newsletter && result.newsletter.ok === false) {
        setError(`El artículo se guardó, pero el boletín no salió: ${result.newsletter.error}`);
      } else if (send && result.newsletter) {
        setMessage(result.newsletter.message || 'Boletín enviado.');
      } else {
        setMessage(status === 'published' ? 'Artículo publicado. El sitio lo muestra cuando termina el deploy.' : 'Borrador guardado.');
      }
      setEditing(null);
      await load();
    } catch (err) { fail(err); } finally { setBusy(false); }
  }

  async function sendExisting() {
    if (!editing || editing === 'new') return;
    setBusy(true); setError(''); setMessage('');
    try {
      const result = await adminFetch(`/api/admin/posts/${editing.slug}/send`, { method: 'POST' });
      setMessage(result.message || 'Boletín enviado.');
    } catch (err) { fail(err); } finally { setBusy(false); }
  }

  async function remove() {
    if (!editing || editing === 'new' || !confirm(`¿Seguro que quieres eliminar "${editing.title}"? No se puede deshacer desde aquí.`)) return;
    setBusy(true);
    try {
      await adminFetch(`/api/admin/posts/${editing.slug}`, { method: 'DELETE' });
      setEditing(null);
      setMessage('Artículo eliminado.');
      await load();
    } catch (err) { fail(err); } finally { setBusy(false); }
  }

  if (editing) {
    return (
      <div className="admin-form">
        <button className="ghost" onClick={() => setEditing(null)}>← Volver</button>
        <h2 style={{ fontSize: '1.15rem', margin: '0.8rem 0' }}>{editing === 'new' ? 'Nuevo artículo' : 'Editar artículo'}</h2>
        <label>Título<input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></label>
        <label>Fecha de publicación<input type="date" value={form.publishDate} onChange={e => setForm({ ...form, publishDate: e.target.value })} /></label>
        <p className="admin-note">Los artículos siempre se muestran del más nuevo al más viejo según esta fecha. Si la dejas vacía, se usa la fecha de hoy al publicar.</p>
        <label>Slug (la dirección web del artículo){editing !== 'new' ? ' — no se puede cambiar' : ''}
          <input value={form.slug} readOnly={editing !== 'new'} placeholder={editing === 'new' ? 'se crea solo a partir del título' : ''} onChange={e => setForm({ ...form, slug: e.target.value })} />
        </label>
        <label>Resumen<textarea rows={3} value={form.summary} onChange={e => setForm({ ...form, summary: e.target.value })} /></label>
        <label>Categoría<input value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} /></label>
        <label>Etiquetas, separadas por coma<input value={form.tags} onChange={e => setForm({ ...form, tags: e.target.value })} /></label>
        <label>Cuerpo en markdown<textarea rows={12} value={form.body} onChange={e => setForm({ ...form, body: e.target.value })} /></label>
        <label>Imagen de portada (URL)<input value={form.coverImage} onChange={e => setForm({ ...form, coverImage: e.target.value })} /></label>
        <p className="admin-note" style={{ marginTop: '0.8rem' }}>Fuentes. Hace falta al menos una para publicar.</p>
        {form.sources.map((source, index) => (
          <div key={index} style={{ display: 'grid', gap: '0.4rem', marginTop: '0.5rem' }}>
            <input placeholder="Título de la fuente" value={source.title} onChange={e => {
              const sources = [...form.sources]; sources[index] = { ...source, title: e.target.value }; setForm({ ...form, sources });
            }} />
            <input placeholder="https://..." value={source.url} onChange={e => {
              const sources = [...form.sources]; sources[index] = { ...source, url: e.target.value }; setForm({ ...form, sources });
            }} />
          </div>
        ))}
        <button className="ghost" style={{ marginTop: '0.6rem' }} onClick={() => setForm({ ...form, sources: [...form.sources, { title: '', url: '' }] })}>Añadir fuente</button>
        {error && <p className="admin-error" style={{ marginTop: '0.8rem' }}>{error}</p>}
        {message && <p className="admin-ok" style={{ marginTop: '0.8rem' }}>{message}</p>}
        <div className="admin-actions" style={{ marginTop: '1rem' }}>
          <button className="ghost" disabled={busy} onClick={() => save('draft')}>Guardar borrador</button>
          <button className="primary" disabled={busy} onClick={() => save('published')}>Publicar</button>
          <button className="primary" disabled={busy} onClick={() => save('published', true)}>Publicar y enviar</button>
          {editing !== 'new' && published(editing) && <button className="primary" disabled={busy} onClick={sendExisting}>Enviar boletín</button>}
          {editing !== 'new' && <button className="danger" disabled={busy} onClick={remove}>Eliminar</button>}
        </div>
      </div>
    );
  }

  const shown = posts
    .filter(post => filter === 'all' || (filter === 'published' ? published(post) : !published(post)))
    .sort((a, b) => new Date(b.publishDate || 0).getTime() - new Date(a.publishDate || 0).getTime());
  return (
    <div>
      {error && <p className="admin-error">{error}</p>}
      {message && <p className="admin-ok">{message}</p>}
      <button className="primary" onClick={() => { setEditing('new'); setForm(blank); setError(''); setMessage(''); }}>Nuevo artículo</button>
      <div className="chips" style={{ margin: '0.8rem 0' }}>
        {([['all', 'Todos'], ['draft', 'Borradores'], ['published', 'Publicados']] as const).map(([key, label]) => (
          <button key={key} className={filter === key ? 'active' : ''} onClick={() => setFilter(key)}>{label}</button>
        ))}
      </div>
      <div className="admin-list">
        {shown.map(post => (
          <button key={post.slug} className="admin-card admin-item" onClick={() => open(post)}>
            <strong>{post.title}</strong>
            <div className="admin-note">{post.summary || post.hook}</div>
            <div className="admin-row" style={{ marginTop: '0.35rem' }}>
              <span className="badge badge-gray">{published(post) ? 'Publicado' : 'Borrador'}</span>
              {post.publishDate && <span className="badge badge-gray">{post.publishDate.slice(0, 10)}</span>}
              {post.newsletterSentAt && <span className="badge badge-green">Boletín enviado</span>}
              {(post.sources || []).length > 0 && <span className="badge badge-orange">{post.sources?.length} fuentes</span>}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
