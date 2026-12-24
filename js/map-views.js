// Zoomstufen der Karte: Welt → Reisegebiete → Gebiete (beliebig verschachtelt, z. B. Europa → Mitteleuropa
// → Schweiz) → Album. Alle Ausschnitte und Cluster werden aus albums.json berechnet: Jedes Album nennt seine
// innerste Region ("region"), jede Region ihre übergeordnete ("parent"). Neue Orte funktionieren automatisch.
//
// Ansichtszustände:
//   { level: 'globe' }                 ganze Welt (ganz herausgezoomt)
//   { level: 'world' }                 Startansicht: alle Reisegebiete
//   { level: 'area', id: '<region>' }  ein Gebiet
//   { level: 'album', id: '<album>' }  ein Album mit Umgebung
//
// Cluster teilen sich von selbst in ihre Unterregionen bzw. Alben auf, solange sich dabei auf dem
// Bildschirm nichts überschneidet. So bleibt es aufgeräumt, und große Bildschirme brauchen weniger Klicks.

import { canonicalId, regionPath } from './data.js';

// Mindestgröße eines Ausschnitts in Grad Länge, nach Tiefe des Gebiets (Kontinent, Region, Land …)
// – damit immer Umgebung zur Orientierung sichtbar ist
const MIN_SPAN_AREA = [55, 25, 8];
// Handy: engerer Ausschnitt für Großregionen, sonst liegen die Cluster in Mitteleuropa übereinander
const MIN_SPAN_AREA_COMPACT = [55, 13, 8];
const MIN_SPAN_ALBUM = 36;
const MIN_SPAN_ALBUM_COMPACT = 8.5;   // so weit, wie die Marker in den Alpen noch getrennt bleiben
// Rand um die Orte eines Ausschnitts (Anteil der Ausschnittgröße); Startansicht knapper
const PADDING = 0.35;
const PADDING_WORLD = 0.08;
// Alben an (fast) gleicher Stelle, z. B. zwei Reisen nach Seoul: Abstand der aufgefächerten Marker in px
const STACK_RADIUS = 18;
// Handy: schon Alben näher als STACK_NEAR px auffächern, mit STACK_GAP px zwischen den Markern (Fingerbreite)
const STACK_NEAR = 30;
const STACK_GAP = 44;
// Geschätzte Platzbedarfe für die Überschneidungsprüfung (px), passend zu css/map.css
const MARKER = {
  album: { radius: 14, textOffset: 18 },
  cluster: { radius: 28, textOffset: 35 },
  nameCharWidth: 8.2,      // Geist Mono 11 px, gesperrt
  subCharWidth: 6.6,       // Geist Mono 10 px
  margin: 8,
};

