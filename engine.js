/* Silnik obliczeń – odpowiednik formuł z arkuszy Zmiany, Pomoc, Panel, Statystyki i Narzędzia.
   Bez dostępu do ekranu i pamięci: dostaje dane, zwraca wyniki. Działa też w Node (test.js). */
(function (g) {
'use strict';
const DNI = ['Poniedziałek','Wtorek','Środa','Czwartek','Piątek','Sobota','Niedziela'];
const MC = ['Styczeń','Luty','Marzec','Kwiecień','Maj','Czerwiec','Lipiec','Sierpień','Wrzesień','Październik','Listopad','Grudzień'];
const MCD = ['stycznia','lutego','marca','kwietnia','maja','czerwca','lipca','sierpnia','września','października','listopada','grudnia'];

// zaokrąglanie jak ZAOKR w Excelu (połówki od zera, bez błędów binarnych)
const rnd = (x, d = 2) => { const k = 10 ** d; return Math.sign(x) * Math.round(+(Math.abs(x) * k).toFixed(6)) / k; };
const sum = (a, f = x => x) => a.reduce((s, x) => s + (f(x) || 0), 0);

// daty jako 'RRRR-MM-DD'; arytmetyka w UTC, więc zmiana czasu nic nie psuje
const T = d => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10));
const iso = t => new Date(t).toISOString().slice(0, 10);
const addD = (d, n) => iso(T(d) + n * 864e5);
const diffD = (a, b) => Math.round((T(a) - T(b)) / 864e5);
const wd = d => (new Date(T(d)).getUTCDay() + 6) % 7;            // 0 = poniedziałek
const mon = d => addD(d, -wd(d));
const ym = d => d.slice(0, 7);
const addM = (m, n) => { const x = +m.slice(0, 4) * 12 + +m.slice(5, 7) - 1 + n; return String(Math.floor(x / 12)).padStart(4, '0') + '-' + String(x % 12 + 1).padStart(2, '0'); };
const dim = m => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7), 0)).getUTCDate();
const eom = m => m + '-' + dim(m);
const min = t => t ? +t.slice(0, 2) * 60 + +t.slice(3, 5) : null;

function wielkanoc(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = b >> 2, e = b % 4, f = Math.floor((b + 8) / 25),
    h = (19 * a + b - d - Math.floor((b - f + 1) / 3) + 15) % 30, i = c >> 2, k = c % 4,
    l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
  return iso(Date.UTC(y, Math.floor(n / 31) - 1, n % 31 + 1));
}
const _sw = {}, _nh = {};
function swieta(y) {
  if (_sw[y]) return _sw[y];
  const w = wielkanoc(y);
  return _sw[y] = ['01-01','01-06','05-01','05-03','08-15','11-01','11-11','12-24','12-25','12-26'].map(x => y + '-' + x)
    .concat([w, addD(w, 1), addD(w, 49), addD(w, 60)]).sort();
}
const swieto = d => swieta(+d.slice(0, 4)).includes(d);
function niedzieleHandlowe(y) {
  if (_nh[y]) return _nh[y];
  const last = m => { const e = eom(y + '-' + m); return addD(e, -((wd(e) + 1) % 7)); };
  const w = addD(y + '-12-24', -(wd(y + '-12-24') + 1));
  return _nh[y] = [last('01'), addD(wielkanoc(y), -7), last('04'), last('06'), last('08'), addD(w, -14), addD(w, -7), w];
}
function dniRobocze(a, b) { let n = 0; for (let d = a; d <= b; d = addD(d, 1)) if (wd(d) < 5 && !swieto(d)) n++; return n; }

