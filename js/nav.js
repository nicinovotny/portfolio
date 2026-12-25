// Navigation: markiert die aktuelle Seite, steuert das Handy-Menü und holt am Handy die Kopfzeile
// beim Hochscrollen zurück.

const nav = document.querySelector('.site-nav');
const toggle = document.querySelector('.menu-toggle');

// Aktuellen Menüpunkt markieren (Dateiname der Seite = href des Links).
// ".html" wird ignoriert, weil manche Server saubere URLs ohne Endung liefern.
const pageName = (path) => path.split('/').pop().replace(/\.html$/, '') || 'index';
// Unterseiten gehören zu einem Menüpunkt: Collection und Eintrag → „Collections“
const SECTIONS = { collection: 'collections', entry: 'collections' };
const currentPage = pageName(location.pathname);
const currentSection = SECTIONS[currentPage];
nav?.querySelectorAll('a[href]').forEach((link) => {
  const target = pageName(link.getAttribute('href'));
  if (target === currentPage) link.setAttribute('aria-current', 'page');
  else if (target === currentSection) link.setAttribute('aria-current', 'true');
});

// Alles außerhalb der Kopfzeile – wird bei offenem Handy-Menü für Tastatur und Screenreader gesperrt
const outside = [...document.body.children].filter((el) => !el.contains(nav) && el.tagName !== 'SCRIPT');

function setMenu(open) {
  nav.classList.toggle('is-open', open);
  document.body.classList.toggle('menu-open', open);
  outside.forEach((el) => { el.inert = open; });
  toggle.setAttribute('aria-expanded', String(open));
  toggle.textContent = open ? 'Schließen' : 'Menü';
}

if (nav && toggle) {
  toggle.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));

  // Escape schließt das Menü und gibt den Fokus an den Knopf zurück
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && nav.classList.contains('is-open')) {
      setMenu(false);
      toggle.focus();
    }
  });

  // Beim Wechsel auf Desktop-Breite Menü zurücksetzen
  matchMedia('(min-width: 48rem)').addEventListener('change', (event) => {
    if (event.matches) setMenu(false);
  });
}

// ---------- Handy: Kopfzeile beim Hochscrollen ----------
// Beim Runterscrollen gehört der Bildschirm den Bildern, beim Hochscrollen erscheint die Kopfzeile als feste
// Leiste (.is-pinned = fest, .is-shown = sichtbar, Styles in css/base.css). Ganz oben liegt sie wieder im Bild.

const header = document.querySelector('.site-header');
const compact = matchMedia('(max-width: 47.99rem)');   // muss zu css/base.css passen
const TOP = 8;          // bis hier liegt die Kopfzeile an ihrem normalen Platz (top 16 px → fest bei 8 px, kein Sprung)
const PIN_AFTER = 80;   // erst fest machen, wenn sie ganz aus dem Bild ist
const TOLERANCE = 8;    // kleines Zittern des Fingers zählt nicht als Richtungswechsel
let turnY = scrollY;    // Stelle, von der aus die Richtung gemessen wird

function updateHeader() {
  if (!compact.matches) {
    header.classList.remove('is-pinned', 'is-shown', 'is-animated');
    return;
  }
  // Beim Nachfedern (iOS) meldet der Browser Werte außerhalb der Seite
  const y = Math.min(Math.max(scrollY, 0), document.documentElement.scrollHeight - innerHeight);
  const shown = header.classList.contains('is-shown');
  // Offenes Menü und Großansicht: nichts verändern, nur die Stelle merken
  if (document.body.classList.contains('menu-open') || document.documentElement.classList.contains('has-lightbox')) {
    turnY = y;
    return;
  }
  if (y <= TOP) {
    header.classList.remove('is-pinned', 'is-shown', 'is-animated');
    turnY = y;
    return;
  }
  if (y > PIN_AFTER) header.classList.add('is-pinned');
  if (shown ? y < turnY : y > turnY) turnY = y;   // weiter in dieselbe Richtung: Messpunkt wandert mit
  else if (Math.abs(y - turnY) > TOLERANCE) {
    if (header.classList.contains('is-pinned')) {
      header.classList.add('is-animated');
      header.classList.toggle('is-shown', !shown);
    }
    turnY = y;
  }
}

if (header) {
  addEventListener('scroll', updateHeader, { passive: true });
  compact.addEventListener('change', updateHeader);
}
