# Alex OS

Ein persönliches Cockpit: To-dos mit Notizen, Tagesplan, Fokus, Gewohnheiten, Projektseiten aus Widgets und ein Whiteboard. Dazu eigene Bereiche für einzelne Projekte: eine Abschlussarbeit schreiben und zitieren, ein Nachschlagewerk, ein Kontaktbuch. Läuft als App auf Laptop und Handy, auch ohne Internet.

**App:** https://alexi8exi.github.io/alex-os

In diesem Ordner liegt nur der Code. Die Daten bleiben auf den eigenen Geräten und, wenn man will, im eigenen Speicher bei Cloudflare.

## Einrichten

1. App öffnen und „Startdatei einspielen“ oder „Leer anfangen“ wählen.
2. In Chrome oder Edge rechts in der Adresszeile auf „Installieren“ klicken, am Handy im Menü auf „Zum Startbildschirm hinzufügen“.
3. Für den Abgleich zwischen den Geräten einen eigenen Speicher anlegen. Das geht im Menü der App unter „Verbindungen“ oder hier:

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/Alexi8exi/alex-os/tree/main/server)

## Was wo liegt

| Ordner | Inhalt |
| --- | --- |
| `js/kern.js`, `js/speicher.js` | Daten, Rückgängig, Datenbank auf dem Gerät (IndexedDB), frühere Fassungen |
| `js/home.js`, `js/plan.js`, `js/handy.js`, `js/fokus.js` | Home, Tagesplan, Handy, Fokus |
| `js/widgets-*.js` | alle Widgets, jedes mit `A.def('name', { … })` |
| `js/notizen.js`, `js/tafel.js`, `js/zeile.js` | Notizen mit Blöcken, Whiteboard, Eingabezeile |
| `js/notiztodo.js`, `js/termin.js` | To-dos direkt aus einer Notiz und der Termin als Seite mit seiner Notiz |
| `js/notizort.js`, `js/suche.js` | der Ort „Notizen“ mit allem Geschriebenen und die Suche, beide bis in die PDFs |
| `js/wohin.js`, `js/nachricht.js`, `js/notizhilfe.js` | Zeilen verschieben, eine Notiz als Mail oder Nachricht, Vorschläge vom eigenen Sprachmodell |
| `js/hand.js`, `js/dateien.js`, `js/teilen.js` | von Hand schreiben, PDFs anhängen und annehmen, was am Handy eine andere App teilt |
| `js/bereiche.js` | eigene Bereiche neben der Übersicht einer Seite, jeder mit `A.bereich('name', { … })` |
| `js/ansprache.js`, `js/leuteliste.js`, `js/listeholen.js`, `js/gespraech.js` | Ansprache: Listen aus Text und Artikeln lesen, der Reihe nach anschreiben, nachfassen, ein Gespräch festhalten |
| `js/vertretung.js` | was in die Zeit unterwegs fällt, wer es übernimmt, und eine Nachricht je Person |
| `js/mappe.js` | die Dokumentenmappe: Pass, Visum und Verträge als PDF, auch aus Fotos, offen mit einem Tipp und ohne Netz |
| `js/wiki.js`, `js/kurse.js`, `js/kontaktbuch.js` | Nachschlagewerk mit Unterartikeln, Kurse, Projekte und Kontaktbuch |
| `js/thesis.js`, `js/schreiben.js`, `js/literatur.js`, `js/quellenpdf.js`, `js/vergleich.js` | die Abschlussarbeit: Kapitel, Papier nach Richtlinie, Quellen mit PDF und Zitaten samt Seitenzahl, Fälle im Vergleich |
| `thesis/` | Editor, Zitierstile, Word-Datei und Druck. Lädt erst, wenn jemand schreibt |
| `js/abgleich.js`, `js/geraete.js`, `js/kalender.js` | Abgleich, Geräte und Passkeys, Kalender im Abo |
| `js/erinnern.js`, `js/verbinden.js` | Erinnerungen, Kalender fürs Handy, das Fenster „Verbindungen“ und die Anbindung an Claude |
| `js/neu.js`, `js/gedanken.js`, `js/lesen.js` | Neues erfassen: To-dos und Gedanken, Datum und Projekt aus dem Text lesen |
| `js/meeting.js`, `js/mitschrift.js` | Meeting-Notizen einfügen: die eigenen Aufgaben herauslesen, die Notiz am Termin ablegen |
| `js/entwuerfe.js` | was Claude zu einem To-do vorbereitet hat, zum Öffnen in der eigenen Mail-App |
| `js/checkin.js`, `js/sprache.js` | Check-in am Morgen (Fokus und Tagesplan) und am Abend (Offenes verteilen): zuhören, aufschreiben, einordnen, bestätigen |
| `js/stile.js`, `js/stilheim.js`, `js/kleid.js` | Stile und ihre Farben: die Auswahl, die Bauteile, die nur ein Stil hat, und das Anhängen beim Start |
| `stile/` | je Stil eine Datei für das Aussehen mit allen Farben, dazu `alle.css` für das Gemeinsame, die Schriften und die Landschaften von Raumglas |
| `pdf/` | liest PDFs (PDF.js von Mozilla), lädt erst mit dem ersten PDF. Die Lizenzen stehen in `pdf/LIZENZEN.txt` |
| `teile/` | was erst lädt, wenn es gebraucht wird: PDF, QR-Codes lesen und die Extras, die zunächst aus sind |
| `server/` | der kleine Speicher bei Cloudflare (ein Worker mit D1) |
| `sw.js`, `js/notfall.js` | macht die App ohne Internet nutzbar, zeigt Erinnerungen und hebt die vorige Fassung als Rückweg auf |
| `werkzeug/fassung.mjs`, `werkzeug/probe.mjs` | gibt vor dem Hochladen eine neue Fassung aus, aber nur, wenn die acht Abläufe in `werkzeug/probe/` grün sind |

