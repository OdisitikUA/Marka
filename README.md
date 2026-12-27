# Marka

Карта путешествий и справочник по странам. Русский, украинский, английский. Android сейчас, iPhone потом, код общий.

## Как получить APK без установки программ

1. Зарегистрируйтесь на github.com и создайте новый репозиторий (Private).
2. Распакуйте архив и загрузите в репозиторий всё содержимое папки `marka`, включая папку `.github`. Удобнее всего через GitHub Desktop.
3. Откройте вкладку Actions. Сборка начнётся сама и займёт несколько минут.
4. Откройте готовую сборку, внизу в Artifacts скачайте `marka-apk`, распакуйте и откройте `app-debug.apk` на телефоне. Android попросит разрешить установку из этого источника.

Следующие версии ставятся поверх старой, места и фото сохраняются.

## Сборка на своём компьютере (Windows)

Нужны Node.js 22, Android Studio.

    npm install
    npx cap sync android
    npx cap open android

В Android Studio подключите телефон и нажмите Run. После каждой правки в `www` повторяйте `npx cap sync android`.

Просто посмотреть в браузере: `npm start`, затем http://localhost:8080

## Виджеты Android

- Моя карта: сколько стран посещено и карта мира.
- Страна: виза, курс и цена eSIM. Можно добавить сколько угодно, для разных стран.
- Воспоминание: фото из поездок, меняется примерно раз в час.

Добавить: вкладка «Паспорт» или карточка страны в приложении, либо долгое нажатие на экран «Домой» > Виджеты > Marka. Сначала один раз откройте приложение.

## iPhone позже (нужен Mac с Xcode)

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

## Источники данных

- Визы и справка по странам: TravelRequirements.info — Entry Requirements Dataset, AXG Sp. z o.o., https://travelrequirements.info/data/ (CC BY 4.0)
- Визы, где там нет данных: https://github.com/imorte/passport-index-data (MIT). В приложении помечено.
- Цены eSIM: https://cellesim.com/en/tourist-esim-price-index-2026 (CC BY 4.0), ноябрь 2026
- Уровень цен: World Bank, 2024 (CC BY 4.0), расчёт: ППС / официальный курс
- Курсы валют: https://www.exchangerate-api.com, октябрь 2026
- Границы и города: Natural Earth (вариант границ, принятый в Украине), GeoNames (CC BY 4.0)
- Флаги: country-flag-icons (MIT). Значки: Lucide (ISC). Шрифты: Onest, Unbounded (OFL).

Данные вшиты в приложение и сами не обновляются.
