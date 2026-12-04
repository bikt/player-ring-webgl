# Фон v3 — GoGo Penguin

Вариант фона для сравнения с v1 и v2 в WebGL-плеере.

Исходная фотография: [Universal Music, галерея GoGo Penguin](https://www.universal-music.de/gogo-penguin/fotos), [файл фотографии](https://images.universal-music.de/img/assets/496/496339/991/720/gogo-penguin.jpg). Автор фотографии на доступной странице не указан. Это исходный портрет группы, а не сгенерированные музыканты.

Обработка: встроенный генератор изображений, редактирование фотографии с сохранением лиц и композиции. Отдельным вызовом подготовлена приближённая карта глубины по фотографии. Карта описывает форму и слои, а не измеренную глубину сцены.

Файлы в стенде:

- `assets/gogo-penguin-photo-red-v3.png` — чёрно-белый портрет с крупной красной надписью.
- `assets/gogo-penguin-photo-depth-v3.png` — согласованная карта глубины: светлое ближе, тёмное дальше.

## Запрос для фотографии

Use case: identity-preserve / text compositing. Edit target: the attached authentic black-and-white GoGo Penguin band photograph from Universal Music. Create a square background asset for an experimental music player. Preserve the exact three real musicians, faces, expressions, hair, glasses, clothing, positions, proportions, crop, background and photographic detail. Keep the photograph entirely monochrome. The ONLY visual addition is one very large, bold, vivid flat red typographic line, centered both horizontally and vertically: "gogo penguin" (verbatim, all lowercase). Use Helvetica Neue Black or a very close heavy Swiss grotesk, normal tracking, no outline, no shadow. The single line spans about 88–92% of the square width; text lies across the upper torsos at the middle of the square, leaving all faces visible. Text must be sharp, correctly spelled, readable, solid saturated red (#F02536). Do not add any other text, borders, effects, logos or graphic elements. Do not invent, retouch, replace or rearrange the musicians. Maintain square 1:1 composition.

## Запрос для карты глубины

Create ONLY a precise, aligned grayscale DEPTH MAP of the attached square GoGo Penguin portrait with the text "gogo penguin". This is a technical companion texture for a WebGL particle relief, not a new artwork. Keep EXACT camera framing, square 1:1 crop, silhouettes, head and body positions and all letter shapes aligned pixel-for-pixel with the source. If possible output 1254x1254. Encoding: near objects LIGHTER, farther objects DARKER. Plain studio background is uniformly dark gray approximately 20/255. The left/back musician is mid gray about 105–145; the center musician nearer about 145–180; the front/right musician about 180–215, with natural smooth face/body curvature and gently rounded heads/noses slightly nearer. CLOTHING PATTERNS, light/shadow and skin color must not be copied as texture: represent geometric depth only, smooth surfaces with clean silhouette boundaries. The large text across the middle is a flat, uniform near layer at approximately 225, with exact letter outlines matching the source; holes show the underlying portrait depth. No visible red or any color, no photographic shading, no added text, no labels, no border, no legend, no changes to layout. All pixels achromatic. Output just the depth map image, filling the complete square.