export function createViews({ albums, regions, projection, world }) {
  // Kartenposition und Regionskette jedes Albums einmal berechnen
  const points = new Map(albums.map((album) => [album.id, projection.project(album.coords.lon, album.coords.lat)]));
  const paths = new Map(albums.map((album) => [album.id, regionPath(regions, album.region)]));
  const albumIndex = new Map(albums.map((album, index) => [album.id, index]));
  const byId = new Map(albums.map((album) => [album.id, album]));

  const pathOfArea = (id) => regionPath(regions, id);
  const under = (areaId) => albums.filter((album) => paths.get(album.id).includes(areaId));
  const sameSet = (a, b) => a.length === b.length && a.every((album) => b.includes(album));
  const isTop = (view) => view.level === 'world' || view.level === 'globe';

  // ---------- Ausschnitte ----------

  /** Rechteck um Kartenpunkte, mit Rand und Mindestgröße */
  function frameAround(members, minSpanDeg, center, padding = PADDING) {
    const pts = members.map((album) => points.get(album.id));
    const xs = pts.map(([x]) => x);
    const ys = pts.map(([, y]) => y);
    const minSpan = minSpanDeg * projection.unitsPerDegree;
    const width = Math.max((Math.max(...xs) - Math.min(...xs)) * (1 + 2 * padding), minSpan);
    const height = Math.max((Math.max(...ys) - Math.min(...ys)) * (1 + 2 * padding), minSpan * 0.55);
    const [cx, cy] = center ?? [(Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...ys) + Math.min(...ys)) / 2];
    return { cx, cy, width, height };
  }

  /** Ausschnitt (Mitte + Mindestbreite/-höhe) für einen Ansichtszustand (compact: Handy) */
  function frameFor(view, compact = false) {
    const minSpans = compact ? MIN_SPAN_AREA_COMPACT : MIN_SPAN_AREA;
    if (view.level === 'area') {
      const depth = pathOfArea(view.id).length - 1;
      return frameAround(under(view.id), minSpans[Math.min(depth, minSpans.length - 1)]);
    }
    if (view.level === 'album') return frameAround([byId.get(view.id)], compact ? MIN_SPAN_ALBUM_COMPACT : MIN_SPAN_ALBUM, points.get(view.id));
    if (view.level === 'world') return frameAround(albums, MIN_SPAN_AREA[0], null, PADDING_WORLD);
    return { cx: world.width / 2, cy: world.height / 2, width: world.width, height: world.height };
  }

  // ---------- Gruppen ----------

  /**
   * Zielgebiet eines Clusters: so tief wie möglich, solange sich nichts ändert.
   * Beispiel: Asien enthält nur Südkorea → ein Klick auf „Asien“ fliegt direkt nach Südkorea.
   */
  function descend(areaId) {
    let id = areaId;
    for (;;) {
      const members = under(id);
      const depth = pathOfArea(id).length;
      const children = new Set(members.map((album) => paths.get(album.id)[depth]));
      const [only] = children;
      if (children.size !== 1 || only === undefined) return id;
      id = only;
    }
  }

  /**
   * Teilt Alben nach der ersten Region, in der sich ihr Weg von „base“ (Regionskette des
   * gezeigten Gebiets) trennt: innerhalb des Gebiets die nächste Unterregion, außerhalb der
   * abzweigende Ast. Alben direkt in „base“ werden einzeln gezeigt.
   */
  function groupItems(list, base) {
    const groups = new Map();
    const singles = [];
    for (const album of list) {
      const path = paths.get(album.id);
      let i = 0;
      while (i < base.length && path[i] === base[i]) i++;
      const key = path[i];
      if (key === undefined) { singles.push(album); continue; }
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(album);
    }
    return [
      ...singles.map(albumMarker),
      ...[...groups].map(([key, members]) => (members.length > 1 ? cluster(key, members) : albumMarker(members[0]))),
    ];
  }

  function cluster(areaId, list) {
    const target = descend(areaId);
    const pts = list.map((album) => points.get(album.id));
    const years = list.map((album) => album.year).filter(Boolean);
    const span = years.length ? [Math.min(...years), Math.max(...years)] : null;
    const names = list.map((album) => [album.shortName ?? album.name, album.year].filter(Boolean).join(' '));
    return {
      type: 'cluster',
      key: `area:${target}`,
      target: { level: 'area', id: target },
      albums: list,
      name: regions[target]?.name ?? target,
      count: list.length,
      subtitle: list.length <= 3
        ? names.join(' · ')
        : [`${list.length} Trips`, span && (span[0] === span[1] ? span[0] : `${span[0]}–${span[1]}`)].filter(Boolean).join(' · '),
      point: [pts.reduce((s, [x]) => s + x, 0) / pts.length, pts.reduce((s, [, y]) => s + y, 0) / pts.length],
    };
  }

  function albumMarker(album) {
    return {
      type: 'album',
      key: `album:${album.id}`,
      album,
      number: albumIndex.get(album.id) + 1,
      point: points.get(album.id),
      offset: [0, 0],
    };
  }

  // ---------- Überschneidungen ----------

  /** Geschätzte Breite der Beschriftung in px (compact: Handy, dort ohne Unterzeile) */
  function textWidthOf(item, compact = false) {
    const name = item.type === 'album' ? (item.album.shortName ?? item.album.name) : item.name;
    const sub = item.type === 'album' ? `${item.album.year ?? ''} 00.0°N 00.0°W` : item.subtitle;
    return Math.max(name.length * MARKER.nameCharWidth, compact ? 0 : sub.length * MARKER.subCharWidth);
  }

  /** Ungefähre Fläche eines Markers samt Beschriftung auf dem Bildschirm */
  function boxOf(item, screen) {
    const [x, y] = screen.project(item.point);
    const spec = MARKER[item.type];
    const textWidth = textWidthOf(item);
    const m = MARKER.margin;
    return {
      x0: x - spec.radius - m,
      x1: x + spec.textOffset + textWidth + m,
      y0: y - Math.max(spec.radius, 16) - m,
      y1: y + Math.max(spec.radius, 18) + m,
    };
  }

  const overlap = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

  /** Cluster aufteilen, solange die neuen Marker niemanden überdecken */
  function splitWhileRoom(items, screen) {
    let current = items;
    for (let changed = true; changed;) {
      changed = false;
      const clusters = current.filter((item) => item.type === 'cluster').sort((a, b) => b.count - a.count);
      for (const item of clusters) {
        const children = groupItems(item.albums, pathOfArea(item.target.id));
        const others = current.filter((other) => other !== item);
        const boxes = new Map([...others, ...children].map((other) => [other, boxOf(other, screen)]));
        const blocked = children.some((child) => [...others, ...children].some((other) => (
          other !== child && overlap(boxes.get(child), boxes.get(other))
        )));
        if (!blocked) {
          current = [...others, ...children];
          changed = true;
          break;
        }
      }
    }
    return current;
  }

  /** Alben an fast derselben Stelle im Kreis auffächern, damit beide anklickbar bleiben */
  function spreadStacks(markers) {
    const singles = markers.filter((m) => m.type === 'album');
    const done = new Set();
    for (const marker of singles) {
      if (done.has(marker)) continue;
      const stack = singles.filter((other) => Math.hypot(other.point[0] - marker.point[0], other.point[1] - marker.point[1]) < 0.3);
      if (stack.length < 2) continue;
      stack.forEach((m, i) => {
        const angle = -Math.PI / 2 + (i * 2 * Math.PI) / stack.length;
        m.offset = [Math.round(Math.cos(angle) * STACK_RADIUS), Math.round(Math.sin(angle) * STACK_RADIUS)];
        done.add(m);
      });
    }
  }

  /**
   * Handy: Alben, die auf dem Bildschirm zu dicht für einen Finger liegen (z. B. Allgäu, Bad Hindelang, Eibsee),
   * im Kreis um ihre gemeinsame Mitte auffächern – gedreht so, dass die übrigen Marker frei bleiben.
   */
  function spreadNear(markers, screen) {
    const open = new Set(markers.filter((m) => m.type === 'album'));
    const at = new Map(markers.map((m) => [m, screen.project(m.point)]));
    for (const marker of open) {
      const stack = [marker];
      open.delete(marker);
      for (const a of stack) {   // wächst mit: auch Nachbarn von Nachbarn gehören dazu
        for (const b of open) {
          if (Math.hypot(at.get(a)[0] - at.get(b)[0], at.get(a)[1] - at.get(b)[1]) >= STACK_NEAR) continue;
          stack.push(b);
          open.delete(b);
        }
      }
      if (stack.length < 2) continue;
      const mean = (axis) => stack.reduce((sum, m) => sum + at.get(m)[axis], 0) / stack.length;
      const [cx, cy] = [mean(0), mean(1)];
      const radius = STACK_GAP / 2 / Math.sin(Math.PI / stack.length);
      stack.sort((a, b) => at.get(a)[1] - at.get(b)[1]);   // nördlichstes zuerst (oben)
      const others = markers.filter((m) => !stack.includes(m));
      const step = (2 * Math.PI) / stack.length;
      let best = null;
      for (let turn = 0; turn < 8; turn++) {
        const spots = stack.map((_, i) => {
          const angle = -Math.PI / 2 + step * (i + turn / 8);
          return [cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius];
        });
        // freier Abstand zum nächsten anderen Marker; mehr als eine Fingerbreite bringt nichts
        const room = Math.min(STACK_GAP, ...others.flatMap((m) => spots.map(([x, y]) => (
          Math.hypot(at.get(m)[0] - x, at.get(m)[1] - y) - (MARKER[m.type].radius - MARKER.album.radius)
        ))));
        if (!best || room > best.room + 1) best = { room, spots };
      }
      stack.forEach((m, i) => {
        m.offset = best.spots[i].map((value, axis) => Math.round(value - at.get(m)[axis]));
        at.set(m, best.spots[i]);
      });
    }
  }

  /** Fläche der Beschriftung (Name + Koordinaten neben dem Ring, siehe .map-marker__text) */
  function textBoxOf(item, screen) {
    const [x, y] = screen.project(item.point);
    const [dx, dy] = item.offset ?? [0, 0];
    const { textOffset } = MARKER[item.type];
    const width = textWidthOf(item, screen.compact);
    // Handy: Am rechten Rand klappt der Text nach links (.is-left, gleiche Bedingung wie in js/map.js)
    const flipped = screen.compact && x + dx + width + 48 > screen.width;
    const left = flipped ? x + dx - textOffset - width : x + dx + textOffset;
    return { x0: left, x1: left + width, y0: y + dy - 14, y1: y + dy + (screen.compact ? 4 : 22) };
  }

  /** Kern eines Markers: beim Album der Punkt in der Mitte, beim Cluster (gefüllt) fast der ganze Kreis (loose: nur die Mitte) */
  function coreBoxOf(item, screen, loose) {
    const [x, y] = screen.project(item.point);
    const [dx, dy] = item.offset ?? [0, 0];
    const [rx, ry] = loose ? [4, 4] : item.type === 'cluster' ? [24, 18] : [6, 6];
    return { x0: x + dx - rx, x1: x + dx + rx, y0: y + dy - ry, y1: y + dy + ry };
  }

  /**
   * Einzelne Alben, die nicht aufgeteilt werden können (z. B. Glencoe und Edinburgh in Nordeuropa am Handy),
   * dürfen sich nicht gegenseitig überschreiben: Überdeckt eine Beschriftung eine andere, bleibt die des
   * neueren Albums stehen, die ältere erscheint erst beim Überfahren bzw. Fokus („quiet“, css/map.css).
   * Am Handy gilt das auch für Cluster: Der Name des größeren bleibt stehen.
   * Ebenso entfallen dort Namen, die quer über einem anderen Marker lägen.
   */
  function quietOverlaps(markers, screen) {
    const kept = [];
    const ordered = [
      ...markers.filter((m) => m.type === 'cluster').sort((a, b) => (screen.compact ? b.count - a.count : 0)),
      ...markers.filter((m) => m.type === 'album').sort((a, b) => a.number - b.number),
    ];
    for (const marker of ordered) {
      const box = textBoxOf(marker, screen);
      marker.quiet = (screen.compact || marker.type === 'album') && (
        kept.some((other) => overlap(box, other)) || (screen.compact && markers.some((other) => (
          // Clusternamen sind wichtiger: Sie dürfen den Rand anderer Marker streifen
          other !== marker && overlap(box, coreBoxOf(other, screen, marker.type === 'cluster'))
        )))
      );
      if (!marker.quiet) kept.push(box);
    }
  }

  /**
   * Marker einer Ansicht. „screen“ ({ project(point) → [x, y], width, compact }) beschreibt den Ausschnitt,
   * in dem sie erscheinen – damit wird geprüft, ob ein Cluster sich aufteilen darf.
   */
  function markersFor(view, screen) {
    if (view.level === 'album') return markersFor(parentOf(view), screen);
    const base = view.level === 'area' ? pathOfArea(view.id) : [];
    let markers = groupItems(albums, base);
    if (screen) markers = splitWhileRoom(markers, screen);
    if (screen?.compact) spreadNear(markers, screen);
    else spreadStacks(markers);
    if (screen) quietOverlaps(markers, screen);
    return markers;
  }

  // ---------- Navigation ----------

  /**
   * Übergeordnete Ansicht (für „Rauszoomen“). Übersprungen werden Ebenen ohne Unterschied und
   * Kontinente – die Startansicht zeigt sie ohnehin schon aufgeteilt (z. B. Nordeuropa → Welt).
   */
  function parentOf(view) {
    if (view.level === 'album') {
      // innerstes Gebiet, in dem das Album nicht allein ist
      const path = paths.get(view.id);
      for (let i = path.length - 1; i >= 1; i--) {
        if (under(path[i]).length > 1) return { level: 'area', id: path[i] };
      }
      return { level: 'world' };
    }
    if (view.level === 'area') {
      const members = under(view.id);
      const path = pathOfArea(view.id);
      for (let i = path.length - 2; i >= 1; i--) {
        if (!sameSet(under(path[i]), members)) return { level: 'area', id: path[i] };
      }
      return { level: 'world' };
    }
    return { level: 'globe' };
  }

  /** Brotkrumen-Pfad: Welt / Europa / Mitteleuropa / Schweiz / Zermatt 2025 */
  function trailOf(view) {
    const trail = [];
    for (let v = view; v; v = isTop(v) ? null : parentOf(v)) trail.unshift(v);
    return trail.map((v) => ({ view: v, name: nameOf(v) }));
  }

  function nameOf(view) {
    if (isTop(view)) return 'Welt';
    if (view.level === 'album') {
      const album = byId.get(view.id);
      return [album.shortName ?? album.name, album.year].filter(Boolean).join(' ');
    }
    return regions[view.id]?.name ?? view.id;
  }

  /** Anzahl Alben in einem Ansichtszustand */
  function countOf(view) {
    if (view.level === 'area') return under(view.id).length;
    if (view.level === 'album') return 1;
    return albums.length;
  }

  /** Ansichtszustand aus der URL lesen (?ort=faroe-2024, ?gebiet=alps oder ?gebiet=welt) */
  function fromUrl(search) {
    const params = new URLSearchParams(search);
    const place = canonicalId(params.get('ort'));   // alte ids führen weiter
    if (place && byId.has(place)) return { level: 'album', id: place };
    const area = params.get('gebiet');
    if (area === 'welt') return { level: 'globe' };
    if (area && regions[area] && under(area).length) return { level: 'area', id: descend(area) };
    return { level: 'world' };
  }

  function toUrl(view) {
    if (view.level === 'album') return `?ort=${encodeURIComponent(view.id)}`;
    if (view.level === 'world') return location.pathname;
    if (view.level === 'globe') return '?gebiet=welt';
    return `?gebiet=${encodeURIComponent(view.id)}`;
  }

  return { frameFor, markersFor, parentOf, trailOf, nameOf, countOf, fromUrl, toUrl, points };
}

/** Zwei Ansichtszustände gleich? */
export function sameView(a, b) {
  return a.level === b.level && a.id === b.id;
}
