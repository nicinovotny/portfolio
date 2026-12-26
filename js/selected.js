// Seite „Selected“: eine kleine Auswahl aus allen Collections als Bildstrecke – Querformate einzeln und groß,
// zwei aufeinanderfolgende Hochformate als Paar. Bilder, Reihenfolge und Text stehen in albums.json unter "selected".
// Unter jedem Bild Titel und Herkunft (Link, wenn es ein Album gibt); die Großansicht blättert durch die ganze Auswahl.

import { getCollections, getSelected } from './data.js';
import { createGalleryItem, layoutStrip, originCaption } from './gallery.js';
import { createLightbox } from './lightbox.js';

const root = document.querySelector('[data-selected]');
const el = {
  text: root.querySelector('[data-selected-text]'),
  readout: root.querySelector('[data-selected-readout]'),
  strip: root.querySelector('[data-selected-strip]'),
};

init();

async function init() {
  let selected;
  let collections;
  try {
    [selected, collections] = await Promise.all([getSelected(), getCollections({ all: true })]);
  } catch (error) {
    console.error(error);
    el.text.textContent = 'Die Bilder konnten nicht geladen werden. Läuft die Seite über einen lokalen Server (z. B. npx serve)?';
    return;
  }

  const { text, images } = selected;
  el.text.textContent = text;
  el.readout.textContent = [`${images.length} ${images.length === 1 ? 'Bild' : 'Bilder'}`, yearSpan(images)].filter(Boolean).join(' · ');
  if (!images.length) return;

  const items = images.map((item, index) => createGalleryItem(item.entry, item.image, index, originCaption(item)));
  // Das erste Bild ist sofort sichtbar (hier gibt es keine Bühne, die Vorrang hat) → nicht auf Lazy Loading warten
  Object.assign(items[0].img, { loading: 'eager', fetchPriority: 'high' });
  layoutStrip(el.strip, items);

  const lightbox = createLightbox({ images, thumbs: (i) => items[i], collections });
  items.forEach(({ button }, i) => button.addEventListener('click', () => lightbox.open(i)));
}

/** Zeitraum der Auswahl, z. B. „2021–2026“ */
function yearSpan(images) {
  const years = images.map(({ entry }) => entry.year).filter(Boolean);
  if (!years.length) return '';
  const first = Math.min(...years);
  const last = Math.max(...years);
  return first === last ? String(first) : `${first}–${last}`;
}
