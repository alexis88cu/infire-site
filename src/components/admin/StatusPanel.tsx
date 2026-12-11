'use client';

import { useEffect, useState } from 'react';
import { adminFetch, isAuthError } from './api';

type Check = { configured: boolean; missing: string[]; optional?: string[]; mode?: string; repo?: string; branch?: string };

export default function StatusPanel({ onAuthError }: { onAuthError: () => void }) {
  const [status, setStatus] = useState<Record<string, Check> | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    adminFetch('/api/admin/status').then(setStatus).catch(err => {
      if (isAuthError(err)) onAuthError();
      else setError(err instanceof Error ? err.message : 'Error');
    });
    // The callback identity changes every render; the request itself only needs to run once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (error) return <p className="admin-error">{error}</p>;
  if (!status) return <p className="admin-note">Cargando…</p>;

  const cards = [
    ['Correo (Resend)', status.email, 'Sin esto el botón de boletín falla. No marca el envío como hecho. REPLY_TO_EMAIL es opcional: si falta o no es válido, Reply-To es infire.inc.news@gmail.com. El valor no se muestra.'],
    ['PayPal', status.paypal, status.paypal?.mode === 'sandbox' ? 'Modo sandbox.' : 'Modo live.'],
    ['GitHub', status.github, status.github?.repo ? `${status.github.repo} · ${status.github.branch}` : ''],
    ['Token del asistente', status.assistant, 'Lo usa la API externa para proyectos y artículos.'],
    ['Verificación de miembros', status.memberCheck, 'INFIRE_MEMBER_CHECK_SECRET autoriza POST /api/members/check. El valor no se muestra.'],
    ['Acceso de admin', status.admin, 'Contraseña y secreto de sesión.'],
  ] as const;

  return (
    <div className="admin-list">
      {cards.map(([title, check, note]) => (
        <div key={title} className="admin-card">
          <div className="admin-row">
            <strong>{title}</strong>
            <span className={check?.configured ? 'badge badge-green' : 'badge badge-orange'}>
              {check?.configured ? 'Configurado' : 'Falta configuración'}
            </span>
          </div>
          <p className="admin-note" style={{ marginTop: '0.45rem' }}>{note}</p>
          {!!check?.optional?.length && <p className="admin-note">Opcional: {check.optional.join(', ')}</p>}
          {!check?.configured && <p className="admin-note">Falta: {(check?.missing || []).join(', ')}</p>}
        </div>
      ))}
    </div>
  );
}