function domyslne() {
  return { v: 1, shifts: [], pay: [], draft: {}, p: {
    firma: '', tryb: 'Wzór', wspRecz: 0.79, etat: 1, progPrzerwy: 6, dlPrzerwy: 0, stawkaUrlop: null,
    granicaRano: '10:00', granicaZamek: '21:00', granicaZamekNd: '20:00', dzWyp: 10, tol: 0.02,
    wakOd: 7, wakDo: 9, nazwaKal: 'Praca', procL4: 0.8, wspL4: 0.91, dzDyspo: 10, pitZero: false,
    stawki: [], skl: [{ od: '2026-01-01', zus: .1371, zdrow: .09, pit: .12, kup: 250, ulga: 300, ekw: 0 }], pula: {} } };
}
// ostatni wpis obowiązujący w danym dniu (jak PODAJ.POZYCJĘ z typem 1)
const wgDaty = (l, d) => { let r = null; for (const x of l) if (x.od <= d) r = x; return r; };

const jestUrlop = s => s.startsWith('URLOP');
function miesNetto(b, s, p, wsp) {
  if (!b) return 0;
  if (p.tryb !== 'Wzór') return rnd(b * wsp);
  const zus = rnd(b * s.zus), pod = b - zus;
  const pit = p.pitZero ? 0 : Math.max(0, rnd(rnd(pod - s.kup, 0) * s.pit, 0) - s.ulga);
  return b - zus - rnd(pod * s.zdrow) - pit + s.ekw;
}

