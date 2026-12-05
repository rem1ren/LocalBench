export type HashAlgorithm = 'SHA-256' | 'SHA-512' | 'SHA-1' | 'SHA-384';

export const HASH_ALGORITHMS: { id: HashAlgorithm; bits: number }[] = [
  { id: 'SHA-256', bits: 256 },
  { id: 'SHA-512', bits: 512 },
  { id: 'SHA-1', bits: 160 },
  { id: 'SHA-384', bits: 384 },
];

const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: false });

export function utf8ByteLength(text: string): number {
  return encoder.encode(text).length;
}

export function encodeBase64(
  text: string,
  options: { urlSafe?: boolean; noPadding?: boolean } = {}
): string {
  const bytes = encoder.encode(text);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  let encoded = btoa(binary);
  if (options.urlSafe) {
    encoded = encoded.replace(/\+/g, '-').replace(/\//g, '_');
  }
  if (options.noPadding) {
    encoded = encoded.replace(/=+$/, '');
  }
  return encoded;
}

export function base64ToBytes(input: string): Uint8Array {
  const cleaned = input.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (cleaned.length % 4)) % 4;
  const padded = cleaned + '='.repeat(padLen);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function decodeBase64(input: string): string {
  const bytes = base64ToBytes(input);
  return decoder.decode(bytes);
}

export function bytesToHex(bytes: Uint8Array, uppercase = false): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return uppercase ? out.toUpperCase() : out;
}

export function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function computeDigest(
  algorithm: HashAlgorithm,
  input: string,
  hmacSecret?: string,
  uppercase = false
): Promise<string> {
  const data = encoder.encode(input);
  if (hmacSecret && hmacSecret.length > 0) {
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(hmacSecret),
      { name: 'HMAC', hash: { name: algorithm } },
      false,
      ['sign']
    );
    const sig = await crypto.subtle.sign('HMAC', key, data);
    return bytesToHex(new Uint8Array(sig), uppercase);
  }
  const digest = await crypto.subtle.digest(algorithm, data);
  return bytesToHex(new Uint8Array(digest), uppercase);
}

export async function createHs256Jwt(
  header: Record<string, unknown>,
  payload: Record<string, unknown>,
  secret: string
): Promise<string> {
  const headerB64 = encodeBase64(JSON.stringify(header), { urlSafe: true, noPadding: true });
  const payloadB64 = encodeBase64(JSON.stringify(payload), { urlSafe: true, noPadding: true });
  const signingInput = `${headerB64}.${payloadB64}`;
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, encoder.encode(signingInput));
  const sigB64 = bytesToBase64Url(new Uint8Array(sigBuf));
  return `${signingInput}.${sigB64}`;
}

export interface JwtVerificationResult {
  status: 'idle' | 'valid' | 'invalid' | 'unsupported';
  message: string;
}

