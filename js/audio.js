// Звук: записи чтецов (слова и аяты), звуки ответов (синтез в браузере) и запись своего голоса.
import { wordAudioUrl, wordKey, RECITERS, reciterOf, loadSurah, husarySpan, husaryUrl, AYAH_END } from "./data.js";
import { store } from "./store.js";
import { track } from "./usage.js";
import { ROOT } from "./env.js";

const el = new Audio();
el.preload = "auto";
let current = null; // { id, onEnd, onTime }
const listeners = new Set();
export const onPlay = (f) => { listeners.add(f); return () => listeners.delete(f); };
const emit = () => listeners.forEach((f) => f(current?.id || null));
// Запись не пришла (нет сети, сервер закрыт) или не начинается дольше SLOW мс: приложение показывает подсказку (app.js).
// Одна запись: одна подсказка; прерванное и запрещённое браузером воспроизведение сбоем связи не считается.
const SLOW = 8000;
const failListeners = new Set();
export const onFail = (f) => { failListeners.add(f); return () => failListeners.delete(f); };
const fail = (c) => { if (c.failed) return; c.failed = true; failListeners.forEach((f) => f()); };

// iOS разрешает автопроигрывание только элементу, который уже звучал после касания пользователя
const SILENT = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAESsAACJWAAACABAAZGF0YQAAAAA=";
function unlock() {
  if (!current) { el.src = SILENT; el.play().then(() => { if (!current) el.pause(); }).catch(() => {}); }
  try { ac(); } catch {}
}
document.addEventListener("pointerdown", unlock, { once: true, capture: true });
document.addEventListener("keydown", unlock, { once: true, capture: true });

el.addEventListener("ended", () => { const c = current; current = null; emit(); c?.onEnd?.(); });
// У части записей чтеца битые кадры: декодер Chromium на них даёт ошибку 3 (декодер) вместо «ended».
// Битый хвост (последние 1,5 с): там тишина после голоса, запись считаем доигранной, иначе чтец встаёт.
// Пример: Хусари 18:16, голос до 36,0 с, Chromium падает на 36,85 с из 37,77 с (обращение ученика 2026-11-08).
// Битые кадры раньше: повреждена запись, а не связь. onError({ broken: true }), подсказку о связи не показываем.
el.addEventListener("error", () => {
  const c = current, broken = el.error?.code === 3 && el.currentTime > 0;
  const tail = broken && el.duration > 0 && el.duration - el.currentTime < 1.5;
  current = null; emit();
  if (tail) c?.onEnd?.();
  else if (broken) c?.onError?.({ broken: true });
  else { c?.onError?.(); if (c) fail(c); }
});
el.addEventListener("timeupdate", () => current?.onTime?.(el.currentTime * 1000));

let seq = null; // отмена цепочки записей (playSeq)
let gen = 0; // счётчик остановок: пока playSpan ждёт данные суры, другое нажатие отменяет его
export function stop() {
  gen++;
  seq?.();
  el.pause();
  if (current) { const c = current; current = null; emit(); c.onStop?.(); }
}
export const playingId = () => current?.id || null;

// from, until (мс): звучит только кусок записи (пример из аята, playSpan). Начало: метка #t= в адресе.
export async function playUrl(url, { id = url, rate = 1, from = 0, until = 0, onEnd, onTime, onError, onStop } = {}) {
  stop();
  if (!url) { onError?.(); return false; } // записи нет (алиф с огласовкой): это не сбой связи
  const me = current = { id, onEnd, onTime, onError, onStop };
  el.src = new URL(url, ROOT).href + (from ? `#t=${(from / 1000).toFixed(2)}` : ""); // свои записи лежат в корне сайта
  el.playbackRate = rate;
  emit();
  setTimeout(() => { if (current === me && !el.currentTime) fail(me); }, SLOW);
  if (until) {
    // конец куска: проверяем часто, timeupdate приходит слишком редко (раз в 250 мс)
    const t = setInterval(() => {
      if (current !== me) return clearInterval(t);
      if (from && el.currentTime * 1000 < from - 300 && !el.paused) el.currentTime = from / 1000; // браузер не понял #t=
      if (el.currentTime * 1000 < until) return;
      clearInterval(t); el.pause(); current = null; emit(); me.onEnd?.();
    }, 20);
  }
  try { await el.play(); return true; }
  catch (e) {
    if (current === me) { current = null; emit(); }
    if (e?.name === "NotSupportedError") fail(me);
    onError?.(e); return false;
  }
}
export const playWord = (key, o = {}) => playUrl(wordAudioUrl(key), { id: "w:" + key, ...o });
/**
 * Пример из аята (2.0): слова from..to (номера с 0) аята s:a звучат куском записи Хусари (js/data.js → husarySpan).
 * Так слышна настоящая длина мадда. Время слов сомнительное: звучат записи слов по очереди, как раньше.
 * seg: время слов, если уже есть под рукой; иначе берётся из данных суры.
 */
