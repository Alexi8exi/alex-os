// Ein Laptop und ein Android-Handy zum Fernsteuern, im echten Chrome und ohne fremde Pakete.
// Sie tippen auf das, was zu sehen ist, und schreiben Buchstabe für Buchstabe. Am Handy entsteht jedes Wort wie unter der Android-Tastatur.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const ORTE = [process.env.CHROME, '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/opt/pw-browsers/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'];
const SCHALTER = ['--headless=new', '--no-sandbox', '--disable-dev-shm-usage', '--no-first-run', '--no-default-browser-check', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--force-color-profile=srgb', '--lang=de-DE',
  '--blink-settings=primaryPointerType=4,availablePointerTypes=4,primaryHoverType=2,availableHoverTypes=2', '--remote-debugging-pipe']; // die Maus: ohne sie hält sich Chrome hier für ein Gerät ohne Zeiger
const GEDULD = +(process.env.GEDULD || 8000), BILDER = path.join(tmpdir(), 'alex-os-probe');
export const warte = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- Chrome ---------- */

export const starteChrome = async () => {
  const wo = ORTE.find((d) => d && existsSync(d)); if (!wo) throw new Error('Kein Chrome gefunden. CHROME=/pfad/zu/chrome sagt, wo es liegt.');
  const profil = mkdtempSync(path.join(tmpdir(), 'alex-os-chrome-')), k = spawn(wo, [...SCHALTER, '--user-data-dir=' + profil, 'about:blank'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] }), offen = new Map(), ohren = new Map(); let nr = 0, rest = '';
  k.stdio[3].on('error', () => 0); k.stdio[4].setEncoding('utf8'); k.stdio[4].on('data', (t) => {
    const l = (rest + t).split('\0'); rest = l.pop();
    for (const x of l) { const m = JSON.parse(x), o = m.id && offen.get(m.id); if (o) { offen.delete(m.id); if (m.error) o.nein(new Error(o.art + ': ' + m.error.message)); else o.ja(m.result); } else if (m.method && ohren.has(m.sessionId)) ohren.get(m.sessionId)(m.method, m.params); }
  });
  k.on('exit', () => { for (const o of offen.values()) o.nein(new Error('Chrome ist zu')); offen.clear(); });
  const ruf = (art, was, sitzung) => new Promise((ja, nein) => { nr += 1; offen.set(nr, { ja, nein, art }); k.stdio[3].write(JSON.stringify({ id: nr, method: art, params: was || {}, sessionId: sitzung }) + '\0'); });
  await ruf('Browser.getVersion');
  return { ruf, ohren, ende: async () => { await Promise.race([ruf('Browser.close').catch(() => 0), warte(2000)]); await Promise.race([new Promise((r) => (k.exitCode === null ? k.on('exit', r) : r())), warte(2000)]); k.kill('SIGKILL'); rmSync(profil, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } };
};

/* ---------- Was in der Seite hilft: finden, was ein Mensch sieht ---------- */

