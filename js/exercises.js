// Генераторы упражнений. Каждое упражнение, объект вопроса, который показывает плеер урока (lesson.js):
// { kind, key, prompt(): Node, options?: [{node(), correct, label}], layout, play?(), explain?, after?(): Node, custom?(api): Node }
import { LETTERS, byId, byChar, SHAPE_FAMILIES, SOUND_PAIRS, HEAVY, forms, ZONES, POINTS } from "./letters.js";
import { syllRu, clusters, M, translit, analyze, stripStops, waqfTr, waqfKind, WAQF_WHY, naturalMadd } from "./arabic.js";
import { wrongReadings, syllableSquare, wrongVowel, wrongStops } from "./options.js";
import { learned, learnedRules } from "./path.js";
import { words, lessonWords, letterExamples, minimalPairs, loadSurah, bank, rareExamples, husarySpan, wordAfter, shownIn } from "./data.js";
import { RULES, parseMarkup, plain, rulesIn, causeMarkup, NEXT_CODES, SPAN_CODES } from "./rules.js";
import { SURAH_PATH, knownLetters } from "./course.js";
import { h, ar, arParts, tr, icon, shuffle, pick, sample, wordChip, rich } from "./ui.js";
import { preferred, seen as seenPick } from "./prefer.js";
import { playWord, playSpan, preloadWord, playLetter, playSyll, preloadLetter } from "./audio.js";
import { syllText as sylAr, syllTr as sylRu, blendsFor, blendBoard, blendTr, playBlend, V3, VOWELS, SYLL_IDS } from "./syllables.js";
import { diagram, spreadChoices } from "./diagram.js";

const L_ALL = LETTERS.map((l) => l.id);
const uniq = (a) => [...new Set(a)];

function similarLetters(id, n, pool = L_ALL) {
  const fam = SHAPE_FAMILIES.find((f) => f.includes(id)) || [];
  const snd = SOUND_PAIRS.filter((p) => p[0] === id || p[1] === id).flatMap((p) => [p[0], p[1]]);
  let c = uniq([...shuffle(fam), ...shuffle(snd), ...shuffle(pool), ...shuffle(L_ALL)]).filter((x) => x !== id);
  return c.slice(0, n);
}
const letterOpt = (id, correct) => ({ node: () => ar(byId[id].ch, { cls: "opt-letter" }), correct, label: byId[id].name });
const textOpt = (t, correct) => ({ node: () => h("span", null, t), correct, label: t });
const trOpt = (t, correct) => ({ node: () => tr(t), correct, label: t });
const arOpt = (t, correct, cls = "opt-word") => ({ node: () => ar(t, { cls }), correct, label: t });
const withOpts = (q, opts) => ({ ...q, options: shuffle(opts) });

const bigLetter = (ch) => ar(ch, { cls: "q-big" });
const promptText = (t, sub) => h("div.q-text", null, h("h2", null, rich(t)), sub ? h("p.muted", null, rich(sub)) : null);
const target = (lesson, o) => {
  if (o.from === "all" || lesson?.letters === "all") return L_ALL;
  if (Array.isArray(lesson?.letters)) return lesson.letters;
  return L_ALL;
};
// Список «целей» длиной n: каждая цель встречается, прежде чем повториться
// пустой список: пустой результат (иначе цикл не закончится и страница зависнет)
const cycle = (arr, n) => { const out = []; while (arr.length && out.length < n) out.push(...shuffle(arr)); return out.slice(0, n); };