Es gibt keinen Bauschritt. Was hier liegt, ist die Website. Nur die fremden Bausteine in `thesis/` (`vendor.js`, `paged.js`, `csl.js` und die Schrift) sind vorab gebündelt, das macht `werkzeug/thesis/bauen.mjs`. Ihre Lizenzen stehen in `thesis/LIZENZEN.txt`. Die der Schriften für die Stile stehen in `stile/LIZENZ.txt`. Zitate setzt [citeproc-js](https://github.com/Juris-M/citeproc-js) mit Stilen der [Citation Style Language](https://citationstyles.org/).

## Etwas ändern

Vor jedem Hochladen `node werkzeug/fassung.mjs` ausführen. Das trägt neue Dateien ein, gibt der App eine neue Fassung und spielt damit acht Abläufe durch, je einmal am Laptop und am Android-Handy, Buchstabe für Buchstabe getippt:

1. Check-in morgens und abends
2. unterwegs ein To-do erfassen
3. zwölf Punkte aus einem Meeting einfügen
4. Person, Link oder Notiz wiederfinden
5. Fristen rechtzeitig sehen
6. nach einer Pause in ein Projekt zurückfinden
7. offline arbeiten, dann abgleichen
8. Berliner Termine in Shanghai-Zeit

Ist alles grün, zeigen offene Geräte nach dem Hochladen den Hinweis, dass es etwas Neues gibt. Ist etwas rot, bleibt `sw.js` wie vorher, und kein Gerät holt sich die Änderung. Dabei steht, wo es hakt, und ein Bild davon liegt im Ordner für Zwischendateien. Das dauert etwa eine halbe Minute und braucht nur Node ab 22.13 und Chrome. Einzelne Abläufe spielt `node werkzeug/probe.mjs 2 7`, einen anderen Stil `STIL=bento node werkzeug/probe.mjs`. Alle Daten darin sind erfunden (`werkzeug/probe/welt.mjs`), der Speicher läuft mit dem echten Code aus `server/`.

Dasselbe prüft GitHub nach jedem Hochladen noch einmal (`.github/workflows/probe.yml`). Deshalb geht eine Änderung zuerst auf einen eigenen Zweig und erst nach `main`, wenn sie dort grün ist:

```
git push origin HEAD:refs/heads/neu
git push origin HEAD:main
```

Ein neuer Stil braucht eine Zeile in `A.STILE` (`js/stile.js`) und eine Datei `stile/<name>.css`. Einen eigenen Aufbau von Home bekommt er in `js/stilheim.js`, ein Vorschaubild für die Auswahl in `js/stile.js`. Seiten, Widgets und Daten bleiben in jedem Stil dieselben.

Jeder Stil hat mehrere Farben, jede hell und dunkel. Eine neue Farbe braucht einen Eintrag unter `farben` beim Stil in `js/stile.js` und eine Zeile `.w-<name> { … }` in seiner Datei. Dort stehen nur wenige Werte, meist Farbton, Sättigung und Helligkeit des Akzents, alle übrigen Farben rechnet die Datei mit `oklch()` daraus aus. `clamp(0, r, 1)` und die beiden daneben halten eine Farbe in dem Bereich, den jeder Bildschirm zeigen kann.

Keine echten Daten in diesen Ordner legen, er ist öffentlich.
