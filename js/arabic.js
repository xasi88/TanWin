// Разбор огласованного арабского (мусхаф Мадина, риваят Хафс от Асыма):
// разбиение на «кластеры» (буква + знаки), признаки слова для подбора упражнений и русская транскрипция.
// Модуль без DOM: используется и в браузере, и при сборке данных (node tools/qdata/build.mjs).

export const M = {
  FATHA: "َ", KASRA: "ِ", DAMMA: "ُ",
  FATHATAN: "ً", KASRATAN: "ٍ", DAMMATAN: "ٌ",
  SUKUN: "ْ", SUKUN_Q: "ۡ", SHADDA: "ّ",
  DAGGER: "ٰ", MADDAH: "ٓ", HAMZA_A: "ٔ", HAMZA_B: "ٕ",
  SMALL_WAW: "ۥ", SMALL_YA: "ۦ", SMALL_YA2: "ۧ",
  ZERO: "۟", ZERO_OVAL: "۠", MEEM_HI: "ۢ", MEEM_LO: "ۭ",
  TATWEEL: "ـ",
};

// Знаки остановки (вакф) и прочие орнаменты: не влияют на чтение слова
const STOP_MARKS = /[ۖ-ۜ۞۩‌‏]/g;
export const stripStops = (s) => s.replace(STOP_MARKS, "").trim();

const isMark = (c) => (c >= "ً" && c <= "ٟ") || c === "ٰ" || (c >= "ۖ" && c <= "ۭ" && c !== "ۥ" && c !== "ۦ") || c === "ۥ" || c === "ۦ";

// 28 букв (+ хамза): базовые формы и их «семья» для транскрипции.
// Запись, как принято в Чечне (образец утвердил автор): без точек и чёрточек под буквами, с палочкой «Ӏ».
// Поэтому ث и س пишутся одинаково «с», ذ и ز: «з»; ص ض ظ отличает от них гласная: «со», «до», «зо».
export const CONS = {
  "ء": "ʼ", "أ": "ʼ", "إ": "ʼ", "ؤ": "ʼ", "ئ": "ʼ", "آ": "ʼ",
  "ب": "б", "ت": "т", "ث": "с", "ج": "дж", "ح": "хь", "خ": "х", "د": "д", "ذ": "з",
  "ر": "р", "ز": "з", "س": "с", "ش": "ш", "ص": "с", "ض": "д", "ط": "тӀ", "ظ": "з",
  "ع": "Ӏ", "غ": "гӀ", "ف": "ф", "ق": "къ", "ك": "к", "ل": "л", "م": "м", "ن": "н", "ه": "хӀ",
  "و": "в", "ي": "й", "ى": "й", "ة": "т",
};
// Гласная в транскрипции зависит от буквы. После семи тяжёлых букв (исти'ля) фатха пишется «о», касра: «ы»;
// после ر с фатхой, тоже «о» (с касрой ر лёгкая: «ри»). Дамма везде «у».
const HEAVY7 = new Set([..."خصضطظغق"]);
const VOWEL_KEY = { a: "a", i: "i", u: "u", fatha: "a", kasra: "i", damma: "u" };
/** Гласная после буквы b; v: a | i | u или fatha | kasra | damma. */
export const vowelRu = (b, v) => { const k = VOWEL_KEY[v]; return k === "a" ? (HEAVY7.has(b) || b === "ر" ? "о" : "а") : k === "i" ? (HEAVY7.has(b) ? "ы" : "и") : "у"; };
/** Слог русскими буквами: буква b с огласовкой v (хамза, одна гласная). */
export const syllRu = (b, v) => (HAMZAS.has(b) ? "" : CONS[b] ?? "") + vowelRu(b, v);
// Удвоение (шадда): у звука из двух знаков удваивается первый, «ттӀ», «ккъ», «ххь»
const GEM = { "дж": "д", "хь": "х", "хӀ": "х", "тӀ": "т", "гӀ": "г", "къ": "к" };
const HAMZAS = new Set(["ء", "أ", "إ", "ؤ", "ئ", "آ"]);
// Какой букве алфавита соответствует символ (для статистики «какие буквы в слове»)
export const BASE_LETTER = { "أ": "ء", "إ": "ء", "ؤ": "ء", "ئ": "ء", "آ": "ء", "ٱ": "ا", "ى": "ا", "ة": "ت" };

