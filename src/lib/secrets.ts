import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'crypto';
import { PersistenceError } from './errors';

function encryptionKey(): Buffer {
  const secret = process.env.SESSION_SECRET || '';
  if (secret.length < 16) {
    throw new PersistenceError('SESSION_SECRET debe tener al menos 16 caracteres para guardar suscriptores.');
  }
  return scryptSync(secret, 'infire-subscribers-v1', 32);
}

export function encryptJson(value: unknown): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(value), 'utf8'), cipher.final()]);
  return JSON.stringify({
    v: 1,
    alg: 'aes-256-gcm',
    iv: iv.toString('base64'),
    tag: cipher.getAuthTag().toString('base64'),
    data: encrypted.toString('base64'),
  });
}

export function decryptJson<T>(raw: string): T {
  const trimmed = raw.trim();
  if (!trimmed) return [] as T;
  if (trimmed.startsWith('[')) return JSON.parse(trimmed) as T;
  let payload: { v?: number; iv?: string; tag?: string; data?: string };
  try {
    payload = JSON.parse(trimmed);
  } catch {
    throw new PersistenceError('No se pudo leer la lista de suscriptores.');
  }
  if (payload && payload.v === 1 && payload.iv && payload.tag && payload.data) {
    try {
      const decipher = createDecipheriv('aes-256-gcm', encryptionKey(), Buffer.from(payload.iv, 'base64'));
      decipher.setAuthTag(Buffer.from(payload.tag, 'base64'));
      const plain = Buffer.concat([
        decipher.update(Buffer.from(payload.data, 'base64')),
        decipher.final(),
      ]);
      return JSON.parse(plain.toString('utf8')) as T;
    } catch (error) {
      if (error instanceof PersistenceError) throw error;
      throw new PersistenceError('No se pudo descifrar la lista de suscriptores. ¿Cambió SESSION_SECRET?');
    }
  }
  return JSON.parse(trimmed) as T;
}
