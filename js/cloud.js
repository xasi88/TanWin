// Облако прогресса (Firebase tanwin, 2026-11-10): один прогресс в Telegram, на сайте и в установленном приложении.
// Вход: в Telegram сам, по подписи Telegram; на сайте кнопкой «Привязать Telegram» (код через бота). Пропуск выдаёт
// бот (bot/src/index.js), дальше Firebase продлевает вход сам. Прогресс идёт прямо в Firebase (REST, без библиотек),
// не через бота: из России без VPN Cloudflare обрывает большие запросы.
// Документ progress/<uid>: data (прогресс строкой JSON), at (когда записан), v (версия). Правила: firestore.rules.
import { store } from "./store.js";
import { inTelegram, initData } from "./tg.js";
import { mergeStates, hasProgress, same } from "./merge.js";
import { toast, h, modal } from "./ui.js";
import { APP_VERSION } from "./version.js";

const BOT = "https://tanwin-bot.gmarbigm.workers.dev";
const KEY = "AIzaSyD5Vosjj70_ahkb48dYhfgfBMcvJugKx4E"; // открытый ключ веб-приложения Firebase: доступ решают правила базы
const DOC = "https://firestore.googleapis.com/v1/projects/tanwin/databases/(default)/documents/progress/";
const META = "tanwin.cloud"; // { uid, refresh, syncedAt, dirty, localAt, okAt }
const PAUZA = 4000; // запись в облако не чаще раза в 4 секунды

const LINK = "tanwin.link"; // начатая привязка { kod, at, go }: переживает уход с экрана и перезапуск приложения
const LINK_LIFE = 15 * 60000; // бот ждёт «Да» 10 минут, запас на возвращение в TanWin

let meta = {}, metaRaw = "";
// Два окна одного браузера делят запись о сверке: перед каждым решением берём свежую (3.5.3).
function readMeta() {
  try { const raw = localStorage.getItem(META); if (raw && raw !== metaRaw) { meta = JSON.parse(raw) || {}; metaRaw = raw; } } catch {}
}
const saveMeta = () => { const raw = JSON.stringify(meta); try { localStorage.setItem(META, raw); metaRaw = raw; } catch {} };
readMeta();
// Чей прогресс на этом устройстве (3.6.0): { uid, syncedAt, localAt }. Остаётся и после «Отвязать»: иначе прогресс одного человека
// уходил в облако другого, который привязал свой Telegram на том же планшете (аудит 2026-12-30).
const OWNER = "tanwin.owner";
const owner = () => { try { return JSON.parse(localStorage.getItem(OWNER)) || {}; } catch { return {}; } };
const setOwner = (o) => { try { localStorage.setItem(OWNER, JSON.stringify(o)); } catch {} };
/** Запись о сверке вот-вот сотрут: запомнить, чья она и где остановилась. */
const keepOwner = () => { if (meta.uid) setOwner({ uid: meta.uid, syncedAt: meta.syncedAt, localAt: meta.localAt }); };
if (meta.uid && !owner().uid) keepOwner(); // до 3.6.0 владельца не записывали
const isLinked = () => !!meta.refresh || inTelegram;

let link = null;
try { link = JSON.parse(localStorage.getItem(LINK)); } catch {}
if (!link?.kod || Date.now() - link.at > LINK_LIFE) link = null;
const saveLink = () => { try { if (link) localStorage.setItem(LINK, JSON.stringify(link)); else localStorage.removeItem(LINK); } catch {} };

// Состояние для экрана настроек: off (не привязано), sync, ok, error
let status = meta.refresh ? "ok" : "off";
const listeners = new Set();
export const onCloud = (f) => { listeners.add(f); return () => listeners.delete(f); };
const setStatus = (s) => { status = s; listeners.forEach((f) => f(s)); };
/** link: начатая привязка { kod, url, go: Telegram уже открывали, fail: бот не отвечает } или null. */
export const cloudInfo = () => ({ status, linked: isLinked(), okAt: meta.okAt || 0, link: link && !isLinked() ? { ...link, url: "https://t.me/tanwin88_bot?start=svyaz_" + link.kod } : null });

