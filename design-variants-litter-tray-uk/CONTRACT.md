# Контракт вёрстки для дизайн-лаборатории ZeoDeo

Ты делаешь ОДИН файл-фрагмент в `src/`. Его склеит `build.py` в общий `index.html`.
Фрагмент это чистый HTML + `<style>` со своими классами. Без `<html>`, `<head>`, `<body>`.

## Что это за проект

Карточка товара **ZeoDeo Classic Cat Litter Tray: Starter Kit**, рынок UK (zeodeo.co.uk, WooCommerce).
Двухуровневый кошачий лоток на цеолитовых гранулах: верхний слой решётка с гранулами, нижний выдвижной
поддон с впитывающим падом. Жидкость уходит вниз, гранулы остаются сухими. Ритм обслуживания:
пад меняется раз в 7 дней, гранулы раз в 30 дней. Покупатель: владелец кота в UK, сейчас на
комкующейся глине, боится запаха и разнесённого по дому наполнителя.

Мы делаем ЧЕРНОВИК с множеством вариантов дизайна, из которого потом выберем лучшее.
Текст берём как есть у автора черновика, копирайт не переписываем: задача чисто дизайнерская.

## Обязательная структура фрагмента

```html
<section class="group" id="ТВОЙ-ID">
  <div class="group__head">
    <h2 class="group__title">Название группы</h2>
  </div>
  <p class="group__note">Одна-две строки: какую задачу покупателя решает группа и чем варианты отличаются.</p>

  <article class="variant">
    <div class="variant__bar">
      <p class="variant__name">A1. Короткое имя варианта
        <span>Одна строка: в чём идея и чем отличается от соседей.</span></p>
      <div class="switch" role="group" aria-label="Направление оформления">
        <button type="button" aria-pressed="true" data-dir="d-theme">Тема</button>
        <button type="button" aria-pressed="false" data-dir="d-mineral">Минерал</button>
        <button type="button" aria-pressed="false" data-dir="d-blue">Чертёж</button>
      </div>
    </div>
    <div class="variant__stage">
      <div class="stage d-theme">
         ...сам блок...
      </div>
    </div>
  </article>
</section>
```

Переключатель направлений уже работает глобально: скрипт в подвале меняет класс `d-*`
на `.stage` внутри этой же `.variant`. Твоя задача - чтобы блок нормально выглядел
во всех трёх направлениях, потому что он берёт цвета и шрифты ТОЛЬКО из переменных.

## Токены (объявлены в 00-head.html, переопределять нельзя)

Цвет: `--paper` `--page` `--ink` `--ink-soft` `--line` `--line-strong` `--accent` `--accent-tint`
`--accent-deep` `--cta` `--cta-ink` `--cta-deep` `--badge` `--badge-ink`
Форма: `--r-s` `--r-m` `--r-l` `--lift` `--lift-hover`
Шрифт: `--f-display` `--f-head` `--f-body`

Готовые классы: `.t-display` `.t-h2` `.t-h3` `.t-body` `.t-small` `.t-num` `.btn` `.btn--ghost`
`.btn--small` `.card` `.pellet`

**Хардкод цвета в твоём CSS запрещён**, кроме полностью прозрачных теней и `rgba(0,0,0,.x)` в градиенте
поверх фотографии. Любой цвет только через `var(--...)`. Это то, что позволяет одному блоку жить
в трёх направлениях и потом переехать в тему сайта.

## Правила контраста (посчитаны, не на глаз)