export async function playSpan(s, a, from, to = from, { seg = null, long = false, ...o } = {}) {
  stop();
  const g = gen;
  if (!seg) try { seg = (await loadSurah(s)).v[a - 1]?.[2]; } catch {}
  if (g !== gen) return false;
  const t = husarySpan(seg, from, to, long);
  if (t) return playUrl(husaryUrl(s, a), { id: `p:${s}:${a}:${from}:${to}`, from: t[0], until: t[1], ...o });
  const word = (i) => playWord(wordKey(s, a, i + 1), i < to ? { onStop: o.onStop, onEnd: () => word(i + 1) } : o);
  return word(from);
}
export function playAyah(s, a, o = {}) {
  const who = reciterOf(store.get().settings.reciter);
  return playUrl(RECITERS[who].url(s, a), { id: `a:${s}:${a}`, rate: store.get().settings.rate || 1, until: AYAH_END[`${who}:${s}:${a}`], ...o });
}

// ---------- Буквы и слоги (свои записи в audio/letters) ----------
const VOWEL_KEY = { fatha: "a", kasra: "i", damma: "u" };
/**
 * Адрес записи: название буквы (v не задан) или буква с огласовкой fatha | kasra | damma. У алифа с огласовкой записи нет.
 * Запись слога по складам, как в букваре: чтец называет букву, огласовку и читает слог («Ба, фатха, ба»).
 * Только эта запись: слог, вырезанный из неё, звучал местами неверно (решение автора, 1.26.0).
 */
export function letterAudioUrl(id, v = null) {
  if (v) return id === "alif" || !VOWEL_KEY[v] ? null : `audio/letters/${id}-${VOWEL_KEY[v]}.mp3`;
  return `audio/letters/${id}.mp3`;
}
export const hasSyllAudio = (id, v) => !!letterAudioUrl(id, v);
export const playLetter = (id, o = {}) => playUrl(letterAudioUrl(id), { id: "l:" + id, ...o });
export const playSyll = (id, v, o = {}) => playUrl(letterAudioUrl(id, v), { id: `s:${id}:${v}`, ...o });
/**
 * Проигрывает записи подряд. items: [{ url, id }] ; gap: пауза между ними (мс); onStep(i): какая запись звучит (−1: конец).
 * Любое другое воспроизведение или stop() обрывает цепочку. onEnd(done): done: цепочка доиграна до конца.
 */
export function playSeq(items, { gap = 220, onStep, onEnd } = {}) {
  let i = -1, timer = 0, dead = false;
  const end = (done = false) => { if (dead) return; dead = true; clearTimeout(timer); if (seq === end) seq = null; onStep?.(-1); onEnd?.(done === true); };
  const next = () => {
    if (dead) return;
    i++;
    if (i >= items.length) return end(true);
    let once = false;
    const after = () => { if (once || dead) return; once = true; timer = setTimeout(next, gap); };
    seq = null; // playUrl сам вызывает stop(): цепочку он обрывать не должен
    playUrl(items[i].url, { id: items[i].id || items[i].url, rate: items[i].rate || 1, onEnd: after, onError: after });
    seq = end;
    onStep?.(i);
  };
  next();
  return end;
}
export const syllItem = (id, v) => ({ url: letterAudioUrl(id, v), id: `s:${id}:${v}` });
export const wordItem = (key) => ({ url: wordAudioUrl(key), id: "w:" + key });
export function preloadLetter(id, v = null) { const u = letterAudioUrl(id, v); if (u) { const a = new Audio(); a.preload = "auto"; a.src = new URL(u, ROOT).href; } }

/** Предзагрузка слова (браузер положит его в кэш). */
export function preloadWord(key) { const a = new Audio(); a.preload = "auto"; a.src = wordAudioUrl(key); }

// ---------- Звуки интерфейса ----------
let ctx = null;
function ac() {
  if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ctx = new A(); }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
