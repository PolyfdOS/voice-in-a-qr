import { Frontend } from './frontend.js';
import { loadVoice, speak, toWav, RATE } from './voice.js';

const $ = (id) => document.getElementById(id);
const status = (text) => { $('status').textContent = text; };
let voice = null, audioUrl = null;

const frontend = fetch('data/dict.txt').then((r) => {
  if (!r.ok) throw new Error('The pronunciation dictionary did not load. Reload the page.');
  return r.text();
}).then((text) => new Frontend(text));
frontend.catch((e) => status(e.message));

function use(text, source) {
  voice = loadVoice(text);
  status(`Voice loaded ${source}: ${voice.weights.n_weights.toLocaleString('en')} numbers, ${voice.bytes.toLocaleString('en')} bytes.`);
}

async function readQr(image) {
  const bitmap = await createImageBitmap(image);
  const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const found = window.jsQR(data, canvas.width, canvas.height);
  if (!found) throw new Error('No QR code found in that image. Try a sharper, straight-on picture.');
  try { use(found.data, 'from the QR code'); } catch { throw new Error('That QR code does not contain a voice.'); }
}

function draw(samples) {
  const c = $('wave'), ctx = c.getContext('2d'), mid = c.height / 2;
  const peak = samples.reduce((m, x) => Math.max(m, Math.abs(x)), 0.01);
  const step = samples.length / c.width;
  ctx.clearRect(0, 0, c.width, c.height);
  for (let x = 0; x < c.width; x += 4) {
    let top = 0;
    for (let i = Math.floor(x * step); i < (x + 4) * step; i++) top = Math.max(top, Math.abs(samples[i] || 0));
    const h = Math.max(1, (top / peak) * mid);
    ctx.fillRect(x, mid - h, 2, h * 2);
  }
  c.hidden = false;
}

const busy = (button, work) => async () => {
  button.disabled = true;
  try { await work(); } catch (e) { status(e.message); } finally { button.disabled = false; }
};

const readPageQr = () => readQr($('qr'));

$('read').onclick = busy($('read'), readPageQr);
$('file').onchange = async (e) => {
  const [file] = e.target.files;
  e.target.value = '';
  if (file) await readQr(file).catch((err) => status(err.message));
};
$('speak').onclick = busy($('speak'), async () => {
  if (!voice) await readPageQr();
  const { sentences, unknown } = (await frontend).convert($('text').value);
  if (!sentences.length) { $('note').textContent = 'Type some English words first.'; return; }
  const t0 = performance.now();
  const samples = speak(voice, sentences);
  const ms = Math.round(performance.now() - t0);
  draw(samples);
  if (audioUrl) URL.revokeObjectURL(audioUrl);
  audioUrl = URL.createObjectURL(toWav(samples));
  $('audio').src = $('save').href = audioUrl;
  $('audio').hidden = $('save').hidden = false;
  $('note').textContent = `${(samples.length / RATE).toFixed(1)} seconds of speech, made on your device in ${ms} ms.` +
    (unknown.length ? ` Spelled out, not in the dictionary: ${unknown.join(', ')}.` : '');
  await $('audio').play().catch(() => { $('note').textContent += ' Press play to listen.'; });
});

function fromAddress() {
  if (location.hash.length < 100) return;
  try { use(location.hash, 'from the QR link'); } catch { status('This QR link is damaged. Scan it again.'); }
}
window.addEventListener('hashchange', fromAddress);
fromAddress();
