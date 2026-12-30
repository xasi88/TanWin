// Service worker TanWin: офлайн-режим. Список файлов и версия обновляются командой: node tools/build.mjs
const VERSION = "dc4a80469c";
const CORE = `tanwin-core-${VERSION}`;
const AUDIO = "tanwin-audio";
const SOUND = "tanwin-sound"; // звук этапов, скачанный заранее (js/sound.js): сам не удаляется
const ROOT = new URL("./", self.location).pathname;
// Страницы самого приложения
const APP_PAGES = [ROOT, ROOT + "index.html"];
/*FILES*/
const FILES = [
  "./",
  "audio/letters/SOURCE.md",
  "audio/letters/alif.mp3",
  "audio/letters/ayn-a.mp3",
  "audio/letters/ayn-i.mp3",
  "audio/letters/ayn-u.mp3",
  "audio/letters/ayn.mp3",
  "audio/letters/ba-a.mp3",
  "audio/letters/ba-i.mp3",
  "audio/letters/ba-u.mp3",
  "audio/letters/ba.mp3",
  "audio/letters/dad-a.mp3",
  "audio/letters/dad-i.mp3",
  "audio/letters/dad-u.mp3",
  "audio/letters/dad.mp3",
  "audio/letters/dal-a.mp3",
  "audio/letters/dal-i.mp3",
  "audio/letters/dal-u.mp3",
  "audio/letters/dal.mp3",
  "audio/letters/dhal-a.mp3",
  "audio/letters/dhal-i.mp3",
  "audio/letters/dhal-u.mp3",
  "audio/letters/dhal.mp3",
  "audio/letters/fa-a.mp3",
  "audio/letters/fa-i.mp3",
  "audio/letters/fa-u.mp3",
  "audio/letters/fa.mp3",
  "audio/letters/ghayn-a.mp3",
  "audio/letters/ghayn-i.mp3",
  "audio/letters/ghayn-u.mp3",
  "audio/letters/ghayn.mp3",
  "audio/letters/ha-a.mp3",
  "audio/letters/ha-i.mp3",
  "audio/letters/ha-u.mp3",
  "audio/letters/ha.mp3",
  "audio/letters/hamza-a.mp3",
  "audio/letters/hamza-i.mp3",
  "audio/letters/hamza-u.mp3",
  "audio/letters/hamza.mp3",
  "audio/letters/hha-a.mp3",
  "audio/letters/hha-i.mp3",
  "audio/letters/hha-u.mp3",
  "audio/letters/hha.mp3",
  "audio/letters/jim-a.mp3",
  "audio/letters/jim-i.mp3",
  "audio/letters/jim-u.mp3",
  "audio/letters/jim.mp3",
  "audio/letters/kaf-a.mp3",
  "audio/letters/kaf-i.mp3",
  "audio/letters/kaf-u.mp3",
  "audio/letters/kaf.mp3",
  "audio/letters/kha-a.mp3",
  "audio/letters/kha-i.mp3",
  "audio/letters/kha-u.mp3",
  "audio/letters/kha.mp3",
  "audio/letters/lam-a.mp3",
  "audio/letters/lam-i.mp3",
  "audio/letters/lam-u.mp3",
  "audio/letters/lam.mp3",
  "audio/letters/mim-a.mp3",
  "audio/letters/mim-i.mp3",
  "audio/letters/mim-u.mp3",
  "audio/letters/mim.mp3",
  "audio/letters/nun-a.mp3",
  "audio/letters/nun-i.mp3",
  "audio/letters/nun-u.mp3",
  "audio/letters/nun.mp3",
  "audio/letters/qaf-a.mp3",
  "audio/letters/qaf-i.mp3",
  "audio/letters/qaf-u.mp3",
  "audio/letters/qaf.mp3",
  "audio/letters/ra-a.mp3",
  "audio/letters/ra-i.mp3",
  "audio/letters/ra-u.mp3",
  "audio/letters/ra.mp3",
  "audio/letters/sad-a.mp3",
  "audio/letters/sad-i.mp3",
  "audio/letters/sad-u.mp3",
  "audio/letters/sad.mp3",
  "audio/letters/shin-a.mp3",
  "audio/letters/shin-i.mp3",
  "audio/letters/shin-u.mp3",
  "audio/letters/shin.mp3",
  "audio/letters/sin-a.mp3",
  "audio/letters/sin-i.mp3",
  "audio/letters/sin-u.mp3",
  "audio/letters/sin.mp3",
  "audio/letters/ta-a.mp3",
  "audio/letters/ta-i.mp3",
  "audio/letters/ta-u.mp3",
  "audio/letters/ta.mp3",
  "audio/letters/tha-a.mp3",
  "audio/letters/tha-i.mp3",
  "audio/letters/tha-u.mp3",
  "audio/letters/tha.mp3",
  "audio/letters/tta-a.mp3",
  "audio/letters/tta-i.mp3",
  "audio/letters/tta-u.mp3",
  "audio/letters/tta.mp3",
  "audio/letters/waw-a.mp3",
  "audio/letters/waw-i.mp3",
  "audio/letters/waw-u.mp3",
  "audio/letters/waw.mp3",
  "audio/letters/ya-a.mp3",
  "audio/letters/ya-i.mp3",
  "audio/letters/ya-u.mp3",
  "audio/letters/ya.mp3",
  "audio/letters/zay-a.mp3",
  "audio/letters/zay-i.mp3",
  "audio/letters/zay-u.mp3",
  "audio/letters/zay.mp3",
  "audio/letters/zza-a.mp3",
  "audio/letters/zza-i.mp3",
  "audio/letters/zza-u.mp3",
  "audio/letters/zza.mp3",
  "css/app.css",
  "css/calm.css",
  "css/kino.css",
  "css/pages.css",
  "data/bank.json",
  "data/pairs.json",
  "data/q/001.json",
  "data/q/078.json",
  "data/q/079.json",
  "data/q/080.json",
  "data/q/081.json",
  "data/q/082.json",
  "data/q/083.json",
  "data/q/084.json",
  "data/q/085.json",
  "data/q/086.json",
  "data/q/087.json",
  "data/q/088.json",
  "data/q/089.json",
  "data/q/090.json",
  "data/q/091.json",
  "data/q/092.json",
  "data/q/093.json",
  "data/q/094.json",
  "data/q/095.json",
  "data/q/096.json",
  "data/q/097.json",
  "data/q/098.json",
  "data/q/099.json",
  "data/q/100.json",
  "data/q/101.json",
  "data/q/102.json",
  "data/q/103.json",
  "data/q/104.json",
  "data/q/105.json",
  "data/q/106.json",
  "data/q/107.json",
  "data/q/108.json",
  "data/q/109.json",
  "data/q/110.json",
  "data/q/111.json",
  "data/q/112.json",
  "data/q/113.json",
  "data/q/114.json",
  "data/rare.json",
  "data/sounds.json",
  "data/surahs.json",
  "fonts/amiri-quran.woff2",
  "fonts/hafs.woff2",
  "fonts/manrope.woff2",
  "fonts/nunito.woff2",
  "fonts/unbounded.woff2",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
  "icons/icon.svg",
  "index.html",
  "js/app.js",
  "js/arabic.js",
  "js/audio.js",
  "js/changelog.js",
  "js/cloud.js",
  "js/course.js",
  "js/data.js",
  "js/diagram.js",
  "js/donors.js",
  "js/env.js",
  "js/exercises.js",
  "js/feedback.js",
  "js/fullscreen.js",
  "js/install.js",
  "js/kino/art.js",
  "js/kino/cards.js",
  "js/kino/engine.js",
  "js/kino/install.js",
  "js/kino/lessons.js",
  "js/kino/letters.js",
  "js/kino/prologue.js",
  "js/kino/start.js",
  "js/leave.js",
  "js/lesson.js",
  "js/letters.js",
  "js/link-code.js",
  "js/merge.js",
  "js/options.js",
  "js/parts.js",
  "js/path.js",
  "js/posthog-loader.js",
  "js/prefer.js",
  "js/quran-offline.js",
  "js/rules.js",
  "js/share.js",
  "js/sound.js",
  "js/speech.js",
  "js/store.js",
  "js/syllables.js",
  "js/tg.js",
  "js/tour.js",
  "js/tutor.js",
  "js/ui.js",
  "js/usage.js",
  "js/version.js",
  "js/views/author.js",
  "js/views/bookmarks.js",
  "js/views/changelog.js",
  "js/views/cloud-row.js",
  "js/views/home.js",
  "js/views/more.js",
  "js/views/onboard.js",
  "js/views/progress.js",
  "js/views/quran.js",
  "js/views/reference.js",
  "js/views/review.js",
  "js/views/surah.js",
  "js/views/thanks.js",
  "js/wake.js",
  "manifest.webmanifest",
];
/*END*/
// Остальные суры в установку не входят: их после запуска докачивает js/quran-offline.js (3.5.0), и они ложатся сюда же. Число у суры: отпечаток её файла (первые знаки SHA-1),
// по нему новая версия узнаёт, изменился ли текст суры, которая уже сохранена у ученика (keepSurahs).
/*SURAHS*/
const SURAHS = {
  "data/q/002.json": "1b8dbf7987",
  "data/q/003.json": "76a1526153",
  "data/q/004.json": "2f94fad193",
  "data/q/005.json": "f6efca04ff",
  "data/q/006.json": "f33c79d8ea",
  "data/q/007.json": "261a51705e",
  "data/q/008.json": "e17edc3985",
  "data/q/009.json": "918829c1ab",
  "data/q/010.json": "5930ccfcd6",
  "data/q/011.json": "7477a71cc8",
  "data/q/012.json": "a6523b3224",
  "data/q/013.json": "9edd9abbaa",
  "data/q/014.json": "64782ac19c",
  "data/q/015.json": "693d81a5ed",
  "data/q/016.json": "4c236d2247",
  "data/q/017.json": "387e43abdc",
  "data/q/018.json": "fd1339117d",
  "data/q/019.json": "58fd0f76ee",
  "data/q/020.json": "141b14d243",
  "data/q/021.json": "b9f99faa40",
  "data/q/022.json": "53556b2773",
  "data/q/023.json": "6e2b268c83",
  "data/q/024.json": "8f6e9853af",
  "data/q/025.json": "dc7a5df26f",
  "data/q/026.json": "2c1a6d47ac",
  "data/q/027.json": "4cd3895494",
  "data/q/028.json": "ca1385dbc5",
  "data/q/029.json": "a18e8a44d8",
  "data/q/030.json": "3b0b5eda0f",
  "data/q/031.json": "a9842c43ce",
  "data/q/032.json": "14cc434b58",
  "data/q/033.json": "aac5a68fea",
  "data/q/034.json": "a6ff75890a",
  "data/q/035.json": "326d9bc376",
  "data/q/036.json": "2acd12c85f",
  "data/q/037.json": "e4a6cf0a52",
  "data/q/038.json": "806291e5b6",
  "data/q/039.json": "db15848e21",
  "data/q/040.json": "ae4bf79a1a",
  "data/q/041.json": "d709c46c60",
  "data/q/042.json": "98341b76c1",
  "data/q/043.json": "89f60a874a",
  "data/q/044.json": "f573bedd22",
  "data/q/045.json": "feb0551b5d",
  "data/q/046.json": "20407682e3",
  "data/q/047.json": "0753050160",
  "data/q/048.json": "ee3382ccf8",
  "data/q/049.json": "ddc6fd11d5",
  "data/q/050.json": "e66b0a94fb",
  "data/q/051.json": "594864e454",
  "data/q/052.json": "8fabb4d167",
  "data/q/053.json": "017ac1a08c",
  "data/q/054.json": "9531fb9d50",
  "data/q/055.json": "d17569e613",
  "data/q/056.json": "cc7902eea7",
  "data/q/057.json": "82b559d4cd",
  "data/q/058.json": "d05a25d36e",
  "data/q/059.json": "f9e4538aea",
  "data/q/060.json": "cffb0b95be",
  "data/q/061.json": "e36ddbc718",
  "data/q/062.json": "097ea6ba76",
  "data/q/063.json": "30269ad1b1",
  "data/q/064.json": "3af5362b9f",
  "data/q/065.json": "2f59c3e189",
  "data/q/066.json": "3eb843971e",
  "data/q/067.json": "36526ad81f",
  "data/q/068.json": "7014362ba0",
  "data/q/069.json": "ed182b135f",
  "data/q/070.json": "e328e054ce",
  "data/q/071.json": "c4512f1f45",
  "data/q/072.json": "1b0b6fc921",
  "data/q/073.json": "b7c6e9676c",
  "data/q/074.json": "35e9917f66",
  "data/q/075.json": "6c21942e47",
  "data/q/076.json": "9ea799abb5",
  "data/q/077.json": "43da81feaa",
};
/*END-SURAHS*/
// Суммы файлов программы, в том же порядке, что в FILES: по ним видно, что пришёл именно файл этой версии (grab).
/*SUMS*/
const SUMS = [
  "2c27c1b1b6", "c3348eec80", "ccc002e456", "804bae64c5", "cea2cef52f", "7c26d1e595", "8a41f25072", "40029a35f9", "99b65a10b9", "9a170eba14",
  "e4550715e7", "ae99a52173", "337d7a1a26", "a7e3b5aedf", "762aff0977", "d62141e427", "d41a0825ff", "5e8c148548", "adf0e50d22", "9aeed82594",
  "168365a204", "a3c3414fd1", "d773aa93da", "e3be494ffd", "8893d7c4aa", "39687a6436", "02dbde61fd", "a3e1f51f5f", "a9c465b578", "e159158a98",
  "0da84662db", "c7b2a761b6", "df5f3522e5", "0a0b54d627", "3ce2ddf459", "1ba7106fc5", "56e7ee4161", "50ce2408c1", "5f6e515136", "55fdf65cea",
  "a88645733f", "0746c02639", "b54e161164", "843cb046c7", "4bbb394548", "d480b69449", "aa1b401989", "04c822cfc4", "ee2a742cde", "6ade8e8360",
  "7daec2aa57", "518771fbfc", "3b2c6b6691", "6870cf33ac", "0d20a01ab6", "d6bd46bc20", "8c3e6202ae", "5f34bb2c20", "74e78f8dd3", "3864b7f486",
  "1e0311ea32", "8ca6ad5201", "a12f2cb01f", "a3553f47ba", "49765eb35f", "70bdebb66f", "64ffda5922", "cd93ce0805", "841146b960", "3ad91cd085",
  "d561ca9a2e", "aa9f368a6c", "43279fe7d8", "b5df46da27", "7971875718", "9a4b002f9b", "d4a5fd6519", "63b03e6e4f", "8bcc28cefe", "f061536da0",
  "d481f9db9c", "7111455260", "247b8b81fe", "0c7bd1284d", "4fd1cd553b", "992c6a23ad", "91bfe2ce76", "6dbdab98d2", "777ebb3eea", "65324639a7",
  "031f93e9a2", "18a186213e", "9c4677f2e6", "61fed86f9f", "c67da78d5b", "47ca3e1e7a", "365e876ea8", "ed1e7591bc", "5513deb9b0", "a8cda05300",
  "583298008d", "b29c9750bd", "8e75709142", "2b17d39228", "3596f4bf2e", "6dc450c391", "6c68311f30", "372b29355e", "bfdd96c93b", "4032928a3b",
  "693e4abbef", "7daa6f16af", "9e5a534a17", "89941f2f5e", "bef36b53e3", "0df9b76963", "d0c0db3feb", "97708da258", "08bd1e73c5", "ca74f5eb34",
  "85cbefbc55", "98b66b398a", "6fef02b1f2", "27a0d181d0", "330ab85d53", "b33bd0a381", "4dae41f1a0", "55918f085f", "3233d5ecde", "0c42143ee1",
  "54ece1ddea", "ac4b089552", "39fb903b8a", "eab96c7d59", "6f1ea7fea6", "1a8fc4199f", "1840706a1b", "d414e6c813", "7b630734df", "c35842790f",
  "a9302a4613", "86f5b05fd4", "5714804ddb", "db53587912", "b42dc3e1c1", "f526cd1fd6", "6ec7927597", "5f8784ae74", "b125ff918e", "8f1512f481",
  "a5ec22acc0", "6b8ebb6f44", "1f52e13350", "f024a149ab", "f347da1e10", "ccff360fbf", "156e410073", "eef4856f26", "85e77fcf59", "6bef9f6579",
  "b8518d0aa2", "7021029bfa", "d3d7e851e0", "ee508d863d", "3cba6d95dd", "713aa7cf23", "316c982724", "da853db024", "0205f0cf8c", "6683e5e037",
  "6852b1be93", "2c27c1b1b6", "138023a198", "a55a464c7c", "db56b5a7d1", "88cce494d6", "8d97de4827", "633f1762cd", "5b23779b9a", "0791bba08f",
  "fdddfcc8bd", "c49efa8293", "5ccab1c3f7", "549e170027", "5083510150", "cf3c324563", "9845bf379b", "1f646f46f6", "343e9c6d81", "37192fa0dd",
  "4d6ccd9298", "b3ce84b3db", "2d3edaf9a3", "54b9ce0c52", "5d7d5f9d93", "a7bf535868", "c2235503a0", "0a63c983e7", "0fb0ed5fd6", "47ea082a65",
  "eb86885418", "19cddcf045", "57dce3c4ed", "d4cd0930fa", "10c7d9c6af", "4af42c6757", "6910c2e088", "168a96c874", "ec48b73d75", "1e8139b71b",
  "d458bf213a", "509f2313b8", "2ed4e3f5a8", "8ab3ea5fad", "e983baa812", "0a64ce14dc", "2ff834e4ce", "2edc39b5f0", "c38d4553ff", "820f5d6859",
  "631d96000b", "62f1599bbd", "ea60235f22", "824562ef41", "1b8cac58e4", "06f0ebeee2", "6c6f541702", "e913d4e944", "189090aeba", "a6b856800c",
  "cbfd89bfd4", "4bf2b2d811",
];
/*END-SUMS*/
const AUDIO_HOSTS = ["audio.qurancdn.com", "everyayah.com", "verses.quran.com", "mirrors.quranicaudio.com"];
const WORDS_HOST = "audio.qurancdn.com"; // записи слов: сохраняются сами при первом прослушивании
const WORDS_LIMIT = 150 * 1024 * 1024; // предел для них. Суры, скачанные кнопкой, в предел не входят и не удаляются

