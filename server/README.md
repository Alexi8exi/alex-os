# Speicher für Alex OS

Ein Cloudflare Worker mit einer D1-Datenbank. Beides läuft im kostenlosen Tarif. Er kann fünf Dinge:

- **Abgleich:** Laptop und Handy haben denselben Stand. Kalender, die der Browser nicht direkt lesen darf, holt er dazu.
- **Erinnerungen:** Er schaut jede Minute nach und klingelt auf den Geräten, die das eingeschaltet haben. Durch den Dienst des Browsers geht dabei kein Text.
- **Kalender fürs Handy:** ein geheimer Abo-Link für die Kalender-App, zum Beispiel für Länder, in denen Erinnerungen aus dem Browser nicht ankommen.
- **Check-in per Sprache:** Er schreibt auf, was du erzählst, und ordnet es in To-dos, Termine und Notizen. Dafür nutzt er freie Sprachmodelle bei Cloudflare (Workers AI). Im kostenlosen Tarif gibt es jeden Tag ein Kontingent. Ist es aufgebraucht, macht er bis zum nächsten Tag Pause, Kosten entstehen nicht. Gespeichert werden Ton und Text dabei nirgends.
- **Claude:** Auf Wunsch liest Claude Seiten, To-dos, Termine, Meeting-Notizen und Whiteboards, legt Neues an und bereitet Entwürfe vor. Claude löscht nichts und verschickt nichts. Interviews und Thesis-Texte bleiben zu, Kontakte auch, solange du sie nicht freigibst.

Eingerichtet wird alles in der App unter „Verbindungen“.

## Wer hineinkommt

Das erste Gerät, das sich verbindet, richtet den Speicher ein. Danach kommt ein neues Gerät nur mit Passkey, mit einem Code von einem verbundenen Gerät oder mit dem Code für den Notfall hinein. Der Server kennt nur Prüfsummen der Schlüssel und Codes, nie die Schlüssel selbst. Seine Tabellen legt er beim ersten Aufruf an.

## Eigene Adresse

Unter einer eigenen Adresse liefert der Speicher auch die App aus. Das hilft dort, wo GitHub nicht immer erreichbar ist. In Cloudflare den Worker öffnen, dann „Settings“, „Domains & Routes“, „Add“, „Custom domain“, und die Adresse eintragen. Danach in der App unter „Verbindungen“, „Eigene Adresse“ eintragen. Dort zieht jedes Gerät mit einem Tipp um.

## Neue Fassung

Die Kopie in deinem GitHub holt sich vor jedem Hochladen den neuesten Code aus dem Projekt (`frisch.mjs`). Für eine neue Fassung genügt es deshalb, in dieser Kopie irgendetwas zu ändern, zum Beispiel bei GitHub ein Leerzeichen in dieser Datei. Cloudflare baut den Speicher dann von selbst neu. „Retry build“ in Cloudflare geht auch, aber nicht beim allerersten Bau und nur 90 Tage lang. Deine Datenbank, ihr Name und deine Werte bleiben dabei, wie sie sind.

## Werte

- `URSPRUNG`: die Adressen, von denen aus die App ihn ansprechen darf, mit Komma getrennt.
- `PFAD`: der Ordner der App unter der ersten dieser Adressen.

Von Hand hochladen: in `wrangler.jsonc` die `database_id` löschen, sie ist nur ein Platzhalter für den Knopf. Dann `npm install` und `npx wrangler deploy`, dabei entsteht die Datenbank von selbst.