- Белый текст на `--accent` (#31ACD8) = 2.62:1. **Запрещено.** Активное состояние: заливка
  `--accent-tint` + текст `--ink` (7.41:1), либо заливка `--accent-deep` + белый (4.53:1).
- Белый на `--badge` (#93C240) = 2.09:1. **Запрещено.** Бейдж: заливка `--badge` + текст `--badge-ink`.
- Белый на `--cta` (#FF5B4B) = 3.07:1, это «крупный текст». Разрешено только от 19px/700
  (класс `.btn` уже такой). Кнопка меньше = `.btn--small`, она на `--cta-deep` (4.79:1).
- Вторичный текст только `--ink-soft`, не `opacity` на `--ink`.
- Минимальный функциональный текст 13px. Ничего 9-11px.

## Механика

- Тач-цели от 44×44px, включая пины, точки каруселей, свотчи и шаги.
- Клавиатура: всё интерактивное это `<button>` / `<input>` / `<a>`, не `div` с обработчиком.
  Слайдер «до/после» и любые ползунки только через `<input type=range>`.
- Состояния: `aria-pressed` на переключателях-кнопках, `aria-expanded` на раскрывашках,
  `role="tablist"/"tab"/"tabpanel"` для настоящих табов, `aria-live="polite"` на месте, где меняется результат.
- Анимация: не анимируй `height`/`width`/`max-height`/`padding`. Раскрытие через
  `grid-template-rows:0fr → 1fr`, шкалы через `transform:scaleX()`, появления через `opacity`/`transform`.
  Глобальный `prefers-reduced-motion` уже стоит, отдельных правил не пиши.
- Ничего не автозапускай в цикле. Анимация стартует по действию пользователя либо один раз при
  появлении в экране (IntersectionObserver, `once`).
- Мобильный: сцена уже `container-type:inline-size`, используй `@container` (не `@media`) для
  внутренних брейкпоинтов: `@container (max-width:560px){...}`. Горизонтального переполнения быть не должно.
- Картинки: всегда `loading="lazy"`, `decoding="async"`, всегда `width` и `height` в атрибутах,
  всегда осмысленный `alt`.

## Запрещено (это дефолты категории, не наш дизайн)

- Кикер/надзаголовок мелкими прописными над заголовком. Совсем.
- Карточка внутри карточки.
- Нумерация 01 / 02 / 03, если порядок не несёт информации (в таймлайне несёт, в списке фич нет).
- Градиентный текст, стеклянные размытия ради красоты, цветная полоса `border-left` толще 1px.
- Эмодзи вместо иконок. Иконки только рисованным инлайн-SVG, одна толщина штриха 1.5-2px,
  `stroke="currentColor"`, `fill="none"`.
- Моноширинный шрифт «для технологичности». Для чисел `font-variant-numeric:tabular-nums` (класс `.t-num`).
- Сетка одинаковых карточек «иконка + заголовок + текст» как структура блока.

## Картинки, которые реально существуют (пути от index.html)

Рендеры и фото товара:
- `../assets/product/render-tray-oysterwhite-exploded.webp` (1080px, разнесённая схема слоёв)
- `../assets/product/render-tray-oysterwhite-drawer-open.webp` (лоток с выдвинутым поддоном)
- `../assets/product/render-tray-oysterwhite-closed.png`
- `../assets/product/render-tray-grey-drawer-open.webp`
- `../assets/product/anatomy-lifestyle-mockup-unlabelled.webp` (2048px, лоток в интерьере, разнесённый)
- `../assets/product/hero-tray-grey-cat.webp`, `hero-tray-white-cat.webp`, `hero-tray-black-cat.webp` (2048px, кот в лотке)
- `../assets/product/pellets-macro-1.webp` (4032px, макро гранул), `pellets-white-bg.webp`
- `../assets/product/package-absorbing-pads.webp` (пачка падов), `scoop-zeodeo.webp` (совок)
- `../assets/product/cats.webp`
- `../assets/product/zeodeo-tray-oysterwhite-360-preview.mp4` (360-обзор, есть только он, без постера)
- `../assets/derived/tray-cutaway-cross-section.webp` (разрез), `tray-xray-assembled.webp`
- `../assets/derived/baf-p1-before-messy-floor-dull-light.webp` (грязный пол «до»)
- `../assets/derived/baf-p1-after-clean-floor-real-tray.webp` (чистый пол «после»)
- `../assets/derived/pad-quilt-texture.webp` (текстура пада)
- `../new-photos/room-{grey,white,wood}-tray-{oysterwhite,stonegrey,anthracite}.webp` (9 комнат × цвет)
- `../new-photos/{oysterwhite,stonegrey,anthracite}.webp` и `...-cat.webp` (лоток на белом)

**ВАЖНО:** файлов `render-tray-grey-angle.webp` и `hero-lineup-3-colors.webp` НЕ существует
(в черновике автора они дают 404). Есть только `.jpg`-версии: `render-tray-grey-angle.jpg`,
`hero-lineup-3-colors.jpg`. Ссылайся на `.jpg`.

## Факты о товаре (менять нельзя, они с живого сайта)

- Classic Cat Litter Tray: Starter Kit, **£69.00**, размеры **54 x 42 x 26 см**, коты **до 8 кг**.
  В коробке: лоток, совок, гранулы 1.81 кг, набор падов. Хватает на месяц.
- Гранулы Zeolite 1.8 кг: **£15.50** (1.6 кг засыпка + 200 г запас), хватает на 30 дней на кота до 8 кг.
- Extra Absorbent Pads: 10 шт **£15.50**, 30 шт £48.00, 60 шт £69.00. Размер пада 43 x 29 см.
- Refill Pack: 3.6 кг гранул + 10 падов **£33.50**.
- Гранулы: цилиндры диаметром 5-6 мм, 99% без пыли, природный цеолит.
- Ритм: пад 7 дней, гранулы 30 дней.
- Цвета лотка в прототипе: Oyster White, Stone Grey, Dark Anthracite.

Цены и размеры бери отсюда. Не выдумывай новых чисел, не пиши процентов и «95% случаев».

## Проверка перед сдачей

1. Открой свой фрагмент в Playwright (chromium стоит) на 1440 и 390 px, посмотри скриншот глазами
   через Read. Собери свой фрагмент во временный html с тем же `00-head.html` в начале.
2. Прогони все три направления (`d-theme`, `d-mineral`, `d-blue`) хотя бы на одном варианте: не разъехалось ли.
3. Никакого горизонтального скролла на 390px.
4. Отчитайся: путь к файлу, список вариантов, что проверил, что осталось.
