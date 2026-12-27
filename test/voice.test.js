import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { Frontend, normalize } from '../src/frontend.js';
import { loadVoice, speak, toWav, RATE } from '../src/voice.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const voice = loadVoice('https://example.test/#' + read('voice/payload.txt'));
const frontend = new Frontend(read('data/dict.txt'));

test('the payload is the published 2,795-byte voice', () => {
  assert.equal(voice.bytes, 2795);
  assert.equal(voice.weights.n_weights, 8979);
  assert.equal(createHash('sha256').update(voice.packed).digest('hex'),
    '9159ef7b08205096f17a935fba96da8ab4bfd9dc6f9aa1a8055e1b637da70bbe');
});

test('numbers, money and years are read as words', () => {
  const say = (s) => normalize(s).replace(/\s+/g, ' ').trim();
  assert.equal(say('3 doors'), 'three doors');
  assert.equal(say('$250.'), 'two hundred fifty dollars.');
  assert.equal(say('$1.05'), 'one dollar and five cents');
  assert.equal(say('$1,250, today'), 'one thousand two hundred fifty dollars, today');
  assert.equal(say('in 2026.'), 'in twenty twenty six.');
  assert.equal(say('in 1905'), 'in nineteen oh five');
  assert.equal(say('8,979 numbers'), 'eight thousand nine hundred seventy nine numbers');
  assert.equal(say('3.5%'), 'three point five percent');
});

test('phoneme ids match the reference sequence for "hello"', () => {
  // Reference ids from the sanoTTS demo sentence, whose first word is "Hello!".
  assert.deepEqual(frontend.convert('Hello!').sentences, [[1, 20, 59, 24, 120, 165, 4, 2]]);
});

test('sentences split, unknown words are reported, empty text is safe', () => {
  const r = frontend.convert('Hello there. My name is polyfdor!');
  assert.equal(r.sentences.length, 2);
  assert.deepEqual(r.unknown, ['polyfdor']);
  assert.deepEqual(frontend.convert(' ... 😀 ').sentences, []);
  assert.deepEqual(frontend.convert('My QR code').unknown, []);
});

test('every id the frontend can produce exists in this voice', () => {
  const { emb, vocab } = voice.weights;
  assert.ok(emb && vocab, 'embedding table available');
  const all = frontend.convert([...frontend.dict.keys()].join(' ') + ', ; : . a! b?');
  const used = new Set(all.sentences.flat());
  const table = emb, width = table.length / vocab;
  const missing = [...used].filter((id) => table.subarray(id * width, (id + 1) * width).every((x) => x === 0));
  assert.deepEqual(missing, []);
});

test('speech is audible, finite and not clipped flat', () => {
  const pcm = speak(voice, frontend.convert('The inspector found 3 broken doors.').sentences);
  const seconds = pcm.length / RATE;
  const rms = Math.sqrt(pcm.reduce((s, x) => s + x * x, 0) / pcm.length);
  assert.ok(seconds > 1.2 && seconds < 5, `${seconds} s`);
  assert.ok(pcm.every(Number.isFinite));
  assert.ok(rms > 0.01 && rms < 0.4, `rms ${rms}`);
  assert.equal(toWav(pcm).size, 44 + pcm.length * 2);
});

test('damaged links are refused', () => {
  assert.throws(() => loadVoice('https://example.test/#HELLO'));
});
