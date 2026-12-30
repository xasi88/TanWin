// «Назад» телефона посреди урока (3.6.0). Урок ставит стража: тот решает, менять ли экран.
// Браузер вызывает слушателей окна по порядку регистрации, поэтому этот модуль app.js подключает первым:
// страж отвечает раньше смены экрана, закрытия окон и кнопки «Назад» Telegram.
let guard = null;
addEventListener("hashchange", (e) => { if (guard?.()) e.stopImmediatePropagation(); });
/** fn() вернул true: экран остаётся. Возвращает функцию, которая снимает стража. */
export function guardBack(fn) {
  guard = fn;
  return () => { if (guard === fn) guard = null; };
}