const HAMZA_SEAT = { "ى": "ئ", "ي": "ئ", "و": "ؤ" };
/** Разбивает слово на кластеры {b: буква, m: строка знаков}. Татвиль с надстрочным алифом/хамзой становится отдельным «носителем». */
export function clusters(word) {
  const out = [];
  for (const ch of stripStops(word)) {
    if (ch === "آ") { // «алиф с маддой»: в начале, хамза + долгое «а»
      if (!out.length) out.push({ b: "أ", m: M.FATHA });
      out.push({ b: "ا", m: M.MADDAH });
      continue;
    }
    if (isMark(ch)) {
      if (!out.length) out.push({ b: "", m: "" });
      const last = out[out.length - 1];
      // хамза под строкой: تِلۡقَآىِٕ, ٱللُّؤۡلُوِٕ, та же буква, что ئِ и ؤِ (читается хамза, а не «й» и «в»)
      if (ch === M.HAMZA_B && HAMZA_SEAT[last.b]) last.b = HAMZA_SEAT[last.b]; else last.m += ch;
    } else out.push({ b: ch, m: "" });
  }
  return out;
}

const has = (c, ...ms) => ms.some((m) => c.m.includes(m));
const shortV = (c) => (has(c, M.FATHA, M.FATHATAN) ? "a" : has(c, M.KASRA, M.KASRATAN) ? "i" : has(c, M.DAMMA, M.DAMMATAN) ? "u" : "");
const isSukun = (c) => has(c, M.SUKUN, M.SUKUN_Q);
const isTanween = (c) => has(c, M.FATHATAN, M.KASRATAN, M.DAMMATAN) || (has(c, M.MEEM_HI, M.MEEM_LO) && !!shortV(c) && !isSukun(c));

/**
 * Анализ слова: для каждого кластера, роль (consonant | long | silent | carrier) и признаки слова.
 * Слово читается отдельно (как в пословном аудио): с полной огласовкой в конце, хамзат-уль-васль в начале произносится.
 */