// ================= Буквы =================
const G = {};
G.letterName = (o, lesson) => cycle(target(lesson, o), o.n).map((id) => {
  const l = byId[id];
  return withOpts({ kind: "letterName", key: "L:" + id, layout: "grid2",
    prompt: () => h("div.q-center", null, promptText("Как называется эта буква?"), bigLetter(l.ch)),
    explain: `Это ${l.name}: ${l.t}. ${l.dots[0].toUpperCase() + l.dots.slice(1)}.`,
  }, [textOpt(l.name, true), ...similarLetters(id, 3).map((x) => textOpt(byId[x].name, false))]);
});
G.letterPick = (o, lesson) => cycle(target(lesson, o), o.n).map((id) => {
  const l = byId[id];
  return withOpts({ kind: "letterPick", key: "L:" + id, layout: "grid4",
    prompt: () => promptText(`Найдите букву **${l.name}**`, `Звук: ${l.t}`),
    explain: `${l.name}: ${l.dots}.`,
  }, [letterOpt(id, true), ...similarLetters(id, 3).map((x) => letterOpt(x, false))]);
});
G.shape = (o, lesson) => cycle(target(lesson, o).filter((id) => id !== "hamza"), o.n).map((id) => {
  const l = byId[id];
  const all = uniq(LETTERS.map((x) => x.dots));
  const wrong = shuffle(all.filter((d) => d !== l.dots)).slice(0, 3);
  return withOpts({ kind: "shape", key: "L:" + id, layout: "list",
    prompt: () => h("div.q-center", null, promptText("Сколько точек у этой буквы и где они?"), bigLetter(l.ch)),
    explain: `${l.name}: ${l.dots}.${l.id === "ya" ? " В мусхафе в конце слова Йа обычно пишут без точек." : ""}`,
  }, [textOpt(l.dots, true), ...wrong.map((d) => textOpt(d, false))]);
});
G.listenFirst = (o, lesson) => {
  const ids = target(lesson, o).filter((id) => id !== "alif");
  return cycle(ids, o.n).map((id) => {
    const ex = pick(letterExamples(id, 4));
    if (!ex) return null;
    preloadWord(ex.a);
    return withOpts({ kind: "listenFirst", key: "L:" + id, layout: "grid4",
      play: () => playWord(ex.a),
      prompt: () => promptText("С какой буквы начинается слово?", "Послушайте чтеца. Первая буква стоит правее всех."),
      after: () => h("div.after-word", null, wordChip(ex, { showTr: true, big: true })),
    }, [letterOpt(id, true), ...similarLetters(id, 3, ids).map((x) => letterOpt(x, false))]);
  }).filter(Boolean);
};
// На слух: название буквы → какая это буква. o.pool: свои варианты ответа (урок 1.1: ب среди непохожих букв, первая лёгкая победа)
G.letterListen = (o, lesson) => cycle(target(lesson, o).filter((id) => id !== "hamza"), o.n).map((id) => {
  const l = byId[id];
  preloadLetter(id);
  const wrong = o.pool ? o.pool.filter((x) => x !== id) : similarLetters(id, 3, target(lesson, o));
  return withOpts({ kind: "letterListen", key: "L:" + id, layout: wrong.length === 2 ? "grid3" : "grid4",
    play: () => playLetter(id),
    prompt: () => promptText("Какую букву вы слышите?", "Можно слушать сколько угодно раз."),
    explain: `Это ${l.name}: ${l.dots}.`,
  }, [letterOpt(id, true), ...wrong.map((x) => letterOpt(x, false))]);
});
// На слух: слог (буква с огласовкой) → какой это слог
G.sylListen = (o, lesson) => {
  const vs = o.vowels || V3;
  const ids = (o.letters || target(lesson, o)).filter((id) => id !== "alif");
  return cycle(ids, o.n).map((id) => {
    const v = pick(vs);
    preloadLetter(id, v);
    // неверные варианты квадратом: та же буква и похожая, та же огласовка и другая (js/options.js). Огласовка пока одна: похожие буквы с ней же
    const near = similarLetters(id, 6, ids).filter((x) => x !== "alif");
    const four = vs.length > 1 && syllableSquare(id, v, near, vs, sylAr);
    const wrong = four ? four.slice(1).map(([i, x]) => sylAr(i, x)) : uniq(near.map((x) => sylAr(x, v))).filter((t) => t && t !== sylAr(id, v)).slice(0, 3);
    return withOpts({ kind: "sylListen", key: "V:" + v, layout: "grid4",
      play: () => playSyll(id, v),
      prompt: () => promptText("Какой слог вы слышите?", "Чтец называет букву и огласовку, потом читает слог. Найдите этот слог: смотрите и на букву, и на огласовку."),
      explain: `${byId[id].name} + ${VOWELS[v].name} = «${sylRu(id, v)}».`,
    }, [arOpt(sylAr(id, v), true, "opt-letter"), ...wrong.map((t) => arOpt(t, false, "opt-letter"))]);
  });
};
// Собрать слово из слогов: плитки соединяются в слово по мере сборки
G.blend = (o, lesson) => {
  const own = o.letters || (Array.isArray(lesson?.letters) ? lesson.letters : null);
  const scope = { letters: own, known: knownLetters(lesson?.id), vowels: o.vowels || V3, need: o.need || null, minLen: o.minLen || 2, maxLen: o.maxLen || 3 };
  return blendsFor({ ...scope, n: o.n }).map((b) => {
    // лишние плитки: те же буквы с другой огласовкой
    const have = new Set(b.sylls.map((x) => x.text));
    const extra = [];
    for (const x of shuffle(b.sylls)) for (const v of shuffle(V3)) {
      const text = x.text.replace(VOWELS[x.v].mark, VOWELS[v].mark);
      if (extra.length < 2 && !have.has(text)) { have.add(text); extra.push({ id: x.id, v, text }); }
    }
    b.sylls.forEach((x) => preloadLetter(x.id, x.v));
    return { kind: "blend", key: "V:mix", word: b.word || undefined,
      play: () => playBlend(b),
      prompt: () => h("div.q-center", null, promptText("Соберите слово из слогов", "Послушайте и нажимайте на слоги по порядку, справа налево."), h("div.q-tr.small", null, tr(blendTr(b)))),
      explain: `${b.sylls.map((x) => sylRu(x.id, x.v)).join(" + ")} = «${b.tr}»`,
      after: () => (b.word ? wordChip(b.word, { showTr: true, big: true }) : h("div.after-word", null, ar(b.text, { cls: "q-word" }))),
      custom: (api) => blendBoard(b, extra, api.answer) };
  });
};
G.pairListen = (o) => {
  const all = minimalPairs();
  const wanted = o.pairs === "all" || !o.pairs ? null : o.pairs.map((p) => p.join("-"));
  const match = (p) => !wanted || wanted.includes(p.a + "-" + p.b) || wanted.includes(p.b + "-" + p.a);
  // нужные пары вперемешку; если их мало: добавляем другие трудные пары
  let pool = shuffle(preferred(all.filter(match), o.n)); // пары со скачанным звуком первыми (js/prefer.js)
  if (pool.length < o.n) pool = [...pool, ...shuffle(preferred(all.filter((p) => !match(p)), o.n - pool.length))];
  // по кругу по видам пар, чтобы было разнообразие
  const groups = {};
  for (const p of pool) (groups[p.a + p.b] ||= []).push(p);
  const order = [];
  const gl = Object.values(groups);
  for (let i = 0; order.length < pool.length; i++) for (const g of gl) if (g[i]) order.push(g[i]);
  return seenPick(order.slice(0, o.n)).map((p) => {
    const [w, other] = Math.random() < 0.5 ? [p.w1, p.w2] : [p.w2, p.w1];
    preloadWord(w.a);
    return withOpts({ kind: "pairListen", key: `P:${p.a}-${p.b}`, layout: "grid2",
      play: () => playWord(w.a),
      prompt: () => promptText("Какое слово прозвучало?", `Разница: ${p.label}, ${byId[p.a].ch} или ${byId[p.b].ch}`),
      after: () => h("div.after-pair", null, wordChip(w, { showTr: true }), wordChip(other, { showTr: true })),
    }, [arOpt(w.d, true), arOpt(other.d, false)]);
  });
};

// ================= Махраджи =================
const ZONE_IDS = Object.keys(ZONES);
// Места берём по очереди: почти все буквы языковые, и ответ «Язык» был верен в двух вопросах из трёх. «Носовой полости» среди ответов нет:
// оттуда выходит только гунна, а не сама буква (урок 9.5)
const ZONE_ASK = ZONE_IDS.filter((x) => x !== "jawf" && L_ALL.some((id) => POINTS[byId[id].point].zone === x));
const byZones = (n) => cycle(ZONE_ASK, n).map((z) => pick(L_ALL.filter((id) => id !== "alif" && POINTS[byId[id].point].zone === z)));
G.zonePick = (o) => (Array.isArray(o.letters) ? cycle(o.letters, o.n) : byZones(o.n)).map((id) => {
  const l = byId[id];
  const z = POINTS[l.point].zone;
  return withOpts({ kind: "zonePick", key: "M:" + id, layout: "list",
    prompt: () => h("div.q-center", null, promptText("Откуда выходит звук этой буквы?"), bigLetter(l.ch)),
    explain: `${l.name}: ${POINTS[l.point].label.toLowerCase()}.`,
    after: () => diagram({ highlight: l.point, small: true }),
  }, [textOpt(ZONES[z].ru, true), ...ZONE_ASK.filter((x) => x !== z).map((x) => textOpt(ZONES[x].ru, false))]);
});
G.pointPick = (o) => {
  const ids = o.letters === "all" || !o.letters ? L_ALL.filter((x) => x !== "alif") : o.letters;
  return cycle(ids, o.n).map((id) => {
    const l = byId[id];
    return { kind: "pointPick", key: "M:" + id,
      prompt: () => h("div.q-center", null, promptText(`Нажмите, откуда выходит {${l.ch}}`, `${l.name}`)),
      explain: `${l.name}: ${POINTS[l.point].label.toLowerCase()}.`,
      custom: (api) => {
        const wrap = h("div.diagram-wrap");
        const only = spreadChoices(l.point, 3);
        const draw = (hl) => wrap.replaceChildren(diagram({ interactive: !hl, highlight: hl, only: hl ? null : only, onPick: (pt) => {
          const ok = pt === l.point;
          draw(l.point);
          if (!ok) wrap.querySelector(`[data-point="${pt}"]`)?.classList.add("wrong-pt");
          api.answer(ok);
        } }));
        draw(null);
        return wrap;
      } };
  });
};
// тяжёлых букв семь, лёгких восемнадцать: берём поровну, иначе ответ «Лёгкая» верен почти всегда
const evenly = (a, b, n) => { const x = cycle(a, Math.ceil(n / 2)), y = cycle(b, Math.ceil(n / 2)); return shuffle(shuffle([x, y]).flatMap((l, i) => l.slice(0, i ? Math.floor(n / 2) : Math.ceil(n / 2)))); };
const LIGHT_ASK = L_ALL.filter((x) => !["alif", "ra", "lam", "hamza"].includes(x) && !HEAVY.includes(x));
G.heavy = (o) => (o.letters ? cycle(o.letters, o.n) : evenly(HEAVY, LIGHT_ASK, o.n)).map((id) => {
  const l = byId[id];
  const hv = HEAVY.includes(id);
  return withOpts({ kind: "heavy", key: "H:" + id, layout: "grid2",
    prompt: () => h("div.q-center", null, promptText("Тяжёлая или лёгкая буква?"), bigLetter(l.ch)),
    explain: hv ? `${l.name} относится к семи тяжёлым: خ ص ض غ ط ق ظ.` : `${l.name}: лёгкая буква.`,
  }, [textOpt("Тяжёлая", hv), textOpt("Лёгкая", !hv)]);
});