// На компьютере разработчика код всегда берётся из сети: иначе правки не видны, пока не пересобран список файлов.
const DEV = /^(localhost|127\.\d+\.\d+\.\d+|\[::1\])$/.test(location.hostname);

// Сумма файла: та же, что посчитал tools/build.mjs (SUMS для программы, SURAHS для остальных сур). Нечем посчитать: null.
const sumOf = (f) => SURAHS[f] || SUMS[FILES.indexOf(f)];
const digest = async (res) => {
  const sum = await crypto.subtle.digest("SHA-1", await res.clone().arrayBuffer()).catch(() => null);
  return sum && [...new Uint8Array(sum)].map((x) => x.toString(16).padStart(2, "0")).join("");
};
const same = async (f, res) => !!(await digest(res))?.startsWith(sumOf(f));

// Файл для кэша версии: до трёх попыток, на плохой связи один сорвавшийся запрос не должен отменять всю установку.
// Сразу после выкладки сеть доставки может отдать новый sw.js и ещё старый файл программы. Смесь двух версий не открывается вовсе,
// поэтому сверяем сумму каждого файла (3.8.0, аудит 2026-12-30). Повтор просит файл с меткой версии: её у сети доставки в запасе нет.
// Файл так и не тот: новая версия не ставится и попробует позже, а старая работает дальше, целиком.
async function grab(c, f) {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(new Request(i ? `${f}?v=${VERSION}-${i}` : f, { cache: "reload" })); // с сервера, а не из HTTP-кэша браузера (иначе новая версия могла получить, например, старый шрифт)
      if (!r.ok) throw new Error(r.status + " " + f);
      const sum = DEV ? null : await digest(r); // на компьютере разработчика файлы меняются без сборки
      if (sum && !sum.startsWith(sumOf(f))) throw new Error("старый файл " + f);
      return await c.put(f, r);
    } catch (err) {
      if (i >= 2) throw err;
      await new Promise((ok) => setTimeout(ok, 1000 * (i + 1)));
    }
  }
}
self.addEventListener("install", (e) => {
  // новая версия ждёт, пока ученик нажмёт «Обновить» (чтобы не перезагружать страницу посреди урока)
  // файлы качаем по восемь, а не все двести разом: так меньше обрывов на медленной связи
  e.waitUntil((async () => {
    const c = await caches.open(CORE);
    for (let i = 0; i < FILES.length; i += 8) await Promise.all(FILES.slice(i, i + 8).map((f) => grab(c, f)));
    await keepSurahs(c);
    await keepFonts(c).catch(() => {});
    // приложение нигде не открыто (открыта только страница для поисковиков или вообще ничего): прерывать нечего, включаемся сразу
    const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    if (!wins.some((w) => APP_PAGES.includes(new URL(w.url).pathname))) self.skipWaiting();
  })());
});
self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith("tanwin-core-") && k !== CORE) await caches.delete(k);
    await self.clients.claim();
  })());
  trimWords(); // включение версии чистку не ждёт
});