const AUGEN = () => {
  const glatt = (t) => String(t || '').replace(/[\u00ad\u200b-\u200d\u2060]/g, '').replace(/[\s\u00a0\u202f\u2009]+/g, ' ').trim();
  const TIPPBAR = 'button, a[href], input, textarea, select, summary, label, [role=button], [role=menuitem], [role=option], [role=tab], [contenteditable=true], [tabindex="0"]';
  const da = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && e.checkVisibility({ visibilityProperty: true }); }, blass = (e) => !e.checkVisibility({ opacityProperty: true });
  // Oben liegt das letzte offene Fenster oder Menü. Was darunter liegt, ist nicht dran. Die Meldung am Rand geht immer.
  const ebene = () => { const menue = [...document.querySelectorAll('.menue')].filter(da).pop(), fenster = [...document.querySelectorAll('dialog[open]')].filter(da).pop(); return menue || fenster || document.body; };
  const orte = () => [ebene(), document.getElementById('meldung')].filter(Boolean);
  // Was dasteht, zählt mehr als der Name für Vorleser: „Raum anfragen“ meint die Zeile, nicht ihr Kästchen „Raum anfragen erledigt“
  const RANG = [(t, a, b) => t === b, (t, a, b) => t.startsWith(b), (t, a, b) => t.includes(b), (t, a, b) => a.includes(b), (t, a, b) => a.some((x) => x.includes(b))], namen = (e) => [e.getAttribute('aria-label'), e.placeholder, e.title].map(glatt).filter(Boolean);
  // Das kleinste Element, das den ganzen Text enthält
  const mitText = (t) => orte().flatMap((o) => { const l = []; const geh = (e) => { if (!glatt(e.textContent).includes(t)) return; const k = [...e.children].filter((x) => glatt(x.textContent).includes(t)); if (k.length) k.forEach(geh); else l.push(e); }; geh(o); return l; }).filter((e) => !/^(STYLE|SCRIPT|TITLE)$/.test(e.tagName) && da(e));
  // Getippt wird auf die Schrift. Wo keine zu sehen ist, etwa bei einem Knopf nur mit Bild, auf die Mitte
  const schrift = (e) => { const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), g = document.createRange(), b = e.getBoundingClientRect(), l = []; while (w.nextNode()) if (glatt(w.currentNode.data)) { g.selectNodeContents(w.currentNode); l.push(...[...g.getClientRects()].filter((r) => r.width > 1 && r.height > 1 && r.left < b.right - 2)); } return l; };
  const punkt = (e, ende) => { const l = schrift(e), feld = e.matches('textarea, [contenteditable=true]'), r = l.length && !feld ? l[0] : e.getBoundingClientRect(); if (ende && l.length) { const z = l[l.length - 1]; return { x: z.right - 1, y: z.top + z.height / 2 }; } return { x: r.left + Math.min(r.width / 2, 140), y: feld ? r.top + Math.min(r.height / 2, 16) : r.top + r.height / 2 }; };
  const weggerollt = (e, p) => { for (let x = e.parentElement; x && x !== document.body; x = x.parentElement) { if (getComputedStyle(x).overflow === 'visible') continue; const r = x.getBoundingClientRect(); if (p.x < r.left || p.x > r.right || p.y < r.top || p.y > r.bottom) return true; } return false; };
  const frei = (e, p) => { if (p.x < 0 || p.y < 0 || p.x > innerWidth || p.y > innerHeight || weggerollt(e, p)) return 'außerhalb'; const o = document.elementFromPoint(p.x, p.y); return !o ? 'außerhalb' : o === e || e.contains(o) || (o.contains(e) && !o.matches('dialog, body, html')) || (o.closest('label') && o.closest('label').contains(e)) ? '' : 'verdeckt von ' + (o.getAttribute('aria-label') || glatt(o.textContent).slice(0, 40) || o.tagName + '.' + o.className); };
  const suche = (was) => {
    if (was.ende) return mitText(glatt(was.t));
    if (was.css) return orte().flatMap((o) => [...o.querySelectorAll(was.css)]).filter(da);
    const t = glatt(was.t), l = orte().flatMap((o) => [...o.querySelectorAll(TIPPBAR)]).filter((e) => da(e) && !e.disabled);
    for (const passt of was.genau ? [RANG[0], RANG[3]] : RANG) { const x = l.filter((e) => passt(glatt(e.textContent), namen(e), t)); if (x.length) return x; }
    return was.genau ? [] : mitText(t);
  };
  // Ist der Text im Bild, ohne zu rollen? Leer heißt ja, sonst steht da der Grund
  const sieht = (t) => { const l = mitText(glatt(t)).concat(orte().flatMap((o) => [...o.querySelectorAll('input, textarea')]).filter((e) => da(e) && glatt(e.value).includes(glatt(t)))); if (!l.length) return 'ist nicht da'; const g = l.map((e) => (blass(e) ? 'durchsichtig' : frei(e, punkt(e)))); return g.includes('') ? '' : 'ist ' + g[0]; };
  window.__augen = {
    sieht, roll: (t) => { const e = sieht(t) && mitText(glatt(t))[0]; if (e) e.scrollIntoView({ block: 'center' }); return sieht(t); },
    // Wohin tippen? Rollt hin, wenn es nicht im Bild ist
    ziel: (was) => { const e = suche(was)[0]; if (!e) return { grund: 'ist nicht da' }; let p = punkt(e, was.ende), g = frei(e, p); if (g) { e.scrollIntoView({ block: 'center' }); p = punkt(e, was.ende); g = frei(e, p); } return g ? { grund: 'ist ' + g } : p; },
    feld: () => { const e = document.activeElement; return !!e && (e.matches('input, textarea') || e.isContentEditable); },
    // Steht im Feld, was geschrieben wurde? Springt der Cursor nach einem Buchstaben weg, fehlt hier der Rest
    steht: (t) => { const e = document.activeElement, w = glatt(e.value === undefined ? e.innerText : e.value); return w.includes(glatt(t)) || 'Da steht nur: „' + (e === document.body ? '' : w.slice(-80)) + '“'; }
  };
};

