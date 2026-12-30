import {
  sanitizeParams,
  SINGLE_VARIANT_KEYS,
  type AllVariantParams,
  type VariantKey,
} from './params';

export interface DecodedUrlState {
  activeVariant: VariantKey;
  params: AllVariantParams;
}

const VALID_VARIANTS = new Set<string>(['all', ...SINGLE_VARIANT_KEYS]);

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(encoded: string): string {
  const padded = encoded.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + '='.repeat(padLen));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function encodeStateToHash(activeVariant: VariantKey, params: AllVariantParams): string {
  const payload = JSON.stringify({ v: activeVariant, p: params });
  return `#cfg=${toBase64Url(payload)}`;
}

export function decodeStateFromHash(hash: string): DecodedUrlState | null {
  if (!hash || !hash.startsWith('#cfg=')) return null;
  const raw = hash.slice(5).trim();
  if (!raw || raw.length > 8192) return null;
  try {
    const parsed: unknown = JSON.parse(fromBase64Url(raw));
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;
    const obj = parsed as Record<string, unknown>;
    const activeVariant: VariantKey =
      typeof obj.v === 'string' && VALID_VARIANTS.has(obj.v) ? (obj.v as VariantKey) : 'all';
    const params = sanitizeParams(obj.p);
    return { activeVariant, params };
  } catch {
    return null;
  }
}