// Шрифт на выбор («Шехерезада», «Ното») заранее не качаем: он сохраняется, когда ученик его выбрал (обработчик шрифтов ниже).
// Новая версия переносит его из старой копией, без скачивания. Если файл такого шрифта меняется, ему нужно новое имя.
async function keepFonts(c) {
  for (const k of await caches.keys()) {
    if (!k.startsWith("tanwin-core-") || k === CORE) continue;
    const old = await caches.open(k);
    for (const r of await old.keys()) {
      const f = new URL(r.url).pathname.slice(ROOT.length);
      if (f.startsWith("fonts/") && !FILES.includes(f) && !(await c.match(r))) await c.put(r, await old.match(r));
    }
  }
}

// Суры, которые ученик уже открывал или скачал, остаются на устройстве и в новой версии (до 3.3.1 обновление их стирало, и без интернета
// сура не открывалась). Текст не изменился: переносим копию без скачивания. Изменился: качаем заново. Не скачался: новая версия
// не ставится и попробует позже, а старая работает дальше, целиком. Суры, которые прошлая попытка уже успела скачать, второй раз
// не качаем (3.5.0: сур на устройстве теперь все 114).
async function keepSurahs(c) {
  const mine = new Map();
  for (const k of await caches.keys()) {
    if (!k.startsWith("tanwin-core-") || k === CORE) continue;
    const old = await caches.open(k);
    for (const r of await old.keys()) {
      const f = new URL(r.url).pathname.slice(ROOT.length);
      if (SURAHS[f]) mine.set(f, await old.match(r));
    }
  }
  const list = [...mine];
  for (let i = 0; i < list.length; i += 8) await Promise.all(list.slice(i, i + 8).map(async ([f, res]) => {
    const done = await c.match(f);
    if (done && await same(f, done)) return;
    return await same(f, res) ? c.put(f, res) : grab(c, f);
  }));
}

