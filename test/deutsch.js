// Texts for players: German only, nothing about computers, short sentences, only characters the font has. Usage: node test/deutsch.js [alle: prints every text]
// The texts are collected from the source of all modules, so nothing is forgotten: string literals without code, tags and class names.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const at = f => new URL(`../${f}`, import.meta.url), read = f => readFileSync(at(f), 'utf8');
const SKIP = ['god.js', 'sounds.js'];   // test mode, file names
const LONGEST = 11;   // words per sentence

// All literals of a source text, with a gap mark for each ${...}. Literals inside of a gap are collected too.
function literals(t) {
  const out = [];
  const code = (i, end) => {
    for (let last = ''; i < t.length; i++) {
      const c = t[i];
      if (c === end) return i;
      if (c === '{') i = code(i + 1, '}');
      else if (t.startsWith('//', i)) i = t.indexOf('\n', i);
      else if (t.startsWith('/*', i)) i = t.indexOf('*/', i) + 1;
      else if (c === '/' && '(,=:[!&|?{};'.includes(last)) { for (i++; t[i] !== '/' || t[i - 1] === '\\'; i++) if (t[i] === '[') i = t.indexOf(']', i); }
      else if (c === "'" || c === '"' || c === '`') i = literal(i + 1, c);
      if (t[i]?.trim()) last = t[i];
    }
    return i;
  };
  const literal = (i, end) => {
    let s = '';
    for (; t[i] !== end; i++) {
      if (t[i] === '\\') s += t[++i] === 'n' ? ' ' : t[i];
      else if (end === '`' && t.startsWith('${', i)) { i = code(i + 2, '}'); s += '¤'; }
      else s += t[i];
    }
    out.push(s);
    return i;
  };
  code(0);
  return out;
}
const visible = s => [...s.matchAll(/(?:aria-label|title|alt|content)="([^"]*)"/g)].map(m => m[1]).concat(s.replace(/<[^>]*(>|$)/g, ' | ').split('|')).map(q => q.replace(/&\w+;/g, ' ').trim());
const isText = s => !s.startsWith('solved') && /[A-Za-zÄÖÜäöüß]{2}/.test(s) && !/[{};=_#]|\.(js|png|css|mp3|json|woff2)|^[a-z-]+$|^[a-z]+-|px|--|^\.?[a-z]+ [.:#a-z-]+$|^[.\[:]|rgba|sans-serif/.test(s) && (/^[A-ZÄÖÜ¤\d„]/.test(s) || / /.test(s));
const texts = readdirSync(at('js')).filter(f => !SKIP.includes(f)).flatMap(f => literals(read(`js/${f}`)).flatMap(visible).filter(isText).map(text => ({ f, text })));
texts.push(...visible(read('index.html').replace(/<(script|style)[\s\S]*?<\/\1>/g, '')).filter(isText).map(text => ({ f: 'index.html', text })), ...Object.values(JSON.parse(read('manifest.json'))).filter(v => typeof v === 'string' && / /.test(v)).map(text => ({ f: 'manifest.json', text })));
if (process.argv[2] === 'alle') for (const { f, text } of texts) console.log(`${f}: ${text}`);

const ENGLISH = 'the and you your of to with is are this that not no yes click tap move moves card cards board heat score tile tiles hint map menu back next again play done cancel close win lost lose try tries points sound music settings effects welcome ready error loading save saved copy paste new old from for each every more less level up take choose';
const COMPUTER = 'computer pc disk diskette floppy fieber fever chip chips ram modem prozessor cpu grafikkarte server virus viren laser drucker monitor maus tastatur netzwerk isdn kabel festplatte speicher datei daten bytes byte bit mhz ghz turbo hacker software hardware programm programme browser atto workshop roboter robot ki ai app cd dvd usb pixel lüfter batterie strom internet spam werbung update download absturz reparatur';
const FINE = new Set(['level', 'tipp', 'neu', 'no', 'maus']);   // German words too, or an animal
const bad = new Set([...ENGLISH.split(' '), ...COMPUTER.split(' ')].filter(w => !FINE.has(w))), found = [], long = [], strange = [];
for (const { f, text } of texts) {
  const words = text.toLowerCase().match(/[a-zäöüß]+/g) || [];
  const hit = words.filter(w => bad.has(w) || /°/.test(text));
  if (hit.length) found.push(`${f}: ${text} (${[...new Set(hit)]})`);
  for (const s of text.split(/[.!?:]\s/)) if (s.split(/\s+/).filter(w => /[A-Za-zäöüß¤\d]/.test(w)).length > LONGEST) long.push(`${f}: ${s}`);
  if (/[^\x20-\x7eäöüÄÖÜß„“–×−…·’¤½]/.test(text)) strange.push(`${f}: ${text}`);
}
assert(texts.length > 500, `only ${texts.length} texts found`);
assert.deepEqual(found, [], 'English or computer words');
assert.deepEqual(strange, [], 'characters the font does not have');
assert.deepEqual(long, [], `sentences with more than ${LONGEST} words`);
console.log(`German: ${texts.length} texts, no English, no computers, at most ${LONGEST} words per sentence`);
