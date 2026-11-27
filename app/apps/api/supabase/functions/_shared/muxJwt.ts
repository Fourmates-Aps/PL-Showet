/**
 * Signing Mux playback tokens, shared by `mux-token` (in-app streaming) and
 * `episode-audio` (the member feed's per-download redirect).
 *
 * A signed Mux playback id refuses every request without a token, so this is the
 * only thing standing between a premium episode and the public. Verified against
 * the live account: `aud: "v"` works for BOTH the HLS playlist and the static
 * `audio.m4a` rendition; `s`, `g` and `t` are rejected for audio.m4a.
 */

const b64url = (bytes: Uint8Array): string => {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

const pemToDer = (pem: string): Uint8Array => {
  const body = pem
    .replace(/-----BEGIN [^-]+-----/, "")
    .replace(/-----END [^-]+-----/, "")
    .replace(/\s+/g, "");
  const bin = atob(body);
  const der = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) der[i] = bin.charCodeAt(i);
  return der;
};

/** DER length octets: short form under 128, else long form. */
const derLength = (n: number): number[] => {
  if (n < 0x80) return [n];
  const bytes: number[] = [];
  let v = n;
  while (v > 0) {
    bytes.unshift(v & 0xff);
    v >>= 8;
  }
  return [0x80 | bytes.length, ...bytes];
};

/**
 * Wraps a PKCS#1 RSAPrivateKey in a PKCS#8 PrivateKeyInfo envelope.
 *
 * WebCrypto only imports PKCS#8, and Mux issues signing keys as PKCS#1
 * (`-----BEGIN RSA PRIVATE KEY-----`). Node accepts either, which is why this
 * went unnoticed: the same key that works in a script is rejected in the edge
 * runtime with "expected SEQUENCE, got INTEGER".
 *
 * PrivateKeyInfo ::= SEQUENCE { version INTEGER 0,
 *                               algorithm SEQUENCE { OID rsaEncryption, NULL },
 *                               privateKey OCTET STRING }
 */
const wrapPkcs1AsPkcs8 = (pkcs1: Uint8Array): Uint8Array => {
  const version = [0x02, 0x01, 0x00];
  // rsaEncryption (1.2.840.113549.1.1.1) + NULL params
  const algorithm = [0x30, 0x0d, 0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x01, 0x05, 0x00];
  const octetString = [0x04, ...derLength(pkcs1.length), ...pkcs1];
  const body = [...version, ...algorithm, ...octetString];
  return new Uint8Array([0x30, ...derLength(body.length), ...body]);
};

/**
 * Imports the Mux signing key.
 *
 * Accepts the key either base64-encoded (how Mux's API returns it) or as a raw
 * PEM, and in either PKCS#1 or PKCS#8 form — the combination that reaches an
 * environment variable varies by how it was copied, and getting it wrong fails
 * only at signing time, which is far from where the mistake was made.
 */
export const importSigningKey = async (rawKey: string): Promise<CryptoKey> => {
  const pem = rawKey.includes("-----BEGIN") ? rawKey.replace(/\\n/g, "\n") : atob(rawKey);
  const der = pemToDer(pem);
  const pkcs8 = pem.includes("BEGIN RSA PRIVATE KEY") ? wrapPkcs1AsPkcs8(der) : der;

  return await crypto.subtle.importKey(
    "pkcs8",
    pkcs8.buffer.slice(pkcs8.byteOffset, pkcs8.byteOffset + pkcs8.byteLength) as ArrayBuffer,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );
};

export const signMuxJwt = async (playbackId: string, keyId: string, key: CryptoKey, ttlSeconds: number) => {
  const enc = new TextEncoder();
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const header = b64url(enc.encode(JSON.stringify({ alg: "RS256", typ: "JWT", kid: keyId })));
  const payload = b64url(enc.encode(JSON.stringify({ sub: playbackId, aud: "v", exp })));
  const data = `${header}.${payload}`;
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, enc.encode(data));
  return { token: `${data}.${b64url(new Uint8Array(sig))}`, exp };
};

/** Reads the signing key from the environment and imports it, or explains what is missing. */
export const loadSigningKey = async (): Promise<{ keyId: string; key: CryptoKey }> => {
  const keyId = Deno.env.get("MUX_SIGNING_KEY_ID");
  const signingKey = Deno.env.get("MUX_SIGNING_KEY");
  if (!keyId || !signingKey) throw new Error("Missing Mux signing key");
  return { keyId, key: await importSigningKey(signingKey) };
};

/**
 * In-app streaming: the token sits in the HLS url for a whole episode, and a
 * Chromecast session is signed once at its start with no way to re-sign, so it
 * must outlive the longest episode (~2h40m) plus pauses.
 */
export const STREAM_TTL_SECONDS = 6 * 60 * 60;

/**
 * Podcast-app downloads: the member feed's redirect signs a fresh url on every
 * request, and a download finishes in minutes, so this is deliberately short —
 * it is the window in which a copied url keeps working.
 */
export const DOWNLOAD_TTL_SECONDS = 60 * 60;
