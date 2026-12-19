import { deflate, Inflate, type ZStream } from 'pako';

// Both the URL and its expanded UTF-8 JSON have independent limits.
export const MAX_SETTINGS_BYTES = 16 * 1024;
const malformed = () => new Error('This settings link is incomplete or malformed.');

function base64url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function encodeCompressedJson(value: unknown): string {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  if (bytes.length > MAX_SETTINGS_BYTES) throw new Error('This settings link is too large.');
  // RFC 1950 zlib wrapper around DEFLATE, including its integrity checksum.
  return base64url(deflate(bytes, { level: 9 }));
}

export function decodeCompressedJson(text: string): unknown {
  if (!text || text.length > MAX_SETTINGS_BYTES || !/^[A-Za-z0-9_-]+$/.test(text) || text.length % 4 === 1) throw malformed();
  let bytes: Uint8Array;
  try {
    bytes = Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - text.length % 4) % 4)), c => c.charCodeAt(0));
  } catch { throw malformed(); }
  // Reject aliases with nonzero unused bits rather than accepting ambiguous links.
  if (base64url(bytes) !== text) throw malformed();
  const output = new Uint8Array(MAX_SETTINGS_BYTES);
  let size = 0;
  let stream: ZStream | undefined;
  // Require zlib specifically; do not auto-detect gzip or accept concatenated streams.
  const decoder = new Inflate({ windowBits: 15, chunkSize: 1024 });
  decoder.onStart = state => { stream = state; };
  decoder.onData = chunk => {
    if (size + chunk.length > MAX_SETTINGS_BYTES) throw new Error('This settings link expands to too much data.');
    output.set(chunk, size); size += chunk.length;
  };
  if (!decoder.push(bytes, true) || !decoder.ended || decoder.err || !stream || stream.avail_in !== 0) throw malformed();
  try { return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(output.subarray(0, size))); }
  catch { throw malformed(); }
}
