// Неверные варианты ответа, которые не выдают верный (3.8.0). Модуль без экрана.
// До 3.8.0 каждый неверный вариант получался из верного одной правкой, поэтому верный всегда стоял «в середине», и его можно было
// найти, не читая по-арабски (аудит 2026-12-30: 99 % у «Как читается слово?», 98 % у вопроса об остановке).
// Теперь варианты стоят квадратом: два признака по два значения. {ба, би, та, ти}: у каждого ответа ровно по два соседа.
// Сверяет tools/audit/guess-check.mjs.
import { M, clusters } from "./arabic.js";

const VOW = "аиуоы";
const any = (a) => a[Math.floor(Math.random() * a.length)];
const mix = (a) => a.map((x) => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);

// Какие гласные бывают на месте гласной v после начала слова s: после тяжёлых, «о ы у», после «р»: «о и у», иначе «а и у».
// «с», «д», «з» бывают и лёгкими, и тяжёлыми (ص ض ظ пишутся так же): тяжёлую выдаёт сама гласная, «о» или «ы».
const vowelsAfter = (s, v = "") => (/р[аиуоы]*$/.test(s) ? ["о", "и", "у"] : "оы".includes(v || "-") || /(тӀ|гӀ|къ|х)[аиуоы]*$/.test(s) ? ["о", "ы", "у"] : ["а", "и", "у"]);

/** Русская запись по звукам: гласная { v, long } или другой знак { c }. */
function sounds(t) {
  const out = [], ch = [...t];
  for (let i = 0; i < ch.length; i++) {
    if (!VOW.includes(ch[i])) { out.push({ c: ch[i] }); continue; }
    const long = ch[i + 1] === ch[i];
    out.push({ v: ch[i], long });
    if (long) i++;
  }
  return out;
}
const write = (u) => u.map((x) => (x.off ? "" : x.v ? (x.long ? x.v + x.v : x.v) : x.c)).join("");

/** Признаки, в которых можно ошибиться при чтении: гласная, её длина, удвоение, «н» на конце. main: то, чему учат долгие, шадда и танвин. */
function traits(t) {
  const u = sounds(t), out = [];
  u.forEach((x, i) => {
    if (x.v) {
      const v2 = any(vowelsAfter(write(u.slice(0, i)), x.v).filter((v) => v !== x.v));
      out.push({ main: false, go: (w) => { w[i].v = v2; } }, { main: x.long, go: (w) => { w[i].long = !x.long; } });
    } else if (x.c === u[i + 1]?.c && /[бвгджзйклмнрстфхшӀ]/.test(x.c)) out.push({ main: true, go: (w) => { w[i].off = true; } });
  });
  const n = u.length - 1;
  if (u[n]?.c === "н" && u[n - 1]?.v) out.push({ main: true, go: (w) => { w[n].off = true; } });
  return { u, out };
}
/** Три неверных чтения слова: ошибка в одном месте, ошибка в другом и обе сразу. Мало мест для ошибки: null. */
export function wrongReadings(t) {
  for (let k = 0; k < 20; k++) {
    const { u, out } = traits(t);
    if (out.length < 2) return null;
    const main = out.filter((x) => x.main);
    const a = main.length && Math.random() < 0.6 ? any(main) : any(out);
    const b = any(out.filter((x) => x !== a));
    const make = (...list) => { const w = u.map((x) => ({ ...x })); for (const x of list) x.go(w); return write(w); };
    const wrong = [make(a), make(b), make(a, b)];
    if (new Set([t, ...wrong]).size === 4) return wrong;
  }
  return null;
}

/** Слоги квадратом: та же буква и похожая, та же огласовка и другая. same(id, v): как слог выглядит в ответе (одинаковых быть не должно). */
export function syllableSquare(id, v, letters, vowels, same) {
  for (const v2 of mix(vowels.filter((x) => x !== v))) for (const id2 of letters) {
    const four = [[id, v], [id, v2], [id2, v], [id2, v2]];
    if (new Set(four.map(([i, x]) => same(i, x))).size === 4) return four;
  }
  return null;
}

// Знаки, рядом с которыми гласную менять нельзя: получится письмо, какого не бывает (كِانَ, إُذۡ), и вариант отсеивается глазами.
const BARE_LONG = new Set(["ا", "و", "ي", "ى"]);
const SWAPS = [[M.FATHA, M.KASRA], [M.FATHA, M.DAMMA], [M.KASRA, M.FATHA], [M.KASRA, M.DAMMA], [M.DAMMA, M.FATHA], [M.DAMMA, M.KASRA]];
/**
 * Слово с одной другой гласной или null. Последнюю огласовку не меняем: в записи слова из конца аята чтец её не произносит (вакф),
 * и на слух варианты не различить.
 */
