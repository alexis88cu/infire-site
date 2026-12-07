import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'fs';
import { dirname, join, normalize } from 'path';
import { GitConflictError, PersistenceError } from './errors';

export type RepoFile = { path: string; bytes: Buffer };

const ALLOWED_PREFIXES = ['src/lib/', 'public/images/projects/', 'public/images/blog/'];

let tail: Promise<void> = Promise.resolve();

export function withStoreLock<T>(fn: () => Promise<T>): Promise<T> {
  const run = tail.then(fn, fn);
  tail = run.then(() => undefined, () => undefined);
  return run;
}

export function repoName(): string {
  return (process.env.GITHUB_REPO || 'alexis88cu/infire-site').trim();
}

export function repoBranch(): string {
  return (process.env.GITHUB_BRANCH || 'main').trim();
}

export function githubConfigured(): boolean {
  return Boolean(process.env.GITHUB_TOKEN?.trim());
}

function assertSafePath(path: string): void {
  if (path.includes('..') || path.startsWith('/') || path.includes('\\')) {
    throw new PersistenceError('Ruta de archivo no permitida.');
  }
  const normal = normalize(path);
  if (!ALLOWED_PREFIXES.some(prefix => normal.startsWith(prefix))) {
    throw new PersistenceError('Ruta de archivo no permitida.');
  }
}

function localPath(path: string): string {
  assertSafePath(path);
  return join(process.cwd(), path);
}

function assertRepo(): { repo: string; branch: string } {
  const repo = repoName();
  const branch = repoBranch();
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) {
    throw new PersistenceError('GITHUB_REPO no es válido. Usa alexis88cu/infire-site.');
  }
  if (!/^[\w.-]+$/.test(branch)) {
    throw new PersistenceError('GITHUB_BRANCH no es válido.');
  }
  return { repo, branch };
}

function ghHeaders(): HeadersInit {
  return {
    Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'infire-site',
    'Content-Type': 'application/json',
  };
}

export async function readText(path: string): Promise<string | null> {
  assertSafePath(path);
  if (githubConfigured()) {
    const { repo, branch } = assertRepo();
    const url = `https://api.github.com/repos/${repo}/contents/${path.split('/').map(encodeURIComponent).join('/')}?ref=${encodeURIComponent(branch)}`;
    const res = await fetch(url, { headers: ghHeaders(), cache: 'no-store' });
    if (res.status === 404) return readLocalText(path);
    if (res.status === 401 || res.status === 403) {
      throw new PersistenceError('GitHub rechazó el token. Necesita permiso de lectura y escritura del contenido.');
    }
    if (!res.ok) {
      throw new PersistenceError(`GitHub no pudo leer ${path} (${res.status}).`);
    }
    const data = await res.json();
    if (typeof data.content !== 'string') {
      throw new PersistenceError(`GitHub devolvió un formato inesperado para ${path}.`);
    }
    return Buffer.from(data.content.replace(/\n/g, ''), 'base64').toString('utf8');
  }
  return readLocalText(path);
}

function readLocalText(path: string): string | null {
  try {
    return readFileSync(localPath(path), 'utf8');
  } catch {
    return null;
  }
}

export function assertWritable(): void {
  if (githubConfigured()) return;
  if (process.env.VERCEL) {
    throw new PersistenceError('La persistencia no está configurada. Falta GITHUB_TOKEN en Vercel.');
  }
}

export async function commitFiles(files: RepoFile[], message: string): Promise<void> {
  for (const file of files) assertSafePath(file.path);
  assertWritable();
  if (!githubConfigured()) {
    for (const file of files) atomicWrite(localPath(file.path), file.bytes);
    return;
  }

  const { repo, branch } = assertRepo();
  const headers = ghHeaders();
  const refRes = await fetch(`https://api.github.com/repos/${repo}/git/ref/heads/${encodeURIComponent(branch)}`, {
    headers,
    cache: 'no-store',
  });
  if (refRes.status === 401 || refRes.status === 403) {
    throw new PersistenceError('GitHub rechazó el token. Necesita permiso de escritura del contenido en alexis88cu/infire-site.');
  }
  if (!refRes.ok) {
    throw new PersistenceError(`No se pudo leer la rama ${branch} (${refRes.status}). Revisa GITHUB_REPO.`);
  }
  const ref = await refRes.json();
  const parentSha = ref.object?.sha as string;
  const commitRes = await fetch(`https://api.github.com/repos/${repo}/git/commits/${parentSha}`, { headers, cache: 'no-store' });
  if (!commitRes.ok) throw new PersistenceError('GitHub no pudo leer el commit actual.');
  const parent = await commitRes.json();

  const tree = [];
  for (const file of files) {
    const blobRes = await fetch(`https://api.github.com/repos/${repo}/git/blobs`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ content: file.bytes.toString('base64'), encoding: 'base64' }),
    });
    if (!blobRes.ok) throw new PersistenceError(`GitHub no pudo guardar ${file.path}.`);
    const blob = await blobRes.json();
    tree.push({ path: file.path, mode: '100644', type: 'blob', sha: blob.sha });
  }

  const treeRes = await fetch(`https://api.github.com/repos/${repo}/git/trees`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ base_tree: parent.tree.sha, tree }),
  });
  if (!treeRes.ok) throw new PersistenceError('GitHub no pudo crear el árbol de archivos.');
  const nextTree = await treeRes.json();

  const newCommitRes = await fetch(`https://api.github.com/repos/${repo}/git/commits`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ message, tree: nextTree.sha, parents: [parentSha] }),
  });
  if (!newCommitRes.ok) throw new PersistenceError('GitHub no pudo crear el commit.');
  const newCommit = await newCommitRes.json();

  const updateRes = await fetch(`https://api.github.com/repos/${repo}/git/refs/heads/${branch}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ sha: newCommit.sha }),
  });
  if (updateRes.status === 409 || updateRes.status === 422) throw new GitConflictError();
  if (!updateRes.ok) throw new PersistenceError(`GitHub rechazó el commit (${updateRes.status}).`);
}

function atomicWrite(full: string, bytes: Buffer): void {
  mkdirSync(dirname(full), { recursive: true });
  const tmp = `${full}.${process.pid}.tmp`;
  writeFileSync(tmp, bytes);
  renameSync(tmp, full);
}

