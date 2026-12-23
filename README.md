# Alex OS

Ein persönliches Cockpit: To-dos mit Notizen, Tagesplan, Fokus, Gewohnheiten, Projektseiten aus Widgets und ein Whiteboard. Läuft als App auf Laptop und Handy, auch ohne Internet.

**App:** https://alexi8exi.github.io/alex-os

In diesem Ordner liegt nur der Code. Die Daten bleiben auf den eigenen Geräten und, wenn man will, im eigenen Speicher bei Cloudflare.

## Einrichten

1. App öffnen und „Startdatei einspielen“ oder „Leer anfangen“ wählen.
2. In Chrome oder Edge rechts in der Adresszeile auf „Installieren“ klicken, am Handy im Menü auf „Zum Startbildschirm hinzufügen“.
3. Für den Abgleich zwischen den Geräten einen eigenen Speicher anlegen. Das geht im Menü der App unter „Geräte“ oder hier:

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/Alexi8exi/alex-os/tree/main/server)

## Was wo liegt

| Ordner | Inhalt |
| --- | --- |
| `js/kern.js`, `js/speicher.js` | Daten, Rückgängig, Datenbank auf dem Gerät (IndexedDB), frühere Fassungen |
| `js/home.js`, `js/plan.js`, `js/handy.js`, `js/fokus.js` | Home, Tagesplan, Handy, Fokus |
| `js/widgets-*.js` | alle Widgets, jedes mit `A.def('name', { … })` |
| `js/notizen.js`, `js/tafel.js`, `js/zeile.js` | Notizen mit Blöcken, Whiteboard, Eingabezeile |
| `js/abgleich.js`, `js/geraete.js`, `js/kalender.js` | Abgleich, Geräte und Passkeys, Kalender im Abo |
| `server/` | der kleine Speicher bei Cloudflare (ein Worker mit D1) |
| `sw.js` | macht die App ohne Internet nutzbar |

Es gibt keinen Bauschritt. Was hier liegt, ist die Website.

## Etwas ändern

Vor jedem Hochladen `node werkzeug/fassung.mjs` ausführen. Das trägt neue Dateien ein und gibt der App eine neue Fassung. Offene Geräte zeigen dann den Hinweis, dass es etwas Neues gibt.

Keine echten Daten in diesen Ordner legen, er ist öffentlich.