// ================= Формы =================
const FORM_PLACE = { ini: "в начале слова", med: "в середине слова", fin: "в конце слова" };
// В какой форме стоит буква: начало, середина или конец слова (только буквы, которые соединяются с обеих сторон)
G.formWhere = (o, lesson) => {
  const own = Array.isArray(lesson?.letters) ? lesson.letters : L_ALL;
  const ids = own.filter((x) => x !== "hamza" && !byId[x].nc);
  if (!ids.length) return [];
  return cycle(ids, o.n).map((id) => {
    const l = byId[id];
    const which = pick(["ini", "med", "fin"]);
    const NAMES = { ini: "В начале слова", med: "В середине", fin: "В конце слова" };
    return withOpts({ kind: "formWhere", key: "F:" + id, layout: "list",
      prompt: () => h("div.q-center", null, promptText(`Где в слове стоит ${l.name} в таком виде?`, "Смотрите, с какой стороны есть соединение."), ar(forms(l)[which], { cls: "q-big form-box" })),
      explain: "Соединение слева: после буквы есть следующая (начало или середина). Соединение справа: перед ней есть буква (середина или конец).",
    }, Object.entries(NAMES).map(([k, t]) => textOpt(t, k === which)));
  });
};
G.formPick = (o, lesson, first = {}) => cycle((o.letters || (o.own && Array.isArray(lesson?.letters) ? lesson.letters : L_ALL)).filter((x) => x !== "hamza" && x !== "alif"), o.n).map((id, i, all) => {
  const l = byId[id];
  const f = forms(l);
  const kinds = l.nc ? ["fin"] : ["ini", "med", "fin"], turn = all.slice(0, i).filter((x) => x === id).length;
  const which = kinds[(turn + (first[id] ??= Math.floor(Math.random() * 3))) % kinds.length]; // та же буква ещё раз: в другой форме
  return withOpts({ kind: "formPick", key: "F:" + id, layout: "grid4",
    prompt: () => h("div.q-center", null, promptText(`Какая буква стоит ${FORM_PLACE[which]}?`), ar(f[which], { cls: "q-big form-box" })),
    explain: `Это ${l.name}. Отдельно: ${l.ch}.`,
  }, [letterOpt(id, true), ...similarLetters(id, 3).map((x) => letterOpt(x, false))]);
});
const baseLetters = (d) => clusters(d).map((c) => byChar[c.b]?.id || (c.b === "ٱ" ? "alif" : null)).filter(Boolean);
G.firstLetter = (o) => sample(words({ level: "shadda", minLen: 3, maxLen: 5, filter: (w) => w.firstL && w.firstL !== "hamza" }), o.n).map((w) => {
  const id = w.firstL;
  return withOpts({ kind: "firstLetter", key: "L:" + id, layout: "grid4",
    prompt: () => h("div.q-center", null, promptText("Какая буква в этом слове первая?", "Первая стоит правее всех."), ar(w.d, { cls: "q-word" })),
    after: () => wordChip(w, { showTr: true }),
  }, [letterOpt(id, true), ...similarLetters(id, 3).map((x) => letterOpt(x, false))]);
});
// ى другой знак (урок 3.10), а не ي без точек: слова с ней в вопрос не идут
G.hasLetter = (o) => sample(words({ level: "shadda", minLen: 3, maxLen: 6, filter: (w) => !w.d.includes("ى") }), o.n).map((w) => {
  const inWord = uniq(baseLetters(w.d));
  const yes = Math.random() < 0.5;
  const id = yes ? pick(inWord.filter((x) => x !== "alif") .length ? inWord.filter((x) => x !== "alif") : inWord) : pick(similarLetters(pick(inWord), 4).filter((x) => !inWord.includes(x) && x !== "alif")) || "zza";
  const has = inWord.includes(id);
  return withOpts({ kind: "hasLetter", key: "L:" + id, layout: "grid2",
    prompt: () => h("div.q-center", null, promptText(`Есть ли в слове буква {${byId[id].ch}}?`, byId[id].name), ar(w.d, { cls: "q-word" })),
    after: () => wordChip(w, { showTr: true }),
  }, [textOpt("Да, есть", has), textOpt("Нет", !has)]);
});

// ================= Огласовки =================
const VOW = { fatha: [M.FATHA, "a"], kasra: [M.KASRA, "i"], damma: [M.DAMMA, "u"], fathatan: [M.FATHATAN, "a", "н"], kasratan: [M.KASRATAN, "i", "н"], dammatan: [M.DAMMATAN, "u", "н"] };
const SYL_LETTERS = L_ALL.filter((x) => !["alif", "hamza"].includes(x));
// фатхатан у любой буквы пишется с алифом (بًا, تًا); без алифа только та марбута ة, а её среди букв нет (разбор 2026-10-25)
const sylText = (id, v) => { const ch = byId[id].ch; return v === "fathatan" ? ch + M.FATHATAN + "ا" : ch + VOW[v][0]; };
const sylTr = (id, v) => syllRu(byId[id].ch, VOW[v][1]) + (VOW[v][2] || ""); // гласная зависит от буквы: после тяжёлых, «о» и «ы»
G.syllable = (o, lesson) => {
  const vs = o.vowels || ["fatha"];
  const own = o.own && Array.isArray(lesson?.letters) ? lesson.letters.filter((x) => SYL_LETTERS.includes(x)) : null;
  const ids = o.letters || (own?.length ? own : SYL_LETTERS);
  return Array.from({ length: o.n }, () => {
    const id = pick(ids), v = pick(vs);
    const right = sylTr(id, v), near = similarLetters(id, 27, SYL_LETTERS).filter((x) => SYL_LETTERS.includes(x));
    const alts = syllableSquare(id, v, near, vs.length > 1 ? vs : V3, sylTr).slice(1).map(([i, x]) => sylTr(i, x));
    return withOpts({ kind: "syllable", key: "V:" + v, layout: "grid2",
      prompt: () => h("div.q-center", null, promptText("Как читается слог?"), ar(sylText(id, v), { cls: v === "kasratan" ? "q-big low-mark" : "q-big" })),
      onAnswer: () => { if (VOWELS[v]) playSyll(id, v); },
      explain: `${byId[id].name} + ${{ fatha: "фатха", kasra: "касра", damma: "дамма", fathatan: "фатхатан", kasratan: "касратан", dammatan: "дамматан" }[v]} = «${right}».`,
    }, [trOpt(right, true), ...alts.map((t) => trOpt(t, false))]);
  });
};
G.syllableRev = (o) => Array.from({ length: o.n }, () => {
  const vs = o.vowels || ["fatha", "kasra", "damma"];
  const id = pick(SYL_LETTERS), v = pick(vs);
  // неверные варианты: только с уже пройденными огласовками. Буквы с такой же подписью (ث и س, обе «с») вместе не идут: иначе верных ответов два
  const near = similarLetters(id, 28, SYL_LETTERS).filter((x) => SYL_LETTERS.includes(x) && sylTr(x, v) !== sylTr(id, v));
  const four = vs.length > 1 && syllableSquare(id, v, near, vs, sylTr);
  const wrong = four ? four.slice(1).map(([i, x]) => sylText(i, x)) : near.slice(0, 3).map((x) => sylText(x, v));
  return withOpts({ kind: "syllableRev", key: "V:" + v, layout: "grid4",
    prompt: () => h("div.q-center", null, promptText("Найдите слог"), h("div.q-tr", null, tr(sylTr(id, v)))),
  }, [arOpt(sylText(id, v), true, "opt-letter"), ...wrong.map((t) => arOpt(t, false, "opt-letter"))]);
});

