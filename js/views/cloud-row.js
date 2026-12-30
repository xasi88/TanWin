// «Настройки» → «Прогресс и данные»: облако прогресса и «Привязать Telegram» (2026-11-10). Устройство: js/cloud.js.
import { h, icon, confirmBox } from "../ui.js";
import { inTelegram } from "../tg.js";
import { linkNumber } from "../link-code.js";

const when = (t) => new Date(t).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });

function statusText(c) {
  if (c.status === "sync") return "Сохраняется…";
  if (c.status === "error") return "Нет связи с облаком. Прогресс сохранится, когда появится интернет";
  return c.okAt ? "Сохранено в " + when(c.okAt) : "Сохраняется после каждого урока";
}

/** Строка облака: в Telegram состояние, на сайте «Привязать Telegram», число для сверки или «Отвязать». */
export function cloudRow() {
  const box = h("div.cloud-row");
  let cloud = null, off = null, shown = "";
  const row = (label, text, ...btns) => box.replaceChildren(h("div.set-row", null, h("div", null, h("span.set-label", null, label), h("small.muted", null, text)), ...btns));
  const draw = () => {
    if (!cloud) return;
    const c = cloud.cloudInfo();
    const now = c.link ? [c.link.kod, c.link.go, c.link.fail].join() : "";
    if (now && now === shown) return; // число уже на экране: не перерисовываем под пальцем
    shown = now;
    if (inTelegram) row("Прогресс сохраняется в Telegram", statusText(c).replace(/[^…]$/, "$&.") + " Он не потеряется, даже если очистить Telegram или сменить телефон.");
    else if (c.linked) row("Telegram привязан", statusText(c).replace(/[^…]$/, "$&.") + " Привяжите этот же Telegram на других своих устройствах: прогресс везде будет один.",
      h("button.btn.ghost", { type: "button", onclick: unlink }, "Отвязать"));
    else if (c.link) box.replaceChildren(linkCard(c.link));
    else row("Привязать Telegram", "Один прогресс на всех ваших устройствах и в Telegram. Он не потеряется, даже если сменить телефон. Прогресс и имя хранятся в облаке TanWin.",
      h("button.btn.secondary", { type: "button", onclick: () => { cloud.linkStart(); box.querySelector(".link-card")?.scrollIntoView({ block: "nearest" }); } }, icon("repeat", { size: 18 }), "Привязать"));
  };
  // Число стоит на экране, пока бот не ответил: и после возвращения из Telegram, и после ухода на другой экран (3.5.3).
  // «Открыть Telegram»: обычная ссылка, браузер не примет её за всплывающее окно.
  const linkCard = (l) => {
    const n = String(linkNumber(l.kod));
    return h("div.link-card", null,
      h("div.link-head", null, h("b.link-num", null, n), h("div", null, h("span.set-label", null, "Запомните это число"), h("small.muted", null, "Бот TanWin покажет такое же. Так вы знаете, что привязываете своё устройство."))),
      h("ol.link-steps", null,
        h("li", null, "Откройте Telegram и нажмите внизу «Запустить» или «Старт»."),
        h("li", null, `Бот назовёт число. Если это ${n}, нажмите «Да». Если другое, нажмите «Нет».`),
        h("li", null, "Вернитесь сюда. Прогресс подтянется сам, обычно за несколько секунд, иногда до минуты.")),
      l.go ? h("p.link-wait", { role: "status" }, l.fail ? "Нет связи с ботом. Проверьте интернет, включите или выключите VPN." : "Ждём ваше «Да» в Telegram…") : null,
      h("div.row.wrap.gap", null,
        h("a.btn." + (l.go ? "secondary" : "primary"), { href: l.url, target: "_blank", rel: "noopener", onclick: () => setTimeout(cloud.linkOpened) }, l.go ? "Открыть ещё раз" : "Открыть Telegram"),
        h("button.btn.ghost", { type: "button", onclick: () => cloud.linkCancel() }, "Отмена")));
  };
  async function unlink() {
    if (!(await confirmBox("Отвязать Telegram?", "Прогресс останется и на этом устройстве, и в Telegram. Новые уроки здесь больше не будут попадать в Telegram.", "Отвязать", "Отмена"))) return;
    cloud.unlink();
  }
  import("../cloud.js").then((m) => {
    cloud = m; draw();
    let was = false; // строка уже стояла на экране: до этого её рисуем, после ухода с экрана отписываемся
    off = m.onCloud(() => { if (box.isConnected) was = true; else if (was) return off?.(); draw(); });
  });
  return box;
}
