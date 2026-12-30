// Загрузка данных: банк слов Корана (data/bank.json), список сур, тексты сур (data/q/NNN.json).
import { clusters, waqfTr, tanwinForm, M } from "./arabic.js";
import { byChar, byId, SOUND_PAIRS } from "./letters.js";
import { rulesIn } from "./rules.js";
import { ROOT } from "./env.js";
import { preferred, seen } from "./prefer.js";

const pad = (n) => String(n).padStart(3, "0");
const cache = new Map();
async function json(url) {
  if (cache.has(url)) return cache.get(url);
  const p = fetch(new URL(url, ROOT)).then((r) => { if (!r.ok) throw new Error(r.status + " " + url); return r.json(); });
  cache.set(url, p);
  p.catch(() => cache.delete(url));
  return p;
}

/** Первый заход: суры, которые открыли раньше, чем заработал service worker, просим ещё раз: он сохранит их для чтения без интернета. */
export const keepLoaded = () => { for (const url of cache.keys()) if (url.startsWith("data/q/")) fetch(new URL(url, ROOT)).catch(() => {}); };

// Коды признаков: см. tools/qdata/build.mjs (FEAT)
export const LEVEL_ORDER = ["fatha", "kasra", "damma", "tanween", "madd", "sukun", "shadda", "full"];
let BANK = null;
export async function loadBank() {
  if (BANK) return BANK;
  const raw = await json("data/bank.json");
  // end: запись слова из конца аята, чтец на нём остановился → stop: чтение на остановке («амадаа» при подписи «амадан»)
  BANK = raw.map(([d, a, n, L, tr, f, cur, end], i) => {
    const cs = clusters(d);
    const first = cs[0]?.b || "";
    return { i, d, a, n, L, li: LEVEL_ORDER.indexOf(L), tr, f, cur: !!cur, stop: end && waqfTr({ d, tr }) !== tr ? waqfTr({ d, tr }) : null, len: cs.length, first, firstL: byChar[first]?.id || null, skel: cs.map((c) => c.b).join("") };
  });
  // 146 слов записаны дважды (в исходнике у них разный вид танвина): в упражнениях одна запись, лучше та, что не из конца аята.
  // Вторая остаётся в банке: по её ключу помнятся «Трудные слова»
  const main = new Map();
  for (const w of BANK) { const x = main.get(w.d); if (x && (!x.stop || w.stop)) w.twin = true; else { if (x) x.twin = true; main.set(w.d, w); } }
  BANK.byText = new Map(BANK.map((w) => [w.d, w]));
  BANK.byKey = new Map(BANK.map((w) => [w.a, w]));
  const [pairs, rare] = await Promise.all([json("data/pairs.json"), json("data/rare.json")]);
  const label = Object.fromEntries(SOUND_PAIRS.map(([a, b, l]) => [a + "-" + b, l]));
  PAIRS = pairs.map(([a, b, d1, a1, t1, d2, a2, t2]) => ({ a, b, label: label[a + "-" + b], w1: { d: d1, a: a1, tr: t1 }, w2: { d: d2, a: a2, tr: t2 } }));
  RARE = rare;
  return BANK;
}
let RARE = null;
/** Примеры редких правил со всего Корана (в учебных сурах их мало). */
export const rareExamples = (code) => (RARE?.[code] || []).map(([s, a, wi, ws, seg, after]) => ({ s, a, wi, w: ws[wi], words: ws, codes: rulesIn(ws[wi]), seg, after }));
/** Слово i из примера правила x (ruleIndex, rareExamples) для показа: танвин как в мусхафе. w: то же слово с другой раскраской. */
export const shownIn = (x, i, w = x.words[i]) => tanwinForm(w, x.words[i + 1] ?? x.after);
export const bank = () => BANK;

/**
 * Слова для упражнений.
 * level: самый поздний допустимый уровень; exact: только этот уровень; need: обязательные признаки (коды);
 * maxLen: длина в кластерах; startsWith: первая буква.
 */
export function words({ level = "full", exact = false, need = "", avoid = "", maxLen = 7, minLen = 2, startsWith = null, filter = null } = {}) {
  const li = LEVEL_ORDER.indexOf(level);
  return BANK.filter((w) => !w.twin &&
    (exact ? w.li === li : w.li <= li) &&
    w.len <= maxLen && w.len >= minLen &&
    [...need].every((c) => w.f.includes(c)) &&
    ![...avoid].some((c) => w.f.includes(c)) &&
    (!startsWith || w.first === startsWith || (startsWith === "ء" && "أإءؤئ".includes(w.first))) &&
    (!filter || filter(w)));
}
/** Слова «по теме» урока: сначала самого уровня, потом более ранних; частые: первыми. */
export function lessonWords(opts, n) {
  const exact = words({ ...opts, exact: true });
  const pool = exact.length >= n * 2 ? exact : words(opts);
  return pool;
}