// Слова шага. only: «aa», когда из долгих гласных пройдена только «аа» (урок 7.1)
const wordScope = (o, level) => ({ level, need: o.need || "", avoid: o.avoid || "", maxLen: o.maxLen || 6, filter: o.only === "aa" ? (w) => !/уу|ии|ыы/.test(w.tr) : null });
G.readWord = (o) => {
  const pool = o.words || lessonWords(wordScope(o, o.level), o.n);
  return (o.words || sample(pool.slice(0, 250), o.n)).map((w) => {
    const wrong = wrongReadings(w.tr);
    return wrong && withOpts({ kind: "readWord", key: "W:" + (o.level || w.L), word: w, layout: "grid2",
      prompt: () => h("div.q-center", null, promptText("Как читается слово?", "Прочитайте вслух, потом выберите."), ar(w.d, { cls: "q-word" })),
      after: () => wordChip(w, { showTr: true, big: true }),
      onAnswer: () => playWord(w.a),
    }, [trOpt(w.tr, true), ...wrong.map((t) => trOpt(t, false))]);
  });
};
// похожие слова банка (одинаковая длина, общие буквы)
function similarWords(w, pool, n) {
  const L = new Set([...w.skel]);
  const sc = (x) => [...x.skel].filter((c) => L.has(c)).length - Math.abs(x.len - w.len) * 1.5;
  return pool.filter((x) => x !== w && x.skel !== w.skel && x.tr !== w.tr).map((x) => [sc(x) + Math.random(), x]).sort((a, b) => b[0] - a[0]).map((x) => x[1])
    .filter((x, i, all) => i < 40 && all.findIndex((y) => y.tr === x.tr) === i).slice(0, n); // مِمَّا и مِّمَّا звучат одинаково: в вариантах одно из них
}
/** Неверные варианты на слух: слово с другой гласной, похожее слово и оно же с другой гласной. Так у каждого варианта есть «двойник». */
function listenWrong(w, pool) {
  const near = similarWords(w, pool, 12), twin = wrongVowel(w.d);
  for (const x of twin ? near : []) for (let k = 0; k < 4; k++) {
    const twin2 = wrongVowel(x.d), four = twin2 && [w.d, twin, x.d, twin2];
    if (four && new Set(four.map((d) => translit(stripStops(d)))).size === 4) return four.slice(1);
  }
  // двойника нет (короткое слово): похожие слова вокруг случайного из них, а не вокруг верного
  const c = pick(near), round = Math.random() < 0.25 || !c ? near : [c, ...similarWords(c, pool, 8).filter((x) => x !== w && x.tr !== w.tr)];
  return round.slice(0, 3).map((x) => x.d);
}
G.listenWord = (o) => {
  const pool = lessonWords(wordScope(o, o.level || "full"), o.n);
  return (o.words || sample(pool.slice(0, 250), o.n)).map((w) => {
    preloadWord(w.a);
    const opts = [arOpt(w.d, true), ...listenWrong(w, o.words ? words({ level: w.L, maxLen: 7 }) : pool).map((d) => arOpt(d, false))];
    return withOpts({ kind: "listenWord", key: "W:" + (o.level || w.L), word: w, layout: "list-ar",
      play: () => playWord(w.a),
      prompt: () => promptText("Какое слово прочитал чтец?", "Можно слушать сколько угодно раз."),
      after: () => wordChip(w, { showTr: true }),
    }, opts);
  });
};
G.match = (o) => {
  let pairs;
  if (o.mode === "syllable") {
    // пять слогов с разными подписями: ث и س пишутся одинаково, вместе они в пары не идут
    const seen = new Set();
    pairs = shuffle(SYL_LETTERS).map((id) => { const v = pick(["fatha", "kasra", "damma"]); return [sylText(id, v), sylTr(id, v)]; }).filter((p) => !seen.has(p[1]) && seen.add(p[1])).slice(0, 5);
  } else {
    const pool = lessonWords({ level: o.level || "damma", maxLen: 5 }, 5);
    const seen = new Set();
    pairs = seenPick(shuffle(preferred(pool.slice(0, 200), 5)).filter((w) => !seen.has(w.tr) && seen.add(w.tr)).slice(0, 5)).map((w) => [w.d, w.tr, w]);
  }
  return [{ kind: "match", key: o.mode === "syllable" ? "V:mix" : "W:" + (o.level || "damma"),
    prompt: () => promptText("Соедините пары", "Нажмите на арабский текст, затем на его чтение."),
    custom: (api) => matchBoard(pairs, api) }];
};
function matchBoard(pairs, api) {
  let sel = null, mistakes = 0, left = pairs.length;
  const L = shuffle(pairs.map((p, i) => ({ i, p }))), R = shuffle(pairs.map((p, i) => ({ i, p })));
  const colL = h("div.match-col"), colR = h("div.match-col");
  const btn = (side, it) => {
    const b = h("button.match-btn", { type: "button" }, side === "L" ? ar(it.p[0]) : tr(it.p[1]));
    b.addEventListener("click", () => {
      if (b.classList.contains("done")) return;
      if (!sel || sel.side === side) { sel?.b.classList.remove("sel"); sel = { side, it, b }; b.classList.add("sel"); if (side === "L" && it.p[2]) playWord(it.p[2].a); return; }
      if (sel.it.i === it.i) {
        [sel.b, b].forEach((x) => { x.classList.remove("sel"); x.classList.add("done"); });
        const lw = side === "L" ? it.p[2] : sel.it.p[2];
        if (side === "R" && lw) playWord(lw.a);
        sel = null; left--;
        if (!left) api.answer(mistakes <= 1, { silent: false });
      } else {
        mistakes++;
        [sel.b, b].forEach((x) => { x.classList.add("shake"); setTimeout(() => x.classList.remove("shake", "sel"), 450); });
        sel = null;
      }
    });
    return b;
  };
  L.forEach((it) => colL.append(btn("L", it)));
  R.forEach((it) => colR.append(btn("R", it)));
  return h("div.match", null, colL, colR);
}

