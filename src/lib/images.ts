import { lookup } from 'dns/promises';
import { isIP } from 'net';
import { HttpError } from './errors';

const MAX_BYTES = 4 * 1024 * 1024;

function blockedAddress(address: string): boolean {
  const host = address.replace(/^\[|\]$/g, '').toLowerCase();
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal')) return true;
  const version = isIP(host);
  if (!version) return false;
  if (version === 6) {
    if (host.startsWith('::ffff:')) {
      const mapped = host.slice('::ffff:'.length);
      if (isIP(mapped) === 4) return blockedAddress(mapped);
    }
    return host === '::1' || host.startsWith('fc') || host.startsWith('fd') || host.startsWith('fe80');
  }
  const parts = host.split('.').map(Number);
  const [a, b] = parts;
  if (a === 10 || a === 127 || a === 0) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  return false;
}

export async function assertPublicUrl(raw: string): Promise<URL> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new HttpError(400, 'URL de imagen inválida.');
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new HttpError(400, 'La URL de la imagen debe ser http o https.');
  }
  if (url.username || url.password || blockedAddress(url.hostname)) {
    throw new HttpError(400, 'URL de imagen no permitida.');
  }
  if (!isIP(url.hostname)) {
    let records: { address: string }[] = [];
    try {
      records = await lookup(url.hostname, { all: true });
    } catch {
      throw new HttpError(400, 'No se pudo resolver la URL de la imagen.');
    }
    if (records.length === 0 || records.some(record => blockedAddress(record.address))) {
      throw new HttpError(400, 'URL de imagen no permitida.');
    }
  }
  return url;
}

export function sniffImage(bytes: Buffer): { ext: string } | null {
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { ext: 'jpg' };
  if (bytes.length > 8 && bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { ext: 'png' };
  if (bytes.length > 12 && bytes.subarray(0, 4).toString('ascii') === 'RIFF' && bytes.subarray(8, 12).toString('ascii') === 'WEBP') return { ext: 'webp' };
  if (bytes.length > 6 && (bytes.subarray(0, 6).toString('ascii') === 'GIF87a' || bytes.subarray(0, 6).toString('ascii') === 'GIF89a')) return { ext: 'gif' };
  if (bytes.length > 12 && bytes.subarray(4, 8).toString('ascii') === 'ftyp') {
    const brand = bytes.subarray(8, 12).toString('ascii');
    if (brand.startsWith('avif') || brand.startsWith('avis')) return { ext: 'avif' };
  }
  return null;
}

export function decodeImageBase64(dataBase64: string): { bytes: Buffer; ext: string } {
  const cleaned = dataBase64.replace(/^data:[^;]+;base64,/i, '').replace(/\s/g, '');
  const bytes = Buffer.from(cleaned, 'base64');
  if (!bytes.length || bytes.length > MAX_BYTES) throw new HttpError(400, 'La imagen está vacía o supera 4 MB.');
  const kind = sniffImage(bytes);
  if (!kind) throw new HttpError(400, 'El archivo no es una imagen jpg, png, webp, gif o avif.');
  return { bytes, ext: kind.ext };
}

export async function downloadImage(rawUrl: string): Promise<{ bytes: Buffer; ext: string }> {
  let current = await assertPublicUrl(rawUrl);
  for (let hop = 0; hop < 3; hop++) {
    const res = await fetch(current, {
      redirect: 'manual',
      signal: AbortSignal.timeout(12000),
      headers: { Accept: 'image/*', 'User-Agent': 'InfireSite/1.0' },
    });
    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      if (!location) throw new HttpError(400, 'La imagen redirigió sin destino.');
      current = await assertPublicUrl(new URL(location, current).toString());
      continue;
    }
    if (!res.ok) throw new HttpError(400, `No se pudo descargar la imagen (${res.status}).`);
    const advertised = Number(res.headers.get('content-length') || 0);
    if (advertised > MAX_BYTES) throw new HttpError(400, 'La imagen supera 4 MB.');
    const bytes = Buffer.from(await res.arrayBuffer());
    if (bytes.length > MAX_BYTES) throw new HttpError(400, 'La imagen supera 4 MB.');
    const kind = sniffImage(bytes);
    if (!kind) throw new HttpError(400, 'El archivo descargado no es una imagen válida.');
    return { bytes, ext: kind.ext };
  }
  throw new HttpError(400, 'Demasiadas redirecciones al descargar la imagen.');
}
