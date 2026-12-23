/* Alex OS: der erste Start auf einem Gerät. Drei Wege, mehr nicht. */
'use strict';

A.anfang = () => {
  const weg = (icon, t, i, tu) => h('button.zl', { type: 'button', onclick: tu }, ic(icon), h('span', h('b', t), h('small', i)));
  const wege = [weg('upload', 'Startdatei einspielen', 'Eine Datei mit deinen Daten, auch eine Sicherung', () => A.dateiEin()), weg('monitor-smartphone', 'Mit einem anderen Gerät verbinden', 'Holt alles von dort', () => A.geraete())];
  let satz = 'Auf diesem Gerät ist noch nichts.'; try { satz = sessionStorage.getItem('alex-os-satz') || satz; sessionStorage.removeItem('alex-os-satz'); } catch (e) { /* dann der normale Satz */ }
  id$('side').replaceChildren(); id$('dock').replaceChildren();
  id$('flaeche').replaceChildren(h('main.anfang', A.perle('home'), h('h1', 'Alex OS'), h('p.s', satz), h('div.held',
    ...(A.breit() ? wege : wege.reverse()),
    weg('plus', 'Leer anfangen', 'Und später alles selbst anlegen', async () => { await A.db.merk('begonnen', Date.now()); A.speicher.leer = false; A.bereit = true; A.male(); }))));
};