// Записи слов копятся без конца: сверх предела удаляем самые старые (ключи кэша идут в порядке сохранения).
// Слова суры, скачанной кнопкой, не трогаем: у такой суры в кэше есть записи аятов чтеца.
let trimming = null, added = 0;
function trimWords() {
  return trimming ||= (async () => {
    const est = await navigator.storage?.estimate?.().catch(() => null);
    if (est && est.usage < WORDS_LIMIT) return; // всё хранилище меньше предела, значит и слова тоже
    const c = await caches.open(AUDIO);
    const keys = await c.keys();
    const saved = new Set(keys.filter((r) => !r.url.includes(WORDS_HOST)).map((r) => /(\d{3})\d{3}\.mp3$/.exec(r.url)?.[1]));
    const words = [];
    let total = 0;
    for (const r of keys) {
      const s = /\/wbw\/(\d{3})_/.exec(r.url)?.[1];
      if (!s || saved.has(s)) continue;
      const res = await c.match(r);
      const size = +res?.headers.get("content-length") || (await res?.blob())?.size || 0;
      words.push([r, size]);
      total += size;
    }
    for (const [r, size] of words) {
      if (total <= WORDS_LIMIT) break;
      await c.delete(r);
      total -= size;
    }
  })().catch(() => {}).finally(() => { trimming = null; });
}
// Включить новую версию. Открыто второе окно TanWin, и в нём идёт урок: ждём, иначе урок начался бы сначала (3.8.0, аудит 2026-12-30).
// Окно ответит само (js/app.js). Не ответило за секунду: оно старой версии или спит, ждать его незачем.
const busy = (w) => new Promise((ok) => {
  const ch = new MessageChannel(), t = setTimeout(() => ok(false), 1000);
  ch.port1.onmessage = (e) => { clearTimeout(t); ok(!!e.data?.busy); };
  w.postMessage({ type: "BUSY?" }, [ch.port2]);
});
self.addEventListener("message", (e) => {
  if (e.data?.type !== "SKIP_WAITING") return;
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const held = (await Promise.all(wins.filter((w) => w.id !== e.source?.id).map(busy))).some(Boolean);
    if (held) e.source?.postMessage({ type: "HELD" }); else await self.skipWaiting();
  })());
});