export function analyze(word) {
  const cs = clusters(word);
  const f = new Set();
  const letters = new Set();
  const role = new Array(cs.length).fill("consonant");
  const vowel = new Array(cs.length).fill("");
  let prevV = "";
  for (let i = 0; i < cs.length; i++) {
    const c = cs[i];
    const b = c.b;
    const v = shortV(c);
    vowel[i] = v;
    if (has(c, M.ZERO, M.ZERO_OVAL)) { role[i] = "silent"; f.add("silent"); letters.add(BASE_LETTER[b] || b); continue; }
    if (b === " ") { role[i] = "space"; prevV = ""; continue; } // два слова с одной записью чтеца: بَعۡدَ مَا (8:6), إِلۡ يَاسِينَ (37:130)
    if (b === M.TATWEEL || b === "") {
      role[i] = "carrier";
      if (has(c, M.HAMZA_A, M.HAMZA_B)) { role[i] = "consonant"; f.add("hamza"); letters.add("ء"); }
      if (has(c, M.DAGGER)) { f.add("dagger"); f.add("madd"); }
      if (has(c, M.MADDAH)) f.add("maddah");
      if (has(c, M.SHADDA)) f.add("shadda"); // шадда и маленькая йа бывают и на «носителе» (7:196)
      if (has(c, M.SMALL_YA2)) f.add("madd");
      prevV = v || prevV;
      continue;
    }
    letters.add(BASE_LETTER[b] || b);
    if (has(c, M.SMALL_WAW, M.SMALL_YA, M.SMALL_YA2) || b === "ۥ" || b === "ۦ") f.add("sila");
    if (has(c, M.DAGGER)) { f.add("dagger"); f.add("madd"); }
    if (has(c, M.MADDAH)) f.add("maddah");
    if (has(c, M.SHADDA)) f.add("shadda");
    if (isSukun(c)) f.add("sukun");
    if (has(c, M.MEEM_HI, M.MEEM_LO)) f.add("iqlab");
    if (isTanween(c)) f.add("tanween");
    if (v === "a") f.add("fatha"); if (v === "i") f.add("kasra"); if (v === "u") f.add("damma");
    if (HAMZAS.has(b)) f.add("hamza");
    if (b === "ٱ") { role[i] = i === 0 ? "wasl" : "silent"; f.add("wasl"); continue; }
    if (b === "ة") f.add("tamarbuta");
    const bare = !c.m.replace(/[ۖ-ۜٓ]/g, "");
    if (bare) {
      // буква без знаков: долгая гласная; «голая» согласная (в мадинском письме: знак идгама/ихфы) или немая
      if (b === "ا" && i > 0 && isTanween(cs[i - 1])) { role[i] = "silent"; f.add("tanweenAlif"); }
      // هُدًى: буква после танвина сама не звучит. Признаки мадда остаются: по ним слово стоит в уроках о мадде, на остановке здесь долгое «аа»
      else if (b === "ى" && i > 0 && isTanween(cs[i - 1])) { role[i] = "silent"; f.add("madd"); f.add("maqsura"); }
      else if ((b === "ا" || b === "ى") && (prevV === "a")) { role[i] = "long"; vowel[i] = "a"; f.add("madd"); if (b === "ى") f.add("maqsura"); }
      else if (b === "و" && prevV === "u") { role[i] = "long"; vowel[i] = "u"; f.add("madd"); }
      else if ((b === "ي" || b === "ى") && prevV === "i") { role[i] = "long"; vowel[i] = "i"; f.add("madd"); if (b === "ى") f.add("maqsura"); }
      else if (b === "ا" && i === 0) { role[i] = "consonant"; f.add("muqattaat"); }
      // و и ي без знаков после фатхи тоже согласные: عَصَوا۟ «Ӏасов», أَو (83:3) «ав». В بِأَييِّكُمُ (68:6) первая йа слита со второй
      else if (b !== "ا" && b !== "ى" && ((b !== "و" && b !== "ي") || prevV === "a") && !(cs[i + 1] && has(cs[i + 1], M.SHADDA))) { role[i] = "consonant"; vowel[i] = ""; f.add("bareSakin"); prevV = ""; continue; }
      else { role[i] = "silent"; f.add("silent"); }
      if (has(c, M.MADDAH)) f.add("maddah");
      if (role[i] === "long") { prevV = vowel[i]; continue; }
      continue;
    }
    if (isSukun(c) && prevV === "a" && (b === "و" || b === "ي")) f.add("leen");
    // ٱلصَّلَوٰةَ, ٱلرِّبَوٰا۟: вав под маленьким алифом без своей огласовки только подставка, звучит долгое «аа»
    if ((b === "ى" || (b === "و" && !v && !isSukun(c) && !has(c, M.SHADDA))) && has(c, M.DAGGER)) { role[i] = "long"; vowel[i] = "a"; }
    prevV = isSukun(c) ? "" : v;
  }
  const skel = cs.map((c) => c.b).join("").replace(/[ٱأ]/g, "ا");
  if (/^[وفبت]?ا?لله(م)?$/.test(skel) || skel === "لله") f.add("allah");
  return { cs, role, vowel, f, letters };
}

// ---------- Транскрипция ----------
const LONG = { a: "аа", i: "ии", u: "уу" };

// Буквы в начале сур читаются названиями (урок 11.4): الٓمٓ «алиф-ляям-миим»
const LETTER_NAMES = { "ا": "алиф", "ل": "ляям", "م": "миим", "ص": "соод", "ر": "роо", "ك": "кааф", "ه": "хӀаа", "ي": "йаа", "ع": "Ӏайн", "ط": "тӀоо", "س": "сиин", "ح": "хьаа", "ق": "къооф", "ن": "нуун" };
/**
 * С какой гласной начинать слово с «ٱ» (урок 8.2): артикль «а», глагол с постоянной даммой на третьей букве «у», остальные «и».
 * «и» вопреки дамме на письме: имена ٱسۡمُ, ٱبۡنُ, ٱمۡرُؤٌا۟ и глаголы, где дамма временная, от окончания وا: ٱبۡنُوا۟, ٱمۡشُوا۟, ٱقۡضُوٓا۟, ٱمۡضُوا۟, ٱئۡتُوا۟.
 */
