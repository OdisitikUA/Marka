# Maptale

Карта путешествий и справочник по странам. Русский, украинский, английский. Android сейчас, iPhone потом, код общий.

## Как получить APK без установки программ

1. Зарегистрируйтесь на github.com и создайте новый репозиторий (Private).
2. Распакуйте архив и загрузите в репозиторий всё содержимое папки `marka`, включая папку `.github`. Удобнее всего через GitHub Desktop.
3. Откройте вкладку Actions. Сборка начнётся сама и займёт несколько минут.
4. Откройте готовую сборку, внизу в Artifacts скачайте `maptale-apk`, распакуйте и откройте `app-debug.apk` на телефоне. Android попросит разрешить установку из этого источника.

Следующие версии ставятся поверх старой, места и фото сохраняются.

## Сборка на своём компьютере (Windows)

Нужны Node.js 22, Android Studio.

    npm install
    npx cap sync android
    npx cap open android

В Android Studio подключите телефон и нажмите Run. После каждой правки в `www` повторяйте `npx cap sync android`.

Просто посмотреть в браузере: `npm start`, затем http://localhost:8080

## Виджеты Android

- Моя карта: сколько стран посещено и карта мира из точек.
- Страна: фото достопримечательности, виза, курс и цена eSIM. Можно добавить сколько угодно, для разных стран.
- Воспоминание: фото из поездок, меняется примерно раз в час.

Добавить: вкладка «Паспорт» или карточка страны в приложении, либо долгое нажатие на экран «Домой» > Виджеты > Maptale. Сначала один раз откройте приложение.

## iPhone без Mac: сайт

Адрес: https://odisitikua.github.io/Marka/ (один раз включить: Settings > Pages > Source: GitHub Actions). Откройте в Safari, «Поделиться» > «На экран Домой». Обновляется сам при каждом изменении в ветке main.

## iPhone как приложение (нужен Mac с Xcode)

    npm install @capacitor/ios@8.7.2
    npx cap add ios
    npx cap open ios

Приложение запустится с тем же экраном. В Info.plist добавьте `NSLocationWhenInUseUsageDescription` и `NSPhotoLibraryUsageDescription`. Виджеты и сохранение копии для iPhone надо написать отдельно на Swift: `js/native.js` вызывает `share`, `sync`, `pin`, `launch`.

## Где что лежит

- `www/js/i18n.js`: все тексты. Новый язык: четвёртое значение в каждой строке.
- `www/js/map.js`: глобус. `store.js`: данные и фото. `app.js`: экраны. `native.js`: связь с Android.
- `www/data`: страны, границы, города. Обновить: `npm run data` (нужны bash, curl и Python 3).
- `android/app/src/main/java/app/marka/travel`: виджеты.

Перед Google Play создайте свой ключ подписи: `debug.keystore` в проекте тестовый.

## Фото достопримечательностей

Список: `tools/landmarks.txt`. Во время сборки на GitHub `tools/photos.mjs` скачивает фото с Wikimedia Commons и кладёт их в приложение вместе с автором и лицензией. Чтобы заменить фото, добавьте в строку страны ` | Имя файла.jpg` с Commons.

## Друзья

Сервера нет. Люди обмениваются текстовым кодом: в нём имя, домашние страны и списки «Был» и «Хочу».

## Источники данных

- Фото: Wikimedia Commons, автор и лицензия указаны под каждым фото

- Визы и справка по странам: TravelRequirements.info — Entry Requirements Dataset, AXG Sp. z o.o., https://travelrequirements.info/data/ (CC BY 4.0)
- Визы, где там нет данных: https://github.com/imorte/passport-index-data (MIT). В приложении помечено.
- Цены eSIM: https://cellesim.com/en/tourist-esim-price-index-2026 (CC BY 4.0), ноябрь 2026
- Население и уровень цен: World Bank, 2024 (CC BY 4.0), расчёт: ППС / официальный курс
- Курсы валют: https://www.exchangerate-api.com, октябрь 2026
- Границы и города: Natural Earth (вариант границ, принятый в Украине), GeoNames (CC BY 4.0)
- Флаги: country-flag-icons (MIT). Значки: Lucide (ISC). Шрифты: Onest, Unbounded (OFL).

Данные вшиты в приложение и сами не обновляются.

Идентификатор приложения остался `app.marka.travel`, чтобы новая версия ставилась поверх старой и сохраняла места.

## Version 3.0

- Street map: vector tiles from [OpenFreeMap](https://openfreemap.org) (© OpenMapTiles, data © OpenStreetMap contributors), drawn by MapLibre GL JS (BSD-3). It needs internet; without it the app shows its own simple map.
- Explore: `www/js/explore.js` and, on Android, `TrackService.java`. Off until the person starts it. The location history is stored only on the device.
- Languages: `www/js/i18n.js` (Russian, Ukrainian, English) and `tools/lang/*.txt`. Run `node tools/langs.mjs` after a change.
- 3D models: `www/js/landmarks.js`, their photos: `tools/models.txt`.
- After adding files to `www`, run `node tools/build_sw.mjs`.

## Maptale online

- `server/schema.sql`: the whole server, for a Supabase project. Tests: `npm i --no-save @electric-sql/pglite && node server/test.mjs`; `server/mock.mjs` is a stand-in server for tests on one computer.
- `www/js/online.js`: the app side. While `ONLINE.url` is empty, the online part is hidden and nothing is sent.
- In Supabase, Authentication > Sign In / Providers > Email: "Confirm email" must be off, because people sign in with a nickname.
- Never put the secret (service_role) key in this repository. Only the publishable key belongs in the app.