function tone(freq, start, dur, { type = "sine", vol = 0.16, to = null } = {}) {
  const c = ac(); if (!c) return;
  const t0 = c.currentTime + start;
  const o = c.createOscillator(); const g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination);
  o.start(t0); o.stop(t0 + dur + 0.03);
}
const on = () => store.get().settings.sfx;
export const sfx = {
  correct() { if (!on()) return; tone(784, 0, 0.12, { type: "triangle" }); tone(1175, 0.08, 0.28, { type: "triangle", vol: 0.13 }); },
  wrong() { if (!on()) return; tone(260, 0, 0.16, { type: "sine", vol: 0.14, to: 200 }); tone(196, 0.13, 0.24, { type: "sine", vol: 0.12, to: 160 }); },
  tap() { if (!on()) return; tone(1320, 0, 0.04, { vol: 0.04 }); },
  finish() { if (!on()) return; [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.09, 0.42, { type: "triangle", vol: 0.12 })); },
  level() { if (!on()) return; [392, 523, 659, 784, 1047].forEach((f, i) => { tone(f, i * 0.07, 0.5, { type: "sine", vol: 0.1 }); tone(f * 1.5, i * 0.07 + 0.03, 0.4, { type: "triangle", vol: 0.05 }); }); },
  // кино-режим (ветка kino): наклейка выскочила, что-то пролетело, части сцепились
  pop() { if (!on()) return; tone(520, 0, 0.09, { type: "triangle", vol: 0.08, to: 900 }); },
  whoosh() { if (!on()) return; tone(900, 0, 0.32, { type: "sine", vol: 0.05, to: 180 }); },
  snap() { if (!on()) return; tone(1500, 0, 0.05, { type: "square", vol: 0.03 }); tone(700, 0.04, 0.12, { type: "triangle", vol: 0.08 }); },
};

// ---------- Запись своего голоса ----------
// Микрофон работает, только пока человек на этом шаге: ушёл с экрана или свернул приложение: запись выключается (cancelRecording).
// До 3.6.0 после «Пропустить», крестика и «Назад» микрофон оставался включён (аудит 2026-12-30). Сверка: tools/audit/leave-check.mjs
let rec = null, asked = 0;
export const canRecord = () => !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);
/** Начать запись. null: пока телефон спрашивал разрешение, человек уже ушёл. onCancel: запись прервана не кнопкой, вернуть кнопку в начало. */
export async function startRecording({ onCancel } = {}) {
  const my = ++asked;
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
  catch (e) { track("speech_used", { Микрофон: "нет доступа" }); throw e; }
  const off = () => stream.getTracks().forEach((t) => t.stop());
  if (my !== asked) { off(); return null; }
  const chunks = [];
  let mr;
  try { mr = new MediaRecorder(stream); } catch (e) { off(); throw e; }
  mr.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise((res) => { mr.onstop = () => { off(); res(new Blob(chunks, { type: mr.mimeType || "audio/webm" })); }; });
  mr.start();
  track("speech_used", { Микрофон: "работает" });
  rec = { mr, done, off, onCancel, t0: Date.now() };
  return rec;
}
export async function stopRecording() {
  if (!rec) return null;
  const r = rec; rec = null;
  if (r.mr.state !== "inactive") r.mr.stop();
  const blob = await r.done;
  return { blob, url: URL.createObjectURL(blob), ms: Date.now() - r.t0 };
}
export const isRecording = () => !!rec;
/** Человек ушёл с шага: микрофон выключается сразу, запись не нужна. Разрешение, которое придёт позже, тоже ничего не включит. */
export function cancelRecording() {
  asked++;
  if (!rec) return;
  const r = rec; rec = null;
  if (r.mr.state !== "inactive") r.mr.stop();
  r.off();
  r.onCancel?.();
}
// приложение свернули или погас экран: записывать некого (пока открыт вопрос о разрешении, записи ещё нет, и он не прерывается)
document.addEventListener("visibilitychange", () => { if (document.hidden && rec) cancelRecording(); });

/** Огибающая громкости записи: для отрисовки «волны» (n столбиков от 0 до 1). */
export async function envelope(src, n = 64) {
  const c = ac(); if (!c) return null;
  const buf = src instanceof Blob ? await src.arrayBuffer() : await (await fetch(new URL(src, ROOT))).arrayBuffer();
  const audio = await c.decodeAudioData(buf);
  const d = audio.getChannelData(0);
  const step = Math.floor(d.length / n);
  const out = [];
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let j = i * step; j < (i + 1) * step; j += 16) s = Math.max(s, Math.abs(d[j]));
    out.push(s);
  }
  const mx = Math.max(...out, 0.01);
  return out.map((v) => v / mx);
}