const WASL_I = new Set(["سم", "بن", "مر", "مش", "قض", "مض", "ئت"]);
const SUN = "تثدذرزسشصضطظلن";
function waslRu(cs) {
  const n1 = cs[1], n2 = cs[2];
  // ٱلۡتَقَى: лям с сукуном перед «солнечной» буквой корневая, это глагол (у артикля сукуна здесь не бывает)
  if (n1?.b === "ل" && !(isSukun(n1) && n2 && SUN.includes(n2.b))) return "а";
  if (n1 && has(n1, M.SHADDA)) return shortV(n1) === "u" ? "у" : "и"; // ٱتَّقُوا۟, ٱتُّبِعُوا۟: третья буква вторая из удвоенных
  return n2 && shortV(n2) === "u" && !WASL_I.has(n1.b + n2.b) ? "у" : "и";
}

/** Русская транскрипция отдельно прочитанного слова. Особые звуки: особыми знаками (см. легенду в приложении). */
export function translit(word) {
  const { cs, role, f } = analyze(word);
  if (cs.length && cs.every((c) => LETTER_NAMES[c.b] && !shortV(c) && !isSukun(c) && !has(c, M.SHADDA, M.DAGGER))) return cs.map((c) => LETTER_NAMES[c.b]).join("-");
  let out = "";
  const allah = f.has("allah");
  for (let i = 0; i < cs.length; i++) {
    const c = cs[i];
    const r = role[i];
    const b = c.b;
    if (r === "silent") continue;
    if (r === "space") { out += " "; continue; }
    if (r === "carrier") {
      if (has(c, M.SMALL_YA2)) { // маленькая йа: إِبۡرَٰهِـۧمَ «ии»; с касрой она согласная: لِّنُحۡــِۧىَ «линухьйийа», وَلِــِّۧىَ «валиййийа»
        if (shortV(c)) out += (has(c, M.SHADDA) ? "йй" : "й") + "и"; else out = lengthen(out, "i");
        continue;
      }
      if (has(c, M.DAGGER, M.MADDAH)) out = lengthen(out, "a");
      if (has(c, "\u06E8")) out += "н"; // маленькая нун: نُـۨجِى (21:88)
      continue;
    }
    if (r === "wasl") { out += waslRu(cs); continue; }
    if (r === "long") { out = lengthen(out, cs[i].b === "و" ? "u" : (cs[i].b === "ي" || (cs[i].b === "ى" && /[иы]/.test(lastVowel(out)))) ? "i" : "a"); continue; }
    if (r === "consonant" && b === "ا") { out += "а"; continue; }
    // согласный
    let cons = b === M.TATWEEL || b === "" ? "ʼ" : CONS[b] ?? "";
    if (HAMZAS.has(b) || (b === M.TATWEEL && has(c, M.HAMZA_A, M.HAMZA_B))) cons = out === "" ? "" : "ʼ";
    if (b === "ة" && !shortV(c)) cons = "хӀ";
    if (has(c, M.MEEM_HI) && b === "ن" && !shortV(c)) cons = "м"; // икляб внутри слова: نۢب → «мб»
    const shadda = has(c, M.SHADDA);
    const vv = shortV(c);
    if (shadda && cons && out) out += GEM[cons] ?? cons;
    out += cons;
    if (has(c, M.SMALL_YA) && has(c, M.KASRA) && has(c, M.FATHA)) { out += vowelRu(b, "i") + "йа"; continue; } // ءَاتَىٰنِۦَ (27:36) «аатаанийа»
    if (isTanween(c)) { out += vowelRu(b, vv) + "н"; continue; }
    if (vv) out += vowelRu(b, vv);
    if (has(c, "\u06EA")) out += "е"; // имала: مَجۡر۪ىٰهَا (11:41), единственная у Хафса
    if (has(c, M.HAMZA_A) && !HAMZAS.has(b) && b !== M.TATWEEL && b !== "") { out += "ʼ"; continue; } // хамза без своей буквы: فَٱدَّٰرَٰٔۡتُمۡ (2:72)
    if (has(c, M.DAGGER)) out = lengthen(out, "a");
    if (has(c, M.SMALL_WAW)) out = lengthen(out, "u");
    if (has(c, M.SMALL_YA, M.SMALL_YA2)) out = lengthen(out, "i");
    if (b === "ۥ") out = lengthen(out, "u");
  }
  // имя Аллаха: «а» долгая; лям тяжёлая («о») везде, кроме места после касры
  if (allah) out = out.replace(/(.?)лла+хӀ/, (m, p) => p + (p === "и" ? "ллаахӀ" : "ллоохӀ"));
  return out;
}
const lastVowel = (s) => { const m = s.match(/[аиуоые]$/); return m ? m[0] : ""; };
function lengthen(s, v) {
  const lv = lastVowel(s);
  if (lv && lv.repeat(2) === s.slice(-2)) return s; // уже долгая
  if (lv) return s + lv;
  return s + LONG[v];
}

