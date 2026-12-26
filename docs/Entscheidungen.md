# Entscheidungen – Fotografie-Portfolio

Festlegungen hier haben Vorrang vor dem Projektbriefing.

## Designrichtung (14.10.2026)
- Richtung A „Höhenlinie“: dunkel, präzise, Instrumenten-Ästhetik, Bilder bleiben der Star.
- **Startseite** nach der verfeinerten Fassung A2 (`docs/mockups/startseite-A2.dc.html`): Titel in Geist 200 (groß, eng gesetzt), gesperrter Name in Versalien, Haarlinien (0,75 px), Link mit Haarlinie statt gerahmtem Button, große Ziffer + eine feine Fortschrittslinie, kein Kamera-Readout.
- **Karte** nach dem ursprünglichen A (`docs/mockups/karte-A.dc.html`): ~~Fadenkreuz-Marker~~ (ersetzt am 15.10.2026 durch Höhenlinien-Marker, siehe unten), Labels in Geist Mono mit Koordinaten, Cluster als gestrichelter Ring, Gradnetz mit Gradangaben, Zoom-/Kamera-Readout oben rechts, Weltübersicht unten links, „Weltansicht“-Button oben links.
- Farben und Schriftschnitte durchgehend aus A2, damit Startseite und Karte einheitlich wirken.
- **Keine Glas-Navigation.** Schlichte Leiste: Name links, ~~Karte · Alben · Über mich~~ **Collections · Karte · Über mich** (seit 17.10.2026) + Instagram/LinkedIn rechts; auf allen Seiten gleich.

## Farben
- Grund `#0B0D0E`, Land `#14181B`–`#161B1F`, Küstenlinie `#353E44`–`#3C474E`
- Text `#ECE8E1`, Sekundärtext `#8C9397`, leise Labels `#7D858A` (bis 24.12.2026 `#5E666B`, zu dunkel)
- Akzent Gletscher `#A9C4C4`, nur für aktive Zustände und Markierungen

## Schriften
- Geist (200–400) für Titel, Navigation und Fließtext
- Geist Mono für Koordinaten, Labels, Readouts
- Beide selbst gehostet (keine Google Fonts)

## Karte
- Basis: Natural Earth (npm-Paket `world-atlas`), Welt 110m für Übersicht, 50m für Zoom-Ausschnitte; Färöer in voller Auflösung
- Projektion: Natural Earth 1, Zoom über animierte viewBox
- Stufen: Welt → Kontinent (z. B. Europa) → Region (z. B. Alpen-Cluster)
- Umsetzung (14.10.2026): `tools/build-map.mjs` erzeugt `data/map/world.json` (110m, ca. 60 KB) und `data/map/detail.json` (50m + Grenzen + Beschriftungen, ca. 117 KB gzip, wird erst nach dem Laden nachgeholt). Gradnetz wird im Browser berechnet. Weltbreite 2000 Kartenkoordinaten.
- Zoomstufen kommen aus `albums.json`: Feld `continent` und `region` je Album, Namen unter `regions`. Mehrere Alben in einer Gruppe → Cluster, eines → einzelner Marker. Album-Ansicht (`karte.html?ort=<id>`) zentriert den Ort mit mind. 36° Umgebung, Region mind. 15°, Kontinent mind. 55°.
- Kamerafahrt: Zoom logarithmisch, weite Wege (z. B. Alpen → Korea) fliegen über eine Zwischenansicht. Rauszoomen: Weltansicht-Button, Brotkrumen, Esc, Klick auf freie Fläche, Mausrad nach unten, Pinch. Reinzoomen: Klick/Tipp auf Cluster, Mausrad nach oben über einem Cluster, Pinch auf.
- Handy: Album-Vorschau als flache Leiste am unteren Rand; erster Tipp auf einen Marker zeigt die Vorschau, zweiter öffnet das Album.
- Kartendaten werden einmalig vorab per Node-Skript (`tools/`) zu schlanken SVG-Pfaden/JSON umgerechnet und im Repo abgelegt; die Seite selbst braucht keinen Build-Schritt (bestätigt 14.10.2026, Vorlage: `docs/mockups/kartendaten-generator.mjs`)

## Alben = Reisen (15.10.2026)
- **Ein Album pro Reise**, auch bei mehreren Reisen an denselben Ort (Nici will Bilder verschiedener Jahre nicht mischen). ID-Schema `<ort>-<jahr>` (z. B. `iceland-2021`), Feld `"year"` (Zahl oder `null`). Mehrere Reisen in dieselbe Gegend an verschiedene Punkte legen (Island 2021 Reykjavík, Island 2025 Höfn); liegen Alben genau aufeinander (Seoul 2025/2026), fächert die Karte sie auf.
- **Reihenfolge** in `albums.json`: neueste Reise zuerst. Bestimmt Album-Nummern und „Voriger/Nächster Ort“.
- **Startseite** zeigt nur die Favoriten aus `"featured"` (derzeit 5: Seoul 2026, Island 2025, Dolomiten · Seiser Alm 2024, Lofoten 2024, Sächsische Schweiz 2025), in dieser Reihenfolge; die Album-Nummer im Label bleibt die aus der Gesamtliste.
- **Jahr** steht in allen Mono-Labels (`ALBUM 01 — 2026 — 37°34′N …`), im Seitentitel, im Steckbrief der Albumseite, in Kartenmarker und Kartenvorschau.
- **Alben-Übersicht** (`alben.html`, „Alle Reisen“) gruppiert nach Jahr, großes Jahr in Geist 200 über einer Haarlinie; Alben ohne Jahr am Ende.
- **Regionen** verschachtelt über `"parent"` (ohne `parent` = Kontinent); Alben nennen nur ihre innerste Region (`"region"`), `"continent"` und `"level"` entfallen.
- **Gliederung der Karte** (15.10.2026, nach Nicis Rückmeldung „Alpenraum überladen“): Europa → **Nordeuropa** (Island 2 · Norwegen 2 · Färöer · Schottland) und **Mitteleuropa** (Deutschland 3 · Schweiz 2 · Dolomiten 2 · Österreich · Bukarest einzeln), Gran Canaria einzeln (Kanaren), Asien → Südkorea. Unterhalb der Großregionen wird nach Ländern gegliedert.
- **Startansicht = Reisegebiete:** Die Karte startet auf dem Ausschnitt aller Alben (Gran Canaria/Island bis Korea), nicht auf der ganzen Welt. Ganze Welt per Esc/Rausscrollen (`?gebiet=welt`), Knopf dort „Reisegebiete“.
- **Automatisches Aufteilen:** Ein Cluster zeigt sich als seine Unterregionen bzw. Alben, solange sich dabei keine Marker samt Beschriftung überschneiden (geschätzte Flächen in `js/map-views.js`, `MARKER`). Große Bildschirme sehen daher direkt Nordeuropa/Mitteleuropa, das Handy zunächst „Europa“. Neu berechnet bei jedem Ebenenwechsel und bei Größenänderung.
- Mindestausschnitt nach Tiefe 55° / 25° / 8°, Album 36°. Rauszoomen überspringt Ebenen ohne Unterschied und Kontinente (Nordeuropa → Startansicht). Längengrade am oberen Rand nur, wenn die Karte oben angeschnitten ist. Cluster-Untertitel: bis 3 Alben die Namen, sonst „N Alben · 2021–2026“.
- Startorte 15.10.2026: 18 Reisen – 2026 Seoul, Bergen, Berner Oberland · 2025 Island (Höfn), Seoul, Zermatt, Cortina, Sächsische Schweiz, Bukarest · 2024 Lofoten, Färöer, Schottland (vorläufig Glencoe), Seiser Alm, Gran Canaria · 2023 Schwarzwald, Neuschwanstein · 2021 Island (Reykjavík) · ohne Jahr Kleinarl (Ski). Gliederung siehe „Gliederung der Karte“.

## Marker, Lesbarkeit (15.10.2026)
- **Kartenmarker als Höhenlinien** statt Fadenkreuz (Nici: „zu militärisch, zu taktisch“): Punkt mit zwei leicht unregelmäßigen Konturringen, Form je Album fest (aus der ID berechnet). Aktiv: Ringe weiten sich, dritter Ring erscheint, einmalige Welle in Gletscherfarbe. Cluster = „Gipfel“: dunkle Fläche mit bis zu drei inneren Linien und Anzahl. Passt zur Designrichtung „Höhenlinie“ und zu den Linien im Hero.
- **Lesbarkeit über hellen Bildern:** Kopfzeile in Geist 400 mit weichem Textschatten. Hero-Verläufe oben und unten passen sich der Bildhelligkeit an: `js/home.js` misst beim Bildwechsel die Helligkeit oben/unten (kleines Canvas) und setzt `--scrim-top` / `--scrim-bottom` (0–1), die per `@property` weich überblenden. Dafür werden Hero-Bilder mit `crossorigin="anonymous"` geladen (picsum erlaubt das, eigene Bilder liegen auf derselben Domain). Zähler, Demo-Label und Pause in Sekundärtextfarbe statt leiser Labelfarbe.
- Kartenvorschau: Meta-Zeile nur noch Jahr + Koordinaten (Album-Nummer brach die Zeile um).
- Neue Alben: Stockholm 2021 (Nordeuropa), Algarve 2020 (neue Region Südeuropa, zusammen mit Gran Canaria). Damit 20 Reisen.

