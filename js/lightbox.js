// Großansicht als <dialog>: Fokus bleibt darin, Esc schließt, die Seite dahinter ist inaktiv.
// Übergang: Das Bild wächst aus seiner Position in der Galerie (FLIP-Technik) und kehrt beim
// Schließen dorthin zurück – so bleibt klar, wo man in der Galerie ist.
// Bei reduzierter Bewegung wird nur umgeschaltet.
//
// „Zurück“ (Browser, Wischgeste am Handy) schließt die Großansicht, statt die Seite zu verlassen: Beim Öffnen
// kommt ein Schritt in den Verlauf (gleiche Adresse), beim Schließen verschwindet er wieder.
//
// Neben dem Bild (breit) bzw. per i-Knopf darunter (schmal): Titel, Herkunft („TRIP · SEOUL · 2026 →“),
// Aufnahmedaten und Tag-Chips. Angezeigt wird nur, was in albums.json steht.
// Das Markup erzeugt dieses Modul selbst, damit jede Seite (Eintrag, Collection) dieselbe Großansicht hat.
// Styles: css/lightbox.css

import { collectionUrl, entryUrl, hasOwnPage, imageAttrs } from './data.js';
import { TECH_TAGS, formatExif, monoUpper, nameWithYear, pad2 } from './format.js';

const gsap = window.gsap;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const animated = Boolean(gsap) && !reducedMotion;
const wideQuery = matchMedia('(min-width: 64rem)');   // muss zu css/lightbox.css passen

const MARKUP = `
  <div class="lightbox__backdrop" data-lightbox-backdrop></div>
  <div class="lightbox__stage" data-lightbox-stage>
    <img class="lightbox__img" data-lightbox-img alt="" crossorigin="anonymous">
  </div>

  <div class="lightbox__chrome" data-lightbox-chrome>
    <span class="lightbox__corner lightbox__corner--tl" aria-hidden="true"></span>
    <span class="lightbox__corner lightbox__corner--tr" aria-hidden="true"></span>
    <span class="lightbox__corner lightbox__corner--bl" aria-hidden="true"></span>
    <span class="lightbox__corner lightbox__corner--br" aria-hidden="true"></span>

    <div class="lightbox__top">
      <p class="lightbox__counter" aria-hidden="true">
        <span class="lightbox__number" data-lightbox-number>01</span>
        <span class="label label--quiet" data-lightbox-total>/ 01</span>
      </p>
      <div class="lightbox__actions">
        <button class="lightbox__info-toggle" type="button" data-lightbox-toggle aria-expanded="false" aria-controls="lightbox-info" aria-label="Aufnahmedaten anzeigen">
          <span aria-hidden="true">i</span>
        </button>
        <button class="lightbox__close label" type="button" data-lightbox-close>
          Schließen
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.25"><path d="M5 5l14 14M19 5L5 19"/></svg>
        </button>
      </div>
    </div>

    <button class="lightbox__nav lightbox__nav--prev" type="button" data-lightbox-prev aria-label="Vorheriges Bild">
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1"><path d="M15 4l-8 8 8 8"/></svg>
    </button>
    <button class="lightbox__nav lightbox__nav--next" type="button" data-lightbox-next aria-label="Nächstes Bild">
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1"><path d="M9 4l8 8-8 8"/></svg>
    </button>

    <div class="lightbox__caption">
      <p class="lightbox__title" data-lightbox-title></p>
    </div>

    <div class="lightbox__info" id="lightbox-info" data-lightbox-info>
      <p class="lightbox__info-title" data-lightbox-info-title></p>
      <span class="lightbox__origin label" data-lightbox-origin></span>
      <p class="lightbox__exif" data-lightbox-exif>
        <span class="lightbox__gear" data-lightbox-gear></span>
        <span class="lightbox__settings" data-lightbox-settings></span>
      </p>
      <ul class="lightbox__tags" data-lightbox-tags aria-label="Tags"></ul>
      <p class="lightbox__demo label label--quiet" data-lightbox-demo>Demo-Bild</p>
    </div>
  </div>

  <p class="visually-hidden" data-lightbox-status aria-live="polite"></p>`;