/**
 * Естественный мадд в слове аята. next: следующее слово (пусто: слово последнее, на нём остановка).
 * Разметка data/q цветом отмечает только маленькие алиф, вав и йа, поэтому ответ упражнения считаем по самим буквам (аудит 2026-12-30).
 * Возвращает { hits, soft }: hits, номера букв мадда в clusters(word); soft, мадд зависит от чтения, и такой аят для вопроса не годится:
 * долгая перед «ٱ» следующего слова (слитно выпадает), долгая перед последней буквой аята и маленькие ۥ ۦ на остановке, фатхатан на остановке,
 * имя Аллаха (долгая звучит, но в письме её нет).
 */
export function naturalMadd(word, next = "") {
  const { cs, role, f } = analyze(word), hits = [];
  let soft = f.has("allah");
  const sounds = (k) => role[k] !== "silent" && role[k] !== "space";
  for (let i = 0; i < cs.length; i++) {
    const c = cs[i], small = has(c, M.DAGGER, M.SMALL_WAW, M.SMALL_YA, M.SMALL_YA2);
    let j = i + 1; while (j < cs.length && !sounds(j)) j++;
    const last = j >= cs.length;
    if (!next && last && isTanween(c) && shortV(c) === "a" && c.b !== "ة") { soft = true; continue; } // мадд иваз
    if (!(role[i] === "long" || small) || has(c, M.MADDAH)) continue;
    if (last) {
      if (next ? /^[ٱءأإ]/.test(next) : small && c.b === "ه") soft = true; else hits.push(i);
      continue;
    }
    if (isSukun(cs[j]) || has(cs[j], M.SHADDA) || HAMZAS.has(cs[j].b) || has(cs[j], M.HAMZA_A, M.HAMZA_B)) { soft = true; continue; }
    let k = j + 1; while (k < cs.length && !sounds(k)) k++;
    if (!next && k >= cs.length) soft = true; else hits.push(i); // долгая перед последней буквой аята: мадд арид
  }
  return { hits, soft };
}
/**
 * Что происходит с концом слова на остановке (вакф):
 *   ta     та марбута → «хӀ»                          an     фатхатан → долгое «аа» (عَلِيمًا, سَبِيلَۢا, هُدًى)
 *   tan    дамматан, касратан не звучат               sila   маленькая ۥ или ۦ после هـ уходит вместе с огласовкой (رَبُّهُۥ)
 *   madd   و после даммы, ي после касры становятся долгой гласной (وَهُوَ, فَهِىَ)
 *   vowel  последняя огласовка уходит                 oval   алиф с ۠ на остановке звучит (أَنَا۠)
 *   long   долгая гласная остаётся (مِنۡهَا, بِمَا, قَالُوا۟, عَلَىٰ)      none   слово и так кончается сукуном
 * null: буквы в начале сур, их читают названиями.
 */