## Album-Bühne und Übergang ins Album (15.10.2026)
- **Album-Bühne:** Die Albumseite öffnet mit dem Titelbild über die ganze Fläche (sticky), unten links Label und Titel in Geist 200 wie auf der Startseite, unten Mitte „NN Bilder“ mit laufender Linie (springt zur Galerie). Beim Scrollen zoomt das Bild leicht (1 → 1,08), dunkelt ab und der Titel verschwindet (GSAP ScrollTrigger, `js/album.js`); der Inhalt (`.album-body`, eigener Hintergrund, Schatten nach oben) schiebt sich darüber. Verläufe passen sich wie im Hero der Bildhelligkeit an (`js/scrim.js`, gemeinsam mit der Startseite).
- **Einleitung** unter der Bühne: Ortstext groß links, Steckbrief + Links rechts.
- ~~Galerie deckt sich auf~~ – am 15.10.2026 wieder entfernt (Nici: gefällt nicht, unnötige Last). Galeriebilder blenden nur beim Laden weich ein.
- **Bild fliegt ins Album:** Cross-Document View Transitions. `js/transitions.js` gibt beim Klick auf einen Album-Link dem zugehörigen Bild den Namen `album-cover` (Startseite: aktuelles Hero-Bild + Titel als `album-title`; Alben-Übersicht: Kartenbild; Karte: Vorschaubild) und legt Bildadresse + Titel im sessionStorage ab. Die Albumseite setzt beides per Inline-Skript sofort, damit Bild und Titel beim Übergang schon da sind, und lädt danach die große Fassung. Altes Bild bleibt während des Flugs sichtbar, neues blendet am Ende ein (0,8 s). Album → Album (voriger/nächster Ort) überblendet Bühne zu Bühne. Firefox und Browser ohne Unterstützung wechseln normal.
- Bilder, die als Übergangsquelle dienen (Hero, Übersicht, Kartenvorschau, Bühne), laden mit `crossorigin="anonymous"`, damit sie aus demselben Cache kommen und ihre Helligkeit messbar ist.

## Qualitätsrunde (15.10.2026)
- **Voriger/Nächster Ort auf der Bühne** (unten rechts, untereinander, je „Name ← 15“ / „Name 17 →“; Handy: Leiste ganz unten). Der Titel lässt rechts 18rem frei. Die Navigation am Seitenende bleibt.
- **Album → Album** überblendet die ganze Bühne (Bild, Verläufe, Beschriftung) in 0,5 s (`album-swap`-Übergangstyp, gesetzt im `pagereveal` der Albumseite). Die Titelbilder der Nachbarn werden im Leerlauf vorgeladen (1200er-Fassung) und per sessionStorage übergeben → kein harter Schnitt.
- **Übergangsname liegt auf der ganzen Bühne** (`.album-stage`), nicht nur auf dem Bild – sonst blitzt das Bild beim Überblenden ohne Verläufe hell auf. Der Titel gleitet nur bei Ankunft von der Startseite (`morphTitle`), sonst blendet er mit der Bühne.
- **Seite ohne Gegenstück** (z. B. Album → Startseite): altes Titelbild blendet in 0,3 s aus statt 0,8 s stehen zu bleiben (`:only-child`-Regeln in `css/base.css`). Ist die Bühne weggescrollt (`.is-covered`), nimmt sie gar nicht am Übergang teil.
- `js/transitions.js` ist jetzt auch auf der Albumseite eingebunden (fehlte, deshalb kam beim Album-Wechsel nichts an).
- **Vorab-Laden beim Überfahren** (Speculation Rules, `eagerness: moderate`) auf allen Seiten: Chrome/Edge bauen die Zielseite schon beim Überfahren eines Links auf. Andere Browser ignorieren es.
- **Leistung:** Nur das sichtbare Hero-Bild bekommt eine eigene Grafikebene (`will-change`), vorher alle fünf in voller Größe. Erstes Hero-Bild blendet weich ein statt aufzupoppen. Albumtitel ohne eigene Einblend-Animation (überschnitt sich mit dem Seitenübergang). Label über Bildern in Geist Mono 500, heller, stärkerer Schatten.
- Gemessen (Chrome, 1440 × 900): Startseite, Albumseite beim Scrollen und alle Kamerafahrten der Karte durchgehend ohne Ruckler (kein Bild über 20 ms).

## Alben ausgedünnt (22.10.2026)
- Entfernt: Burg Hohenzollern 2023, Bukarest 2025 (alte Adressen zeigen „Nicht gefunden“).
- Zusammengelegt: Schwarzwald · Sommer 2023, Schwarzwald · Herbst 2023 und Allgäu · Neuschwanstein 2023 → **„Süddeutschland im Herbst“ 2023** (`southern-germany-autumn-2023`, Kurzname „Süddeutschland“). Bilder aus Herbst + Neuschwanstein (6 Demo-Bilder), die Sommer-Bilder entfallen. Kartenpunkt vorläufig in der Mitte zwischen Bühlertal und Neuschwanstein (48,13° N · 9,47° O).
- Alte IDs `black-forest-2023`, `black-forest-summer-2023`, `black-forest-autumn-2023`, `neuschwanstein-2023` leiten auf das neue Album weiter (`LEGACY_IDS` in `js/data.js`).
- Wildlife: Hero-Favorit „Wolf“ entfällt (stammte aus Schwarzwald Sommer), es bleibt der Bär. Die Collection hat damit nur noch ein Bild.

## Qualitäts- und Leistungstest (17.10.2026)
- Automatisch geprüft (Chromium, 18 Seiten × 9 Größen von 320 bis 1920 px inkl. Handy quer): kein seitliches Scrollen, keine Konsolenfehler, keine kaputten Bilder, alle Bilder mit Alt-Text, je Seite genau ein `h1`. Dazu Lightbox, Handy-Menü, Hero, Karte, Weiterleitungen, Tastatur und reduzierte Bewegung durchgespielt; Scrollen durchgehend 60 fps.
- **Alle Bilder laden mit `crossorigin="anonymous"`** (steht jetzt in `imageAttrs` in `js/data.js`, auch Galerie und Lightbox). Vorher luden Galerie und Bühne dieselbe Datei zweimal (z. B. Titelbild der Eintragsseite, 585 KB doppelt).
- **`sizes` passend zum Layout:** Collections-Übersicht (Bild = halbe Listenbreite, höchstens 36rem) und Kacheln (ab ca. 1660 px vier Spalten). Große Bildschirme laden dadurch meist die 1200er- statt der 2400er-Fassung.
- Bildfenster der Startseite lädt unter 64rem gar nicht mehr (dort ausgeblendet).
- **Footer springt nicht mehr:** `main` ist mindestens eine Bildschirmhöhe hoch (vorher Layout-Verschiebung bis 0,16 auf Collection-Seiten, jetzt unter 0,1).
- Collections-Übersicht am Handy: langer Zähler („2 Bilder · aus 2 Einträgen“) rutscht in die nächste Zeile statt den Namen zu überdecken.
- Nur zwei Einträge in einer Collection (Portrait): nur „Nächster“, nicht zweimal derselbe Link.
- Steckbrief: „Region“ zeigt den Kontinent, wenn die zweite Ebene schon das Land ist (Seoul: Asien statt zweimal Südkorea).
- Karte: Überdecken sich die Beschriftungen einzelner Alben, bleibt die des neueren stehen; die ältere erscheint beim Überfahren bzw. Fokus (z. B. Glencoe/Edinburgh). Am Handy zählt dabei nur der Name (Unterzeile ist dort ausgeblendet).
- Hero: Bei schnellem Klicken auf die Fortschrittslinie konnte ein überholter Wechsel noch Helligkeit und Übergangsquelle setzen – behoben.
- Navigation ab Tablet: Links mit größerer Tippfläche (44 px), Layout unverändert.
- **Erledigt am 24.12.2026** (Mitteleuropa am Handy und mittlere Bildgröße für Titelbilder), ursprünglicher Vorschlag: Mitteleuropa am Handy – vier Cluster (Deutschland, Schweiz, Österreich, Dolomiten) liegen übereinander. Lösung bräuchte eine Änderung an der Kartengliederung (z. B. Cluster zusammenfassen, solange sie sich überdecken, oder engerer Ausschnitt). Ebenso eine mittlere Bildgröße (ca. 1800 px) für große Bildschirme – braucht neue Bilddateien über `tools/images.mjs`.

