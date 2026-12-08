# Мои дела

Личный список задач с поиском, приоритетами и светлой и тёмной темой. Задачи, их порядок и выбранная тема сохраняются в браузере.

[Открыть демо на GitHub Pages](https://usti-ks.github.io/todo-list/)

![Список задач с загруженным примером](preview.jpg)

## Как пользоваться

- Введите задачу и нажмите **Enter** или **Добавить**. Нажмите на флажок перед добавлением, если задача важная.
- Используйте чекбокс, чтобы отметить выполнение. Поиск работает вместе с фильтрами **Все**, **Активные** и **Выполненные**.
- Дважды нажмите на текст задачи или выберите иконку карандаша. **Enter** и выход из поля сохраняют правку, **Esc** отменяет её.
- Перетащите задачу за ручку слева. Для управления с клавиатуры выберите ручку клавишей **Tab** и нажмите **↑** или **↓**.
- После удаления есть четыре секунды, чтобы вернуть задачу. Кнопка **Очистить выполненные** удаляет все завершённые задачи с возможностью отмены.
- В пустом списке нажмите **Загрузить пример**, чтобы увидеть работу фильтров и прогресса.

## Локальный запуск

Распакуйте проект и откройте `index.html` в браузере. Для сайта достаточно HTML, CSS и JavaScript. Сборка и установка зависимостей не нужны. Для надёжного хранения используйте HTTP или HTTPS, поскольку доступ к `localStorage` для страниц `file://` зависит от браузера.

## Тесты

Запустите из папки проекта с установленным Node.js 18+:

```bash
node --test tests/todoLogic.test.js
```

Тесты проверяют добавление, выполнение, редактирование, удаление, его отмену, порядок, фильтры, поиск и чтение сохранённых задач. Логика в `todoLogic.js` отделена от интерфейса в `app.js`. Пользовательский текст вставляется через `textContent`.

## AI-инструменты

В разработке использовался **OpenAI Codex**. С его помощью спроектирован интерфейс, написаны код и автотесты и проверены основные сценарии в браузере. Стеклянная скульптура для фона создана в **OpenAI ImageGen**.

<details>
<summary>Промпт для фонового изображения</summary>

```text
Use case: product-mockup. Make a brand new image, only a background for a Russian minimalist task planner website. High-end photorealistic editorial CGI of thick transparent handblown clear glass and creamy matte sculptural ceramic on a cool porcelain-gray studio set. Landscape wide 3:2, full bleed. On the right half: a very large, tilted clear glass torus with a deep concave edge and big bright white reflections, clearly legible silhouetted against the setting, slightly cropped at the right edge, perched among a small brushed silver orb near the lower right and off-white ceramic surfaces. One molten apricot-orange solid sphere is seen partially through thick glass and blooms into a subtle fiery caustic at the lower right. The right edge should remain visually interesting from top to bottom. Far lower left only: a soft broad arc reflection from a blurred glass surface, no discrete object needed. Left-mid and upper-left 49% remain quiet and almost empty, like cool misty white studio air #F7F8FA, intended to hold dark legible UI. Expensive optical refraction, soft daylight from upper left, restrained champagne-gray shadows; realistic studio photography, large simple geometry, smooth tonal transitions. Palette: neutral porcelain gray-white, warm sand, silver, one decisive amber-orange accent. Match the user's visual reference's tactile quality, translucent material and warm glow, while creating a distinct composition. Background artwork only, no typography, logos, plants, food, layout grids, fake UI, screenshot or watermark.
```

</details>