// ================= Правила таджвида (по аятам учебных сур) =================
let IDX = null;
export async function ruleIndex() {
  if (IDX) return IDX;
  const out = [];
  const surahs = await Promise.all(SURAH_PATH.map((s) => loadSurah(s).then((d) => [s, d])));
  for (const [s, d] of surahs) d.v.forEach((v, ai) => v[0].forEach((w, wi) => out.push({ s, a: ai + 1, wi, w, words: v[0], codes: rulesIn(w), seg: v[2], after: wordAfter(d, ai + 1) })));
  IDX = out;
  return out;
}
const wkey = (x, wi = x.wi) => `${String(x.s).padStart(3, "0")}_${String(x.a).padStart(3, "0")}_${String(wi + 1).padStart(3, "0")}`;
const ref = (x) => h("span.ref", null, `${x.s}:${x.a}`);

/**
 * Слова аята, где есть правило: [true, false…]; null: аят для вопроса «найди правило» не годится.
 * Естественный мадд считаем по буквам (naturalMadd): разметка цветом отмечает только часть его случаев, и верные слова шли в ошибку.
 */
export function ruleHits(words, code, max = 9, stop = false) {
  if (words.length < 3 || words.length > max) return null;
  let hits;
  if (code === "n") {
    const bare = words.map((w) => stripStops(plain(w))), all = bare.map((w, i) => naturalMadd(w, bare[i + 1]));
    if (all.some((x) => x.soft && !x.hits.length)) return null; // есть слово, о котором можно спорить
    hits = all.map((x) => x.hits.length > 0);
  } else hits = words.map((w) => rulesIn(w).includes(code));
  // калькаля до урока 12.2: в аяте есть хотя бы одна такая буква с сукуном. О конце слова на остановке говорит урок 12.2
  if (code === "q" && !stop && !words.some((w, i) => hits[i] && /[قطبجد]\u06E1/.test(plain(w)))) return null;
  return hits.includes(true) && hits.includes(false) ? hits : null;
}
const SURAH_MAX = 14; // в уроке суры аяты длиннее
/** Есть ли в суре аят для вопроса «найди правило». */
export const canSpot = (data, code) => data.v.some((v) => ruleHits(v[0], code, SURAH_MAX, learned("12.2")));

G.ruleSpot = async (o) => {
  const idx = await ruleIndex();
  // аяты, где правило есть, но не во всех словах, и аят не слишком длинный
  const verses = new Map();
  for (const x of idx) { const k = x.s + ":" + x.a; if (!verses.has(k)) verses.set(k, { s: x.s, a: x.a, words: x.words, seg: x.seg, after: x.after }); }
  const cand = [...verses.values()].filter((v) => (!o.surah || v.s === o.surah) && (v.hits = ruleHits(v.words, o.code, o.surah ? SURAH_MAX : 9, o.stop ?? learned("12.2"))));
  // нужное слово часто стоит последним (артикль, калькаля): такие аяты берём не чаще одного из трёх, иначе ответ виден без знания правила
  const end = cand.filter((v) => v.hits.at(-1)), mid = cand.filter((v) => !v.hits.at(-1)), some = Array.from({ length: o.n }).filter(() => Math.random() < 0.3).length;
  const list = [...sample(end, Math.max(some, o.n - mid.length))], got = shuffle([...list, ...sample(mid, o.n - list.length)]);
  return got.map((v) => ({ kind: "ruleSpot", key: "R:" + o.code,
    prompt: () => promptText(`Нажмите на слово, где есть **«${RULES[o.code].name}»**`, RULES[o.code].short),
    explain: RULES[o.code].text,
    custom: (api) => {
      const box = h("div.verse-tap", { dir: "rtl" });
      v.words.forEach((w, wi) => {
        const has = v.hits[wi];
        const b = h("button.vt-word", { type: "button" }, ar(stripStops(plain(shownIn(v, wi)))));
        b.addEventListener("click", () => {
          if (box.classList.contains("answered")) return;
          box.classList.add("answered");
          v.words.forEach((ww, j) => {
            const bb = box.children[j];
            if (v.hits[j]) { bb.replaceChildren(ar(stripStops(shownIn(v, j, onlyRule(ww, o.code, v.words[j + 1]))))); bb.classList.add("hit"); }
          });
          if (!has) b.classList.add("miss");
          // мадд и правила на стыке слов звучат куском аята голосом Хусари, со следующим словом (js/data.js → husarySpan)
          const two = has && (o.code === "u" || !!causeMarkup(w, v.words[wi + 1], o.code)?.next) && wi + 1 < v.words.length;
          if (SPAN_CODES.has(o.code)) playSpan(v.s, v.a, wi, wi + (two ? 1 : 0), { seg: v.seg, long: o.code === "x" });
          else playWord(wkey(v, wi));
          api.answer(has);
        });
        box.append(b);
      });
      return h("div", null, box, h("div.verse-ref", null, `Сура ${v.s}, аят ${v.a}`));
    } }));
};
// показываем цветом только одно правило
const onlyRule = (w, code, next) => code === "n" ? onlyNatural(w, next) : parseMarkup(w).map(([t, c]) => (c === code ? `[${c}${t}]` : t)).join("");
// естественный мадд: долгая буква целиком, у маленьких алифа, вав и йа только сам знак
function onlyNatural(w, next) {
  const word = stripStops(plain(w)), { cs, role } = analyze(word), { hits } = naturalMadd(word, next && stripStops(plain(next)));
  return cs.map((c, i) => {
    if (!hits.includes(i)) return c.b + c.m;
    if (role[i] === "long" || c.b === M.TATWEEL) return `[n${c.b}${c.m}]`;
    const k = [...c.m].findIndex((x) => [M.DAGGER, M.SMALL_WAW, M.SMALL_YA, M.SMALL_YA2].includes(x));
    return `${c.b}${c.m.slice(0, k)}[n${c.m.slice(k)}]`;
  }).join("");
}

