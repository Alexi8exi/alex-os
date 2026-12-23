# Speicher für Alex OS

Ein Cloudflare Worker mit einer D1-Datenbank. Er gleicht die Geräte ab und holt Kalender, die im Browser nicht direkt lesbar sind.

- **Zugang:** Das erste Gerät, das sich verbindet, richtet den Speicher ein. Danach kommt ein neues Gerät nur mit Passkey, mit einem Code von einem verbundenen Gerät oder mit dem Code für den Notfall hinein.
- **Schlüssel:** Der Server kennt nur Prüfsummen der Geräteschlüssel und Codes, nie die Schlüssel selbst.
- **Tabellen:** Er legt sie beim ersten Aufruf selbst an.
- **`URSPRUNG`:** die Adressen, von denen aus die App ihn ansprechen darf, mit Komma getrennt.

Von Hand hochladen: `npm install`, dann `npx wrangler deploy`.
