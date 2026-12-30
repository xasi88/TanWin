// Весь Коран без интернета (3.5.0). Аль-Фатиха и суры 78-114 входят в приложение, остальные 76 (около 1,8 МБ сжатого)
// скачиваются сами после запуска: по одной, начиная с той, что читают сейчас. Просим файл обычным запросом: его кладёт в кэш
// версии service worker (sw.js), и при обновлении суры переходят в новую версию (keepSurahs). Не вышло: продолжим при следующем
// запуске или когда вернётся связь. Экономия трафика или очень слабая связь: только по кнопке в «Настройках».
import { store } from "./store.js";
import { ROOT } from "./env.js";
import { h, icon, toast } from "./ui.js";
import { you } from "./speech.js";

export const ALL = 114;
const MB = 1.8; // все 76 сур сжатыми, замер 2026-12-30
const file = (n) => `data/q/${String(n).padStart(3, "0")}.json`;
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const can = () => "caches" in window && !!navigator.serviceWorker?.controller;
const listeners = new Set();
let run = null, have = 0;
const tell = () => listeners.forEach((f) => f());

/** Номера сур, которых на устройстве ещё нет. */
async function missing() {
  const got = new Set();
  for (const k of await caches.keys()) if (k.startsWith("tanwin-core-")) for (const r of await (await caches.open(k)).keys()) {
    const m = /\/data\/q\/(\d{3})\.json$/.exec(new URL(r.url).pathname);
    if (m) got.add(+m[1]);
  }
  have = got.size;
  return Array.from({ length: ALL }, (_, i) => i + 1).filter((n) => !got.has(n));
}

/** Скачать всё, чего нет. Возвращает true, когда на устройстве весь Коран. */
export function saveQuran() {
  return run ||= (async () => {
    const from = store.get().reading?.s || 1, turn = (n) => (n - from + ALL) % ALL; // сначала сура, которую читают, и следующие за ней
    const list = (await missing()).sort((a, b) => turn(a) - turn(b));
    let fails = 0;
    for (const n of list) {
      tell();
      try {
        const r = await fetch(new URL(file(n), ROOT));
        if (!r.ok) throw new Error(r.status);
        await r.arrayBuffer();
        have++; fails = 0;
      } catch { if (++fails > 1) break; await wait(1500); } // две неудачи подряд: связи нет
      await wait(document.body.classList.contains("study") ? 1500 : 60); // идёт урок: не мешаем его звуку
    }
    if (list.length) await wait(400); // последний файл ещё ложится в кэш
    const ok = !(await missing()).length;
    // всё пришло, а сохранилось не всё: на устройстве нет места. Сами пробуем снова через неделю, а не при каждом запуске
    try { if (ok || fails) localStorage.removeItem("tanwin.quranFull"); else localStorage.setItem("tanwin.quranFull", String(Date.now())); } catch {}
    return ok;
  })().catch(() => false).finally(() => { run = null; tell(); });
}

/** При запуске: тихо докачать недостающие суры. */
export function initQuran() {
  if (navigator.webdriver || !("caches" in window) || !navigator.serviceWorker) return;
  const net = navigator.connection;
  const go = async () => {
    if (!navigator.onLine || net?.saveData || /2g/.test(net?.effectiveType || "")) return;
    try { if (Date.now() - (+localStorage.getItem("tanwin.quranFull") || 0) < 7 * 864e5) return; } catch {}
    if (can()) saveQuran();
  };
  // первый заход: сначала service worker сохраняет само приложение; у остальных через 15 секунд, после звука этапа
  if (can()) setTimeout(go, 15000); else navigator.serviceWorker.addEventListener("controllerchange", () => setTimeout(go, 5000), { once: true });
  addEventListener("online", () => setTimeout(go, 3000));
}

/** Строка в «Настройках»: сколько сур на устройстве и кнопка «Скачать». */
export function quranRow() {
  const sub = h("small.muted", { "aria-live": "polite" }, "Считаю…");
  const btn = h("button.btn.secondary.small-btn", { type: "button", hidden: true }, icon("down", { size: 18 }), "Скачать");
  const row = h("div.set-row", null, h("div", null, h("span.set-label", null, "Текст всех сур"), sub), btn);
  const draw = async () => {
    if (!("caches" in window) || !navigator.serviceWorker) { sub.textContent = "Этот браузер не умеет хранить суры на устройстве."; return; }
    if (!run) await missing().catch(() => {});
    const full = have >= ALL;
    btn.hidden = full || !!run || !can();
    sub.textContent = you(full ? "Весь Коран на устройстве: 114 сур с цветами и переводом. Читать можно без интернета"
      : run ? `Сохраняю суры: ${have} из ${ALL}…`
      : !can() ? "Приложение ещё сохраняется на устройство. Загляните сюда чуть позже"
      : `На устройстве ${have} из ${ALL} сур. Остальные, до ${String(MB).replace(".", ",")}\u00a0МБ, ${navigator.connection?.saveData ? "скачайте кнопкой: у вас включена экономия трафика" : "приложение скачает само, пока есть интернет"}`);
  };
  btn.addEventListener("click", async () => {
    const p = saveQuran();
    draw();
    const ok = await p;
    toast(ok ? "Весь Коран сохранён ✓ Читать можно без интернета" : "Скачалось не всё. Нажмите ещё раз, когда связь будет лучше.", 5000);
  });
  const on = () => { if (row.isConnected) draw(); else listeners.delete(on); };
  draw().then(() => listeners.add(on));
  return row;
}