// Ответ 206 из закэшированного файла (нужно Safari для <audio>)
async function rangeResponse(req, res) {
  const range = req.headers.get("range");
  if (!range) return res;
  const buf = await res.arrayBuffer();
  const m = /bytes=(\d*)-(\d*)/.exec(range);
  const size = buf.byteLength;
  const start = m && m[1] ? +m[1] : 0;
  const end = m && m[2] ? Math.min(+m[2], size - 1) : size - 1;
  return new Response(buf.slice(start, end + 1), {
    status: 206, statusText: "Partial Content",
    headers: { "Content-Type": res.headers.get("Content-Type") || "audio/mpeg", "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": String(end - start + 1), "Accept-Ranges": "bytes" },
  });
}

const loading = new Map(); // записи слов, которые сейчас качаются
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Аудио чтецов: из кэша, если есть; короткие пословные записи сохраняем при первом прослушивании
  if (AUDIO_HOSTS.includes(url.hostname)) {
    if (url.searchParams.has("tw")) return; // скачивание звука этапа: мимо кэша слов, страница сама кладёт запись в свой кэш
    const key = url.origin + url.pathname;
    e.respondWith((async () => {
      const c = await caches.open(AUDIO);
      const hit = (await c.match(key)) || (await caches.match(key, { cacheName: SOUND }));
      if (hit) return rangeResponse(req, hit);
      if (url.hostname !== WORDS_HOST) return fetch(req);
      // запись слова качаем один раз: эта же загрузка и звучит, и ложится в кэш (до 1.34.0 слово скачивалось дважды).
      // Второй запрос того же слова (звук и волна в уроке) ждёт первую загрузку, а не начинает свою
      if (!loading.has(key)) {
        const got = fetch(key);
        loading.set(key, got);
        e.waitUntil(got.then((r) => r.ok && c.put(key, r.clone()).then(() => { if (added++ % 30 === 0) return trimWords(); }))
          .catch(() => {}).finally(() => loading.delete(key)));
      }
      try {
        const r = (await loading.get(key)).clone();
        return r.ok ? rangeResponse(req, r) : r;
      } catch {
        return fetch(req); // сервер не отдал запись для кэша: пусть браузер попробует сам, как раньше
      }
    })());
    return;
  }
  if (url.origin !== location.origin) return;

  // Озвучка букв и слогов: сначала кэш (ответ частями, для Safari)
  if (url.pathname.includes("/audio/")) {
    e.respondWith(caches.match(url.origin + url.pathname).then((hit) => (hit ? rangeResponse(req, hit) : fetch(req))));
    return;
  }
  // Данные и шрифты: сначала кэш. Чего в нём нет, берём с сервера (no-cache: браузер спрашивает, не изменился ли файл),
  // а не из памяти браузера: там мог остаться текст суры прошлой версии
  if (/\/(data|fonts|icons)\//.test(url.pathname)) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req.url, { cache: "no-cache" }).then((r) => { if (r.ok) { const cp = r.clone(); e.waitUntil(caches.open(CORE).then((c) => c.put(req, cp)).catch(() => {})); } return r; })));
    return;
  }
  // Отдельного приложения «Мой Коран» больше нет (было в 1.22.0-1.22.1): его адрес открывает раздел «Мой Коран» в TanWin
  if (req.mode === "navigate" && url.pathname.startsWith(ROOT + "quran/")) {
    e.respondWith(Response.redirect(ROOT + "#/quran"));
    return;
  }
  // Страницы для поисковиков (/alfavit/…), не часть приложения: берём из сети, без связи отправляем в приложение
  if (req.mode === "navigate" && !APP_PAGES.includes(url.pathname)) {
    e.respondWith(fetch(req).catch(() => Response.redirect(ROOT)));
    return;
  }
  // Код, стили и страницы: из кэша этой версии, приложение открывается сразу и не зависит от качества связи.
  // Обновление приходит целиком: браузер сам проверяет sw.js, новая версия скачивает все файлы и подменяет старую.
  if (!DEV) {
    e.respondWith((async () => {
      const c = await caches.open(CORE);
      const hit = (await c.match(req, { ignoreSearch: true })) || (req.mode === "navigate" ? await c.match("./") : null);
      return hit || fetch(req);
    })());
    return;
  }
  e.respondWith(fetch(req).then((r) => { if (r.ok) { const cp = r.clone(); caches.open(CORE).then((c) => c.put(req, cp)); } return r; })
    .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || (req.mode === "navigate" ? caches.match("index.html") : Response.error()))));
});