/** Legt das <dialog> an (einmal pro Seite) */
function createDialog() {
  const dialog = document.createElement('dialog');
  dialog.className = 'lightbox';
  dialog.dataset.lightbox = '';
  dialog.setAttribute('aria-label', 'Großansicht');
  dialog.setAttribute('aria-modal', 'true');
  dialog.innerHTML = MARKUP;
  document.body.append(dialog);
  return dialog;
}

/**
 * @param images          [{ entry, image }] in Anzeigereihenfolge – Bilder dürfen aus verschiedenen Einträgen stammen
 * @param thumbs          (index) → { button, img } des Bildes auf der Seite (Start- und Zielpunkt des Übergangs)
 * @param collections     alle Collections (für die Namen der Tag-Chips)
 * @param currentEntryId  Eintrag der aktuellen Seite: dessen Herkunftszeile ist kein Link
 */
export function createLightbox({ images, thumbs, collections = [], currentEntryId = null }) {
  const dialog = document.querySelector('[data-lightbox]') ?? createDialog();
  const q = (name) => dialog.querySelector(`[data-lightbox-${name}]`);
  const ui = {
    backdrop: q('backdrop'),
    stage: q('stage'),
    img: q('img'),
    chrome: q('chrome'),
    number: q('number'),
    total: q('total'),
    title: q('title'),
    info: q('info'),
    infoTitle: q('info-title'),
    origin: q('origin'),
    exif: q('exif'),
    gear: q('gear'),
    settings: q('settings'),
    tags: q('tags'),
    demo: q('demo'),
    toggle: q('toggle'),
    status: q('status'),
    close: q('close'),
    prev: q('prev'),
    next: q('next'),
  };
  const collectionNames = new Map(collections.map((c) => [c.id, c.name]));

  let current = 0;
  let target = 0;        // dorthin wird geblättert – jeder Tipp zählt, auch während eines Wechsels
  let phase = 'idle';    // 'open' | 'out' | 'in' | 'idle': was das Bild gerade macht
  let session = 0;       // zählt beim Schließen hoch und beendet so einen laufenden Wechsel
  let closing = false;
  let drag = null;       // laufende Wischbewegung
  let loadId = 0;        // verhindert, dass ein langsam geladenes Bild ein neueres überschreibt
  let infoOpen = false;  // schmale Bildschirme: Aufnahmedaten eingeblendet?
  let inHistory = false; // liegt für die offene Großansicht ein Schritt im Verlauf?

  ui.total.textContent = `/ ${pad2(images.length)}`;
  ui.prev.hidden = ui.next.hidden = images.length < 2;

  // ---------- Bild ----------

  /** Anzeigegröße: so groß wie möglich innerhalb der Bühne, Seitenverhältnis bleibt */
  function measure(index) {
    const { width, height } = images[index].image;
    const box = ui.stage.getBoundingClientRect();
    const ratio = width / height;
    const w = Math.min(box.width, box.height * ratio, width);
    return { w, h: w / ratio };
  }

  function fit(index) {
    const { w, h } = measure(index);
    ui.img.style.width = `${w}px`;
    ui.img.style.height = `${h}px`;
    return w;
  }

  /** Zeigt sofort die schon geladene Galerie-Fassung und tauscht sie gegen die große, sobald sie da ist */
  function setSource(index, displayWidth) {
    const id = ++loadId;
    const { entry, image } = images[index];
    const attrs = imageAttrs(entry, image);
    const thumb = thumbs(index).img;

    ui.img.alt = image.alt;
    ui.img.removeAttribute('srcset');
    ui.img.src = thumb.complete && thumb.naturalWidth ? thumb.currentSrc : attrs.src;

    const full = new Image();
    full.crossOrigin = attrs.crossOrigin;   // gleicher Modus wie die Galerie → aus dem Cache
    full.sizes = `${Math.ceil(displayWidth)}px`;
    full.srcset = attrs.srcset;
    full.src = attrs.src;
    full.decode()
      .then(() => { if (id === loadId && ui.img.src !== full.currentSrc) ui.img.src = full.currentSrc; })
      .catch(() => {});
  }

  /** Nachbarbilder vorladen, damit Blättern sofort geht */
  function preloadAround(index) {
    for (const offset of [1, -1]) {
      const target = (index + offset + images.length) % images.length;
      const { entry, image } = images[target];
      const attrs = imageAttrs(entry, image);
      const pre = new Image();
      pre.crossOrigin = attrs.crossOrigin;
      pre.sizes = `${Math.ceil(measure(target).w)}px`;
      pre.srcset = attrs.srcset;
      pre.src = attrs.src;
    }
  }

  // ---------- Infobereich ----------

  /**
   * Herkunft: „Seoul · 2026 →“ als Link zum Eintrag. Nur Text auf dessen eigener Seite und bei Einträgen
   * ohne eigene Seite (Bildwand: „Aprilia Tuono 660 · 2022“, Frames nur das Jahr).
   */
  function renderOrigin(entry) {
    const text = monoUpper(entry.kind === 'frame' ? String(entry.year ?? '') : nameWithYear(entry));
    const linked = hasOwnPage(entry) && entry.id !== currentEntryId;
    const origin = document.createElement(linked ? 'a' : 'span');
    origin.className = 'lightbox__origin label';
    origin.dataset.lightboxOrigin = '';
    origin.textContent = linked ? `${text} →` : text;
    if (linked) origin.href = entryUrl(entry);
    ui.origin.replaceWith(origin);
    ui.origin = origin;
  }

  /** Aufnahmedaten – fehlende Werte entfallen, ohne Daten verschwindet der ganze Block */
  function renderExif(image) {
    const { gear, settings } = formatExif(image.exif);
    ui.gear.textContent = monoUpper(gear.join(' · '));
    ui.gear.hidden = !gear.length;
    ui.settings.replaceChildren(...settings.map((value) => Object.assign(document.createElement('span'), { textContent: monoUpper(value) })));
    ui.settings.hidden = !settings.length;
    ui.exif.hidden = !gear.length && !settings.length;
  }

  /** Tags als Chips: Collections verlinkt, Technik-Tags (Analog) als Text */
  function renderTags(image) {
    const tags = (image.tags ?? []).filter((tag) => collectionNames.has(tag) || TECH_TAGS[tag]);
    ui.tags.replaceChildren(...tags.map((tag) => {
      const li = document.createElement('li');
      const isCollection = collectionNames.has(tag);
      const chip = document.createElement(isCollection ? 'a' : 'span');
      chip.className = 'chip';
      chip.textContent = isCollection ? collectionNames.get(tag) : TECH_TAGS[tag];
      if (isCollection) chip.href = collectionUrl(tag);
      li.append(chip);
      return li;
    }));
    ui.tags.hidden = !tags.length;
  }

  /** Schmal + eingeblendet: Platz unter dem Bild schaffen (die Bühne passt das Bild dann neu ein) */
  function updateInfoSpace() {
    const space = !wideQuery.matches && infoOpen ? ui.info.offsetHeight + 16 : 0;
    dialog.style.setProperty('--info-h', `${space}px`);
  }

  function setInfoOpen(open) {
    infoOpen = open;
    dialog.classList.toggle('is-info-open', open);
    ui.toggle.setAttribute('aria-expanded', String(open));
    ui.toggle.setAttribute('aria-label', open ? 'Aufnahmedaten ausblenden' : 'Aufnahmedaten anzeigen');
    updateInfoSpace();
    fit(current);
  }

  function show(index) {
    current = index;
    const { entry, image } = images[index];
    const title = image.title ?? '';
    ui.number.textContent = pad2(index + 1);
    ui.title.textContent = title;
    ui.infoTitle.textContent = title;
    ui.infoTitle.hidden = !title;
    renderOrigin(entry);
    renderExif(image);
    renderTags(image);
    ui.demo.hidden = image.demo == null;
    updateInfoSpace();   // Inhalt ändert die Höhe des Infobereichs → erst dann das Bild einpassen
    setSource(index, fit(index));
    ui.status.textContent = `Bild ${index + 1} von ${images.length}${title ? `: ${title}` : ''}`;
    if (images.length > 1) preloadAround(index);
  }

  /** Wartet, bis das Bild dekodiert ist – höchstens 0,8 s */
  function ready(img) {
    const decoded = img.decode ? img.decode().catch(() => {}) : Promise.resolve();
    return Promise.race([decoded, new Promise((resolve) => setTimeout(resolve, 800))]);
  }

  // ---------- Verlauf: „Zurück“ schließt die Großansicht ----------

  const historyIndex = () => {
    const index = history.state?.lightbox;
    return Number.isInteger(index) && images[index] ? index : null;
  };

  function pushHistory(index) {
    // Beim Zurückgehen soll der Browser nicht an die alte Stelle scrollen: close() holt das zuletzt gezeigte Bild
    // ins Blickfeld. Gilt nur für diesen einen Schritt, danach übernimmt wieder der Browser.
    history.scrollRestoration = 'manual';
    history.pushState({ ...history.state, lightbox: index }, '');
    history.scrollRestoration = 'auto';
    inHistory = true;
  }

  /** Geschlossen per Knopf, Esc oder Tipp daneben: den eigenen Schritt wieder aus dem Verlauf nehmen */
  function leaveHistory() {
    if (!inHistory) return;
    inHistory = false;
    history.back();
  }

  addEventListener('popstate', (event) => {
    const index = historyIndex();
    if (index !== null) {   // „Vorwärts“ nach dem Schließen: Bild wieder zeigen
      if (!dialog.open) open(index, { push: false });
      inHistory = dialog.open;
      return;
    }
    inHistory = false;
    setTimeout(() => { if (historyIndex() === null) history.scrollRestoration = 'auto'; }, 100);
    // Hat der Browser den Wechsel schon selbst gezeigt (Wischgeste), nicht noch einmal animieren
    if (dialog.open) close({ instant: event.hasUAVisualTransition });
  });

  // Link in der Großansicht (Herkunft, Tag): aktuelles Bild merken, damit „Zurück“ wieder genau dort landet
  dialog.addEventListener('click', (event) => {
    if (inHistory && event.target.closest('a')) history.replaceState({ ...history.state, lightbox: current }, '');
  });

  // ---------- Öffnen / Schließen ----------

  /** push: false, wenn die Seite direkt mit diesem Bild öffnet – „Zurück“ führt dann dorthin, wo man herkam */
  function open(index, { push = true } = {}) {
    if (dialog.open) return;
    if (push) pushHistory(index);
    document.documentElement.classList.add('has-lightbox');
    dialog.showModal();
    ui.close.focus({ preventScroll: true });   // nicht jeder Browser setzt den Fokus in den Dialog
    target = index;
    show(index);
    if (!animated) return;

    const thumb = thumbs(index).img;
    const from = thumb.getBoundingClientRect();
    const to = ui.img.getBoundingClientRect();
    phase = 'open';
    thumb.style.visibility = 'hidden';
    const done = () => {
      phase = 'idle';
      thumb.style.visibility = '';
      if (target !== current) turn();   // schon während des Öffnens weitergetippt
    };
    gsap.timeline({ onComplete: done })
      .fromTo(ui.backdrop, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.45, ease: 'power1.out' }, 0)
      .fromTo(ui.img, { x: from.left - to.left, y: from.top - to.top, scale: from.width / to.width },
        { x: 0, y: 0, scale: 1, duration: 0.8, ease: 'expo.out' }, 0)
      // nur Deckkraft (nicht autoAlpha): unsichtbare Elemente würden den Fokus verlieren
      .fromTo(ui.chrome, { opacity: 0 }, { opacity: 1, duration: 0.4, ease: 'power1.out' }, 0.35);
  }

  async function close({ instant = false } = {}) {
    if (!dialog.open || closing) return;
    closing = true;
    leaveHistory();
    session++;
    drag = null;
    const thumb = thumbs(current).img;

    // Galerie-Bild in den sichtbaren Bereich holen (unsichtbar hinter der Lightbox),
    // damit das Bild an seinen Platz zurückfliegen kann
    const rect = thumb.getBoundingClientRect();
    if (rect.top < 0 || rect.bottom > innerHeight) thumb.scrollIntoView({ block: 'center' });

    if (animated && !instant) {
      gsap.killTweensOf([ui.img, ui.backdrop, ui.chrome]);
      gsap.set(ui.img, { x: 0, y: 0, scale: 1, autoAlpha: 1 });
      const from = ui.img.getBoundingClientRect();
      const to = thumb.getBoundingClientRect();
      thumb.style.visibility = 'hidden';
      await gsap.timeline()
        .to(ui.chrome, { autoAlpha: 0, duration: 0.2 }, 0)
        .to(ui.img, { x: to.left - from.left, y: to.top - from.top, scale: to.width / from.width, duration: 0.6, ease: 'power3.inOut' }, 0)
        .to(ui.backdrop, { autoAlpha: 0, duration: 0.45, ease: 'power1.in' }, 0.15);
    }
    dialog.close();   // löst 'close' aus → cleanup
  }

  function cleanup() {
    leaveHistory();   // falls der Browser den Dialog selbst geschlossen hat, ohne close()
    loadId++;
    session++;
    drag = null;
    gsap?.killTweensOf([ui.img, ui.backdrop, ui.chrome]);
    gsap?.set([ui.img, ui.backdrop, ui.chrome], { clearProps: 'transform,opacity,visibility' });
    const { button, img } = thumbs(current);
    img.style.visibility = '';
    document.documentElement.classList.remove('has-lightbox');
    phase = 'idle';
    closing = false;
    button.focus({ preventScroll: true });   // Fokus zurück auf das zuletzt gezeigte Bild
  }

  // ---------- Blättern ----------

  /** Bewegt das Bild; endet auch dann, wenn die Bewegung unterbrochen wird (kill) */
  function move(vars) {
    if (!animated) return Promise.resolve();
    return new Promise((resolve) => gsap.to(ui.img, { ...vars, overwrite: true, onComplete: resolve, onInterrupt: resolve }));
  }

  /** Blättert um delta Bilder. Der Zähler springt sofort mit, das Bild folgt. */
  function go(delta, swiped = false) {
    if (closing || images.length < 2) return;
    target = (target + delta + images.length) % images.length;
    ui.number.textContent = pad2(target + 1);
    if (phase === 'idle') turn(Math.sign(delta), swiped);
    else if (phase === 'in') { gsap?.killTweensOf(ui.img); turn(Math.sign(delta), swiped); }
    // 'open' und 'out': der laufende Übergang zeigt am Ende das neue Ziel
  }

  /** Ein Wechsel: altes Bild hinaus, Ziel laden, hinein. Wer währenddessen weitertippt, verschiebt nur das Ziel. */
  async function turn(direction = 1, swiped = false) {
    const id = ++session;
    const shift = (swiped ? 80 : 32) * direction;
    phase = 'out';
    // nach dem Wischen weiter in Fingerrichtung, sonst kurzer Versatz aus der Mitte
    const x = swiped ? Number(gsap?.getProperty(ui.img, 'x') ?? 0) - shift : -shift;
    await move({ opacity: 0, x, duration: swiped ? 0.16 : 0.2, ease: swiped ? 'power1.out' : 'power2.in' });
    do {
      if (id !== session) return;
      show(target);
      await ready(ui.img);
    } while (target !== current);   // beim Laden weitergetippt: gleich das neue Ziel laden
    if (id !== session) return;
    phase = 'in';
    if (animated) gsap.set(ui.img, { x: shift, opacity: 0 });
    await move({ opacity: 1, x: 0, duration: 0.45, ease: 'power2.out' });
    if (id === session) phase = 'idle';
  }

  // ---------- Bedienung ----------

  ui.close.addEventListener('click', () => close());
  ui.prev.addEventListener('click', () => go(-1));
  ui.next.addEventListener('click', () => go(1));
  ui.backdrop.addEventListener('click', () => { if (!isZoomed()) close(); });
  ui.toggle.addEventListener('click', () => setInfoOpen(!infoOpen));

  // Esc: eigene Schließen-Animation statt sofortigem Schließen
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    close();
  });
  dialog.addEventListener('close', cleanup);

  // Pfeiltasten blättern, „i“ blendet die Aufnahmedaten ein/aus (schmale Bildschirme)
  document.addEventListener('keydown', (event) => {
    if (!dialog.open || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.repeat && phase !== 'idle') { if (event.key.startsWith('Arrow')) event.preventDefault(); return; }   // Taste gehalten: Bild für Bild
    if (event.key === 'ArrowRight') { event.preventDefault(); go(1); }
    if (event.key === 'ArrowLeft') { event.preventDefault(); go(-1); }
    if (event.key === 'i' && !wideQuery.matches) setInfoOpen(!infoOpen);
  });

  // Mit zwei Fingern aufgezogen: Ein Finger verschiebt dann den Ausschnitt (übernimmt der Browser, siehe .is-zoomed
  // in css/lightbox.css). Blättern per Wisch und Schließen per Tipp daneben gibt es erst wieder ohne Zoom.
  function isZoomed() { return (window.visualViewport?.scale ?? 1) > 1.1; }   // kaum merklicher Restzoom zählt nicht
  const updateZoom = () => dialog.classList.toggle('is-zoomed', isZoomed());
  window.visualViewport?.addEventListener('resize', updateZoom);
  updateZoom();   // die Seite kann schon vor dem Öffnen aufgezogen sein
  // zweiter Finger, egal wo: zoomen statt wischen
  dialog.addEventListener('pointerdown', (event) => { if (!event.isPrimary) cancelDrag(); }, true);

  // Wischen blättert (das Bild folgt dem Finger), Tipp neben das Bild schließt
  ui.stage.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0 || isZoomed()) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, onImage: event.target === ui.img, axis: null, follow: false, lastX: event.clientX, lastT: event.timeStamp, speed: 0 };
  });

  ui.stage.addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.axis) {
      if (Math.hypot(dx, dy) < 8) return;
      drag.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      if (drag.axis === 'x') {
        ui.stage.setPointerCapture(event.pointerId);   // auch weiter verfolgen, wenn der Finger die Bühne verlässt
        if (animated && images.length > 1 && (phase === 'idle' || phase === 'in')) {
          // ein noch hereinkommendes Bild anhalten und übernehmen, ohne Sprung
          session++;
          phase = 'idle';
          gsap.killTweensOf(ui.img);
          drag.follow = true;
          drag.offset = Number(gsap.getProperty(ui.img, 'x')) - dx;
        }
      }
    }
    if (drag.axis !== 'x') return;
    const dt = event.timeStamp - drag.lastT;
    if (dt > 0) {
      drag.speed = 0.6 * ((event.clientX - drag.lastX) / dt) + 0.4 * drag.speed;   // px/ms, geglättet
      drag.lastX = event.clientX;
      drag.lastT = event.timeStamp;
    }
    if (drag.follow && phase === 'idle') {
      const x = dx + drag.offset;
      gsap.set(ui.img, { x, opacity: 1 - 0.5 * Math.min(1, Math.abs(x) / innerWidth) });
    }
  });

  ui.stage.addEventListener('pointerup', (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    const { x, y, onImage, axis, lastT, speed } = drag;
    const dx = event.clientX - x;
    const dy = event.clientY - y;
    // Schnipsen reicht auch auf kurzem Weg; zurückgeschnipst = doch nicht blättern
    const flick = event.timeStamp - lastT < 80 && Math.abs(speed) > 0.4 ? Math.sign(speed) : 0;
    if (axis === 'x' && (flick ? flick === Math.sign(dx) && Math.abs(dx) > 16 : Math.abs(dx) > 50)) {
      const { follow } = drag;
      drag = null;
      go(dx < 0 ? 1 : -1, follow);
      return;
    }
    cancelDrag();
    if (!axis && Math.hypot(dx, dy) < 8 && !onImage) close();
  });
  ui.stage.addEventListener('pointercancel', cancelDrag);

  /** Nicht geblättert: Bild gleitet in die Mitte zurück */
  function cancelDrag() {
    if (drag?.follow && phase === 'idle' && !closing) move({ x: 0, opacity: 1, duration: 0.35, ease: 'power3.out' });
    drag = null;
  }

  // Fenstergröße geändert: Platz für die Aufnahmedaten neu berechnen, Bild neu einpassen
  new ResizeObserver(() => { if (dialog.open) fit(current); }).observe(ui.stage);
  wideQuery.addEventListener('change', () => { if (dialog.open) updateInfoSpace(); });

  // Zurück von einer anderen Seite, auf die ein Link in der Großansicht führte: dasselbe Bild wieder öffnen
  if (historyIndex() !== null) {
    requestAnimationFrame(() => {
      const index = historyIndex();   // inzwischen schon weiter zurückgegangen? Dann nichts öffnen
      if (index === null || dialog.open) return;
      open(index, { push: false });
      inHistory = true;
    });
  }

  return { open, close };
}
