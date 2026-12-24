/* Import skoroszytu Zarobki (.xlsm/.xlsx) bezpośrednio w telefonie. Bez bibliotek i bez wysyłania pliku. */
(function (g) {
'use strict';
async function unzip(buf) {
  const v = new DataView(buf), u = new Uint8Array(buf), out = {}; let i = buf.byteLength - 22;
  while (i >= 0 && v.getUint32(i, true) !== 0x06054b50) i--;
  if (i < 0) throw new Error('To nie jest plik Excel (.xlsm lub .xlsx).');
  let o = v.getUint32(i + 16, true); const n = v.getUint16(i + 10, true), td = new TextDecoder();
  for (let k = 0; k < n; k++) {
    const met = v.getUint16(o + 10, true), cs = v.getUint32(o + 20, true), nl = v.getUint16(o + 28, true), el = v.getUint16(o + 30, true), cl = v.getUint16(o + 32, true), lo = v.getUint32(o + 42, true);
    const name = td.decode(u.subarray(o + 46, o + 46 + nl)); o += 46 + nl + el + cl;
    out[name] = async () => {
      const s = lo + 30 + v.getUint16(lo + 26, true) + v.getUint16(lo + 28, true), d = u.slice(s, s + cs);
      if (met === 0) return td.decode(d);
      return new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
    };
  }
  return out;
}
const xml = t => new DOMParser().parseFromString(t, 'application/xml');
const els = (n, t) => [...n.getElementsByTagNameNS('*', t)];
const tekst = n => els(n, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join('');

async function arkusze(buf) {
  const z = await unzip(buf);
  if (!z['xl/workbook.xml']) throw new Error('To nie jest plik Excel (.xlsm lub .xlsx).');
  const wb = xml(await z['xl/workbook.xml']()), rel = {}, out = {};
  if (els(wb, 'workbookPr').some(e => /^(1|true)$/.test(e.getAttribute('date1904')))) throw new Error('Plik używa systemu dat 1904 – nieobsługiwane.');
  els(xml(await z['xl/_rels/workbook.xml.rels']()), 'Relationship').forEach(r => rel[r.getAttribute('Id')] = r.getAttribute('Target'));
  const ss = z['xl/sharedStrings.xml'] ? els(xml(await z['xl/sharedStrings.xml']()), 'si').map(tekst) : [];
  for (const s of els(wb, 'sheet')) {
    const nm = s.getAttribute('name'); if (!['Panel','Zmiany','Wypłaty','Parametry'].includes(nm)) continue;
    const t = rel[s.getAttribute('r:id')], c = {};
    for (const e of els(xml(await z[t[0] === '/' ? t.slice(1) : 'xl/' + t]()), 'c')) {
      const ty = e.getAttribute('t'), w = els(e, 'v')[0]; let x;
      if (ty === 'inlineStr') x = tekst(e); else if (!w) continue;
      else x = ty === 's' ? ss[+w.textContent] : ty === 'str' ? w.textContent : ty === 'e' ? null : +w.textContent;
      if (x !== '' && x != null) c[e.getAttribute('r')] = { x, f: els(e, 'f').length > 0 };
    }
    out[nm] = c;
  }
  return out;
}
const data = n => typeof n === 'number' && n > 1 ? new Date(Math.round((Math.floor(n) - 25569) * 864e5)).toISOString().slice(0, 10) : null;
const czas = n => { if (typeof n !== 'number') return null; const m = Math.round((n % 1) * 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };

async function importuj(buf) {
  const a = await arkusze(buf), Z = a['Zmiany'], W = a['Wypłaty'], P = a['Parametry'];
  if (!Z || !P || !W) throw new Error('Brakuje arkuszy Zmiany, Wypłaty lub Parametry.');
  if (!Z.N6 || !/^Status/.test(Z.N6.x) || !/^Data/.test((Z.B6 || {}).x || '')) throw new Error('Arkusz Zmiany ma inny układ niż oczekiwany.');
  const st = g.Silnik.domyslne(), p = st.p, v = (s, k) => s[k] ? s[k].x : null, num = (k, d) => typeof v(P, k) === 'number' ? v(P, k) : d;
  let pom = 0;
  for (let r = 7; r <= 5000; r++) {
    const d = data(v(Z, 'B' + r)); if (!d) { if (v(Z, 'B' + r) != null) pom++; continue; }
    let s = String(v(Z, 'N' + r) || 'NIE').trim().toUpperCase(); if (!['TAK','NIE','URLOP','URLOP NŻ','L4'].includes(s)) { s = 'NIE'; pom++; }
    st.shifts.push({ id: 'x' + r, date: d, od: czas(v(Z, 'E' + r)), do: czas(v(Z, 'F' + r)), dod: +v(Z, 'K' + r) || 0, status: s, uw: String(v(Z, 'Q' + r) || '').trim(), url: +v(Z, 'T' + r) || 0 });
  }
  for (let r = 7; r <= 1000; r++) {
    const d = data(v(W, 'B' + r)), kw = v(W, 'C' + r); if (!d || !(kw > 0)) continue;
    st.pay.push({ id: 'p' + r, m: d.slice(0, 7), kw, date: data(v(W, 'D' + r)), uw: String(v(W, 'J' + r) || '').trim() });
  }
  p.tryb = v(P, 'C7') || p.tryb; p.wspRecz = num('C8', p.wspRecz); p.etat = num('C16', p.etat); p.progPrzerwy = num('C19', p.progPrzerwy); p.dlPrzerwy = num('C20', p.dlPrzerwy);
  if (P.C21 && !P.C21.f) p.stawkaUrlop = num('C21', null);
  p.granicaRano = czas(v(P, 'C22')) || p.granicaRano; p.dzWyp = num('C23', p.dzWyp); p.tol = num('C24', p.tol); p.wakOd = num('C25', p.wakOd); p.wakDo = num('C26', p.wakDo);
  p.nazwaKal = v(P, 'C27') || p.nazwaKal; p.granicaZamek = czas(v(P, 'C28')) || p.granicaZamek; p.granicaZamekNd = czas(v(P, 'C29')) || p.granicaZamekNd;
  p.procL4 = num('C30', p.procL4); p.wspL4 = num('C31', p.wspL4); p.dzDyspo = num('C88', p.dzDyspo);
  for (let r = 37; r <= 55; r++) { const d = data(v(P, 'B' + r)); if (d && num('C' + r)) p.stawki.push({ od: d, kw: num('C' + r) }); }
  const sk = ['C','D','E','F'].filter(k => data(v(P, k + 59))).map(k => ({ od: data(v(P, k + 59)), zus: num(k + 60, 0), zdrow: num(k + 61, 0), pit: num(k + 62, 0), kup: num(k + 63, 0), ulga: num(k + 64, 0), ekw: num(k + 65, 0) }));
  if (sk.length) p.skl = sk;
  for (let r = 70; r <= 74; r++) if (num('B' + r) && num('C' + r) != null) p.pula[num('B' + r)] = num('C' + r);
  const f = a['Panel'] && v(a['Panel'], 'B3'); if (f) p.firma = String(f).split('·')[0].trim();
  return { st, pom };
}
g.Excel = { importuj };
})(window);