const pickRuleWords = async (codes, n) => {
  const idx = await ruleIndex();
  const out = [];
  const avail = codes.filter((c) => idx.some((x) => x.codes.includes(c)) || rareExamples(c).length);
  const per = cycle(avail, n);
  for (const c of per) {
    let cand = idx.filter((x) => x.codes.includes(c));
    if (cand.length < 6) cand = [...cand, ...rareExamples(c)];
    // нун и мим: только слова, где правило начинается (нун или мим в этом слове), а не вторая половина стыка
    if (NEXT_CODES.has(c)) { const ok = cand.filter((x) => causeMarkup(x.w, x.words[x.wi + 1], c)); if (ok.length) cand = ok; }
    // мадд и правила на стыке: только примеры, которые звучат куском аята с надёжным временем слов
    if (SPAN_CODES.has(c)) { const ok = cand.filter((x) => husarySpan(x.seg, x.wi, x.wi + (c === "u" || NEXT_CODES.has(c) ? 1 : 0), c === "x")); if (ok.length) cand = ok; }
    const x = pick(cand);
    if (x) out.push({ x, c });
  }
  return out;
};
// слово с выделенным фрагментом правила (нейтральная подсветка) + соседнее слово для контекста
function ruleSnippet(x, code, { colors = false } = {}) {
  const box = h("div.snippet", { dir: "rtl" });
  const next = x.words[x.wi + 1];
  const prev = x.words[x.wi - 1];
  const cross = ["f", "i", "d", "D", "u", "F", "h", "j", "k"].includes(code);
  const seq = [];
  if (!cross && prev && Math.random() < 0.3) seq.push([prev, x.wi - 1, false]);
  seq.push([x.w, x.wi, true]);
  if (cross && next) seq.push([next, x.wi + 1, true]);
  // мадд и правила на стыке: любое слово отрывка проигрывает весь отрывок куском аята голосом Хусари
  const span = () => playSpan(x.s, x.a, seq[0][1], seq[seq.length - 1][1], { seg: x.seg, long: code === "x" });
  for (const [, wi, main] of seq) {
    const el = arParts(h("span.sn-word"), parseMarkup(stripStops(shownIn(x, wi))).map(([t, c]) => [t, c === code && main ? (colors ? `tj r-${c}` : "hl") : ""]));
    const b = h("button.sn-btn", { type: "button", "aria-label": "Послушать" }, h("span.ar", { dir: "rtl", lang: "ar" }, el));
    b.addEventListener("click", () => (SPAN_CODES.has(code) ? span() : playWord(wkey(x, wi))));
    box.append(b);
  }
  return h("div.q-center", null, box, h("div.verse-ref", null, `Сура ${x.s}, аят ${x.a}`));
}
G.ruleName = async (o) => {
  const items = await pickRuleWords(o.only || o.codes, o.n); // only: о чём вопрос, codes: из чего варианты ответа
  return items.map(({ x, c }) => withOpts({ kind: "ruleName", key: "R:" + c, layout: "list",
    prompt: () => h("div", null, promptText("Какое правило в выделенном месте?"), ruleSnippet(x, c)),
    explain: RULES[c].text, after: () => ruleSnippet(x, c, { colors: true }),
  }, [textOpt(RULES[c].name, true), ...sample(o.codes.filter((k) => k !== c && RULES[k].name !== RULES[c].name), 3).map((k) => textOpt(RULES[k].name, false))]));
};
const COUNT = { n: "2 хараката", p: "2, 4 или 6", o: "4-5 харакатов", u: "4-5 харакатов", x: "6 харакатов" };
const MADDS = ["n", "p", "o", "u", "x"];
// kinds: какие мадды уже пройдены. Незнакомых длин среди ответов нет. Длины спрашиваем поровну: связанный и разделённый мадд одной длины
G.maddCount = async (o) => {
  const kinds = o.kinds || MADDS;
  const counts = uniq(kinds.map((c) => COUNT[c]));
  const items = await pickRuleWords(o.only || cycle(counts, o.n).map((t) => pick(kinds.filter((c) => COUNT[c] === t))), o.n);
  if (counts.length < 2) counts.push("1 харакат"); // короткая гласная, урок 7.1
  return items.map(({ x, c }) => withOpts({ kind: "maddCount", key: "R:" + c, layout: "grid2",
    prompt: () => h("div", null, promptText("Сколько тянуть выделенный мадд?"), ruleSnippet(x, c)),
    explain: `${RULES[c].name}: ${RULES[c].short}. ${RULES[c].text}`, after: () => ruleSnippet(x, c, { colors: true }),
  }, counts.map((t) => textOpt(t, t === COUNT[c]))));
};
/**
 * Мадд при остановке: будет ли он на последнем слове аята. Раньше просили найти слово с этим маддом, а он всегда в последнем слове: ответ был
 * виден без знания правила (аудит 2026-12-30). «Нет»: перед последним звуком короткая гласная или согласная, но не мягкие «й» и «в» (лин).
 */