function pemToArrayBuffer(pem: string): ArrayBuffer {
  const body = pem
    .replace(/-----BEGIN [A-Z0-9 ]+-----/g, '')
    .replace(/-----END [A-Z0-9 ]+-----/g, '')
    .replace(/\s+/g, '');
  const bytes = base64ToBytes(body);
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

export async function verifyJwtSignature(
  token: string,
  secretOrKey: string,
  alg: string | undefined,
  secretIsBase64 = false
): Promise<JwtVerificationResult> {
  const trimmedKey = secretOrKey.trim();
  if (!trimmedKey) {
    return { status: 'idle', message: 'Enter secret to verify' };
  }

  const parts = token.trim().split('.');
  if (parts.length !== 3) {
    return { status: 'invalid', message: 'Token must have 3 dot-separated segments' };
  }

  const signingInput = encoder.encode(`${parts[0]}.${parts[1]}`);
  let sigBytes: Uint8Array;
  try {
    sigBytes = base64ToBytes(parts[2]);
  } catch {
    return { status: 'invalid', message: 'Malformed Base64URL signature segment' };
  }

  const hmacMap: Record<string, HashAlgorithm> = {
    HS256: 'SHA-256',
    HS384: 'SHA-384',
    HS512: 'SHA-512',
  };

  if (alg && hmacMap[alg]) {
    try {
      const rawKey = secretIsBase64 ? base64ToBytes(trimmedKey) : encoder.encode(secretOrKey);
      const key = await crypto.subtle.importKey(
        'raw',
        rawKey.buffer.slice(rawKey.byteOffset, rawKey.byteOffset + rawKey.byteLength) as ArrayBuffer,
        { name: 'HMAC', hash: hmacMap[alg] },
        false,
        ['verify']
      );
      const ok = await crypto.subtle.verify(
        'HMAC',
        key,
        sigBytes.buffer.slice(sigBytes.byteOffset, sigBytes.byteOffset + sigBytes.byteLength) as ArrayBuffer,
        signingInput
      );
      return ok
        ? { status: 'valid', message: `Signature verified (${alg})` }
        : { status: 'invalid', message: `Invalid signature for ${alg}` };
    } catch {
      return { status: 'invalid', message: 'Failed to verify HMAC secret' };
    }
  }

  const rsaMap: Record<string, HashAlgorithm> = {
    RS256: 'SHA-256',
    RS384: 'SHA-384',
    RS512: 'SHA-512',
  };

  if (alg && rsaMap[alg]) {
    if (!trimmedKey.includes('BEGIN PUBLIC KEY')) {
      return { status: 'unsupported', message: `Paste a SPKI PEM public key to verify ${alg}` };
    }
    try {
      const key = await crypto.subtle.importKey(
        'spki',
        pemToArrayBuffer(trimmedKey),
        { name: 'RSASSA-PKCS1-v1_5', hash: rsaMap[alg] },
        false,
        ['verify']
      );
      const ok = await crypto.subtle.verify(
        'RSASSA-PKCS1-v1_5',
        key,
        sigBytes.buffer.slice(sigBytes.byteOffset, sigBytes.byteOffset + sigBytes.byteLength) as ArrayBuffer,
        signingInput
      );
      return ok
        ? { status: 'valid', message: `Signature verified (${alg})` }
        : { status: 'invalid', message: `Invalid signature for ${alg}` };
    } catch {
      return { status: 'invalid', message: 'Invalid PEM public key format' };
    }
  }

  const ecdsaMap: Record<string, { hash: HashAlgorithm; curve: string }> = {
    ES256: { hash: 'SHA-256', curve: 'P-256' },
    ES384: { hash: 'SHA-384', curve: 'P-384' },
    ES512: { hash: 'SHA-512', curve: 'P-521' },
  };

  if (alg && ecdsaMap[alg]) {
    if (!trimmedKey.includes('BEGIN PUBLIC KEY')) {
      return { status: 'unsupported', message: `Paste a SPKI PEM public key to verify ${alg}` };
    }
    try {
      const cfg = ecdsaMap[alg];
      const key = await crypto.subtle.importKey(
        'spki',
        pemToArrayBuffer(trimmedKey),
        { name: 'ECDSA', namedCurve: cfg.curve },
        false,
        ['verify']
      );
      const ok = await crypto.subtle.verify(
        { name: 'ECDSA', hash: cfg.hash },
        key,
        sigBytes.buffer.slice(sigBytes.byteOffset, sigBytes.byteOffset + sigBytes.byteLength) as ArrayBuffer,
        signingInput
      );
      return ok
        ? { status: 'valid', message: `Signature verified (${alg})` }
        : { status: 'invalid', message: `Invalid signature for ${alg}` };
    } catch {
      return { status: 'invalid', message: 'Invalid ECDSA PEM public key' };
    }
  }

  return {
    status: 'unsupported',
    message: alg ? `Verification for ${alg} is not supported locally` : 'Unknown algorithm in header',
  };
}