export function waqfKind(d) {
  const { cs, role } = analyze(d);
  if (!cs.some((c) => shortV(c))) return null;
  let i = cs.length - 1;
  // алиф и ى после танвина, алиф с кружком после вава: сами не звучат
  if (i > 0 && (cs[i].b === "ا" || cs[i].b === "ى") && !shortV(cs[i]) && (isTanween(cs[i - 1]) || has(cs[i], M.ZERO))) i--;
  const c = cs[i], v = shortV(c), before = i ? shortV(cs[i - 1]) : "";
  // يُحۡــِۧىَ, ءَاتَىٰنِۦَ: маленькая йа с огласовкой. На 27:36 остановка у Хафса бывает двух видов, поэтому подписи нет
  if ((i && has(cs[i - 1], M.SMALL_YA2)) || (has(c, M.SMALL_YA) && has(c, M.FATHA))) return null;
  if (c.b === "ا" && has(c, M.ZERO_OVAL)) return "oval";
  if (role[i] === "long" || (role[i] === "carrier" && has(c, M.DAGGER))) return "long";
  if (!v) return "none";
  if (c.b === "ة") return "ta";
  if (isTanween(c)) return v === "a" ? "an" : "tan";
  if (c.b === "ه" && has(c, M.SMALL_WAW, M.SMALL_YA)) return "sila";
  if (has(c, M.DAGGER, M.SMALL_WAW, M.SMALL_YA, M.SMALL_YA2)) return "long";
  if (!has(c, M.SHADDA) && ((c.b === "و" && before === "u") || ((c.b === "ي" || c.b === "ى") && before === "i"))) return "madd";
  return "vowel";
}
/** Чтение слова на остановке по его чтению tr. Сверяет tools/quran-check.mjs: то же слово, записанное с сукуном на конце. */
export function waqfTr({ d, tr }) {
  switch (waqfKind(d)) {
    case null: return null;
    case "ta": return tr.replace(/т[аиу]н?$/, "хӀ");
    case "an": return tr.replace(/([ао])н$/, "$1$1");
    case "tan": return tr.replace(/[уиы]н$/, "");
    case "sila": return tr.replace(/(уу|ии)$/, "");
    case "madd": return tr.replace(/ва$/, "у").replace(/([иы])йа$/, "$1$1");
    case "vowel": return tr.replace(/[аиуоы]$/, "");
    case "oval": return tr.replace(/([ао])$/, "$1$1");
    default: return tr;
  }
}
/** Почему слово на остановке читается так: одна фраза для урока и подписи под словом. */
export const WAQF_WHY = {
  ta: "Буква ة на остановке звучит «хӀ».",
  an: "Фатхатан на остановке звучит долгим «аа».",
  tan: "Танвин на остановке не звучит.",
  sila: "Маленькая ۥ или ۦ после هـ на остановке не звучит: остаётся «хӀ».",
  madd: "Последняя огласовка уходит, а و после даммы и ي после касры звучат долгой гласной.",
  vowel: "Последняя огласовка на остановке не звучит.",
  long: "Долгая гласная в конце слова на остановке остаётся.",
  oval: "Этот алиф звучит только на остановке.",
  none: "Последняя буква уже с сукуном: на остановке ничего не меняется.",
};

// ---------- Уровни слов для учебных этапов ----------
// Слово подходит этапу, если в нём нет ничего, что ещё не пройдено.
export const LEVELS = ["fatha", "kasra", "damma", "tanween", "madd", "sukun", "shadda", "full"];
const LEVEL_ALLOWED = {
  fatha: ["fatha", "hamza"],
  kasra: ["fatha", "kasra", "hamza"],
  damma: ["fatha", "kasra", "damma", "hamza"],
  tanween: ["fatha", "kasra", "damma", "hamza", "tanween", "tanweenAlif", "tamarbuta"],
  madd: ["fatha", "kasra", "damma", "hamza", "tanween", "tanweenAlif", "tamarbuta", "madd", "dagger", "maqsura", "sila"],
  sukun: ["fatha", "kasra", "damma", "hamza", "tanween", "tanweenAlif", "tamarbuta", "madd", "dagger", "maqsura", "sila", "sukun", "leen"],
  shadda: ["fatha", "kasra", "damma", "hamza", "tanween", "tanweenAlif", "tamarbuta", "madd", "dagger", "maqsura", "sila", "sukun", "leen", "shadda"],
};
/** Самый ранний этап, на котором слово можно читать; "full": нужны особые правила (васль, немые буквы, мадда и т.п.). */
export function levelOf(f) {
  for (const L of LEVELS.slice(0, -1)) {
    const ok = [...f].every((x) => LEVEL_ALLOWED[L].includes(x));
    if (ok) return L;
  }
  return "full";
}