/** Примеры слов для буквы: начинаются с неё, сначала простые и частые. */
export function letterExamples(id, n = 3) {
  const l = byId[id];
  if (id === "alif") {
    // как у других букв: слова, которые начинаются с алифа (с хамзой), по одному на أَ «а», إِ «и», أُ «у»
    const pool = preferred(words({ level: "tanween", minLen: 3, maxLen: 5, filter: (w) => /^[أإ]/.test(w.d) && !w.stop }), n).sort((a, b) => a.li - b.li || b.n - a.n);
    const out = [];
    for (const v of [M.FATHA, M.KASRA, M.DAMMA]) { const w = pool.find((x) => x.d[1] === v); if (w) out.push(w); }
    return seen(out.slice(0, n));
  }
  let pool = words({ level: "shadda", maxLen: 5, startsWith: id === "hamza" ? "ء" : l.ch });
  pool = [...preferred(pool, n)].sort((a, b) => a.li - b.li || b.n - a.n);
  // разнообразие: не больше двух слов одного уровня подряд
  const out = [];
  for (const w of pool) { if (out.length >= n) break; if (!out.some((x) => x.skel === w.skel)) out.push(w); }
  return seen(out);
}
/** Алиф после фатхи в середине слова тянет «аа»: قَالَ «къоола». */
export const alifMaddExamples = (n = 2) =>
  seen(preferred(words({ level: "madd", exact: true, maxLen: 4, filter: (w) => /َا./.test(w.d) && !w.f.includes("g") && !w.stop }), n).sort((a, b) => b.n - a.n).slice(0, n));

// Минимальные пары: слова Корана, отличающиеся одной трудной буквой (готовый список data/pairs.json)
let PAIRS = null;
export const minimalPairs = () => PAIRS || [];

// ---------- Суры ----------
let SURAHS = null;
// Страницы сверены 2026-12-30: все 604 как в издании 1421 года хиджры. В издании 1405 года по-другому начинаются 25 страниц.
export const EDITION_NOTE = "Страницы идут по мусхафу Мадины, издание 1421 года хиджры. В других изданиях некоторые аяты стоят на соседней странице. Текст Корана и номера аятов те же.";
export async function loadSurahs() {
  if (SURAHS) return SURAHS;
  const raw = await json("data/surahs.json");
  SURAHS = raw.map(([id, ar, ru, meaning, verses, place, page]) => ({ id, ar, ru, meaning, verses, place, page }));
  return SURAHS;
}
export const surahMeta = (n) => SURAHS?.[n - 1];
/** Первое слово следующего аята: от него зависит вид танвина в конце аята a (tanwinForm в arabic.js). После последнего аята: ничего. */
export const wordAfter = (data, a) => data.v[a]?.[0][0];
/** Слово i аята a для показа: танвин как в мусхафе. */
export const shownWord = (data, a, i) => { const ws = data.v[a - 1][0]; return tanwinForm(ws[i], ws[i + 1] ?? wordAfter(data, a)); };
/** Сура: { id, v: [[слова-разметка[], перевод, тайминги Хусари[], тайминги Афаси[], [страница, строки…], джуз, тайминги аш-Шатри[]], …] } */
export const loadSurah = (n) => json(`data/q/${pad(n)}.json`);
export const wordAudioUrl = (key) => `https://audio.qurancdn.com/wbw/${key}.mp3`;
export const wordKey = (s, a, w) => `${pad(s)}_${pad(a)}_${pad(w)}`;
export const RECITERS = {
  husary: { name: "Махмуд аль-Хусари", short: "Хусари", note: "обучающее чтение, медленно", url: (s, a) => `https://everyayah.com/data/Husary_Muallim_128kbps/${pad(s)}${pad(a)}.mp3`, seg: 2 },
  afasy: { name: "Мишари Рашид аль-Афаси", short: "Афаси", note: "муратталь, обычный темп", url: (s, a) => `https://verses.quran.com/Alafasy/mp3/${pad(s)}${pad(a)}.mp3`, seg: 3 },
  shatri: { name: "Абу Бакр аш-Шатри", short: "Шатри", note: "мягкий голос, спокойный темп", url: (s, a) => `https://verses.quran.com/Shatri/mp3/${pad(s)}${pad(a)}.mp3`, seg: 6 },
};
/**
 * Склеенная запись: в файле аята звучат и следующие аяты. Где остановиться, мс (тишина после последнего слова).
 * Хусари 2:145: в файле 118 с звучат 145, 146 и 147, поэтому чтец читал их дважды (аудит 2026-12-30). Длина всех 6236 записей Хусари
 * сверена с временем слов: других склеенных нет.
 */
export const AYAH_END = { "husary:2:145": 61500 };
/** Выбранный чтец: ключ из RECITERS. Незнакомый ключ в настройках: Хусари. */
export const reciterOf = (k) => (RECITERS[k] ? k : "husary");
export { pad };

// Кусок аята голосом Хусари (2.0): пример мадда звучит так, как его читают в аяте. В записи отдельного слова
// разделённый мадд не тянется: хамзы после него там нет (قَالُوٓا۟ в записи слова 0,9 с, у Хусари перед хамзой 2,4 с).
// Так же правила нун и мим на стыке слов: в записи отдельного слова нун звучит ясно. Какие правила: SPAN_CODES (js/rules.js).
// seg: время слов Хусари из data/q (поле 2: начало и конец каждого слова, мс). from, to: номера слов с 0.
// Возвращает [начало, конец] в мс или null, если время сомнительное: чтец остановился между словами
// (тогда разделённый мадд не тянется) или повторил слово после паузы (у слова слишком долгое время).
export function husarySpan(seg, from, to = from, long = false) {
  if (!seg) return null;
  for (let i = from; i <= to; i++) {
    const a = seg[i * 2], b = seg[i * 2 + 1];
    if (!(a >= 0 && b > a) || b - a > (long ? 9000 : 5000)) return null;
    if (i > from && a - seg[i * 2 - 1] > 300) return null;
  }
  if (seg[to * 2 + 1] - seg[from * 2] > (long ? 12000 : 8000)) return null;
  return [Math.max(0, seg[from * 2] - 40), seg[to * 2 + 1] + 60];
}
export const husaryUrl = (s, a) => RECITERS.husary.url(s, a);