function licz(st, dzis) {
  const p = st.p, stawki = [...p.stawki].sort((a, b) => a.od < b.od ? -1 : 1), skl = [...p.skl].sort((a, b) => a.od < b.od ? -1 : 1);
  const stawka = d => (wgDaty(stawki, d) || { kw: 0 }).kw;
  const sk = d => wgDaty(skl, d) || skl[0];
  const wspWz = d => { const s = sk(d); return (1 - s.zus) * (1 - s.zdrow); };
  const src = [...st.shifts].sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
  const mies = ym(dzis);

  // wiersze: godziny i brutto (bez L4 – to zależy od średniej z miesięcy)
  const rows = src.map(s => {
    const r = { ...s, m: ym(s.date), wd: wd(s.date) }, url = jestUrlop(s.status), a = min(s.od), b = min(s.do);
    r.godz = a == null || b == null ? null : rnd(((b - a + 1440) % 1440) / 60);
    r.przerwa = r.godz == null ? 0 : s.prz != null ? Math.min(s.prz / 60, r.godz) : r.godz > p.progPrzerwy ? p.dlPrzerwy : 0; // prz = własna przerwa (min)
    r.platne = s.status === 'L4' ? null : url ? (s.url || null) : r.godz == null ? null : r.godz - r.przerwa;
    r.stawka = stawka(s.date);
    r.brutto = s.status === 'L4' || r.platne == null ? 0 : rnd(r.platne * r.stawka) + (s.dod || 0);
    const kon = r.wd === 6 ? p.granicaZamekNd : p.granicaZamek;
    r.pora = !s.od || url || s.status === 'L4' ? '' : s.od < p.granicaRano ? 'Ranek' : s.do >= kon ? 'Zamek' : 'Międzyzmiana';
    const mm = +s.date.slice(5, 7); r.wak = mm >= p.wakOd && mm <= p.wakDo;
    return r;
  });
  // seria dni pracy pod rząd
  rows.forEach((r, i) => { const q = rows[i - 1]; r.seria = r.status !== 'TAK' ? 0 : q && q.status === 'TAK' && diffD(r.date, q.date) === 1 ? q.seria + 1 : 1; });

  // miesiące bez przerw od pierwszego do ostatniego wpisu
  const all = rows.map(r => r.m).concat(st.pay.map(x => x.m), mies).sort();
  const M = []; for (let m = all[0]; m <= all[all.length - 1]; m = addM(m, 1)) M.push({ m });
  const by = {}; M.forEach(x => by[x.m] = x);
  for (const x of M) {
    const w = x.rows = rows.filter(r => r.m === x.m), d1 = x.m + '-01';
    x.odb = w.filter(r => r.status === 'TAK').length; x.zapl = w.filter(r => r.status === 'NIE').length;
    x.godz = sum(w, r => r.status === 'TAK' && r.platne); x.godzZ = sum(w, r => r.status === 'NIE' && r.platne);
    x.sk = sk(d1);
    x.podst = sum(w, r => r.status === 'TAK' || jestUrlop(r.status) ? (r.platne || 0) * r.stawka + (r.dod || 0) : 0);
  }
  for (const x of M) {
    const pop = M.filter(y => y.m >= addM(x.m, -12) && y.m < x.m), n = pop.filter(y => y.odb > 0).length;
    x.l4podst = n ? sum(pop, y => y.podst) / n * (1 - x.sk.zus) : 0;
    x.l4dzien = rnd(x.l4podst * p.procL4 / 30);
    x.rows.forEach(r => { if (r.status === 'L4') r.brutto = x.l4dzien; });
  }
  // współczynnik netto
  const wsp3 = st.pay.filter(x => x.kw > 0).sort((a, b) => a.m < b.m ? 1 : -1).map(x => {
    const br = sum((by[x.m] || { rows: [] }).rows, r => r.status !== 'NIE' && r.status !== 'L4' && r.brutto); return br ? x.kw / br : 0; })
    .filter(x => x > 0).slice(0, 3).sort((a, b) => a - b);
  const wspAuto = wsp3.length ? (wsp3.length % 2 ? wsp3[(wsp3.length - 1) / 2] : (wsp3[0] + wsp3[1]) / 2) : p.wspRecz;
  const wspNetto = p.tryb === 'Ręczny' ? p.wspRecz : p.tryb === 'Auto' ? wspAuto : wspWz(dzis);
  for (const r of rows) r.netto = rnd(r.brutto * (r.status === 'L4' ? p.wspL4 : p.tryb === 'Wzór' ? wspWz(r.date) : wspNetto));
  for (const x of M) {
    const w = x.rows, l4 = sum(w, r => r.status === 'L4' && r.netto);
    x.l4netto = l4;
    x.brOdb = sum(w, r => r.status !== 'NIE' && r.brutto); x.br = sum(w, r => r.brutto);
    const b1 = sum(w, r => r.status !== 'NIE' && r.status !== 'L4' && r.brutto), b2 = sum(w, r => r.status !== 'L4' && r.brutto);
    x.netto = miesNetto(b1, x.sk, p, wspNetto) + l4; x.calk = miesNetto(b2, x.sk, p, wspNetto) + l4;
    const pp = st.pay.filter(y => y.m === x.m), pz = pp.filter(y => y.kw > 0);
    x.przelew = pz.length ? sum(pz, y => y.kw) : null; x.dataP = pz.length ? pz[0].date : null; x.uwP = pp.map(y => y.uw).filter(Boolean).join(' · ');
    x.rozn = x.przelew == null ? null : x.przelew - x.netto;
    x.roznP = x.rozn == null ? null : x.netto ? x.rozn / x.netto : 0;
    x.kontrola = x.przelew == null ? (x.odb || x.l4netto || x.netto ? 'Czeka' : '') : Math.abs(x.roznP) <= p.tol ? 'OK' : 'SPRAWDŹ';
  }

  const tak = rows.filter(r => r.status === 'TAK'), nie = rows.filter(r => r.status === 'NIE'), urlR = rows.filter(r => jestUrlop(r.status));
  // urlop: pula roczna, zaległy przechodzi z poprzedniego roku
  const rok = +dzis.slice(0, 4), U = {};
  const lata = Object.keys(p.pula).filter(y => p.pula[y] != null).map(Number), y0 = Math.min(rok, ...lata), y1 = Math.max(rok + 1, ...lata);
  let zal = 0;
  for (let y = y0; y <= y1; y++) {
    const pu = p.pula[y], uz = sum(urlR, r => +r.date.slice(0, 4) === y && r.url);
    U[y] = { pula: pu == null ? null : pu, zal, uzyte: uz, zostalo: (pu || 0) + zal - uz };
    zal = pu == null ? 0 : Math.max(0, U[y].zostalo);
  }
  const u = { ...U[rok], dzien: 8 * p.etat, lata: U };
  const uh = sum(urlR, r => r.url);
  u.stawka = p.stawkaUrlop || (uh ? sum(urlR, r => r.brutto) / uh : stawka(dzis));
  u.dni = u.dzien ? Math.floor(rnd(u.zostalo / u.dzien, 6)) : 0;
  u.nz = rows.filter(r => r.status === 'URLOP NŻ' && r.date.startsWith(rok)).length;
  u.l4 = rows.filter(r => r.status === 'L4' && r.date.startsWith(rok)).length;

  // ostrzeżenia
  const ost = [], add = (r, t) => ost.push({ id: r.id, date: r.date, t });
  rows.forEach((r, i) => {
    const praca = !jestUrlop(r.status) && r.status !== 'L4';
    if ((rows[i - 1] && rows[i - 1].date === r.date) || (rows[i + 1] && rows[i + 1].date === r.date)) add(r, 'Zdublowana data');
    if (r.od && r.do && r.do <= r.od) add(r, 'Godzina „Do” nie jest późniejsza niż „Od”');
    if (praca && (!r.od || !r.do)) add(r, 'Brak godziny Od lub Do');
    if (!jestUrlop(r.status) && r.godz > 12) add(r, 'Zmiana dłuższa niż 12 h');
    if (praca && swieto(r.date)) add(r, 'Zmiana w święto');
    if (r.status === 'TAK' && r.date > dzis) add(r, 'Przepracowana, a data jest w przyszłości');
    if (jestUrlop(r.status) && !r.url) add(r, 'Urlop bez godzin');
    if (praca && r.wd === 6 && !swieto(r.date) && !niedzieleHandlowe(+r.date.slice(0, 4)).includes(r.date)) add(r, 'Zmiana w niedzielę niehandlową');
  });

  const dzD = +dzis.slice(8, 10), dd = m => m + '-' + String(Math.min(p.dzDyspo, dim(m))).padStart(2, '0');
  return { dzis, mies, rows, M, by, tak, nie, urlR, u, ost, wspNetto, wspAuto, stawkaDzis: stawka(dzis), stawka, sk,
    nast: nie[0] || null, zalegle: nie.filter(r => r.date < dzis), dyspo: dzD <= p.dzDyspo ? dd(mies) : dd(addM(mies, 1)), p };
}