export function stopMadd(w) {
  if (rulesIn(w).includes("p")) return true;
  const d = stripStops(plain(w)), kind = waqfKind(d);
  if (!["vowel", "tan", "ta"].includes(kind)) return null;
  const end = waqfTr({ d, tr: translit(d) }).match(/([аиуоы]+)([^аиуоы]+)$/);
  return end && end[1].length === 1 && !/[йв]/.test(end[2]) && !d.includes(M.MADDAH) ? false : null;
}
G.stopMadd = async (o) => {
  const last = (await ruleIndex()).filter((x) => x.wi === x.words.length - 1).map((x) => [x, stopMadd(x.w)]);
  const yes = last.filter(([, v]) => v), no = last.filter(([, v]) => v === false);
  return cycle([true, false], o.n).map((v) => {
    const [x] = pick(v ? yes : no);
    const word = (parts) => {
      const b = h("button.sn-btn", { type: "button", "aria-label": "Послушать" }, h("span.ar", { dir: "rtl", lang: "ar" }, arParts(h("span.sn-word"), parts)));
      b.addEventListener("click", () => playSpan(x.s, x.a, x.wi, x.wi, { seg: x.seg }));
      return h("div.q-center", null, h("div.snippet", { dir: "rtl" }, b), h("div.verse-ref", null, `Сура ${x.s}, аят ${x.a}, последнее слово`));
    };
    return withOpts({ kind: "stopMadd", key: "R:p", layout: "list",
      prompt: () => h("div", null, promptText("Вы остановились на этом слове. Есть ли здесь мадд при остановке?", "Смотрите, что стоит перед последней буквой."), word([[stripStops(plain(x.w)), ""]])),
      explain: v ? "Перед последней буквой стоит буква мадда или лин: на остановке тянем 2, 4 или 6 харакатов." : "Перед последней буквой нет ни буквы мадда, ни лин. На остановке ничего не тянем.",
      after: () => word(parseMarkup(stripStops(x.w)).map(([t, c]) => [t, v && c === "p" ? "tj r-p" : ""])),
    }, [textOpt("Да, тянем 2, 4 или 6", v), textOpt("Нет, не тянем", !v)]);
  });
};
const THROAT = "ءأإؤئهعحغخ";
G.nunRule = async (o) => {
  const idx = await ruleIndex();
  const NAMES = { izhar: "Изхар", d: "Идгам", D: "Идгам", i: "Икляб", f: "Ихфа" };
  const pools = { izhar: [], d: [], D: [], i: [], f: [] };
  for (const x of idx) {
    const next = x.words[x.wi + 1];
    if (!next) continue;
    const p = plain(x.w).replace(/[ۖ-ۜ]/g, "");
    // нун сакина (в мадинском письме перед идгамом/ихфой: без сукуна) или танвин (при икляб: огласовка с маленькой «м»)
    const endsNun = /ن[ۡۢ]?$/.test(p) || /[ًٌٍ]ا?$/.test(p) || /[َ-ِ][ۭۢ]ا?$/.test(p);
    for (const c of ["d", "D", "i", "f"]) if (endsNun && parseMarkup(x.w).some(([, cc], i, arr) => cc === c && i === arr.length - 1)) pools[c].push(x);
    if (endsNun && THROAT.includes(plain(next)[0])) pools.izhar.push(x);
  }
  // only: пройден один изхар (урок 10.1). Спрашиваем только о нём: «изхар или нет», без названий следующих правил
  const one = !!o.only?.includes("izhar"), kinds = one ? ["izhar", pick(["d", "i", "f", "D"])] : ["izhar", "d", "D", "i", "f"];
  return cycle(kinds, o.n).map((k) => {
    const x = pick(pools[k]);
    if (!x) return null;
    const name = NAMES[k];
    const box = () => {
      const b = h("div.snippet", { dir: "rtl" });
      [x.wi, x.wi + 1].forEach((wi, j) => {
        const parts = parseMarkup(stripStops(shownIn(x, wi)));
        const el = arParts(h("span.sn-word"), parts.map(([t], i) => [t, (j === 0 && i === parts.length - 1) || (j === 1 && i === 0 && k !== "izhar") ? "hl" : ""]));
        const btn = h("button.sn-btn", { type: "button" }, h("span.ar", { dir: "rtl", lang: "ar" }, el));
        btn.addEventListener("click", () => playSpan(x.s, x.a, x.wi, x.wi + 1, { seg: x.seg })); // правило на стыке: оба слова куском аята
        b.append(btn);
      });
      return h("div.q-center", null, b, h("div.verse-ref", null, `Сура ${x.s}, аят ${x.a}`));
    };
    const why = { izhar: "После нун сакины или танвина стоит горловая буква: читаем ясно.", d: RULES.d.text, D: RULES.D.text, i: RULES.i.text, f: RULES.f.text }[k];
    if (one) return withOpts({ kind: "nunRule", key: "R:izhar", layout: "list",
      prompt: () => h("div", null, promptText("Нун сакина или танвин звучит здесь ясно?", "Смотрите на следующую букву."), box()),
      explain: k === "izhar" ? why : "Следующая буква не горловая, значит это не изхар: «н» звучит не так ясно.",
    }, [textOpt("Да, это изхар", k === "izhar"), textOpt("Нет, правило другое", k !== "izhar")]);
    return withOpts({ kind: "nunRule", key: "R:" + k, layout: "grid2",
      prompt: () => h("div", null, promptText("Какое правило нун сакины / танвина?", "Смотрите на следующую букву."), box()),
      explain: why,
    }, ["Изхар", "Идгам", "Икляб", "Ихфа"].map((t) => textOpt(t, t === name)));
  }).filter(Boolean);
};
const SOLAR = new Set([..."تثدذرزسشصضطظلن"]);
G.sunMoon = (o) => {
  // имя Аллаха (ٱللَّه, ٱللَّهُمَّ) в вопрос не идёт: лям в нём не артикль перед солнечной буквой, ответ «солнечная» путал бы (разбор 2026-10-25)
  // Слова с одним лям (ٱلَّيۡل, ٱلَّذِى): артикль слился с буквой ل, шадда стоит на самой лям, и вопрос о ней сбивает.
  // Глаголы (ٱلۡتَقَى): лям с сукуном перед солнечной буквой, это не артикль.
  const article = (d) => { const cs = clusters(d), sukun = /[\u0652\u06E1]/.test(cs[1].m); return !cs[1].m.includes(M.SHADDA) && !!cs[2] && sukun !== SOLAR.has(cs[2].b); };
  const pool = words({ level: "full", maxLen: 7, filter: (w) => /^ٱل/.test(w.d) && !/^ٱلل/.test(w.d) && w.f.includes("w") && article(w.d) });
  const solarW = (w) => clusters(w.d)[2]?.m.includes(M.SHADDA);
  return evenly(pool.filter(solarW).slice(0, 200), pool.filter((w) => !solarW(w)).slice(0, 200), o.n).map((w) => {
    const cs = clusters(w.d);
    const lamSukun = cs[1] && (cs[1].m.includes(M.SUKUN_Q) || cs[1].m.includes(M.SUKUN));
    const solar = !lamSukun && cs[2]?.m.includes(M.SHADDA);
    return withOpts({ kind: "sunMoon", key: "R:l", layout: "list",
      prompt: () => h("div.q-center", null, promptText("Читается ли лям артикля?"), ar(w.d, { cls: "q-word" })),
      explain: solar ? "Солнечная буква: лям не читается, следующая буква удваивается (шадда)." : "Лунная буква: у лям сукун, она читается.",
      after: () => wordChip(w, { showTr: true }),
    }, [textOpt("Да, лунная буква", !solar), textOpt("Нет, солнечная буква", solar)]);
  });
};
G.allahLam = async (o) => {
  const idx = await ruleIndex();
  const cand = idx.filter((x) => analyze(plain(x.w)).f.has("allah"));
  // лям тяжёлая после фатхи/даммы и в начале чтения, лёгкая после касры (танвин перед васлем даёт касру)
  const LIGHT = ["ِ", "ً", "ٌ", "ٍ"];
  const verdict = (x) => {
    const cs = clusters(plain(x.w));
    const li = cs.findIndex((c) => c.b === "ل" && c.m.includes(M.SHADDA));
    const own = cs.slice(0, li).map((c) => c.m).join("").match(/[ً-ِ]/g);
    if (own) return LIGHT.includes(own.pop()) ? "light" : "heavy";
    if (x.wi === 0) return "heavy";
    const prev = plain(x.words[x.wi - 1]).match(/[ً-ِ]/g);
    if (!prev) return null;
    return LIGHT.includes(prev.pop()) ? "light" : "heavy";
  };
  const list = cand.map((x) => [x, verdict(x)]).filter(([, v]) => v);
  const heavy = list.filter(([, v]) => v === "heavy"), light = list.filter(([, v]) => v === "light");
  return Array.from({ length: o.n }, (_, i) => {
    const [x, v] = pick(i % 2 ? heavy : light) || pick(list);
    const snippet = () => {
      const b = h("div.snippet", { dir: "rtl" });
      const seq = x.wi > 0 ? [x.wi - 1, x.wi] : [x.wi];
      seq.forEach((wi) => { const btn = h("button.sn-btn", { type: "button" }, ar(stripStops(plain(shownIn(x, wi))))); btn.addEventListener("click", () => playWord(wkey(x, wi))); b.append(btn); });
      return h("div.q-center", null, b, h("div.verse-ref", null, `Сура ${x.s}, аят ${x.a}`));
    };
    return withOpts({ kind: "allahLam", key: "R:allah", layout: "grid2",
      prompt: () => h("div", null, promptText("Какая лям в имени Аллаха?", "Смотрите на гласную перед словом."), snippet()),
      explain: v === "heavy" ? "Перед именем Аллаха фатха или дамма (или начало чтения), значит лям тяжёлая." : "Перед именем Аллаха касра, значит лям лёгкая.",
    }, [textOpt("Тяжёлая", v === "heavy"), textOpt("Лёгкая", v === "light")]);
  });
};
// Ра: определяем только для ра не в конце слова (при слитном чтении)
function raVerdict(d) {
  const cs = clusters(d);
  const HV = new Set(["خ", "ص", "ض", "غ", "ط", "ق", "ظ"]);
  const res = [];
  cs.forEach((c, i) => {
    if (c.b !== "ر" || i === cs.length - 1) return;
    const m = c.m;
    if (/[ًٌَُ]/.test(m)) return res.push([i, "heavy"]);
    if (/[ٍِ]/.test(m)) return res.push([i, "light"]);
    if (/[ْۡ]/.test(m)) {
      const p = cs[i - 1];
      if (!p) return;
      if (p.b === "ٱ") return res.push([i, "heavy"]);
      if (/[َُ]/.test(p.m)) return res.push([i, "heavy"]);
      if (/ِ/.test(p.m)) { const n = cs[i + 1]; return res.push([i, n && HV.has(n.b) && !/ِ/.test(n.m) ? "heavy" : "light"]); }
    }
  });
  return res.length === 1 ? res[0] : null;
}
G.raRule = (o) => {
  const pool = words({ level: "full", maxLen: 7, filter: (w) => w.d.includes("ر") && !!raVerdict(w.d) });
  const heavy = pool.filter((w) => raVerdict(w.d)[1] === "heavy"), light = pool.filter((w) => raVerdict(w.d)[1] === "light");
  return Array.from({ length: o.n }, (_, i) => {
    const w = pick(i % 2 ? light : heavy);
    const [ri, v] = raVerdict(w.d);
    const cs = clusters(w.d);
    const view = () => arParts(h("span.ar.q-word", { dir: "rtl", lang: "ar" }), cs.map((c, j) => [c.b + c.m, j === ri ? "hl" : ""]));
    const c = cs[ri];
    const why = /[ًٌَُ]/.test(c.m) ? "Ро с фатхой или даммой тяжёлая."
      : /[ٍِ]/.test(c.m) ? "Ро с касрой лёгкая."
      : v === "heavy" ? "Ро с сукуном тяжёлая после фатхи/даммы, после хамзат-уль-васль или перед тяжёлой буквой." : "Ро с сукуном после касры лёгкая.";
    return withOpts({ kind: "raRule", key: "R:ra", layout: "grid2",
      prompt: () => h("div.q-center", null, promptText("Выделенная ро тяжёлая или лёгкая?"), view()),
      explain: why, after: () => wordChip(w, { showTr: true }),
    }, [textOpt("Тяжёлая", v === "heavy"), textOpt("Лёгкая", v === "light")]);
  });
};
// Остановка: как читается слово на вакфе (waqfTr: в arabic.js)
G.waqfForm = (o) => {
  const pool = words({ level: "shadda", minLen: 3, maxLen: 6, filter: (w) => { const s = waqfTr(w); return s && s !== w.tr; } });
  // долгая гласная на остановке остаётся: такое слово одно на вопросы шага, иначе правило кажется слишком простым
  const long = words({ level: "shadda", minLen: 3, maxLen: 6, filter: (w) => waqfKind(w.d) === "long" });
  const list = o.n > 3 ? [...sample(pool.slice(0, 600), o.n - 1), ...sample(long.slice(0, 200), 1)] : sample(pool.slice(0, 600), o.n);
  return shuffle(list).map((w) => {
    const { kind, stop, wrong } = waqfQuestion(w);
    return withOpts({ kind: "waqfForm", key: "S:waqf", layout: "list",
      prompt: () => h("div.q-center", null, promptText("Как прочитать слово, **остановившись** на нём?"), ar(w.d, { cls: "q-word" })),
      explain: WAQF_WHY[kind],
    }, [trOpt(stop, true), ...wrong.map((t) => trOpt(t, false))]);
  });
};
/** Верное чтение слова на остановке и три неверных (js/options.js): их сверяют exercise-check и guess-check в tools/audit. */
export function waqfQuestion(w) {
  const kind = waqfKind(w.d), stop = waqfTr(w);
  return { kind, stop, wrong: wrongStops({ tr: w.tr, stop, kind }) };
}
const STOPS = [["ۘ", "Обязательная остановка"], ["ۙ", "Здесь не останавливаться"], ["ۚ", "Остановка и продолжение равны"], ["ۖ", "Лучше продолжить"], ["ۗ", "Лучше остановиться"], ["ۛ", "Остановиться на одном из двух мест"]];
G.stopSign = (o) => cycle(o.sign ? STOPS.filter((x) => x[0] === o.sign) : STOPS, o.n).map(([s, meaning]) => withOpts({ kind: "stopSign", key: "S:" + s, layout: "list",
  prompt: () => h("div.q-center", null, promptText("Что означает этот знак?"), ar("ـ" + s + "ـ", { cls: "q-big stop-sign" })),
}, [textOpt(meaning, true), ...sample(STOPS.filter((x) => x[0] !== s), 3).map((x) => textOpt(x[1], false))]));