## Sicherheits- und Leistungstest (24.12.2026)
- Datenschutzerklärung nennt jetzt den kurzen `sessionStorage`-Eintrag beim Öffnen eines Albums (vorher „speichert nichts in deinem Browser“).
- Keine Vorab-Verbindung (`preconnect`) zu picsum mehr: Der Dienst wird nur noch kontaktiert, wenn wirklich ein Demo-Bild lädt.
- Diashow: Fokus pausiert nur noch bei Tastaturbedienung, „Abspielen“ startet immer. Karte: Verschieben endet auch beim Loslassen außerhalb der Karte.
- Fortschrittslinie am Handy über den ganzen freien Platz (Abschnitte 40 statt 13 px breit), dafür dort ohne „Auswahl 14:00“.
- **Zwischengröße für Titelbilder:** Titelbilder der Alben, Collection-Cover und Hero-Favoriten haben zusätzlich `-1800.webp` (Feld `"medium": true`, Befehl `node tools/images.mjs covers`; Bilder unter 2100 px Breite nicht). `coverAttrs` in `js/data.js` rechnet die Höhe der Fläche mit ein. Am Handy ist 1800 die Obergrenze (im Schnitt ca. 235 KB statt 110 KB bei 1200, 2400 wären ca. 570 KB). Querformate werden im Hero am 3-fach-Display noch ca. 2-fach vergrößert; schärfer nur mit Hochkant-Zuschnitt aus den Originalen. Erzeugt aus den 2400er-Fassungen, weil die Originale nur am PC liegen.
- **Blättern in der Großansicht:** Jeder Tipp zählt, auch während eines Wechsels oder beim Öffnen: Der Zähler springt sofort mit, gezeigt wird gleich das Ziel (Zwischenbilder werden übersprungen). Gehaltene Pfeiltaste blättert weiter Bild für Bild. Beim Wischen folgt das Bild dem Finger; geblättert wird ab 50 px oder per kurzem Schnipsen, sonst gleitet es zurück. Bei reduzierter Bewegung wechselt das Bild erst beim Loslassen.
- **Vorschau beim Teilen:** Open-Graph-Angaben im Kopf aller sechs Hauptseiten, ein gemeinsames Bild `images/share/preview.jpg` (1200 × 630, JPEG ohne Metadaten, Neist Point). Adressen darin sind bewusst vollständig (`https://nicolasnovotny.de/…`), Ausnahme von „alle Pfade relativ“. Collections zeigen alle dieselbe Vorschau, weil die Dienste kein JavaScript ausführen; Alben haben eine eigene (nächster Punkt).
- **Vorschau je Album:** Jedes Album hat eine kleine Seite `trip-<id>.html` mit Name, Text und Vorschaubild `images/share/<id>.jpg` (1200 × 630 aus dem Titelbild, ohne Schrift), die Besucher sofort zu `entry.html?id=…` weiterleitet. `js/entry.js` zeigt danach diese Adresse in der Adresszeile, damit jeder geteilte Link die richtige Vorschau hat. Die Dateien liegen im Hauptordner, weil relative Bildpfade sonst brechen. Erzeugt von `tools/images.mjs share`, nicht von Hand ändern; `"shareY"` in `albums.json` schaltet die Adresse frei und legt die Höhe des Ausschnitts fest. Beim Neuladen stellt `js/entry.js` die Scrollposition wieder her (die Weiterleitung verliert sie). Einträge aus Bildwand-Collections behalten die allgemeine Vorschau.
- **Fehlerseite:** `404.html` + `css/notfound.css`, Höhenlinien ohne Marker, Links zu Startseite, Collections und Karte. Alle Pfade beginnen mit `/`, weil GitHub Pages die Seite auch unter `/ordner/seite` ausliefert. Kopf- und Fußzeile bei Änderungen hier mitziehen.
- **Kontrast der leisen Labels:** `--color-text-3` von `#5E666B` (ca. 3 : 1) auf `#7D858A` angehoben, damit Kleintext auf allen dunklen Flächen mindestens 4,5 : 1 erreicht. Kartentexte (Meere, Gradnetz, Pfadleiste, Hinweis) nutzen jetzt dieselbe Farbe statt eigener Grautöne. Nicht dunkler machen.
- **Karte am Handy** (bis 47.99rem, Desktop unverändert): Startansicht rückt nach Westen, damit Gran Canaria ganz zu sehen ist (`WEST_MARGIN` in `js/map.js`). Großregionen haben einen engeren Mindestausschnitt (13° statt 25°, `MIN_SPAN_AREA_COMPACT` in `js/map-views.js`), dadurch liegen die vier Cluster in Mitteleuropa nebeneinander. Alben näher als 30 px werden aufgefächert (44 px Abstand, in die Richtung mit dem meisten Platz). Die Prüfung auf überdeckte Namen berücksichtigt, dass Texte am rechten Rand nach links klappen; Ländernamen entfallen, wenn derselbe Name am Marker steht.
- **Einzelnes Album am Handy** (`?ort=…`, „Auf der Karte zeigen“): Ausschnitt 8,5° statt 36° breit (`MIN_SPAN_ALBUM_COMPACT`) – der weiteste Wert, bei dem sich in den Alpen keine Marker überlappen. Namen, die einen anderen Namen oder Marker überdecken würden, entfallen am Handy auch bei Gruppen (der Name der größeren Gruppe bleibt). Die Vorschaukarte bleibt am Handy unten und springt nur nach oben, wenn sie den Marker verdecken würde.
- **Seitenübergänge beim ersten Laden:** Die Regel `@view-transition` steht jetzt zusätzlich im `<head>` jeder Seite vor den Stylesheets. Chrome wertet sie aus, sobald das erste Stylesheet (`tokens.css`) da ist; stand sie nur in `base.css`, brach der Übergang ab, solange diese Datei noch lud („ViewTransition opt-in disabled“) – auch „Bild fliegt ins Album“. Neue Seiten brauchen die Zeile ebenfalls.
- **Verlauf im Hero:** Jedes Bild hat eigene, feste Verläufe (`.hero__shade`, Stärke weiterhin aus `js/scrim.js`); beim Wechsel wird nur ihre Deckkraft überblendet, statt Höhe und Farben in jedem Einzelbild neu zu berechnen. `mix-blend-mode: plus-lighter` hält die Summe bei genau 100 %. Aussehen unverändert (Pixelvergleich). Die Bühne der Albumseite nutzt noch die alte Technik, dort läuft sie nur einmal beim Öffnen.
- **Zoom in der Großansicht:** Ist das Bild mit zwei Fingern aufgezogen (Zoom über 1,1), verschiebt ein Finger den Ausschnitt (macht der Browser, `.lightbox.is-zoomed`). Blättern per Wisch und Schließen per Tipp daneben sind so lange aus; Pfeile und „Schließen“ funktionieren weiter. Zurückgezoomt ist alles wie vorher.
- **Offen:** Content-Security-Policy.

## Bedienung (25.12.2026)
- **„Zurück“ schließt die Großansicht**, statt die Seite zu verlassen (`js/lightbox.js`). Öffnen legt einen Schritt mit gleicher Adresse in den Verlauf (`history.state.lightbox` = Bildnummer), Schließen per Knopf, Esc oder Tipp daneben nimmt ihn wieder heraus. Danach ist das zuletzt gezeigte Bild im Blick. Führt ein Link aus der Großansicht auf eine andere Seite, öffnet „Zurück“ wieder dasselbe Bild. Ausnahme `&bild=…` (Seite öffnet direkt mit Bild): kein eigener Schritt, „Zurück“ führt dorthin, wo man herkam. Hat der Browser die Wischgeste schon selbst gezeigt (`hasUAVisualTransition`), entfällt die Schließen-Animation.
- **Kopfzeile am Handy** (bis 47.99rem, Desktop und Tablet unverändert): verschwindet beim Runterscrollen, erscheint beim Hochscrollen als feste Leiste mit deckendem Grund und Haarlinie (kein Glas). `js/nav.js` setzt `.is-pinned` / `.is-shown`. Bewegt werden nur Name, Knopf und Hintergrund: Ein `transform` auf der Kopfzeile selbst würde das Vollbild-Menü einsperren.
- **Kontakt:** „Schreib mir“ (E-Mail, kein Formular) in der Fußzeile aller Seiten und unter dem Einleitungstext von „Über mich“, dort mit sichtbarer Adresse zum Kopieren. Adresse wie im Impressum als Zeichencodes. Fußzeile am Handy: Links in einer Zeile, darunter der Name.
- **People beginnt mit der Hochzeit:** `wedding-1-2026` steht in `albums.json` vor `bernese-oberland-2026`. Innerhalb eines Jahres bestimmt die Reihenfolge der Datei, was in der Bildwand zuerst kommt.
- **Reines Foto-Portfolio** (Nici, 26.12.2026): vorerst keine Making-of-Seite. Eine Seite mit 15 bis 20 der stärksten Bilder soll kommen, sie heißt **„Selected“** (passt zu „Collections“).
- **„Selected“ gebaut (26.12.2026):** `selected.html` + `js/selected.js`. Nici schaut die Auswahl später noch einmal genau durch und tauscht vielleicht Bilder.
  - **Daten:** `"selected"` in `albums.json` mit `text` (Satz unter dem Titel) und `images` (Liste `"<eintrag>/<bild>"` in Anzeigereihenfolge). Anzahl und Zeitraum rechnet die Seite selbst aus. `tools/images.mjs check` meldet Einträge, die es nicht gibt, und doppelte.
  - **Auswahl:** 19 Bilder, Reihenfolge nach Farbe und Stimmung statt nach Datum. Kirkjufell im Schneesturm (`iceland-2025/04`) ist gesetzt (Nici). Weitere Kandidaten: `scotland-2019/09` (Neist Point), `seiser-alm-2024/14` (gelbe Jacke).
  - **Aufbau:** Titel, ein Satz, dann die Bildstrecke: Querformate einzeln (höchstens 86 % der Fensterhöhe), zwei aufeinanderfolgende Hochformate als Paar, nie beschnitten, am Handy alles untereinander. Darunter Titel und Herkunft wie in der Bildwand, Großansicht über alle Bilder, am Ende Link zu den Collections. Keine Filter, keine Nummern.
  - **Wege:** Menü „Selected · Collections · Karte · Über mich“ auf allen Seiten.
  - **Hervorgehoben (von Nici gewählt, 26.12.2026):** Startseite mit eigenem Abschnitt zwischen Intro und Collections (drei Bilder gleicher Höhe, unbeschnitten, ganze Reihe ist ein Link; am Handy das erste über die ganze Breite). Collections-Übersicht mit breiter Kachel ganz oben, bewusst ohne Ziffer, damit „Selected“ nicht wie eine sechste Collection wirkt; Text unter dem Bild statt darauf. Nicht im Hero, dort hat jede Collection ihr eigenes Bild.
  - **Vorschaubilder:** `preview` (Startseite: Kirkjufell, Skógafoss, Maske im blauen Rauch) und `cover` (Kachel: Welle am Vestrahorn, verträgt das breite Format 12 : 5 gut) in `"selected"`. `check` warnt, wenn eins davon nicht in der Auswahl steht.
  - **Code:** Bildstrecke (`layoutStrip`) und Bildunterschrift mit Herkunft (`originCaption`) liegen jetzt in `js/gallery.js` / `css/gallery.css` und werden von Selected, Collection- und Eintragsseite gemeinsam genutzt.