export function wrongVowel(d) {
  const cs = clusters(d), n = cs.findLastIndex((c) => c.b !== "ا" || c.m), ways = [];
  for (let i = 0; i < n; i++) {
    const c = cs[i], next = cs[i + 1];
    if ("إؤئ".includes(c.b || "-") || c.m.includes(M.DAGGER) || c.m.includes(M.HAMZA_A) || c.m.includes(M.HAMZA_B)) continue;
    if (next && ((BARE_LONG.has(next.b) && !/[\u064B-\u0652\u06E1]/.test(next.m)) || next.b === M.TATWEEL || "ۥۦؤئأإ".includes(next.b || "-"))) continue;
    for (const [a, b] of SWAPS) if (c.m.includes(a) && !(c.b === "أ" && b === M.KASRA)) ways.push([i, a, b]);
  }
  if (!ways.length) return null;
  const [i, a, b] = any(ways);
  return cs.map((c, j) => c.b + (j === i ? c.m.replace(a, b) : c.m)).join("");
}

/**
 * Неверные чтения слова на остановке. Верное короче слитного, поэтому среди неверных бывают и короче, и длиннее его. tr: слитное чтение, stop: верное на остановке, kind: waqfKind.
 */
export function wrongStops({ tr, stop, kind }, n = 3) {
  const cut = stop.replace(/(ккъ|ттӀ|ггӀ|ххь|ххӀ|ддж|дж|хь|хӀ|тӀ|гӀ|къ|([^аиуоы])\2|[^аиуоы])$/, ""); // «съели» последнюю букву
  const noN = tr.replace(/([аиуоы])н$/, "$1"), v = noN.match(/[аиуоы]$/)?.[0], swap = v ? vowelsAfter(noN.slice(0, -1), v).filter((x) => x !== v) : [];
  const short1 = stop.replace(/([аиуоы])\1$/, "$1"), bare = stop.replace(/[аиуоы]+$/, "");
  const list = {
    tan: [tr, noN, ...swap.map((x) => noN.slice(0, -1) + x), cut, cut.replace(/[аиуоы]+$/, "")],
    vowel: [tr, ...swap.map((x) => tr.slice(0, -1) + x), tr + "н", cut, cut.replace(/[аиуоы]+$/, "")],
    ta: [tr, noN, stop.replace(/хӀ$/, "т"), cut, cut + (cut.match(/[аиуоы]$/)?.[0] || "")],
    an: [tr, noN, bare, bare + "у", bare + "ун"],
    long: [short1, bare, short1 + "н", stop + "н", ...swap.map((x) => bare + x + x)],
    sila: [tr, tr.replace(/.$/, ""), stop.replace(/хӀ$/, ""), stop + "а", stop.replace(/хӀ$/, "т")],
    madd: [tr, tr.replace(/.$/, ""), stop.replace(/.$/, ""), stop.replace(/[аиуоы]+$/, ""), stop + "н"],
  }[kind] || [tr, stop + "а", stop + "у", cut];
  return balanced(stop, [...new Set(list)].filter((x) => x && x !== stop && /[аиуоы]/.test(x)), n, tr);
}

const apart = (a, b) => { // сколько правок между двумя записями
  const x = [...a], y = [...b];
  let row = [0, ...y.map((_, i) => i + 1)];
  for (let i = 1; i <= x.length; i++) { const r = [i]; for (let j = 1; j <= y.length; j++) r[j] = Math.min(row[j] + 1, r[j - 1] + 1, row[j - 1] + (x[i - 1] !== y[j - 1])); row = r; }
  return row[y.length];
};
/**
 * n неверных из list так, чтобы верный бывал самым коротким, самым длинным и самым похожим на остальные не чаще других ответов.
 * main: главная ошибка (слитное чтение), по возможности она среди ответов.
 */
function balanced(right, list, n, main) {
  const sets = [], grow = (from, got) => { if (got.length === n) { sets.push(got); return; } for (let i = from; i < list.length; i++) grow(i + 1, [...got, list[i]]); };
  grow(0, []);
  if (!sets.length) return list.slice(0, n);
  const r = Math.random(), want = { center: Math.random() < 1 / (n + 1), size: r < 1 / (n + 1) ? "min" : r < 2 / (n + 1) ? "max" : "" };
  const fit = (set) => {
    const all = [right, ...set], sum = all.map((x) => all.reduce((s, y) => s + apart(x, y), 0)), len = all.map((x) => x.length);
    const size = len[0] === Math.min(...len) ? "min" : len[0] === Math.max(...len) ? "max" : "";
    return (sum[0] === Math.min(...sum) === want.center ? 2 : 0) + (size === want.size ? 2 : 0) + (set.includes(main) ? 1 : 0);
  };
  const score = sets.map(fit), best = Math.max(...score);
  return any(sets.filter((_, i) => score[i] === best));
}