// ---------- Танвин как в мусхафе (3.7.0) ----------
// Две чёрточки ровно (ـٌ): дальше горловая буква или хамзат-уль-васль, «н» звучит ясно. Ступенькой (ـࣱ): дальше другая буква,
// там идгам или ихфа. Перед ب в тексте уже стоит маленькая мим (ـُۢ). В конце аята решает первая буква следующего аята.
// Данные хранят один вид (ـً ـٌ ـٍ): по нему считаются транскрипция и правила. Ступенька появляется только при выводе на экран.
// Сверено с мусхафом Комплекса короля Фахда: все 8893 танвина (tools/quran-check.mjs, образец tools/qdata/tanvin.txt).
const STEP = { [M.FATHATAN]: "\u08F0", [M.DAMMATAN]: "\u08F1", [M.KASRATAN]: "\u08F2" };
const CLOSED = Object.fromEntries(Object.entries(STEP).map(([a, b]) => [b, a]));
const STEP_RE = /[\u08F0-\u08F2]/g;
const CLEAR_NEXT = new Set([..."ءأإؤئآاٱهعحغخب"]);
/** Слово аята для показа: танвин ступенькой, если этого требует следующее слово next (можно с разметкой цветов). Нет next: слово отдельно, как есть. */
export function tanwinForm(w, next) {
  const first = next && next.replace(/\[[a-zA-Z]/g, "").match(/[ء-غف-يٱ]/)?.[0];
  return !first || CLEAR_NEXT.has(first) ? w : w.replace(/[\u064B-\u064D]/g, (c) => STEP[c]);
}
export const hasStep = (s) => /[\u08F0-\u08F2]/.test(s);
/** Ступенька знаками другого набора (map) или обычным танвином. */
export const mapStep = (s, map = CLOSED) => s.replace(STEP_RE, (c) => map[c]);

// ---------- Связность букв через границу <span> (см. checkShaping в ui.js; этим же пользуется tools/pages.mjs) ----------
export const ZWJ = "‍";
export const isMarkCh = (c) => /[ؐ-ًؚ-ٰٟۖ-ۜ۟-۪ۤۧۨ-ۭ\u08F0-\u08F2]/.test(c);
/** Одна буква Йа (с огласовками, на чёрточке, в форме буквы), без других букв. Шрифт «Мадина» пишет её отдельно и в конце слова
 *  без точек, как в мусхафе; в азбуке, вопросах и слогах её показываем с точками (класс ya-dots), иначе ученик путает её с ى. */
export const loneYa = (s) => [...s].filter((c) => !isMarkCh(c) && c !== "ـ" && c !== ZWJ).join("") === "ي";
export const JOIN_NEXT = /[ئبت-خس-غـ-هىيٮٯ]/; // ب ت … ي, татвиль: соединяются и со следующей буквой
export const JOIN_PREV = /[آ-إاةد-زوٱ]/; // ا د ذ ر ز و ة ٱ: только с предыдущей

/** Переносит границы кусочков [текст, класс] между целыми буквами и склеивает соседей соединителем ZWJ. */
export function glue(parts) {
  const cl = []; // буква со знаками → класс: своей буквы, а если его нет, цветного знака
  for (const [t, c] of parts) for (const ch of t) {
    const last = cl[cl.length - 1];
    if (last && (isMarkCh(ch) || ch === ZWJ || (last.t[0] === "ل" && /[آأإاٱ]/.test(ch)))) { last.t += ch; last.c ||= c; }
    else cl.push({ t: ch, c });
  }
  const runs = [];
  for (const x of cl) {
    const r = runs[runs.length - 1];
    if (r && r.c === x.c) { r.t += x.t; r.last = x.t[0]; } else runs.push({ t: x.t, c: x.c, first: x.t[0], last: x.t[0] });
  }
  for (let i = 1; i < runs.length; i++) {
    if (JOIN_NEXT.test(runs[i - 1].last) && (JOIN_NEXT.test(runs[i].first) || JOIN_PREV.test(runs[i].first))) { runs[i - 1].t += ZWJ; runs[i].t = ZWJ + runs[i].t; }
  }
  return runs.map((r) => [r.t, r.c]);
}