function staty(c) {
  const { tak, rows, M, dzis, p } = c, S = {}, pon = mon(dzis), rok = dzis.slice(0, 4);
  const maxBy = (a, f) => a.reduce((b, x) => !b || f(x) > f(b) ? x : b, null);
  const tyg = {}; tak.forEach(r => { const t = tyg[mon(r.date)] = tyg[mon(r.date)] || { od: mon(r.date), h: 0, n: 0 }; t.h += r.platne || 0; t.n += r.netto; });
  S.rek = { mies: maxBy(M, x => x.netto), zm: maxBy(tak, r => r.platne || 0), tyg: maxBy(Object.values(tyg).sort((a, b) => a.od < b.od ? -1 : 1), t => t.h), seria: maxBy(tak, r => r.seria) };
  const rokS = y => { const m = M.filter(x => x.m.startsWith(y)), w = rows.filter(r => r.date.startsWith(y)), akt = m.filter(x => x.calk > 0), cal = sum(m, x => x.calk);
    return { y, netto: sum(m, x => x.netto), brutto: sum(m, x => x.brOdb), h: sum(m, x => x.godz), zm: sum(m, x => x.odb), url: sum(w, r => jestUrlop(r.status) && r.url), calk: cal, sr: akt.length ? cal / akt.length : 0 }; };
  S.lata = [...new Set(M.map(x => x.m.slice(0, 4)))].map(rokS);
  const okr = w => { if (!tak.length) return { h: 0, n: 0 }; let dni = 0; const a = tak[0].date, b = tak[tak.length - 1].date;
    for (let d = a; d <= b; d = addD(d, 1)) { const m = +d.slice(5, 7); if ((m >= p.wakOd && m <= p.wakDo) === w) dni++; }
    const z = tak.filter(r => r.wak === w); return dni ? { h: sum(z, r => r.platne) / (dni / 7), n: sum(z, r => r.netto) / (dni / 7) } : { h: 0, n: 0 }; };
  S.sem = okr(false); S.wak = okr(true);
  S.tyg12 = []; for (let i = 11; i >= 0; i--) { const od = addD(pon, -7 * i), w = rows.filter(r => r.date >= od && r.date < addD(od, 7));
    S.tyg12.push({ od, h: sum(w, r => r.status === 'TAK' && r.platne), z: sum(w, r => r.status === 'NIE' && r.platne), n: sum(w, r => r.status === 'TAK' && r.netto) }); }
  const o8 = rows.filter(r => r.date >= addD(pon, -56) && r.date < pon);
  const sr8 = sum(o8, r => r.status === 'TAK' && r.platne) / 8, tt = S.tyg12[11];
  S.ten = { h: tt.h + tt.z, pr: sr8 ? (tt.h + tt.z) / sr8 - 1 : 0 };
  const hAll = sum(tak, r => r.platne);
  const gr = (f, l) => l.map(k => { const w = tak.filter(r => f(r) === k); return { k, zm: w.length, h: sum(w, r => r.platne), br: sum(w, r => r.brutto), u: hAll ? sum(w, r => r.platne) / hAll : 0 }; });
  S.dni = gr(r => DNI[r.wd], DNI); S.pory = gr(r => r.pora, ['Ranek','Międzyzmiana','Zamek']);
  S.dod = sum(rows, r => r.dod); S.urlBr = sum(c.urlR, r => r.brutto);
  S.zmTyg = tak.length ? tak.length / ((diffD(tak[tak.length - 1].date, tak[0].date) + 1) / 7) : 0;
  const kr = rok + '-12-31', mr = M.filter(x => x.m.startsWith(rok)), F = {};
  F.zar = sum(mr, x => x.netto); F.graf = sum(mr, x => x.calk) - F.zar;
  F.sr = sum(o8, r => (r.status === 'TAK' || jestUrlop(r.status)) && r.netto) / 8;
  const ost = rows.length && rows[rows.length - 1].date > dzis ? rows[rows.length - 1].date : dzis;
  F.tyg = Math.max(0, diffD(kr, ost)) / 7; F.szac = F.sr * F.tyg; F.razem = F.zar + F.graf + F.szac; F.rok = F.sr * 52; F.mies = F.rok / 12;
  S.prog = F;
  S.dl = [[0,4,'do 4 h'],[4,6,'4–6 h'],[6,7,'6–7 h'],[7,8,'7–8 h'],[8,99,'8 h i więcej']].map(([a, b, k]) => { const w = tak.filter(r => r.godz >= a && r.godz < b), g = sum(w, r => r.godz), n = sum(w, r => r.netto);
    return { k, zm: w.length, g, n, zlh: g ? n / g : 0, pl: g ? sum(w, r => r.platne) / g : 0 }; });
  return S;
}

