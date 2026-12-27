// QR text -> voice -> audio samples.
import { base43Decode, unpackSnq1ToSnt1 } from './vendor/sanotts/snq1.js';
import { parse_blob, synthesize_ids } from './vendor/sanotts/tiny_voice.js';
import { SR } from './vendor/sanotts/nano_dsp.js';

export const RATE = SR;
const GAP = Math.round(RATE * 0.18); // pause between sentences

/** Accepts the full QR address or only the part after '#'. */
export function loadVoice(text) {
  const packed = base43Decode(text.slice(text.indexOf('#') + 1));
  const { snt1 } = unpackSnq1ToSnt1(packed);
  return { bytes: packed.length, packed, weights: parse_blob(snt1) };
}

export function speak(voice, sentences) {
  const parts = sentences.map((ids) => synthesize_ids(voice.weights, ids));
  const out = new Float32Array(parts.reduce((n, p) => n + p.length + GAP, 0));
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length + GAP; }
  return out;
}

export function toWav(samples) {
  const dv = new DataView(new ArrayBuffer(44 + samples.length * 2));
  const str = (at, s) => [...s].forEach((c, i) => dv.setUint8(at + i, c.charCodeAt(0)));
  str(0, 'RIFF'); dv.setUint32(4, 36 + samples.length * 2, true); str(8, 'WAVEfmt ');
  dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
  dv.setUint32(24, RATE, true); dv.setUint32(28, RATE * 2, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true);
  str(36, 'data'); dv.setUint32(40, samples.length * 2, true);
  samples.forEach((x, i) => dv.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x)) * 32767, true));
  return new Blob([dv.buffer], { type: 'audio/wav' });
}