function tgUid() {
  try { const u = JSON.parse(new URLSearchParams(initData).get("user") || "null"); return u && u.id ? "tg-" + u.id : ""; } catch { return ""; }
}

async function post(url, telo, form = false) {
  const r = await fetch(url, form
    ? { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: telo }
    : { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(telo) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error("облако: " + r.status); e.code = j.oshibka || j.error?.message || r.status; throw e; }
  return j;
}
// Запрос к боту: тело строкой без content-type, браузер не шлёт предварительный запрос (как в Рамбургере)
async function bot(put, telo) {
  const r = await fetch(BOT + put, { method: "POST", body: JSON.stringify(telo) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error("бот: " + r.status); e.code = j.oshibka || "sboj"; throw e; }
  return j;
}

let idToken = "", idExp = 0;
/** Пропуск Firebase из пропуска бота. */
async function signIn(customToken) {
  const j = await post("https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=" + KEY, { token: customToken, returnSecureToken: true });
  idToken = j.idToken; idExp = Date.now() + (Number(j.expiresIn) || 3600) * 1000 - 60000;
  // номер человека есть только внутри пропуска (поле user_id)
  const uid = JSON.parse(atob(j.idToken.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).user_id;
  if (meta.uid && meta.uid !== uid) { keepOwner(); meta = {}; } // другой человек Telegram: прошлое слияние не в счёт
  Object.assign(meta, { uid, refresh: j.refreshToken });
  saveMeta();
}
async function token() {
  if (idToken && Date.now() < idExp) return idToken;
  if (inTelegram && meta.uid !== tgUid()) {
    await signIn((await bot("/vhod", { d: initData })).token);
    return idToken;
  }
  if (!meta.refresh) throw Object.assign(new Error("нет входа"), { code: "off" });
  try {
    const j = await post("https://securetoken.googleapis.com/v1/token?key=" + KEY, "grant_type=refresh_token&refresh_token=" + encodeURIComponent(meta.refresh), true);
    idToken = j.id_token; idExp = Date.now() + (Number(j.expires_in) || 3600) * 1000 - 60000;
    if (!isLinked()) throw Object.assign(new Error("отвязали"), { code: "off" }); // пока ждали ответ, нажали «Отвязать»
    meta.refresh = j.refresh_token; saveMeta();
  } catch (e) {
    if (inTelegram) { await signIn((await bot("/vhod", { d: initData })).token); return idToken; }
    throw e;
  }
  return idToken;
}

const auth = (t) => ({ authorization: "Bearer " + t });
async function readDoc(uid, t) {
  const r = await fetch(DOC + uid, { headers: auth(t) });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error("облако: чтение " + r.status);
  const j = await r.json(), f = j.fields || {};
  return { at: Number(f.at?.integerValue) || 0, data: f.data?.stringValue || "", time: j.updateTime || "" };
}
/** Лёгкий вопрос облаку: когда записывали в последний раз. Сам прогресс не скачивается. */
async function readAt(uid, t) {
  const r = await fetch(DOC + uid + "?mask.fieldPaths=at", { headers: auth(t) });
  if (r.status === 404) return 0;
  if (!r.ok) throw new Error("облако: чтение " + r.status);
  return Number((await r.json()).fields?.at?.integerValue) || 0;
}
/** Запись. was: что прочитали перед ней (null: записи не было); облако с тех пор изменилось: возвращает false, ничего не затёрто. was не передан: запись без условия. */
async function writeDoc(uid, t, data, at, was) {
  const cond = was === undefined ? "" : was === null ? "?currentDocument.exists=false" : was.time ? "?currentDocument.updateTime=" + encodeURIComponent(was.time) : "";
  const r = await fetch(DOC + uid + cond, {
    method: "PATCH", headers: { ...auth(t), "content-type": "application/json" },
    body: JSON.stringify({ fields: { data: { stringValue: data }, at: { integerValue: String(at) }, v: { stringValue: APP_VERSION } } }),
  });
  if (r.ok) return true;
  if (cond && [400, 404, 409, 412].includes(r.status)) return false;
  throw new Error("облако: запись " + r.status);
}

let applying = false;
function apply(s, keep) {
  applying = true;
  try { store.cloudApply(s, keep); } finally { applying = false; }
  // Экран рисуется заново с новым прогрессом, прокрутка остаётся (app.js, route). Урок, чтение, открытое окно и ввод текста не прерываем:
  // они возьмут новое на следующем экране.
  if (!busyScreen() && !document.querySelector("#modal-root .modal-wrap") && !document.activeElement?.matches?.("input, textarea")) dispatchEvent(new Event("tanwin-cloud"));
}
const busyScreen = () => document.body.classList.contains("study") || document.body.classList.contains("fullscreen");

// ---------- Другой человек на том же устройстве ----------
/** Другой Telegram вошёл здесь впервые: открыть его прогресс или это тот же человек с двумя Telegram. true: сложить. Закрыли окно: не складываем. */
const askWhose = (s) => new Promise((res) => {
  const n = Object.values(s.lessons || {}).filter((x) => x?.done).length;
  let sum = false;
  modal((close) => h("div.confirm", null,
    h("h3", null, "Открыть ваш прогресс?"),
    h("p", null, `На этом устройстве уже учились с другим Telegram${n ? ` (пройдено уроков: ${n})` : ""}. Тот прогресс не пропадёт: он останется здесь отложенным и вернётся, когда тот человек войдёт со своим Telegram.`),
    h("div.row.end.wrap", null,
      h("button.btn.primary", { type: "button", onclick: () => close() }, "Открыть мой"),
      h("button.btn.ghost", { type: "button", onclick: () => { sum = true; close(); } }, "Это тоже я, сложить"))),
  { onClose: () => res(sum) });
});
/** Прогресс на устройстве должен быть вошедшего человека (uid). Чужой откладывается целиком и в облако uid не попадает. */
async function settle(uid) {
  const was = owner();
  store.sync();
  const s = store.get();
  if (was.uid === uid) return "";
  if (!was.uid || !(hasProgress(s) || s.profile?.name)) { setOwner({ uid }); return ""; }
  if (!store.asideOf(uid) && await askWhose(s)) { setOwner({ uid }); return "sum"; }
  applying = true;
  let next;
  try { next = store.swapPerson(was.uid, uid, { syncedAt: was.syncedAt, localAt: was.localAt }); } finally { applying = false; }
  if (!next) { toast("На устройстве нет места, чтобы отложить прежний прогресс. Освободите память и откройте TanWin снова.", 7000); throw new Error("облако: прогресс не отложен"); }
  setOwner({ uid });
  meta = { ...(meta.uid === uid ? { uid, refresh: meta.refresh } : {}), ...(next.sync || {}), dirty: true };
  saveMeta();
  if (!busyScreen()) dispatchEvent(new Event("tanwin-cloud"));
  return "own";
}

let busy = null, again = false, lastCheck = 0, whose = "";
/** Сверка с облаком: взять новое из облака, отдать своё, при правках с двух сторон слить. */
export function sync() {
  if (busy) { again = true; return busy; }
  readMeta();
  // не привязано: молчим. До 3.5.3 сверка шла и после «Отвязать»: возвращение из Telegram стирало с экрана число для сверки
  if (!isLinked()) { if (status !== "off") setStatus("off"); return Promise.resolve(); }
  busy = (async () => {
    setStatus("sync");
    lastCheck = Date.now();
    const t = await token();
    whose = await settle(meta.uid);
    // между чтением и записью успело записать другое устройство: читаем снова и сливаем. Последняя попытка пишет без условия.
    for (let n = 1; !(await round(t, n < 5)); n++);
    setStatus(isLinked() ? "ok" : "off");
  })().catch((e) => {
    setStatus(e.code === "off" ? "off" : "error");
    if (e.code !== "off") console.warn(e);
  }).finally(() => {
    busy = null;
    if (again) { again = false; later(); }
  });
  return busy;
}
/** Один круг: прочитать облако, решить, записать. false: облако изменилось под рукой, нужен ещё круг. */
async function round(t, careful) {
  const uid = meta.uid, mark = meta.localAt || 0;
  const cloud = await readDoc(uid, t);
  store.sync(); readMeta(); // пока читали, другое окно могло записать своё
  if (!isLinked()) return true;
  let push = !!meta.dirty, at = cloud?.at || 0;
  if (!cloud?.data) push = true;
  else if (cloud.at !== meta.syncedAt) {
    const remote = JSON.parse(cloud.data), local = store.get(), first = meta.syncedAt == null;
    if (first || meta.dirty) {
      // Правки с двух сторон: настройки от копии, которую меняли позже. Первая привязка: от копии, где пройдено больше,
      // прежний прогресс устройства можно вернуть.
      const m = first ? mergeStates(local, remote, local.xp, remote.xp) : mergeStates(local, remote, meta.localAt || 0, cloud.at);
      if (!same(m, local)) apply(m, first && hasProgress(local));
      push = !same(store.get(), remote);
    } else { apply(remote, false); push = false; }
  }
  if (push) {
    at = Date.now();
    if (!(await writeDoc(uid, t, JSON.stringify(store.get()), at, careful ? cloud : undefined))) {
      readMeta(); meta.dirty = true; saveMeta();
      return false;
    }
  }
  readMeta();
  if (!isLinked()) return true; // отвязали, пока шла запись
  Object.assign(meta, { syncedAt: at, dirty: (meta.localAt || 0) !== mark, okAt: Date.now() }); // правка во время сверки: запишется следующей
  if (meta.dirty) again = true;
  saveMeta();
  return true;
}

let timer = 0;
function later() { clearTimeout(timer); timer = setTimeout(sync, PAUZA); }

/** Не записало ли другое устройство новое? Лёгкий вопрос, полная сверка только когда есть что взять или отдать. */
async function check() {
  readMeta();
  if (busy || !isLinked() || navigator.onLine === false) return;
  if (meta.dirty || meta.syncedAt == null || !meta.uid) return sync();
  lastCheck = Date.now();
  try {
    if ((await readAt(meta.uid, await token())) !== meta.syncedAt) return sync();
    meta.okAt = Date.now(); saveMeta();
    if (!busy) setStatus("ok");
  } catch { /* нет связи: спросим позже */ }
}

// ---------- Привязка Telegram на сайте ----------
// Код привязки (16 случайных знаков) придумывает сам сайт (2026-11-10). Сначала человек видит число, потом открывает Telegram
// (решение автора 2026-12-30): в боте он уже знает ответ и не бегает между окнами.
/** Шаг 1: код и число на экране. */
export function linkStart() {
  const b = crypto.getRandomValues(new Uint8Array(16));
  link = { kod: Array.from(b, (x) => "abcdefghijklmnopqrstuvwxyz0123456789"[x % 36]).join(""), at: Date.now() };
  saveLink(); setStatus("off");
}
/** Шаг 2: человек открыл Telegram, ждём его «Да» в боте. */
export function linkOpened() {
  if (!link) return;
  link.go = true; saveLink(); setStatus("off");
  waitLink();
}
export function linkCancel() { link = null; saveLink(); wake(); setStatus(isLinked() ? status : "off"); }

let waiting = false, wake = () => {};
const pause = (ms) => new Promise((ok) => { const t = setTimeout(ok, ms); wake = () => { clearTimeout(t); ok(); }; });
/** Ждёт «Да» на любом экране. Бота спрашиваем, только пока TanWin на виду: ответ «ещё нет» Cloudflare помнит до минуты,
 *  и лишний вопрос до «Да» задерживал бы привязку. */
async function waitLink() {
  if (waiting) return;
  waiting = true;
  let fails = 0;
  try {
    while (link) {
      await pause(3000);
      if (!link) break;
      readMeta();
      if (isLinked()) { link = null; saveLink(); listen(); sync(); break; } // привязало другое окно TanWin
      if (Date.now() - link.at > LINK_LIFE) { linkCancel(); toast("Время вышло. Нажмите «Привязать» ещё раз.", 5000); break; }
      if (document.visibilityState !== "visible") continue;
      const { kod } = link;
      const j = await bot("/kod-proverka", { kod }).catch(() => null);
      if (link?.kod !== kod) continue; // отменили или начали заново
      fails = j ? 0 : fails + 1;
      if (!!link.fail !== fails > 2) { link.fail = fails > 2; setStatus("off"); }
      if (j?.token) { await linked(j.token); break; }
    }
  } finally { waiting = false; }
}
/** Бот сказал «Да»: входим и сливаем прогресс. */
async function linked(customToken) {
  link = null; saveLink();
  keepOwner(); meta = {}; saveMeta(); // новая привязка: первая сверка сольёт прогресс устройства и облака
  for (let n = 0; ; n++) {
    try { await signIn(customToken); break; }
    catch { if (n === 2) { setStatus("off"); toast("Нет связи с облаком. Проверьте интернет и нажмите «Привязать» ещё раз.", 5000); return; } await pause(2000); }
  }
  listen();
  await sync();
  toast(status === "error" ? "Telegram привязан. Прогресс подтянется, когда появится связь." : whose === "own" ? "Telegram привязан. Здесь теперь ваш прогресс ✓" : "Telegram привязан. Прогресс объединён ✓", 4000);
}

/** Отвязать Telegram на этом устройстве. Прогресс остаётся и здесь, и в облаке. */
export function unlink() { keepOwner(); meta = {}; idToken = ""; clearTimeout(timer); saveMeta(); setStatus("off"); }

const MINUTA = 60000;
let started = false, touched = Date.now();
function listen() {
  if (started) return;
  started = true;
  store.on((_, outside) => {
    if (applying || outside) return; // запись другого окна отправит в облако то окно: иначе окна переписывали бы облако по кругу
    readMeta();
    if (!isLinked()) return;
    meta.dirty = true; meta.localAt = Date.now(); saveMeta();
    later();
  });
  // Новое с других устройств: когда вернулись в приложение, открыли другой экран, взяли устройство в руки после паузы и раз
  // в минуту, пока им пользуются. Урок и чтение не трогаем. Лежит без дела дольше 5 минут: облако не спрашиваем.
  const fresh = (gap) => { if (document.visibilityState === "visible" && !busyScreen() && Date.now() - lastCheck > gap) check(); };
  const touch = () => { const rest = Date.now() - touched; touched = Date.now(); if (rest > MINUTA) fresh(5000); };
  for (const e of ["pointerdown", "keydown", "wheel"]) addEventListener(e, touch, { capture: true, passive: true });
  addEventListener("focus", () => fresh(5000));
  addEventListener("hashchange", () => setTimeout(fresh, 300, 20000)); // после смены экрана: видно, урок это или нет
  addEventListener("online", () => check());
  setInterval(() => { if (Date.now() - touched < 5 * MINUTA) fresh(MINUTA); }, 15000);
  // уходим: отдаём своё сразу
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") check(); else if (meta.dirty) sync(); });
}

export function initCloud() {
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") wake(); }); // вернулись из Telegram: спросить бота сразу
  if (link?.go && !isLinked()) waitLink();
  if (!isLinked()) return;
  // запись на устройстве была испорчена и заменена чистой (store.js): сначала взять облако и слить, а не стереть его пустым
  if (store.brokenInfo()?.fresh) { delete meta.syncedAt; saveMeta(); }
  // в Telegram вошёл человек, чей прогресс здесь уже отложен: открываем его сразу, не дожидаясь сети
  const me = inTelegram ? tgUid() : "", o = owner().uid;
  if (me && o && o !== me && store.asideOf(me)) { keepOwner(); meta = {}; settle(me).catch(() => {}); }
  listen();
  sync();
}
