// Слияние двух копий прогресса (устройство и облако, 2026-11-10). Правило: ничего пройденного не теряется.
// Основа: копия, которую меняли позже (настройки, профиль, всё незнакомое). Из другой добавляется пройденное:
// уроки и суры (лучший результат), опыт, дни, повторения, награды, закладки, чтение.

const isMap = (x) => !!x && typeof x === "object" && !Array.isArray(x);
const copy = (x) => JSON.parse(JSON.stringify(x));
const num = (x) => (typeof x === "number" && isFinite(x) ? x : 0);

/** Урок или сура: пройденный лучше непройденного, дальше лучшее по каждому числу. */
function betterLesson(x, y) {
  if (!isMap(x)) return y;
  if (!isMap(y)) return x;
  if (!!x.done !== !!y.done) return x.done ? x : y;
  const out = { ...((num(y.at) > num(x.at)) ? y : x) };
  for (const k of ["stars", "best", "n", "at"]) out[k] = Math.max(num(x[k]), num(y[k]));
  if (x.skipped !== y.skipped) out.skipped = !!(x.skipped && y.skipped); // пройден по-настоящему хотя бы в одной копии
  return out;
}

/** По каждому ключу словаря: pick(a, b) выбирает, что оставить. */
function each(a, b, pick) {
  const out = isMap(a) ? copy(a) : {};
  if (!isMap(b)) return out;
  for (const [k, v] of Object.entries(b)) out[k] = k in out ? pick(out[k], v) : copy(v);
  return out;
}
const later = (field) => (x, y) => (num(y?.[field]) > num(x?.[field]) ? y : x);

/**
 * Список с полем id: объединение. Одна запись в обеих копиях: остаётся та, которую меняли позже (t), иначе из основной копии.
 * gone: следы удалений { id: когда } (3.6.0). Удалённое на одном устройстве не возвращается с другого; правили уже после удаления: остаётся.
 */
function unionById(main, other, gone) {
  const out = Array.isArray(main) ? copy(main) : [];
  const at = new Map(out.map((x, i) => [x && x.id, i]));
  for (const x of Array.isArray(other) ? other : []) {
    if (!x || !x.id) continue;
    if (!at.has(x.id)) { at.set(x.id, out.length); out.push(copy(x)); }
    else if (num(x.t) > num(out[at.get(x.id)].t)) out[at.get(x.id)] = copy(x);
  }
  return out.filter((x) => !(x && gone[x.id] >= (num(x.t) || num(x.at))));
}

const day = (d) => Date.parse(d + "T00:00:00Z") / 86400000;
/** Серия дней: отрезки с двух устройств, которые пересекаются или стоят встык, складываются в один. */
function unionStreak(a, b) {
  const best = Math.max(num(a.best), num(b.best));
  const [x, y] = (b.last || "") > (a.last || "") || (b.last === a.last && num(b.cur) > num(a.cur)) ? [b, a] : [a, b]; // x: поздний
  let cur = num(x.cur);
  if (x.last && y.last && cur > 0 && num(y.cur) > 0 && day(y.last) >= day(x.last) - cur) cur = Math.max(cur, day(x.last) - (day(y.last) - num(y.cur)));
  return { cur, best: Math.max(best, cur), last: x.last || "" };
}
/** День чтения на двух устройствах: страницы складываются без повторов, время берётся большее. */
function unionReading(x, y) {
  if (!isMap(x)) return y;
  if (!isMap(y)) return x;
  const px = Array.isArray(x.pp) ? x.pp : [], py = Array.isArray(y.pp) ? y.pp : [], pp = [...new Set([...px, ...py])].sort((p, q) => p - q);
  const out = { ...x, ms: Math.max(num(x.ms), num(y.ms)), pages: pp.length + Math.max(num(x.pages) - px.length, num(y.pages) - py.length) };
  if (pp.length) out.pp = pp;
  return out;
}

/**
 * a и b: две копии прогресса, aAt и bAt: когда их меняли. Возвращает новую копию, обе исходные не трогает.
 */
export function mergeStates(a, b, aAt = 0, bAt = 0) {
  if (!isMap(a)) return copy(b);
  if (!isMap(b)) return copy(a);
  const [main, other] = num(bAt) > num(aAt) ? [b, a] : [a, b];
  const s = copy(main);
  s.lessons = each(main.lessons, other.lessons, betterLesson);
  s.surahs = each(main.surahs, other.surahs, betterLesson);
  s.xp = Math.max(num(a.xp), num(b.xp));
  s.days = each(main.days, other.days, (x, y) => Math.max(num(x), num(y)));
  s.sessions = each(main.sessions, other.sessions, (x, y) => Math.max(num(x), num(y)));
  s.streak = unionStreak(isMap(a.streak) ? a.streak : {}, isMap(b.streak) ? b.streak : {});
  s.srs = each(main.srs, other.srs, later("last"));
  s.hard = each(main.hard, other.hard, later("last"));
  s.stats = each(main.stats, other.stats, (x, y) => Math.max(num(x), num(y)));
  s.badges = each(main.badges, other.badges, (x, y) => Math.min(num(x) || num(y), num(y) || num(x))); // награда с первой даты
  const gone = each(main.gone, other.gone, (x, y) => Math.max(num(x), num(y)));
  if (isMap(main.gone) || isMap(other.gone)) s.gone = gone;
  s.marks = unionById(main.marks, other.marks, gone);
  s.markGroups = unionById(main.markGroups, other.markGroups, gone);
  if (isMap(main.reads) || isMap(other.reads)) s.reads = each(main.reads, other.reads, (x, y) => Math.max(num(x), num(y))); // «Сура прочитана»
  if (isMap(other.reading) && num(other.reading.at) > num(main.reading?.at)) s.reading = copy(other.reading); // место чтения: где читали последним
  if (isMap(main.qread) || isMap(other.qread)) {
    const qa = isMap(main.qread) ? main.qread : {}, qb = isMap(other.qread) ? other.qread : {};
    s.qread = {
      ...copy(qa),
      days: each(qa.days, qb.days, unionReading),
      goals: Math.max(num(qa.goals), num(qb.goals)),
    };
  }
  if (isMap(s.profile) && isMap(other.profile)) {
    s.profile.onboarded = !!(s.profile.onboarded || other.profile.onboarded);
    if (other.profile.created && (!s.profile.created || other.profile.created < s.profile.created)) s.profile.created = other.profile.created;
    if (!s.profile.name && other.profile.name) s.profile.name = other.profile.name;
  }
  return s;
}

/** Одинаковы ли две копии. Порядок полей не важен: у двух устройств он разный. */
export function same(a, b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== "object" || typeof b !== "object" || Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a).filter((k) => a[k] !== undefined), kb = Object.keys(b).filter((k) => b[k] !== undefined);
  return ka.length === kb.length && ka.every((k) => same(a[k], b[k]));
}

/** Есть ли в копии что беречь: пройденный урок, сура, опыт или закладка. */
export const hasProgress = (s) => isMap(s) && (num(s.xp) > 0 || Object.keys(s.lessons || {}).length > 0 || Object.keys(s.surahs || {}).length > 0 || (s.marks || []).length > 0);