/** Строит вопросы для шага-упражнения урока. */
export async function build(step, lesson) {
  const g = G[step.k];
  if (!g) { console.warn("нет генератора", step.k); return []; }
  try { return (await g(step, lesson)).filter(Boolean); }
  catch (e) { console.error("генератор", step.k, e); return []; }
}
/** Вопрос на понимание из описания урока. */
export function quiz(step) {
  const [right, ...wrong] = step.a;
  return withOpts({ kind: "quiz", key: null, layout: "list", prompt: () => promptText(step.q), explain: step.why },
    [{ node: () => h("span", null, rich(right)), correct: true, label: right }, ...wrong.map((t) => ({ node: () => h("span", null, rich(t)), correct: false, label: t }))]);
}
export { G as GENERATORS };

/**
 * Превращает ключ повторения в шаг-упражнение («Практика», разминка в начале урока). Вопрос всегда о той же теме: ответ пишется
 * в тот же ключ, и просроченная тема гаснет. До 3.6.0 буква, знак или правило брались случайно, и к сотому дню копилось около 80 тем
 * (аудит 2026-12-30). Сверяет tools/audit/review-check.mjs.
 */
export function stepForKey(key) {
  const [t, v] = key.split(":");
  if (t === "L") return { t: "ex", k: pick1(v === "alif" ? ["letterName", "letterPick"] : ["letterName", "letterPick", "listenFirst"]), n: 1, letters: [v] }; // слов «на алиф» нет
  if (t === "M") return { t: "ex", k: pick1(["pointPick", "zonePick"]), n: 1, letters: [v] };
  if (t === "H") return { t: "ex", k: "heavy", n: 1, letters: [v] };
  if (t === "F") return { t: "ex", k: "formPick", n: 1, letters: [v] };
  if (t === "V") return v === "mix" ? { t: "ex", k: "match", n: 1, mode: "syllable" } : { t: "ex", k: "syllable", n: 1, vowels: [v] };
  if (t === "W") return { t: "ex", k: pick1(["readWord", "listenWord"]), n: 1, level: v };
  if (t === "P") return { t: "ex", k: "pairListen", n: 1, pairs: [v.split("-")] };
  if (t === "R") {
    if (v === "izhar") return { t: "ex", k: "nunRule", n: 1, only: ["izhar"] };
    if (v === "allah") return { t: "ex", k: "allahLam", n: 1 };
    if (v === "ra") return { t: "ex", k: "raRule", n: 1 };
    if (v === "l") return { t: "ex", k: "sunMoon", n: 1 };
    if (v === "k" || v === "j") return { t: "ex", k: "ruleName", n: 1, only: [v], codes: ["j", "k", "D", "d", "f"] }; // в учебных сурах их почти нет: примеры со всего Корана
    // мадд при остановке всегда в последнем слове аята, а аятов с обязательным маддом шесть: «найди слово» о них не спрашиваем
    if (v === "p" && Math.random() < 0.5) return { t: "ex", k: "stopMadd", n: 1 };
    if (v === "p" || v === "x" || (MADDS.includes(v) && Math.random() < 0.5)) { const known = learnedRules(); return { t: "ex", k: "maddCount", n: 1, only: [v], kinds: MADDS.filter((c) => c === v || known.has(c)) }; }
    return { t: "ex", k: "ruleSpot", n: 1, code: v };
  }
  if (t === "S") return v === "waqf" ? { t: "ex", k: "waqfForm", n: 1 } : { t: "ex", k: "stopSign", n: 1, sign: v };
  return null;
}
const pick1 = (a) => a[Math.floor(Math.random() * a.length)];