## Albumseite (15.10.2026)
- Kopf zweispaltig: links Label (Album-Nr. + Koordinaten) und Titel in Geist 200, rechts Kurztext, Steckbrief in Mono (Land · Region · Bilder) und „Zurück zur Karte“ (→ `karte.html?ort=<id>`) / „Alle Alben“
- Galerie als Bildzeilen gleicher Höhe (wie Flickr/Google Fotos): Bilder werden nie beschnitten, Hoch- und Querformate mischen sich. Zeilenumbruch rechnet `js/album.js`, die Breiten verteilt CSS (`flex-grow` = Seitenverhältnis). Unter 560 px ein Bild pro Zeile. Darunter dezent Nummer + Titel.
- Lightbox als natives `<dialog>` (Fokus, Esc, inaktiver Hintergrund vom Browser). Übergang: Bild wächst aus seiner Galerie-Position und fliegt beim Schließen dorthin zurück (FLIP mit GSAP); Blättern als kurze Überblendung mit leichtem Versatz. Bedienung: Pfeiltasten, Wischen, Tipp neben das Bild schließt. Bei reduzierter Bewegung kein Übergang.
- Unten Navigation zum vorigen/nächsten Ort in der Reihenfolge von `albums.json` (mit Umlauf)

## Über mich, Rechtliches, Feinschliff (15.10.2026)
- Über mich als Steckbrief: Porträt (4:5, Platzhalter mit Höhenlinien) neben Name, Kurztext und Mono-Steckbrief; darunter nummerierte Abschnitte Ausrüstung · Werdegang · Diese Seite. „Unterwegs“ (Orte · Länder · Bilder) wird aus `albums.json` gezählt.
- Impressum und Datenschutz auf einer Seite (`impressum.html`, Anker `#datenschutz`), Footer-Links auf allen Seiten. Texte sind nur ein Gerüst und müssen vor der Veröffentlichung geprüft werden.
- ~~Seitenwechsel: Überblendung per View Transitions~~ (seit 17.10.2026 ohne Überblenden, siehe „Leistung beim Öffnen eines Eintrags“); Kopfzeile bleibt stehen, Bildflug ins Titelbild bleibt. Nur bei `prefers-reduced-motion: no-preference`.
- Reduzierte Bewegung: globale CSS-Regel kürzt alle Übergänge; GSAP-Animationen prüfen die Einstellung selbst.
- Favicon: ~~Fadenkreuz-Marker~~ → seit 15.10.2026 Höhenlinien um einen Punkt (`favicon.svg`), passend zu den Kartenmarkern

## Lokaler Server am Mac (15.10.2026)
- `npx serve` scheiterte am Mac, weil im npm-Cache (`~/.npm`) Dateien root gehörten. Am 15.10.2026 mit `sudo chown -R 501:20 ~/.npm` behoben, `npx serve .` läuft jetzt auch am Mac.
- Ausweichlösung ohne npm, falls nötig: `python3 -m http.server 3000` im Projektordner

## Schriften – Quelle (14.10.2026)
- WOFF2-Dateien aus dem offiziellen Repo `vercel/geist-font` (SIL Open Font License), abgelegt in `fonts/`

## Startorte (14.10.2026, ersetzt am 15.10.2026 – siehe „Alben = Reisen“)
- Ursprünglich 7 Orte mit Demo-Bildern: Färöer, Südkorea, Lofoten, Dolomiten, Schweiz, Sächsische Schweiz, Schwarzwald

## Farben – Abgleich
- Die abweichenden Werte im Karten-Mockup (`#0E1113`, `#E6E4DF`, `#9CC3C5`) gelten nicht; überall gilt die Palette oben (aus A2)