/* ---------- Ein Gerät ---------- */

const TASTEN = { Enter: [13, '\r'], Escape: [27], Tab: [9], End: [35], Home: [36], Backspace: [8], ArrowUp: [38], ArrowDown: [40], ArrowLeft: [37], ArrowRight: [39] }, ZUSATZ = { Alt: [1, 18], Control: [2, 17], Meta: [4, 91], Shift: [8, 16] };
const ANDROID = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36', LAPTOP = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';

export const geraet = async (chrome, handy, name) => {
  const { browserContextId } = await chrome.ruf('Target.createBrowserContext'), breite = handy ? 412 : 1280, hoehe = handy ? 915 : 720;
  const { targetId } = await chrome.ruf('Target.createTarget', { url: 'about:blank', browserContextId, width: breite, height: hoehe }), { sessionId } = await chrome.ruf('Target.attachToTarget', { targetId, flatten: true });
  const ruf = (art, was) => chrome.ruf(art, was, sessionId), fehler = [], g = { handy, name, fehler, wo: '' }, wege = new Map(), TEILE = new Set(['Document', 'Script', 'Stylesheet', 'Font', 'Image']);
  chrome.ohren.set(sessionId, (art, was) => {
    if (art === 'Runtime.exceptionThrown') fehler.push(String((was.exceptionDetails.exception || {}).description || was.exceptionDetails.text).split('\n').slice(0, 3).join(' '));
    if (art === 'Runtime.consoleAPICalled' && was.type === 'error') fehler.push(was.args.map((x) => x.value || x.description || '').join(' ').slice(0, 300));
    if (art === 'Page.javascriptDialogOpening') ruf('Page.handleJavaScriptDialog', { accept: true });
    // Fehlt eine Datei der App, startet sie manchmal trotzdem, nur mit einem Loch. Das fällt erst später auf, deshalb zählt es hier gleich.
    if (art === 'Network.requestWillBeSent') wege.set(was.requestId, was.request.url); if (!TEILE.has(was && was.type)) return;
    if ((art === 'Network.loadingFailed' && !was.canceled && was.errorText !== 'net::ERR_ABORTED') || (art === 'Network.responseReceived' && was.response.status >= 400)) fehler.push('Lädt nicht: ' + ((wege.get(was.requestId) || '').replace(/^https?:\/\/[^/]*\//, '') || 'index.html'));
  });
  await Promise.all([ruf('Page.enable'), ruf('Runtime.enable'), ruf('Network.enable'), ruf('Emulation.setDeviceMetricsOverride', { width: breite, height: hoehe, deviceScaleFactor: 1, mobile: handy }), ruf('Emulation.setTouchEmulationEnabled', { enabled: handy, maxTouchPoints: 5 }), ruf('Emulation.setFocusEmulationEnabled', { enabled: true }), ruf('Emulation.setLocaleOverride', { locale: 'de-DE' }),
    ruf('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }, { name: 'prefers-reduced-motion', value: 'reduce' }] }), ruf('Emulation.setUserAgentOverride', { userAgent: handy ? ANDROID : LAPTOP, acceptLanguage: 'de-DE,de', platform: handy ? 'Linux armv81' : 'Win32' }), ruf('Page.addScriptToEvaluateOnNewDocument', { source: '(' + AUGEN + ')()' })]);

  const ev = async (f, ...x) => { const r = await ruf('Runtime.evaluate', { expression: '(' + f + ')(' + x.map((y) => JSON.stringify(y === undefined ? null : y)).join(', ') + ')', awaitPromise: true, returnByValue: true, userGesture: true }); if (r.exceptionDetails) throw new Error(String((r.exceptionDetails.exception || {}).description || r.exceptionDetails.text).split('\n')[0]); return r.result.value; };
  // Fragt immer wieder, bis es stimmt. Nach acht Sekunden ist Schluss, dann steht der Grund in der Meldung.
  const bis = async (satz, f, ...x) => { const ende = Date.now() + GEDULD; let r; for (;;) { try { r = await ev(f, ...x); if (r === true || (r && r.gut)) return r; } catch (e) { r = e.message; } if (Date.now() > ende) throw new Error(satz + (typeof r === 'string' ? ' ' + r : r && r.grund ? ' ' + r.grund : '')); await warte(40); } };
  const absatz = () => ev(() => new Promise((r) => { requestAnimationFrame(() => setTimeout(r, 30)); setTimeout(r, 300); })).catch(() => 0);
  const alsWas = (was) => (typeof was === 'string' ? { t: was } : was), heisst = (was) => '„' + (was.name || was.t || was.css) + '“';
  const taste = async (t) => { // 'Enter' oder 'Control+k'
    const l = t.split('+'), k = l.pop(), zu = l.reduce((a, x) => a | ZUSATZ[x][0], 0), [nr, text] = TASTEN[k] || [k.toUpperCase().charCodeAt(0), zu ? undefined : k], o = { key: k, code: TASTEN[k] ? k : /[a-z]/i.test(k) ? 'Key' + k.toUpperCase() : '', windowsVirtualKeyCode: nr, modifiers: zu };
    for (const x of l) await ruf('Input.dispatchKeyEvent', { type: 'keyDown', key: x, windowsVirtualKeyCode: ZUSATZ[x][1], modifiers: zu });
    await ruf('Input.dispatchKeyEvent', Object.assign({ type: text ? 'keyDown' : 'rawKeyDown', text }, o)); await ruf('Input.dispatchKeyEvent', Object.assign({ type: 'keyUp' }, o));
    for (const x of l) await ruf('Input.dispatchKeyEvent', { type: 'keyUp', key: x, windowsVirtualKeyCode: ZUSATZ[x][1] });
  };
  // Ein Mensch schreibt nicht am Stück. Mitten im Text kommt eine Pause, in der die App alles nachholt, was sie aufgeschoben hat. Springt dabei der Cursor weg, fehlt der Rest.
  const tippe = async (t, je) => { for (let i = 0; i < t.length; i += 1) { await je(t[i], i); await warte(i === t.length >> 1 ? 350 : 12); } };
  const buchstabe = async (z) => { if (z === '\n') { await taste('Enter'); return; } const o = { key: z, code: /[a-z]/i.test(z) ? 'Key' + z.toUpperCase() : '', windowsVirtualKeyCode: /[a-z0-9]/i.test(z) ? z.toUpperCase().charCodeAt(0) : 0 }; await ruf('Input.dispatchKeyEvent', Object.assign({ type: 'keyDown', text: z, unmodifiedText: z }, o)); await ruf('Input.dispatchKeyEvent', Object.assign({ type: 'keyUp' }, o)); };
  // Unter der Tastatur von Android entsteht ein Wort erst als Vorschlag und steht nach dem Leerzeichen fest
  const amHandy = (t) => { let wort = ''; const fest = async () => { if (wort) await ruf('Input.insertText', { text: wort }); wort = ''; }; return tippe(t, async (z, i) => { if (/\s/.test(z)) { await fest(); if (z === '\n') await taste('Enter'); else await ruf('Input.insertText', { text: z }); return; } wort += z; for (const type of ['rawKeyDown', 'keyUp']) { await ruf('Input.dispatchKeyEvent', { type, key: 'Unidentified', windowsVirtualKeyCode: 229 }); if (type === 'rawKeyDown') await ruf('Input.imeSetComposition', { text: wort, selectionStart: wort.length, selectionEnd: wort.length }); } if (i === t.length - 1) await fest(); }); };
  let uhrSkript = '', uhrWar = '';
  return Object.assign(g, {
    ev, bis,
    async tipp(was) { // ein Tipp oder Klick auf das, was so heißt: 'Text' oder { t: Text, genau, ende } oder { css, name }
      was = alsWas(was); g.wo = 'Tipp auf ' + heisst(was); let alt = null, z;
      await bis(heisst(was), (w) => { const z = window.__augen.ziel(w); return z.grund ? z : { gut: true }; }, was);
      for (let i = 0; i < 20; i += 1) { z = await ev((w) => window.__augen.ziel(w), was); if (!z.grund && alt && Math.abs(alt.x - z.x) < 1 && Math.abs(alt.y - z.y) < 1) break; alt = z.grund ? null : z; await warte(30); } // erst tippen, wenn nichts mehr rutscht
      if (z.grund) throw new Error(heisst(was) + ' ' + z.grund);
      if (handy) { await ruf('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: z.x, y: z.y }] }); await ruf('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); } else for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await ruf('Input.dispatchMouseEvent', { type, x: z.x, y: z.y, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: type === 'mouseMoved' ? 0 : 1 });
      await absatz();
    },
    async schreib(t) { // Buchstabe für Buchstabe in das Feld, in dem der Cursor steht
      g.wo = 'Schreiben von „' + t.slice(0, 30) + '“'; await bis('Der Cursor steht in keinem Feld, um „' + t.slice(0, 30) + '“ zu schreiben.', () => window.__augen.feld());
      await (handy ? amHandy(t) : tippe(t, buchstabe));
      await bis('Beim Schreiben geht etwas verloren.', (t) => window.__augen.steht(t), t); await absatz();
    },
    async taste(t) { g.wo = 'Taste ' + t; await taste(t); await absatz(); },
    async fuegEin(t) { // wie aus der Zwischenablage
      g.wo = 'Einfügen'; await bis('Der Cursor steht in keinem Feld, um etwas einzufügen.', () => window.__augen.feld());
      if (await ev((t) => { const d = new DataTransfer(); d.setData('text/plain', t); return document.activeElement.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); }, t)) await ruf('Input.insertText', { text: t });
      await absatz();
    },
    sieht: (...l) => l.reduce((v, t) => v.then(() => { g.wo = 'Blick auf „' + t + '“'; return bis('„' + t + '“', (t) => window.__augen.sieht(t) || true, t); }), Promise.resolve()), // im Bild, ohne zu rollen
    rolltZu: (t) => { g.wo = 'Rollen zu „' + t + '“'; return bis('„' + t + '“', (t) => window.__augen.roll(t) || true, t); },
    zuIst: () => { g.wo = 'Blick, ob das Fenster zu ist'; return bis('Das Fenster geht nicht zu.', () => !document.querySelector('dialog[open], .menue')); },
    siehtNicht: (t) => { g.wo = 'Blick, ob „' + t + '“ weg ist'; return bis('„' + t + '“ ist noch zu sehen.', (t) => !!window.__augen.sieht(t), t); },
    async oeffne(o) { // die App öffnen, zu einer festen Uhrzeit. daten spielt eine Startdatei ein
      g.wo = 'Öffnen der App'; if (o.zone) await ruf('Emulation.setTimezoneOverride', { timezoneId: o.zone });
      if (o.uhr && o.uhr !== uhrWar) { if (uhrSkript) await ruf('Page.removeScriptToEvaluateOnNewDocument', { identifier: uhrSkript }); uhrWar = o.uhr; uhrSkript = (await ruf('Page.addScriptToEvaluateOnNewDocument', { source: '(' + ((t) => { const D = Date, v = t - D.now(); window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + v); } static now() { return D.now() + v; } }; }) + ')(' + new Date(o.uhr).getTime() + ')' })).identifier; }
      if (o.url) g.url = o.url; await warte(o.daten ? 0 : 400); // die App sichert eine Viertelsekunde nach der letzten Änderung
      await ruf('Page.navigate', { url: 'about:blank' }); const r = await ruf('Page.navigate', { url: g.url + (o.dazu || '') }); if (r.errorText) throw new Error('Die App öffnet nicht: ' + r.errorText);
      await bis('Die App startet nicht.', () => document.documentElement.dataset.da === '1'); if (o.daten) await ev((d) => { A.spieleEin({ art: 'alexos', am: '2026-12-22', daten: d }); A.rueck.length = 0; A.bereit = true; A.geh('home'); document.getElementById('meldung').hidePopover(); }, o.daten); await absatz();
    },
    async netz(an) { g.wo = an ? 'Netz an' : 'Netz aus'; if (g.server) g.server.an = an; await ruf('Network.emulateNetworkConditions', { offline: !an, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }); await absatz(); },
    async bild(d) { mkdirSync(BILDER, { recursive: true }); const f = path.join(BILDER, d + '.png'); writeFileSync(f, Buffer.from((await ruf('Page.captureScreenshot', { format: 'png' })).data, 'base64')); return f; },
    zu: () => chrome.ruf('Target.disposeBrowserContext', { browserContextId }).catch(() => 0)
  });
};
