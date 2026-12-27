// English text -> Piper phoneme ids, one id array per sentence.
// Pronunciations come from CMUdict (data/dict.txt, built by tools/build_dict.py).

const CODES = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLM';
const PHONES = ('AA AE AH AO AW AY B CH D DH EH ER EY F G HH IH IY JH K L M N NG OW OY P R S SH T TH ' +
  'UH UW V W Y Z ZH').split(' ');

// Piper en-US ids. [unstressed, stressed] where the two differ.
const IDS = {
  AA: [51, 122], AE: [39], AH: [[59], [102]], AO: [54, 122], AW: [162], AY: [161], B: [15], CH: [32, 96],
  D: [17], DH: [41], EH: [61], ER: [[60], [62, 122]], EY: [164], F: [19], G: [66], HH: [20], IH: [74],
  IY: [[21], [21, 122]], JH: [17, 108], K: [23], L: [24], M: [25], N: [26], NG: [44], OW: [165], OY: [163],
  P: [28], R: [88], S: [31], SH: [96], T: [32], TH: [126], UH: [100], UW: [33, 122], V: [34], W: [35],
  Y: [22], Z: [38], ZH: [108],
};
const BOS = 1, EOS = 2, SPACE = 3, PRIMARY = 120, SECONDARY = 121;
const PUNCT = new Map([[',', 8], [';', 12], [':', 11], ['.', 10], ['!', 4], ['?', 13]]);

// Short grammar words are spoken without stress inside a sentence.
const WEAK = new Set(('a an the and or but of to in on at for from with by as is are was were be been am ' +
  'it its he she we you they i me him her us them my your his our their that than can could would should ' +
  'will has have had do does if').split(' '));

const ONES = ('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen ' +
  'sixteen seventeen eighteen nineteen').split(' ');
const TENS = ' ten twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
const SCALES = [[1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand'], [100, 'hundred']];

export function numberToWords(n) {
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : '');
  for (const [size, name] of SCALES) {
    if (n >= size) {
      const rest = n % size;
      return `${numberToWords(Math.floor(n / size))} ${name}${rest ? ' ' + numberToWords(rest) : ''}`;
    }
  }
}

const digits = (s) => [...s].map((d) => ONES[+d]).join(' ');

function sayNumber(raw) {
  const [whole, frac] = raw.replace(/,/g, '').split('.');
  const words = whole.length > 12 ? digits(whole) : numberToWords(+whole);
  return frac ? `${words} point ${digits(frac)}` : words;
}

function sayYear(y) {
  const hi = Math.floor(y / 100), lo = y % 100;
  if (y >= 2000 && y < 2010) return numberToWords(y);
  if (!lo) return `${numberToWords(hi)} hundred`;
  return `${numberToWords(hi)} ${lo < 10 ? 'oh ' : ''}${numberToWords(lo)}`;
}

export function normalize(text) {
  return text
    .replace(/[’‘]/g, "'")
    .replace(/\$\s?(\d+(?:,\d{3})*)(?:\.(\d\d))?(?!\d)/g, (_, d, c) => {
      const dollars = +d.replace(/,/g, ''), cents = +(c || 0);
      return `${sayNumber(d)} dollar${dollars === 1 ? '' : 's'}` +
        (cents ? ` and ${numberToWords(cents)} cent${cents === 1 ? '' : 's'}` : '');
    })
    .replace(/(\d)\s?%/g, '$1 percent')
    .replace(/&/g, ' and ')
    .replace(/(?<![\d.,])(1[1-9]\d\d|20\d\d)(?![\d%]|[.,]\d)/g, (y) => sayYear(+y))
    .replace(/\d+(?:,\d{3})*(?:\.\d+)?/g, (m) => ` ${sayNumber(m)} `);
}

export class Frontend {
  constructor(dictText) {
    this.dict = new Map();
    for (const line of dictText.split('\n')) {
      const i = line.indexOf(' ');
      if (i > 0) this.dict.set(line.slice(0, i), line.slice(i + 1));
    }
  }

  /** Dictionary code for a word, trying simple endings before giving up. */
  lookup(word) {
    const hit = this.dict.get(word);
    if (hit) return hit;
    const code = (p) => CODES[PHONES.indexOf(p)];
    if (word.endsWith("'s") || (word.endsWith('s') && !word.endsWith('ss'))) {
      const stem = this.dict.get(word.replace(/'?s$/, ''));
      if (stem) {
        const last = PHONES[CODES.indexOf(stem.at(-1))];
        if (['S', 'Z', 'SH', 'ZH', 'CH', 'JH'].includes(last)) return stem + code('IH') + code('Z');
        return stem + code(['P', 'T', 'K', 'F', 'TH'].includes(last) ? 'S' : 'Z');
      }
    }
    return null;
  }

  /** @returns {{sentences: number[][], unknown: string[]}} unknown words are spelled letter by letter */
  convert(text) {
    const sentences = [], unknown = [];
    let ids = [];
    const push = (code, weak) => {
      if (ids.length) ids.push(SPACE);
      let stress = '';
      for (const c of code) {
        if (c === '1' || c === '2') { stress = weak ? '' : c; continue; }
        const phone = PHONES[CODES.indexOf(c)];
        let out = IDS[phone];
        if (Array.isArray(out[0])) out = out[stress ? 1 : 0];
        if (stress) ids.push(stress === '1' ? PRIMARY : SECONDARY);
        ids.push(...out);
        stress = '';
      }
    };
    const end = () => { if (ids.length) sentences.push([BOS, ...ids, EOS]); ids = []; };

    for (const [tok] of normalize(text).matchAll(/[A-Za-z][A-Za-z']*|[.,!?;:]|\n+/g)) {
      if (tok[0] === '\n') { end(); continue; }
      if (PUNCT.has(tok)) {
        if (!ids.length) continue;
        ids.push(PUNCT.get(tok));
        if ('.!?'.includes(tok)) end();
        continue;
      }
      const word = tok.toLowerCase().replace(/'+$/, '');
      const acronym = /^[A-Z]{2,5}$/.test(tok) && text !== text.toUpperCase();
      const code = acronym ? null : this.lookup(word);
      if (code) { push(code, WEAK.has(word)); continue; }
      if (!acronym) unknown.push(tok);
      for (const letter of word.replace(/'/g, '')) push(this.letter(letter), false);
    }
    end();
    return { sentences, unknown };
  }

  letter(l) {
    // CMUdict lists "a" as the article, so its letter name is given here (EY).
    return l === 'a' ? '1' + CODES[PHONES.indexOf('EY')] : this.dict.get(l);
  }
}