## Git und Ablage (15.10.2026)
- Das Projekt liegt im öffentlichen Repo `nicinovotny/portfolio` (Remote `https://github.com/nicinovotny/portfolio.git`). Mac: Klon unter `~/Documents/GitHub/portfolio`, Windows-PC: eigener Klon über GitHub Desktop.
- Mac und PC gleichen sich über GitHub ab (Pull vor der Arbeit, Commit + Push danach), nicht mehr über Google Drive. Der Drive-Ordner `Claude/Portfolio/portfolio-starter` ist nur noch Archiv (Stand 15.10.2026).
- Gepusht wird über GitHub Desktop, dort ist Nici angemeldet. Der SSH-Schlüssel des Macs ist bei GitHub nicht hinterlegt, Pushen aus dem Terminal geht daher derzeit nicht.
- Vorher (14.10.2026): kein Git, weil ein `.git`-Ordner in Drive Sync-Konflikte verursacht hätte. Die alte Sicherung `C:\Users\Nici\portfolio-git-backup\` auf dem PC wird nicht mehr gebraucht.

## Veröffentlichung (15.10.2026)
- GitHub Pages aus dem Branch `main`, Ordner `/` (root).
- Eigene Domain `nicolasnovotny.de` seit 15.10.2026: registriert bei INWX, DNS dort (4 A-Einträge auf GitHub, `www` als CNAME auf `nicinovotny.github.io`, TXT `_github-pages-challenge-nicinovotny` zur Domain-Bestätigung). Datei `CNAME` im Repo nicht löschen, sonst fällt die Domain weg. HTTPS erzwungen.
- ~~`.nojekyll`~~ → seit 24.12.2026 `_config.yml`: GitHub Pages lässt damit `CLAUDE.md`, `README.md`, `docs/`, `tools/` und `serve.json` auf der Webseite weg (im öffentlichen Repo bleiben sie lesbar). `.nojekyll` nicht wieder anlegen, sonst wirkt die Liste nicht. Neue interne Dateien dort unter `exclude` ergänzen; Seiten-Dateien nicht mit `_` beginnen lassen.

## Bilder einpflegen (15.10.2026)
- Projekt-Skill `.claude/skills/bilder-einpflegen/` + Werkzeug `tools/images.mjs` (Node, `sharp` + `exif-reader`, nur lokal – die Seite selbst bleibt ohne Build-Schritt).
- Eingangsordner `images/_eingang/` (Inhalt per `.gitignore` ausgeschlossen); verarbeitete Originale nach `_eingang/erledigt/` (seit 17.10.2026 mit Präfix `<eintrag>__`; aufheben, sie sind die Quelle für `backfill`).
- Ausgabe: `<album>-NN.webp` (lange Kante 2400, Qualität 82) und `<album>-NN-1200.webp` (1200 breit, Qualität 75), nach EXIF gedreht, sRGB, ohne Metadaten (auch kein GPS). Nicht hochgerechnet.
- Claude schlägt Album (GPS, unter ca. 150 km), Titel und Alt-Text vor, Nici bestätigt. Demo-Bilder eines Albums: jedes Mal nachfragen, ob ersetzen oder behalten.
- HEIC nur am Mac (über `sips`), am PC als JPEG exportieren.

## Bibliotheken (14.10.2026)
- GSAP 3.12.5 inkl. ScrollTrigger wird **selbst gehostet** (`vendor/gsap/`) statt per CDN – wie die Schriften, damit beim Seitenaufruf keine IP-Adressen an fremde Server gehen. Gilt auch für alle künftigen Bibliotheken.
- Keine externe Bildquelle mehr (seit 25.12.2026): alle Demo-Bilder ersetzt, Datenschutz-Abschnitt „Demo-Bilder“ entfernt. Kommt je wieder ein `"demo"`-Bild dazu, muss der Abschnitt zurück.

## Links und Zwischenspeicher (15.10.2026)
- Instagram: `@nici.novotny` (https://www.instagram.com/nici.novotny/), nicht `@nicinovotny`.
- LinkedIn: https://www.linkedin.com/in/nicolas-novotny/ (Kopfzeile aller Seiten + Steckbrief „Über mich“).
- GitHub Pages erlaubt Browsern, Dateien 10 Minuten zwischenzuspeichern. Direkt nach einem Push kann ein Browser deshalb neues HTML mit altem CSS/JS mischen (z. B. Albumtitel klebt oben links). Zum Prüfen: `Strg + Shift + R` bzw. in den Chrome-Entwicklertools „Disable cache“. Favicon-Link trägt eine Versionsnummer (`favicon.svg?v=2`), weil Browser Favicons besonders lange halten – bei einem neuen Favicon hochzählen.

## Karte im Hochformat (15.10.2026)
- Handy hochkant: Welt, Startansicht und Regionen füllen die Höhe statt als schmaler Streifen mit 20–30 % Leerraum oben und unten zu erscheinen. Sichtbar bleibt mindestens 35 % (Welt, Startansicht) bzw. 80 % (Regionen) der Ausschnittbreite; Welt und Startansicht richten sich auf den Schwerpunkt der Alben aus (Europa). Album-Ansichten unverändert.
- Karte lässt sich mit einem Finger (bzw. der Maus) verschieben; danach löst das Loslassen keinen Marker-Klick aus. Hinweis auf dem Handy: „Ziehen zum Verschieben · Tippen zum Zoomen“.
- Behoben: Tippen auf freie Fläche zoomte auf Touch-Geräten nicht heraus.

## Umbau zum breiten Portfolio (ab 17.10.2026)
Spezifikation: `docs/Umbau-Spezifikation.md` (Collections, Eintragsarten, Tags, neue Startseite, Lightbox mit Aufnahmedaten). Wo sie früheren Festlegungen widerspricht, gilt (mit Nici abgestimmt 17.10.2026):
- **GSAP bleibt selbst gehostet** (`vendor/gsap/`), nicht per CDN – siehe „Bibliotheken“. Gilt auch für Flip, falls nötig.
- **Höhenlinien-Marker bleiben**, auch im neuen Kartenstreifen der Startseite – kein Fadenkreuz.
- **Import:** kein neues `tools/import.mjs`, sondern `tools/images.mjs` + Skill `bilder-einpflegen` werden erweitert (EXIF bleibt bei `exif-reader`).
- **Commits:** nach jedem Umbau-Schritt, sobald Nici ihn abgenommen hat. Gepusht wird weiter von Nici über GitHub Desktop.
- Bestandsliste: Die Tabelle ergibt 29 Trips und 7 Automotive-Shoots (die Zusammenfassung nennt 30 bzw. 8); maßgeblich ist die Tabelle, bis Nici etwas ergänzt.

### Schritt 1 – Datenmodell (17.10.2026)
- `albums.json` hat jetzt `collections` (Landscape, Automotive, Wildlife, Portrait, Creative; `order`, `published`, `text`, `cover`, `heroFavorites`), `regions` (unverändert) und `entries` statt `albums`. `featured` entfällt.
- Alle bisherigen Alben sind Einträge mit `"kind": "trip"`, `"collection": "landscape"`. Felder `shortName`, `country`, `region` bleiben (Karte, Steckbrief). Jedes Bild hat eine `id` (`"01"` …), Dateinamen bleiben unverändert. Bildreferenz überall `"<entryId>/<imageId>"`.
- Demo-Bilder bleiben im bisherigen Format `"demo": <picsum-ID>` (statt `"demo": true`), weil die ID das Bild festlegt.
- Hero-Favoriten von Landscape = die bisherigen fünf Startseiten-Favoriten (jeweils Titelbild, `focus: [50, 50]`). Die übrigen Collections haben noch keine Favoriten.
- `black-forest-2023` aufgeteilt in `black-forest-autumn-2023` („Schwarzwald · Herbst“, Bühlertal 48,69° N 8,19° O) und `black-forest-summer-2023` („Schwarzwald · Sommer“, Triberg 48,13° N 8,23° O), je zwei der vier Demo-Bilder. Herbst steht als neuere Reise vor Sommer.
- `kleinarl` → `kleinarl-2025` (`year: 2025`, einsortiert am Ende von 2025). `bergen-2026` heißt „Bergen & Hardangerfjord“ (Kurzname auf der Karte weiter „Bergen“).
- **Alte IDs** leiten in `js/data.js` (`LEGACY_IDS`, `canonicalId()`) weiter: `album.html?ort=kleinarl` und `karte.html?ort=black-forest-2023` funktionieren. Die eigenen Weiterleitungsseiten kommen in Schritt 2.
- `js/data.js`: neue Funktionen `getCollections`, `getCollection`, `getEntries`, `getEntry`, `getMapEntries`, `resolveImage`, `imageRef`. Übergangsweise bleiben `getAlbums` (= alle Trips) und `getFeatured` (= Einträge hinter den Landscape-Favoriten), bis die Seiten umgebaut sind.
- Karte zeigt nur Einträge mit `coords` (`getMapEntries`).
- `tools/images.mjs check` prüft das neue Format (kind, collection, alsoIn, Bild-IDs, Tags, Hero-Favoriten, Collection-Cover); `convert --entry <id>` (`--album` geht weiter) liefert die Bild-`id` mit.

### Schritt 2 – Eintragsseite (17.10.2026)
- `album.html` → **`entry.html?id=<id>`** (`js/entry.js`, `css/entry.css`, per `git mv` umgezogen). Klassen und Datenattribute heißen jetzt `entry-…` statt `album-…`, Übergangsnamen `entry-cover` / `entry-title` / `entry-swap`, sessionStorage-Schlüssel `entry-cover`.
- **Ein Template, zwei Layouts** (`data-kind` am `<main>`):
  - `trip`: Bühne + Galerie in Bildzeilen wie bisher.
  - `shoot`: Bühne + **Bildstrecke** (`.strip`): Querformate einzeln, zwei aufeinanderfolgende Hochformate als Paar, ein einzelnes Hochformat mittig. Jede Zeile höchstens 86 % der Fensterhöhe hoch, nie beschnitten, viel Abstand (bis 6,5 rem). Unter 560 px alles untereinander in voller Breite.
- **Kopf:** Label `Trip — Aug 2024 · 12 Tage — 62°00′N …` (Art, Zeitangabe, Koordinaten nur wenn vorhanden). Zeitangabe aus `dateStart`/`dateEnd`, sonst `date` (`"2023-10-31"` oder `"2023-03"`), sonst `year` (`formatWhen` in `js/format.js`). Steckbrief: Zeitraum/Datum/Jahr · Land · Region · Bilder, leere Felder entfallen.
- **Links:** „Auf der Karte zeigen“ nur bei Einträgen mit `coords`; „← Zurück zu <Collection>“ in der Einleitung und unter der Navigation. Bis Schritt 4 führt er auf `alben.html` (`collectionUrl()` in `js/data.js`, dort umstellen).
- **Voriger/Nächster** nur innerhalb der Heimat-Collection (`getCollectionEntries`, ohne Frames), mit Umlauf. Unten „Voriger Trip — 03“ + voller Name mit Jahr, auf der Bühne der Kurzname (`shortName`) mit Jahr.
- **Frames** haben keine Seite: `entry.html?id=<frame>` leitet auf die Collection mit `&bild=<entryId>/<imageId>` (wertet die Collection-Seite in Schritt 4 aus).
- **Alte Adressen:** `album.html` ist jetzt eine kleine Weiterleitung (`?ort=<id>` → `entry.html?id=<id>`, ohne JavaScript zur Übersicht). Alte ids ersetzt `entry.html` in der Adresszeile durch die neuen (`history.replaceState`). In Schritt 5 das Ziel ohne id von `alben.html` auf `collections.html` umstellen.
- Karte: Texte „Album/Alben“ → „Trip/Trips“, Vorschau-Link „Ansehen →“; Links auf `entry.html` (`entryUrl()`).
- Behoben: Ein einzelnes Hochformat in einer Zeile (Handy-Galerie, Bildstrecke) war nur zwei Drittel so breit wie die Zeile (`flex-grow` unter 1 verteilt nur einen Teil des Platzes) → `.gallery__item:only-child { flex-grow: 1 }`.

### Schritt 3 – Lightbox mit Aufnahmedaten (17.10.2026)
- `js/lightbox.js` erzeugt sein `<dialog>` selbst (kein Markup mehr in den Seiten), Styles in eigener Datei `css/lightbox.css`. Jede Seite mit Großansicht bindet `css/lightbox.css` ein und ruft `createLightbox({ images: [{ entry, image }], thumbs, collections, currentEntryId })` auf. Bilder dürfen aus verschiedenen Einträgen stammen (für die Collection-Seite).
- **Infobereich:** Titel (Geist) · Herkunft `TRIP · SEOUL · 2026 →` (Link zum Eintrag; auf dessen eigener Seite und bei Frames nur Text) · Haarlinie · Aufnahmedaten in Geist Mono, leise Labelfarbe: erste Zeile Kamera · Objektiv (· Film), zweite Zeile Brennweite, Blende, Zeit, ISO · Tag-Chips (Collections verlinkt, Technik-Tags wie „Analog“ nur Text) · „Demo-Bild“ bei Demo-Bildern.
- Nur vorhandene Werte (`formatExif` in `js/format.js`); ohne Daten entfällt der ganze Block. Versalien setzt `monoUpper()`, damit α (Sony α7) und ƒ (Blende) klein bleiben.
- **Ab 64rem Breite:** Infobereich rechts neben dem Bild (17rem), unten bündig, immer sichtbar; rechter Pfeil sitzt zwischen Bild und Infobereich.
- **Schmaler:** Titel unten mittig, Aufnahmedaten per **i-Knopf** (oben neben „Schließen“, Taste „i“) zwischen Bild und Bedienung; das Bild rückt dafür nach oben (`--info-h`). Standard: ausgeblendet; die Wahl bleibt beim Blättern erhalten.
- `aria-modal`, Fokus auf „Schließen“, Rückgabe auf das zuletzt gezeigte Bild, Pfeiltasten, Wischen, Esc wie bisher.
- Getestet mit vorübergehenden Testdaten (Sony mit allen Werten + Tags Wildlife/Analog, Canon AE-1 mit Film, nur ISO, gar nichts) bei 1440 px und 375 px; Testdaten wieder entfernt. Echte Aufnahmedaten kommen mit Schritt 7 (Import).

### Schritt 4 – Collection-Seite (17.10.2026)
- **`collection.html?id=<collection>`** (`js/collection.js`, `css/collection.css`). Unveröffentlichte (`"published": false`) oder unbekannte Collections zeigen „Nicht gefunden“.
- **Kopf:** `01 / 05 — Collection`, Name in Display-Größe (Geist 200), darunter über einer Haarlinie Text links und Readout rechts, z. B. `Landscape · 21 Trips`, `Automotive · 8 Shoots`. Besteht eine Collection nur aus Einzelbildern: `Wildlife · 23 Bilder · aus 6 Einträgen`; mit Einträgen und Frames zusätzlich `· 4 Frames`.
- **Abschnitte** Trips → Shoots (→ Series) → Frames, je mit Haarlinie, Überschrift (Geist 200) und Anzahl; keine Jahresüberschriften. Leere Abschnitte entfallen; ganz leere Collection: „Noch keine Bilder in dieser Collection.“
- **Kacheln** wie bisher in der Alben-Übersicht (Titelbild 3:2, Label `Trip — 2025` bzw. `Shoot — Mai 2026`, Name). Das Bild fliegt beim Klick in die Eintragsseite.
- **Frames** = eigene Frames + Bilder anderer Einträge mit passendem Tag (`getCollectionFrames` in `js/data.js`; gehört der ganze Eintrag schon per `collection`/`alsoIn` dazu, nicht doppelt). Galerie in Bildzeilen ohne Beschnitt; Unterschrift: Titel + `Aus: Island · 2025 →` (Link zum Eintrag) bzw. bei eigenen Frames das Jahr. Klick öffnet die Großansicht über alle Frames; `&bild=<entryId>/<imageId>` öffnet sie beim Laden (Ziel von `entry.html?id=<frame>`).
- **Ende:** `← Alle Collections` (bis Schritt 5 `alben.html`, Konstante `OVERVIEW_URL` in `js/data.js`) und `Nächste Collection — 02 →` mit Name (zyklisch über die veröffentlichten).
- Galerie-Code für Trips und Frames gemeinsam in **`js/gallery.js`** (`createGalleryItem`, `justifyGallery`, `loadGalleryImage`) und **`css/gallery.css`**. „Zurück zu <Collection>“ auf der Eintragsseite führt jetzt auf die Collection-Seite.
- Getestet mit vorübergehenden Testdaten (Wildlife-Tags an Island/Lofoten, Test-Frame in Creative, Test-Shoot in Automotive) bei 1440 und 375 px; Testdaten wieder entfernt.

### Schritt 5 – Collections-Übersicht und Navigation (17.10.2026)
- **`collections.html`** (`js/collections.js`, `css/collections.css`; aus `alben.html` bzw. `js/albums-overview.js` per `git mv`): Kopf „Portfolio — 05 Collections“ / „Collections“, darunter je veröffentlichter Collection eine große Zeile: oben Ziffer · gepunktete Führungslinie · Zähler (`21 Trips`, „Noch leer“), darunter Titelbild (16:10) links und rechts Name in Display-Größe, Text, „Collection öffnen“. Die ganze Zeile ist ein Link; Überfahren/Fokus: Bild zoomt leicht, Ziffer und Zähler in Gletscherfarbe. Handy: Bild über dem Text.
- **Titelbild einer Collection** (`getCollectionCover` in `js/data.js`): `cover` → erster Hero-Favorit → Titelbild des neuesten Eintrags → erstes Einzelbild; ohne Bilder eine leere Fläche.
- Zähler gemeinsam in `formatCollectionCounts` (`js/format.js`), genutzt von Übersicht und Collection-Seite (und später der Startseite).
- **Navigation** auf allen Seiten: Collections · Karte · Über mich. Eintrags- und Collection-Seiten markieren „Collections“ als aktuellen Bereich (`js/nav.js`, `aria-current`).
- **`alben.html`** ist jetzt eine Weiterleitung auf `collections.html`; `album.html` ohne id ebenfalls. Alte Styles der Alben-Übersicht aus `css/base.css` entfernt. „Alle Alben“ heißt überall „Alle Collections“.

### Schritt 6 – Startseite (17.10.2026)
- **Hero:** ein Slot pro veröffentlichter Collection mit Hero-Favoriten, in fester Reihenfolge (Landscape zuerst); Collections ohne Favoriten entfallen (ohne jeden Favoriten: Titelbild der ersten Collection). Pro Slot ein Favorit nach **stündlicher Rotation**: `favorites[(Stunde seit 1970 + hash(collection.id)) % Anzahl]` (`js/home.js`, `pickFavorite`) – innerhalb einer Stunde für alle gleich, nichts wird gespeichert. Leises Label „Auswahl 14:00“ neben Pause.
- **Fokuspunkt:** `focus` bzw. auf dem Handy `focusMobile` aus `heroFavorites` als `object-position`.
- **Bildunterschrift:** Label `Collection — 21 Trips`, Name in Geist 200, „Collection öffnen“ (Haarlinien-Link) und Herkunft in Mono `Aus: Trip · Seoul · 2026 →` (Link zum Eintrag; ist das Bild dessen Titelbild, fliegt es in die Bühne). Zähler `01 / 05`, Fortschrittslinie, Pause, Wischen, Pfeiltasten, Parallax wie bisher; bei nur einem Slot keine Linie und keine Pause. „Auf der Karte zeigen“ entfällt im Hero.
- **Intro:** kleines Porträt (Platzhalter mit Höhenlinien wie auf „Über mich“), Text in Geist 200 (Platzhalter), Readout `[Platzhalter: Ort] · Seit 2020 · 13 Länder · 21 Einträge` – Ort von Hand in `index.html`, Rest aus `albums.json`. Link „Mehr über mich“.
- **Collections-Liste:** Zeilen `01  Landscape ……… 21 Trips` (Name bis 5rem, gepunktete Führungslinie). Mit Maus ab 48rem: Vorschaubild (Titelbild der Collection) folgt dem Zeiger weich, bleibt aber rechts der Bildschirmmitte, damit die Namen frei bleiben; bei Tastaturfokus rechts neben der Zeile. Touch/Handy: Titelbild über jeder Zeile, keine Ziffer.
- **Zuletzt:** drei neueste Trips/Shoots (`getNewestEntries`: spätestes Datum aus `dateEnd`/`dateStart`/`date`/`year`, bei Gleichstand Reihenfolge der Datei) als Kacheln.
- **Kartenstreifen:** einziger Karten-Einstieg der Startseite. Ausschnitt aller Einträge mit Ort (Projektion, Landflächen und Gradnetz 10° wie auf der Karte), Höhenlinien-Marker (zwei Ringe + Punkt), Readout „Karte — 21 Trips“, „Karte öffnen“. Lädt die Kartendaten erst, wenn der Streifen in die Nähe kommt.
- Neu ausgelagert: `js/contours.js` (Marker-Form, von Karte und Startseite genutzt), `js/tiles.js` + Kachel-Styles in `css/base.css` (Collection-Seite und „Zuletzt“). Übergangsfunktionen `getAlbums`/`getFeatured` aus `js/data.js` entfernt; `about.js` zählt jetzt über `getEntries`.
- Getestet bei 1440 und 375 px, Diashow mit vorübergehenden Favoriten in Automotive und Wildlife (wieder entfernt); Rotation rechnerisch geprüft.

### Schritt 7 – Import mit Aufnahmedaten (17.10.2026)
- Kein neues `tools/import.mjs`: `tools/images.mjs` erweitert, aufgeteilt in `tools/lib/exif.mjs` (Aufnahmedaten lesen und aufbereiten) und `tools/lib/albums-file.mjs` (albums.json lesen/schreiben im kompakten Stil; Einlesen + Schreiben ergibt die Datei Zeichen für Zeichen unverändert).
- **Aufnahmedaten** kommen nur aus den Originalen (nie aus den WebP). Am Bild als `"exif": { camera, lens, focal, aperture, shutter, iso, film, source }`, fehlende Werte `null`. `source`: `"file"`, `"manual"` (von Nici) oder `"mixed"`.
  - Kamera-Modellcodes werden über `CAMERA_NAMES` in Namen übersetzt (`ILCE-7RM3` → „Sony α7R III“, `ILCE-7M5` → „Sony α7 V“, `X100VI` → „Fujifilm X100VI“, Nikon D750/D3300). Unbekannte Codes: Hersteller + Modell.
  - Belichtungszeit als Bruch (`"1/160"`, `"5"`).
  - Objektivnamen ohne „|“ (`24-70mm F2.8 DG DN Art 019`).
- **Nie schätzen:** Fehlende Werte fragt der Import bzw. Claude nach. Ohne Antwort bleiben sie `null` und werden nicht angezeigt. Bei Bildern ohne Aufnahmedaten wird gefragt, ob sie analog sind; dann Kamera, Objektiv, Film.
- **Metadaten:** Veröffentlichte WebP enthalten keine (sharp schreibt keine EXIF/XMP/IPTC, auch kein GPS). `check` meldet einen Fehler, falls doch.
- **Befehle:**
  - `import`: interaktiv im Terminal für Nici. Eintrag-Vorschlag aus GPS (< 150 km) und Aufnahmedatum (Zeitraum > Datum > Jahr), fehlende Daten, Titel, Alt-Text, Tags, Demo-Bilder ersetzen, Zeitraum übernehmen. Speichert nach jedem Bild. Neue Einträge legt `import` nicht an.
  - `inspect`: liefert `exif`, `cameraRaw` und `suggestions`.
  - `convert --entry`: gibt das fertige Bild-Objekt inkl. `exif` aus.
  - `backfill`: ordnet Originale aus `_eingang/erledigt/` per Bildvergleich (16×16-Graustufen) den vorhandenen WebP zu und trägt die Aufnahmedaten nach. `--dates` übernimmt den Zeitraum.
  - `check`: prüft zusätzlich Datumsformate, fehlende Aufnahmedaten und Metadaten in den Dateien.
- **Nachgetragen (17.10.2026):** Aufnahmedaten aller 25 eigenen Bilder (Seoul 2026, Island 2025, Sächsische Schweiz 2025, Lofoten 2024, Seiser Alm 2024), alle Zuordnungen eindeutig (Abweichung 1,4–3,4 bei Schwelle 12). Zeiträume **nicht** eingetragen – Vorschläge aus den Aufnahmedaten: Island 26.02.–02.03.2025, Lofoten 10.–15.09.2024, Sächsische Schweiz 19.–21.10.2025, Seiser Alm 20.–24.06.2024, Seoul 21.–25.09.2026.
- Skill `bilder-einpflegen` und `docs/Anleitung.md` aufs neue Datenformat umgeschrieben (Einträge, Collections, Tags, Hero-Favoriten, Aufnahmedaten).

### Vorbereitung Schritt 8 – neue Einträge (17.10.2026, mit Nici geklärt)
- **Kartenpunkt bei Trips mit mehreren Orten: Hauptort.** Sächsische Schweiz & Harz 2020 → Bastei; Allgäu & Zugspitze 2020 → Neuschwanstein/Füssen; Salzkammergut 2020 → Hallstatt. Weitere: Allgäu im Winter 2021 → Bad Hindelang; Eibsee im Winter 2023 → Eibsee; Burg Hohenzollern 2023 → Burg Hohenzollern.
- **Schottland 2019 → Edinburgh.**
- **Shoots ohne Karte** (`"coords": null`, ohne `region`), wie in der Spezifikation.
- **Kleinarl 2025** behält seine Demo-Bilder.
- **Dolomiten:** Nici war 2020, 2024 und 2025 jeweils an ähnlichen Orten (Grödnertal/St. Ulrich, Seiser Alm, Pragser Wildsee, Drei Zinnen). Die drei Einträge werden auf der Karte verteilt: 2020 → St. Ulrich im Grödnertal (46.58, 11.68), 2024 → Seiser Alm (bleibt), 2025 → Cortina (bleibt).

### Feinschliff A – Collections-Übersicht kompakt (17.10.2026)
- `collections.html` nach Nicis Adobe-Portfolio: eine Zeile pro Collection im Zickzack (Bild links/rechts im Wechsel, Landscape beginnt links). Bild 3:2 auf ca. 58 % der Breite, höchstens 48 % der Fensterhöhe (bei 1440×900 gut zwei Collections sichtbar); daneben eine dunkle Fläche (`--color-land-2`) mit Ziffer, Name (Geist 200, 2–3.5rem), Zähler und Text (max. 2 Zeilen). 1rem Abstand zwischen den Zeilen.
- Ganze Zeile ist der Link; Überfahren/Fokus: Bild zoomt leicht, Name in Gletscherfarbe. **Keine gepunktete Führungslinie, kein „Collection öffnen“.**
- Handy: Bild oben, darunter schmale Leiste (Ziffer + Name links, Zähler rechts), Text ausgeblendet.
- Startseite: gepunktete Führungslinie in der Collections-Liste ebenfalls entfernt (Leerraum zwischen Name und Zähler); die feine graue Linie unter jeder Zeile bleibt vorerst.

### Feinschliff A2 – Jahre in Landscape (17.10.2026)
- Bewusste Abweichung von der Spezifikation („keine Jahresüberschriften“): Nici möchte die Trips wieder nach Jahren gegliedert, vorerst **nur in Landscape**.
- Neues Feld an der Collection: `"groupByYear": true` (in `albums.json` nur bei `landscape`). Für andere Collections später einfach dort setzen.
- Unter „Trips“ je Jahr ein Unterabschnitt (h3): Jahr in Geist 200 links, Anzahl rechts (`03 Trips`), feine graue Haarlinie darüber (beim ersten Jahr direkt unter „Trips“ keine). Neueste zuerst, „Ohne Jahr“ am Ende. Shoots/Frames bleiben ungegliedert.
- Kachel-Label zeigt bei Gliederung statt des Jahres das Land (`Trip — Südkorea`); mit genauem Datum bleibt die Zeitangabe (`Trip — Sep 2026 · 5 Tage`).
- **Korrektur 17.10.2026 (Nicis Rückmeldung):** Bei jeder zweiten Zeile klaffte eine Lücke zwischen Bild und Fläche (das Bild war durch `aspect-ratio` + `max-height` schmaler als seine Spalte), die Zeilen wirkten gequetscht und nicht zentriert. Jetzt: Bild und Fläche **je 50 %**, feste Zeilenhöhe `clamp(17rem, 30vw, 26rem)`, das Bild füllt seine Hälfte (`object-fit: cover`) und stößt immer direkt an die Fläche; **4rem Abstand** zwischen den Collections; Liste max. 72rem breit und mittig, Seitenkopf zentriert. Handy unverändert (Bild 3:2 oben, Leiste darunter).

### Feinschliff B – Eintragsseite klar von der Startseite unterschieden (17.10.2026)
- Anlass: Startseiten-Hero und Bühne der Eintragsseite sahen fast gleich aus (bei Seoul sogar dasselbe Bild) – nach dem Klick wirkte es, als sei man nicht weitergekommen.
- **Bühne 72svh** statt Vollbild (`min-height: 26rem`): Einleitung und Steckbrief sind im ersten Blick schon angeschnitten. Sticky, Zoom und Abdunkeln beim Scrollen bleiben.
- **Brotkrumen** oben unter der Kopfzeile (`<nav aria-label="Brotkrumen">`, Mono 11px, Schnitt 500, kräftiger Textschatten, oberer Verlauf dafür verlängert): `Collections / Landscape / Trip 01 von 21` (Collections und Collection verlinkt, Position innerhalb der Collection). Handy: `← Landscape · 01/21`.
- **Titel kleiner:** `clamp(2.25rem, 1.5rem + 3vw, 4rem)` statt Display-Größe (bis 6.5rem). Untere Eckmarken und der Hinweis „05 Bilder“ mit laufender Linie entfernt (der Inhalt ist ja sichtbar). Voriger/Nächster auf der Bühne bleibt.
- Seitenübergang „Bild fliegt in den Eintrag“ unverändert; der Titel blendet mit der Bühne ein (kein Gleiten groß→groß mehr, seit die Startseite Collection-Namen zeigt).

### Leistung beim Öffnen eines Eintrags (17.10.2026)
Nici: kurzes Einfrieren und schwarze Bühne beim Öffnen eines Eintrags. Gefunden und behoben:
- **Helligkeitsmessung blockierte den Hauptthread:** `js/scrim.js` hat das 2400er-Titelbild per `drawImage` synchron dekodiert (gemessen 43 ms am PC, auf langsameren Geräten mehr) – genau beim Erscheinen des Bildes. Jetzt verkleinert `createImageBitmap` das Bild im Hintergrund auf 32 × 20 px, gemessen wird daran (asynchron, Ergebnis je Bild zwischengespeichert). Gilt auch für den Hero der Startseite.
- **Lade-Kette:** Vorher HTML → `entry.js` → dessen Module → `albums.json` → Titelbild, also vier Anfragen nacheinander. Jetzt laden alle Seiten mit Skripten (`index`, `entry`, `collection`, `collections`, `karte`) Module per `<link rel="modulepreload">` und `albums.json` per `<link rel="preload" as="fetch" crossorigin>` sofort parallel – eine Runde statt drei. Neue Module einer Seite dort ergänzen.
- **Titelbild ohne Seitenübergang:** lädt gleich in der passenden Größe (`srcset`) und blendet weich ein (`.is-fading`). Ein Versuch mit erst kleiner, dann großer Fassung wurde verworfen – die unscharfe Zwischenstufe fiel auf Retina-Bildschirmen auf.
- **Kein Überblenden der ganzen Seite mehr:** Das 350-ms-Überblenden (`::view-transition-old/new(root)`, seit 15.10.2026) fühlte sich auf jeder Seite wie eine gleich lange Ladepause an – die alte Seite blieb stehen bzw. die neue war noch leer, bis ihr Inhalt per Skript kam (nur „Über mich“ ohne Skript-Inhalt fiel nicht auf). Jetzt wechselt die Seite sofort; erhalten bleiben die stehende Kopfzeile und der Bildflug ins Titelbild (`entry-cover`). Ersetzt die Festlegung „Seitenwechsel: Überblendung“ unter „Über mich, Rechtliches, Feinschliff“.
- **Galerie:** alle Bilder `loading="lazy"`, kein `fetchpriority="high"` mehr am ersten Galeriebild – es konkurrierte mit dem Titelbild der Bühne.
- Nicht gemessen werden konnte die Bildrate im sichtbaren Browser (Testfenster verdeckt); bitte im eigenen Browser gegenprüfen, am besten auf der Live-Seite nach dem Push.

### Schritt 8 – neue Einträge aus der Bestandsliste (17.10.2026)
- **39 Einträge** (vorher 21): 29 Trips in Landscape, 7 Automotive-Shoots, 2 Hochzeiten (Portrait), Halloween (Creative). Die Tabelle der Bestandsliste ergibt 29/7 – die Zusammenfassung dort (30/8) war ungenau.
- **8 neue Trips** mit Kartenpunkt am Hauptort (siehe „Vorbereitung Schritt 8“): Schottland 2019 (Edinburgh), Salzkammergut 2020 (Hallstatt), Sächsische Schweiz & Harz 2020 (Bastei), Allgäu & Zugspitze 2020 (Neuschwanstein/Füssen), Dolomiten 2020 (Grödnertal), Allgäu im Winter 2021 (Bad Hindelang), Burg Hohenzollern 2023, Eibsee im Winter 2023. Regionen: bestehende (`northern-europe`, `austria`, `germany`, `dolomites`).
- **10 Shoots** ohne Karte (`coords: null`, ohne `region`/`country`); Tuono 660 2023 mit `date: "2023-03"`, sonst nur Jahr.
- **Demo-Bilder:** je 3 (Trips) bzw. 3–4 (Shoots), picsum-IDs von Hand passend ausgesucht (Oldtimer/Straßen für Automotive, Paare/Porträts für die Hochzeiten, Nachtmotive für Halloween); einige Shoot-Bilder hochkant, damit die Bildstrecke Paare zeigt. Titel `[Platzhalter]`, Alt-Texte beschreiben das Demo-Motiv.
- **Wildlife:** zwei Platzhalter-Bilder „[Platzhalter] Wolf- und Bärenpark“ (Wolf, Bär) im Schwarzwald Sommer bzw. Herbst, Tag `wildlife` – stehen für die Wildpark-Bilder, die beim Import per Aufnahmedatum zugeordnet werden.
- **Hero-Favoriten** für Automotive (3), Wildlife (2), Portrait (2), Creative (2) – Demo-Bilder, Fokus 50/50. Der Hero der Startseite zeigt jetzt alle fünf Collections.
- **Reihenfolge** neueste zuerst nach der Bestandsliste (dort innerhalb eines Kamera-Abschnitts chronologisch): u. a. 2026 jetzt Seoul, Berner Oberland, Hochzeit 2, Hochzeit 1, Bergen, Motorräder · Freunde, RS 660 (Bergen und Berner Oberland getauscht).
- Offen für Nici: Die beiden Hochzeiten heißen gleich („Hochzeit · 2026“) – in Navigation und Kacheln nicht unterscheidbar; besser z. B. mit den Vornamen des Paares benennen.

### Startseite: Collections als Index mit Bildfenster (17.10.2026)
- Ersetzt die Liste mit dem Vorschaubild am Mauszeiger (gefiel Nici nicht). Vorbild: Abschnitt „Anlässe“ der Huppermans-Seite (`dany-website/src/components/home/AnlaesseIndex.astro`, <https://huppermans.netlify.app/>).
- Links die Liste: Nummer · Name (Geist 200, bis 4rem, inaktiv gedämpft in `--color-text-3`) · Pfeil im Kreis. Aktive Zeile (Überfahren oder Tastaturfokus; Standard: 01): Name hell, Zeile rückt leicht ein, Zähler (`29 Trips`) und Text klappen darunter auf, Pfeil-Kreis gefüllt in Gletscherfarbe und um −45° gedreht.
- Rechts ein festes Bildfenster (sticky, **3:2 quer** statt 4:5 hochkant wie bei Dany): Titelbild der aktiven Collection blendet mit leichtem Zoom über (0,7 s / 1,4 s), unten `01 / 05` und Name. Bilder werden vorgeladen, sobald die Liste in die Nähe kommt.
- Unter 64rem: kein Bildfenster, jede Zeile mit eigenem Bild (16:10) darunter, Angaben immer sichtbar.

### Zwei Arten von Collection: Alben und Bildwand (30.10.2026)
- Nici: Bei Automotive, Portrait und Creative passt die starre Gliederung in Alben mit Datum nicht – oft nur 2–3 Bilder pro Termin. Außerdem wirkte es uneinheitlich („Kraut und Rüben“: Wildlife mit Überschrift „Frames“, „Shoot · …“ in der Großansicht). Landscape ist mit Abstand der größte Teil und behält seine Alben.
- **Genau zwei Arten**, Schalter `"layout"` an der Collection in `albums.json`:
  - `"layout": "albums"` (nur Landscape): Einträge als Kacheln mit eigener Seite, nach Jahren gegliedert.
  - ohne `"layout"` (Standard; Automotive, Wildlife, Portrait, Creative): **Bildwand** – alle Bilder in einer Galerie (Bildzeilen gleicher Höhe), neueste Einträge zuerst, ohne Abschnittsüberschrift, Zähler „Automotive · 21 Bilder“.
- **Unter jedem Bild immer dasselbe Muster:** Titel, darunter die Herkunft mit Jahr. Mit Link, wenn es eine Seite dazu gibt (getaggte Bilder aus Landscape: „Island · 2021 →“), sonst als Text („Aprilia Tuono 660 · 2022“; bei Frames nur das Jahr). Die Großansicht zeigt dieselbe Herkunft, die Startseite „Aus: Seoul · 2026 →“.
- **Keine internen Begriffe mehr in der Oberfläche:** kein „Frame“, kein „Shoot“. „Trip“ bleibt für die Landscape-Alben (Kacheln, Eintragsseite, Zähler). Der Intro-Zähler der Startseite zählt Trips statt „Einträge“.
- Einträge in Bildwand-Collections bleiben in `albums.json` als Gruppierung (Name, Jahr, Aufnahmedaten, Reihenfolge), haben aber **keine eigene Seite**: `hasOwnPage(entry)` / `hasAlbums(collection)` in `js/data.js`. `entryUrl(entry, image)` führt dann auf `collection.html?id=…&bild=<entry>/<bild>` (Großansicht öffnet sich), `entry.html?id=<shoot>` leitet dorthin weiter (alte Links).
- „Zuletzt“ auf der Startseite zeigt nur Alben – eine Kachel verspricht eine Seite.
- Wildlife: getaggt `iceland-2021/08` (Papageientaucher), `stockholm-2021/05` (Möwe), `scotland-2024/04` (Highland-Rind), dazu der Demo-Bär – 4 Bilder.
- Wildlife-Hero (und damit Titelbild der Collection): Highland-Rind `scotland-2024/04`, Fokus 50/40 – statt des Demo-Bären, der nur noch in der Bildwand steht.
- Hochzeiten nach dem Paar benannt (Nici): `wedding-1-2026` = „Jan & Meike“ (früher im Jahr), `wedding-2-2026` = „Joelle & Luca“. IDs bleiben.

### Struktur nach Schwerpunkten (24.12.2026)
- Nici fotografiert hauptsächlich Landschaft (vom einzelnen Fotospot bis zwei Wochen Reise), dazu viel Motorräder, zuletzt Kreatives bei der Fotoinitiative, Porträts (Hochzeiten, Halloween) und Tiere nebenbei. Die fünf Collections bleiben.
- **Landscape heißt jetzt „Landscape & Travel“** (Städte wie Seoul und Stockholm gehören damit klar dazu). Landschaft steht vorn, weil sie der Schwerpunkt ist. ID `landscape`, Adressen und Tags bleiben. Zwischen „&“ und „Travel“ steht in `albums.json` ein geschütztes Leerzeichen, damit der Name am Handy überall als „Landscape / & Travel“ umbricht.
- Collections-Liste der Startseite: Unter 64rem gilt die Höhenbegrenzung der aktiven Zeile nicht mehr, sie schnitt am Handy das Textende ab.
- **Reihenfolge:** Landscape, Automotive, Creative, People, Wildlife (`order`).
- **Portrait heißt jetzt „People“** (25.12.2026): Nici sieht sich nicht als Porträtfotograf; „Weddings“ wäre bei zwei Hochzeiten zu eng. Hinein kommen die Hochzeiten, Bilder von Nici selbst und alles Weitere mit Menschen. ID `portrait`, Adressen und Tag bleiben.
- **Album oder Einzelbild in Landscape:** Die Zahl der starken Bilder entscheidet, nicht die Dauer. Ab etwa 4 Bildern eigenes Album (`trip`, mit Kartenpunkt), bei 1–3 Bildern ein `frame` ohne `coords`; es erscheint unter den Alben als „Weitere Bilder“. Dort steht nur Titel und Jahr, deshalb gehört der Ort in den Bildtitel.
- **Halloween gehört zu Creative** (Shooting mit Pyro; am 24.12. kurz bei Portrait). Bilder, auf denen vor allem die Person wirkt, können per Tag `portrait` zusätzlich in People erscheinen.
- **Creative ist für Halloween und die Fotoinitiative**, sichtbar seit 25.12.2026 mit 6 Halloween-Bildern (Hero `halloween-2023/01`). Der Text nennt die Fotoinitiative erst wieder, wenn Bilder von dort da sind.
- **Wildlife** bleibt eine kleine Auswahl getaggter Bilder aus den Alben; der Demo-Bär ist gestrichen.