// zmiana trwająca w chwili t (Date, czas lokalny); obsługuje też zmiany przez północ
function trwa(c, t) {
  const kiedy = (d, g) => new Date(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10), +g.slice(0, 2), +g.slice(3, 5));
  for (const r of c.rows) {
    if (!r.od || !r.do || r.od === r.do || (r.status !== 'TAK' && r.status !== 'NIE') || Math.abs(diffD(r.date, c.dzis)) > 1) continue;
    const a = kiedy(r.date, r.od), b = kiedy(r.do < r.od ? addD(r.date, 1) : r.date, r.do);
    if (t >= a && t < b) { const min = Math.floor((t - a) / 6e4), raz = Math.round((b - a) / 6e4); return { r, min, zost: raz - min, cz: (t - a) / (b - a) }; }
  }
  return null;
}
function lupa(c, m) {
  const x = c.by[m] || { rows: [], calk: 0, br: 0, przelew: null, kontrola: '' };
  const f = (k, t, h) => { const w = x.rows.filter(t); return { k, dni: w.length, h: sum(w, h || (r => r.platne)), br: sum(w, r => r.brutto), n: sum(w, r => r.netto) }; };
  const l = [f('Odbyte zmiany', r => r.status === 'TAK'), f('Zaplanowane', r => r.status === 'NIE'), f('Urlop', r => jestUrlop(r.status)), f('L4 – chorobowe', r => r.status === 'L4', () => 0)];
  return { x, l, inne: x.calk - sum(l, y => y.n), h: sum(l, y => y.h) };
}
function kalkZmiana(c, od, doo) {
  const a = min(od), b = min(doo); if (a == null || b == null) return null;
  const g = rnd(((b - a + 1440) % 1440) / 60), pr = g > c.p.progPrzerwy ? c.p.dlPrzerwy : 0, pl = g - pr, br = rnd(pl * c.stawkaDzis), n = rnd(br * c.wspNetto);
  return { g, pr, pl, br, n, nh: g ? n / g : 0 };
}
function kalkUrlop(c, dni) { const h = dni * c.u.dzien, br = rnd(h * c.u.stawka); return { dni, h, br, n: rnd(br * c.wspNetto), zost: c.u.zostalo - h }; }
function kalkCel(c, kw) {
  const t = c.tak, n = t.length; if (!n) return null;
  const pl = sum(t, r => r.platne) / n, ob = sum(t, r => r.godz) / n, za = rnd(rnd(pl * c.stawkaDzis) * c.wspNetto);
  if (!(kw > 0) || !za) return null; const z = Math.ceil(kw / za - 1e-9); return { z, h: z * ob, ob, za };
}
function etat(c, m) {
  const d1 = m + '-01', e = eom(m), sob = swieta(+m.slice(0, 4)).filter(d => ym(d) === m && wd(d) === 5).length;
  const dni = dniRobocze(d1, e) - sob, x = c.by[m] || { rows: [], godz: 0, godzZ: 0 }, norma = dni * c.u.dzien, url = sum(x.rows, r => jestUrlop(r.status) && r.url);
  const doP = Math.max(0, norma - url), h = x.godz + x.godzZ;
  return { dni, norma, url, doP, prze: x.godz, zap: x.godzZ, w: Math.min(h, doP), nad: Math.max(0, h - doP) };
}
function ics(c, teraz) {
  const e = s => String(s).replace(/\\/g, '\\\\').replace(/,/g, '\\,').replace(/;/g, '\\;').replace(/\r?\n/g, '\\n');
  const z = c.nie.filter(r => r.date >= c.dzis && r.od && r.do), k = s => s.replace(/[-:]/g, ''), l = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Zarobki//PL','CALSCALE:GREGORIAN','X-WR-CALNAME:Grafik pracy'];
  for (const r of z) {
    l.push('BEGIN:VEVENT', 'UID:zmiana-' + k(r.date) + '@zarobki', 'DTSTAMP:' + teraz, 'DTSTART:' + k(r.date) + 'T' + k(r.od) + '00', 'DTEND:' + k(r.do <= r.od ? addD(r.date, 1) : r.date) + 'T' + k(r.do) + '00', 'SUMMARY:' + e(c.p.nazwaKal));
    if (r.uw) l.push('DESCRIPTION:' + e(r.uw));
    l.push('BEGIN:VALARM','TRIGGER:-PT60M','ACTION:DISPLAY','DESCRIPTION:' + e(c.p.nazwaKal),'END:VALARM','END:VEVENT');
  }
  l.push('END:VCALENDAR'); return { n: z.length, t: l.join('\r\n') + '\r\n' };
}
g.Silnik = { DNI, MC, MCD, rnd, sum, addD, diffD, wd, mon, ym, addM, dim, eom, swieta, swieto, niedzieleHandlowe, dniRobocze, domyslne, jestUrlop, licz, trwa, staty, lupa, kalkZmiana, kalkUrlop, kalkCel, etat, ics };
})(typeof window === 'undefined' ? globalThis : window);
