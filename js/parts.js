// Длинный текст открывается частями (3.5.0). Часть: одна страница мусхафа, блок .vp внутри .verses (renderVerses, split).
// Весь текст стоит в документе сразу, поэтому поиск аята, чтец, закладки и колесо страниц работают как всегда. Но браузер
// раскладывает по строкам только части .on и то, что уже на экране (css: content-visibility). Сначала открыто место чтения,
// остальное открывается за 2-4 секунды само, и дальше экран ничем не отличается от обычного.
// До 3.5.0 Аль-Бакара (6116 слов) раскладывалась целиком до первого показа: на слабом телефоне 2,5 секунды.
import { fitParts } from "./ui.js";

const LONG = 700; // слов: короче этого (Ясин: 733) текст открывается целиком, как раньше
const css = (k, v) => !!globalThis.CSS?.supports?.(k, v);
const CAN = css("content-visibility", "auto");
// Часть выше места чтения открылась и стала выше или ниже, чем считалось: строку на месте держит сам браузер. Надёжно это
// делает Chrome (и все на его основе). Safari говорит, что умеет, но строка уезжала (проверка 2026-12-30), Firefox не проверяли.
// У них всё, что выше места чтения, открывается сразу, до первого показа.
const HOLDS = css("overflow-anchor", "auto") && /Chrom(e|ium)\//.test(navigator.userAgent); // Chrome на iPhone (CriOS) сюда не входит: внутри он Safari

/** Открывать ли текст из стольких слов частями. */
export const isLong = (words) => CAN && words > LONG;

/** box: блок текста, scroller: блок с прокруткой; busy(): читатель держит палец на экране или листает. */
export function textParts(box, scroller, busy = () => false) {
  let all = [], tm = 0, moved = 0, sized = false;
  scroller.addEventListener("scroll", () => { moved = performance.now(); }, { passive: true });
  const isOn = (v) => v.classList.contains("on");
  const open = (...list) => {
    const fresh = list.filter((v) => !isOn(v));
    for (const v of fresh) v.classList.add("on");
    if (fresh[0]?.isConnected) fitParts(fresh); // текст ещё не на экране: его подгонит обычная подгонка, когда он появится
  };
  /** Высота закрытых частей: по высоте открытых и числу букв, чтобы полоса чтения и конец текста были почти на месте. */
  const size = () => {
    const len = (v) => v.textContent.length;
    let px = 0, n = 0;
    for (const v of all) if (isOn(v)) { px += v.offsetHeight; n += len(v); }
    if (!px || !n) return;
    sized = true;
    for (const v of all) if (!isOn(v)) v.style.setProperty("--vh", Math.round(px / n * len(v)) + "px");
  };
  /** Часть, где сейчас верх экрана. */
  const current = () => { const top = scroller.getBoundingClientRect().top; const i = all.findIndex((v) => v.getBoundingClientRect().bottom > top); return i < 0 ? all.length - 1 : i; };
  const step = (idle) => {
    tm = 0;
    if (!scroller.isConnected) return;
    if (!sized) size();
    const still = !busy();
    for (let first = true; still && (first || idle?.timeRemaining?.() > 12); first = false) {
      const c = current();
      let v = all.find((x, i) => i >= c && !isOn(x)); // сначала вниз, куда читают
      // вверх: когда текст не едет. Чтец двигает его плавно, и сдвиг оборвал бы это движение
      if (!v && performance.now() - moved > 250) for (let i = c; i >= 0 && !v; i--) if (!isOn(all[i])) v = all[i];
      if (!v) break;
      open(v);
    }
    if (all.some((v) => !isOn(v))) later(still && performance.now() - moved > 250 ? 0 : 250);
  };
  const later = (ms) => {
    clearTimeout(tm);
    tm = setTimeout(() => (globalThis.requestIdleCallback ? requestIdleCallback(step, { timeout: 200 }) : step()), ms || 16);
  };
  return {
    /** Текст нарисован заново. */
    reset() { all = [...box.querySelectorAll(".vp")]; sized = false; clearTimeout(tm); },
    /** Открыть место вокруг аята: после этого его место на экране точное. Соседние части: только те, что попадут на экран. */
    near(el) {
      const i = all.indexOf(el?.closest(".vp"));
      if (i < 0 || all.every(isOn)) return;
      open(...all.slice(HOLDS ? i : 0, i + 1));
      if (!scroller.isConnected) return;
      const screen = scroller.clientHeight, far = (v, side) => Math.abs(v.getBoundingClientRect()[side] - el.getBoundingClientRect().top);
      for (let k = i; k > 0 && far(all[k], "top") < screen; k--) open(all[k - 1]);
      for (let k = i; k < all.length - 1 && far(all[k], "bottom") < screen; k++) open(all[k + 1]);
      if (!sized) size();
    },
    /** Открыть остальное, понемногу, пока браузер свободен. */
    rest() { if (all.some((v) => !isOn(v))) later(120); },
    /** Чем мерить место аята x: закрытую часть внутри не трогаем, иначе браузер разложит её всю. */
    edge: (x) => (x.part && !isOn(x.part) ? x.part : x.el).getBoundingClientRect().bottom,
    closed: (x) => !!x.part && !isOn(x.part),
  };
}
