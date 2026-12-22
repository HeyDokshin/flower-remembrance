# Flower Remembrance

<img src="icons/icon-512.png" width="96" alt="White flower on a black background">

A generative memorial. Every flower on the screen stands for one person killed or injured in the explosions at the Prva Iskra plant in Barič, near Belgrade, Serbia, on 12 December 2026.

**Open it:** https://heydokshin.github.io/flower-remembrance/

There is no text on the canvas. The numbers are carried only by the flowers.

## What you see

| Flowers | Who they stand for | Count on 22 Dec 2026 |
|---|---|---|
| Largest, white | people who were killed | 20 |
| Medium, red (poppies, roses, dahlias) | injured people who were hospitalised | 240 |
| Smaller, mixed wildflowers | other injured people | 1,532 |

One flower is one person: 1,792 flowers in total.

## Two views

- **[Whole field](https://heydokshin.github.io/flower-remembrance/)** — every flower fits on one screen, so the scale of the event is visible at a glance. Flowers are small.
- **[Scrolling field](https://heydokshin.github.io/flower-remembrance/scroll.html)** — flowers are large and detailed, and the field is several screens tall.

Click or tap anywhere to rearrange the field. The same flowers travel to new places.

## The counts stay current

When the page opens, and every 10 minutes after that, it reads the casualty figures from the infobox of the English Wikipedia article [2026 Barič explosions](https://en.wikipedia.org/wiki/2026_Bari%C4%8D_explosions).

- If a number has grown, a new flower blooms for each additional person, and the existing flowers move over to make room.
- Only increases are applied. A lower number, or a jump of ten times or more, is ignored as a likely bad edit.
- If Wikipedia cannot be reached, the page keeps the figures from 22 December 2026 that are built into the code.

The page does not read news sites directly. Wikipedia editors update the infobox from press reports, so changes arrive with some delay.

## The flowers are generated, not drawn

Nothing is loaded from image files. Each flower is drawn in code on an HTML canvas from its own random seed:

- ten species: daisy, aster, cosmos, buttercup, cornflower, dahlia, chrysanthemum, lily, poppy and rose;
- petal count, shape, colour, edge ripple and rotation differ from flower to flower;
- petals have veins, a shaded base, a light rim and a shadow on the petals below;
- centres have seeds laid out in a spiral, and stamens where the species has them.

The address bar holds the seed of the current arrangement, so a link reproduces the same field.

## Web app

The site is an installable web app. In Chrome or Edge use "Install app"; in Safari on iPhone use Share → Add to Home Screen. Once it has been opened online, it also opens offline with the last built-in counts.

## Run it locally

```bash
python3 -m http.server 8765
```

Then open http://localhost:8765/. There is no build step and there are no dependencies.

## Files

| File | Purpose |
|---|---|
| `index.html` | whole-field view |
| `scroll.html` | scrolling view |
| `app.js` | flower generation, layout, transitions, Wikipedia check |
| `style.css` | page styles |
| `manifest.webmanifest`, `sw.js` | web app install and offline support |
| `icons/` | app icon: a white flower on black |

To use other figures, change the `DATA` line at the top of `app.js`.

## Source of the figures

Wikipedia, [2026 Barič explosions](https://en.wikipedia.org/wiki/2026_Bari%C4%8D_explosions), read on 22 December 2026: 20 deaths, 1,772 injuries, 240 of the injured hospitalised. Early reports gave lower death tolls.
