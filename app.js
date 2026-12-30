'use strict';
const S = Silnik, KL = 'zarobki', $ = q => document.querySelector(q);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = (x, d = 2) => (Math.abs(x) < .5 / 10 ** d ? 0 : x).toLocaleString('pl-PL', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: 'always' });
const zl = (x, d = 2) => nf(x, d) + ' zł', h1 = x => nf(x, 1) + ' h', hh = x => x.toLocaleString('pl-PL', { maximumFractionDigits: 2 }) + ' h', pr = (x, d = 0) => nf(x * 100, d) + '%', zn = x => x > -.005 ? '+' : '−';
const licz = s => { s = String(s).replace(/\s/g, '').replace(',', '.'); return s === '' || isNaN(s) ? null : +s; };
const wej = x => x == null || x === '' ? '' : String(+(+x).toFixed(4)).replace('.', ',');
const dzis = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const g0 = t => t ? t.replace(/^0/, '') : '–', dl = d => +d.slice(8) + ' ' + S.MCD[+d.slice(5, 7) - 1], dlr = d => dl(d) + (d.slice(0, 4) === dzis().slice(0, 4) ? '' : ' ' + d.slice(0, 4));
const dt = d => S.DNI[S.wd(d)].toLowerCase(), D3 = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd'], mies = (m, k) => (k ? S.MC[+m.slice(5) - 1].slice(0, 3) + ' ' + m.slice(2, 4) : S.MC[+m.slice(5) - 1] + ' ' + m.slice(0, 4));
const odm = (n, a, b, c) => n === 1 ? a : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? b : c;
const nid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const PE = { Ranek: '🌅', 'Międzyzmiana': '☀️', Zamek: '🌙' }, por = p => p ? PE[p] + ' ' + p : '';
const ST = { TAK: 'Przepracowana', NIE: 'Zaplanowana', URLOP: 'Urlop', 'URLOP NŻ': 'Urlop na żądanie', L4: 'L4' };
const kl = (r, d) => S.jestUrlop(r.status) ? 'URLOP' : r.status === 'NIE' && r.date < d ? 'PO' : r.status;

// ---------- dane ----------
function sprawdz(o) {
  if (!o || o.v !== 1 || !Array.isArray(o.shifts) || !Array.isArray(o.pay) || !o.p) throw new Error('To nie jest kopia zapasowa aplikacji Zarobki.');
  const D = /^\d{4}-\d\d-\d\d$/, G = /^\d\d:\d\d$/, w = S.domyslne(), n = x => Number.isFinite(+x) ? +x : 0;
  w.shifts = o.shifts.filter(s => D.test(s.date) && ST[s.status]).map(s => ({ id: String(s.id || nid()), date: s.date, od: G.test(s.od) ? s.od : null, do: G.test(s.do) ? s.do : null, dod: n(s.dod), status: s.status, uw: String(s.uw || ''), url: n(s.url), prz: s.prz == null || !(+s.prz >= 0 && +s.prz <= 1440) ? null : Math.round(+s.prz) }));
  w.pay = o.pay.filter(x => /^\d{4}-\d\d$/.test(x.m)).map(x => ({ id: String(x.id || nid()), m: x.m, kw: n(x.kw), date: D.test(x.date) ? x.date : null, uw: String(x.uw || '') }));
  for (const k in w.p) if (o.p[k] !== undefined && (w.p[k] === null || typeof o.p[k] === typeof w.p[k])) w.p[k] = o.p[k];
  w.p.dyspoM = Object.fromEntries(Object.entries(w.p.dyspoM || {}).filter(([m, d]) => /^\d{4}-\d\d$/.test(m) && D.test(d) && d.slice(0, 7) === m));
  w.p.stawki = w.p.stawki.filter(x => D.test(x.od)).map(x => ({ od: x.od, kw: n(x.kw) }));
  w.p.skl = w.p.skl.filter(x => D.test(x.od)); if (!w.p.skl.length) w.p.skl = S.domyslne().p.skl;
  w.draft = o.draft && typeof o.draft === 'object' ? o.draft : {}; w.kopia = D.test(o.kopia) ? o.kopia : null; w.zm = n(o.zm);
  return w;
}
let st, C, popr = null, U = { t: 'start', f: 'plan', km: null, lm: null, gm: null, pod: null };
function wczytaj() { try { const s = localStorage.getItem(KL); st = s ? sprawdz(JSON.parse(s)) : S.domyslne(); } catch (e) { localStorage.setItem(KL + '-uszkodzone', localStorage.getItem(KL) || ''); st = S.domyslne(); } }
function zapisz() { try { localStorage.setItem(KL, JSON.stringify(st)); return true; } catch (e) { toast('Nie udało się zapisać danych. Zrób kopię zapasową.'); return false; } }
function zmien(f, t) { popr = JSON.stringify(st); f(st); st.zm = (st.zm || 0) + 1; const ok = zapisz(); rys(); if (t && ok) { const x = typeof t === 'function' ? t() : t; toast(x, true); } }
const pusty = () => !st.shifts.length && !st.pay.length && !st.p.stawki.length;

let tt; function toast(t, cof) { $('#toast').innerHTML = `<span>${esc(t)}</span>${cof ? '<button data-a="cofnij">Cofnij</button>' : ''}`; $('#toast').classList.add('on'); clearTimeout(tt); tt = setTimeout(() => $('#toast').classList.remove('on'), cof ? 6000 : 4000); }

// ---------- formularze ----------
function pole(f) {
  const a = `name="${f.k}" id="f-${f.k}"`; let i;
  if (f.t === 'sel') i = `<select ${a}>${f.o.map(([v, l]) => `<option value="${esc(v)}"${String(v) === String(f.v) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  else if (f.t === 'num') i = `<input ${a} inputmode="decimal" autocomplete="off" value="${wej(f.v)}">`;
  else i = `<input ${a} type="${f.t || 'text'}" autocomplete="off" value="${esc(f.v)}"${f.req ? ' required' : ''}>`;
  return `<label class="f" data-p="${f.k}"><span>${f.l}</span>${i}${f.h ? `<small>${f.h}</small>` : ''}</label>`;
}
let form = null;
// pola: tablica pól lub par pól; ok(w) zwraca tekst błędu albo nic; pod(w) – podgląd na żywo
function arkusz(o) {
  form = o; const d = $('#arkusz');
  d.innerHTML = `<form novalidate><div class="nag"><b>${esc(o.t)}</b><button type="button" class="zam" data-a="zamknij">Anuluj</button></div>${o.op ? `<p class="s" style="margin-bottom:12px">${o.op}</p>` : ''}
  ${o.pola.map(f => Array.isArray(f) ? `<div class="f2">${f.map(pole).join('')}</div>` : pole(f)).join('')}<div class="pod" id="pod" hidden></div>
  <p class="zle b" id="blad" role="alert"></p><div class="rz"><button class="kn" id="okf">${esc(o.b || 'Zapisz')}</button>${o.us ? '<button type="button" class="kn d x" data-a="usunF">Usuń</button>' : ''}</div></form>`;
  if (!d.open) d.showModal(); d.tabIndex = -1; d.focus({ preventScroll: true }); d.scrollTop = 0; podglad();
}
const wart = () => { const w = {}; form.pola.flat().forEach(f => { const x = $('#f-' + f.k).value; w[f.k] = f.t === 'num' ? licz(x) : x.trim(); }); return w; };
function podglad() { if (!form) return; const w = wart(); if (form.wid) form.pola.flat().forEach(f => { $(`[data-p="${f.k}"]`).hidden = !form.wid(f.k, w); }); const h = form.pod && form.pod(w); $('#pod').hidden = !h; $('#pod').innerHTML = h || ''; $('#blad').textContent = ''; if (form.bt) $('#okf').textContent = form.bt(w); }
$('#arkusz').addEventListener('input', podglad); $('#arkusz').addEventListener('change', podglad);
$('#arkusz').addEventListener('submit', e => { e.preventDefault(); if (!form) return; const o = form, bl = o.ok(wart()); if (bl) $('#blad').textContent = bl; else if (form === o) zamknij(); });
$('#arkusz').addEventListener('close', () => { form = null; });
function zamknij() { form = null; $('#arkusz').close(); }
function pytaj(t, op, b) { return new Promise(res => { const d = $('#pytanie'); d.innerHTML = `<form><div class="nag"><b>${esc(t)}</b></div><p>${op}</p><div class="rz"><button type="button" class="kn d" data-r="0">Anuluj</button><button type="button" class="kn" data-r="1">${esc(b)}</button></div></form>`;
  let w = false; d.onclick = e => { const x = e.target.closest('[data-r]'); if (x) { w = x.dataset.r === '1'; d.close(); } }; d.onclose = () => res(w); d.showModal(); d.tabIndex = -1; d.focus(); }); }

const symul = f => { const k = JSON.parse(JSON.stringify(st)); f(k); return S.licz(k, C.dzis); };
const podsum = r => r.status === 'L4' ? `${zl(r.brutto)} brutto · <b>${zl(r.netto)} netto</b>` : `${hh(r.platne || 0)} płatne · ${zl(r.brutto)} brutto · <b>${zl(r.netto)} netto</b>`;

function fZmiana(r, tylkoGodz) {
  const now = r && r.id, nowy = !now, wz = r || {};
  const zbuduj = w => ({ id: now || nid(), date: w.date, od: w.od || null, do: w.do || null, dod: w.dod || 0, status: w.status, uw: w.uw, url: S.jestUrlop(w.status) ? w.url || 0 : 0, prz: w.status === 'TAK' || w.status === 'NIE' ? w.prz : null });
  const kolizja = w => st.shifts.find(s => s.date === w.date && s.id !== now);
  const wstaw = (s, n) => { s.shifts = s.shifts.filter(x => x.id !== n.id && x.date !== n.date).concat(n); };
  arkusz({ t: tylkoGodz ? 'Inne godziny i przerwa' : nowy ? 'Nowa zmiana' : 'Edycja wpisu', us: !nowy && !tylkoGodz && (() => { zmien(s => { s.shifts = s.shifts.filter(x => x.id !== now); }, 'Usunięto: ' + dl(r.date)); }),
    pola: [{ k: 'date', l: 'Data', t: 'date', v: wz.date || C.dzis }, { k: 'status', l: 'Status', t: 'sel', o: Object.entries(ST), v: tylkoGodz ? 'TAK' : wz.status || 'NIE' },
      [{ k: 'od', l: 'Od', t: 'time', v: wz.od }, { k: 'do', l: 'Do', t: 'time', v: wz.do }], { k: 'prz', l: 'Bezpłatna przerwa (min)', t: 'num', v: wz.prz, h: `Puste = automatycznie (${nf(st.p.dlPrzerwy * 60, 0)} min, gdy zmiana jest dłuższa niż ${hh(st.p.progPrzerwy)}). 0 = bez przerwy.` }, { k: 'url', l: 'Godziny urlopu', t: 'num', v: wz.url || C.u.dzien },
      { k: 'dod', l: 'Dodatek / premia (zł brutto)', t: 'num', v: wz.dod || '' }, { k: 'uw', l: 'Uwagi', v: wz.uw }],
    wid: (k, w) => k === 'prz' ? w.status === 'TAK' || w.status === 'NIE' : tylkoGodz ? k === 'od' || k === 'do' : k === 'od' || k === 'do' ? !S.jestUrlop(w.status) : k === 'url' ? S.jestUrlop(w.status) : k === 'dod' ? w.status !== 'L4' : true,
    bt: w => kolizja(w) ? 'Nadpisz wpis' : tylkoGodz ? 'Potwierdź' : 'Zapisz',
    pod: w => { if (!w.date) return ''; const n = zbuduj(w), q = symul(s => wstaw(s, n)).rows.find(x => x.id === n.id), k = kolizja(w);
      return `${S.DNI[S.wd(w.date)]}, ${dlr(w.date)}${q.brutto ? '<br>' + podsum(q) : ''}${q.godz && n.prz == null && q.przerwa ? `<br>Przerwa: ${nf(q.przerwa * 60, 0)} min (automatycznie)` : ''}${k ? `<br><b class="zle">Ten dzień ma już wpis (${esc(ST[k.status].toLowerCase())}) – zostanie nadpisany.</b>` : ''}`; },
    ok: w => { if (!w.date) return 'Podaj datę.'; if ((w.status === 'TAK' || w.status === 'NIE') && (!w.od || !w.do)) return 'Podaj godziny od i do.'; if (w.status !== 'L4' && !S.jestUrlop(w.status) && w.od === w.do) return 'Godziny od i do są takie same.'; if (S.jestUrlop(w.status) && !(w.url > 0)) return 'Podaj godziny urlopu.';
      if (w.status === 'TAK' || w.status === 'NIE') { const m = x => +x.slice(0, 2) * 60 + +x.slice(3), dlg = (m(w.do) - m(w.od) + 1440) % 1440; if (w.prz == null ? $('#f-prz').value.trim() : !(w.prz >= 0 && w.prz % 1 === 0)) return 'Podaj przerwę w pełnych minutach.'; if (w.prz >= dlg) return 'Przerwa nie może być dłuższa niż zmiana.'; }
      const n = zbuduj(w); if (S.jestUrlop(n.status)) n.od = n.do = null; zmien(s => wstaw(s, n), () => { const q = C.rows.find(x => x.id === n.id); return (tylkoGodz ? 'Przepracowana: ' : 'Zapisano: ') + dl(n.date) + (q.netto ? ' · ' + zl(q.netto) + ' netto' : ''); }); } });
}
// krótki podgląd wpisu; pełny formularz dopiero po „Edytuj”
function pZmiana(r) {
  form = null; const d = $('#arkusz'), url = S.jestUrlop(r.status), l4 = r.status === 'L4', w = (a, b) => `<div class="wi"><span class="s">${a}</span><span class="b">${b}</span></div>`;
  d.innerHTML = `<form><div class="nag"><b>${S.DNI[r.wd]}, ${dlr(r.date)}</b><button type="button" class="zam" data-a="zamknij">Zamknij</button></div>
  <p class="duze">${url ? hh(r.platne || 0) + ' urlopu' : l4 ? 'Zwolnienie L4' : g0(r.od) + ' – ' + g0(r.do)}</p><p class="s" style="margin:4px 0 12px"><i class="pk ${kl(r, C.dzis)}"></i> ${kl(r, C.dzis) === 'PO' ? 'Do potwierdzenia' : ST[r.status]}${r.pora ? ' · ' + por(r.pora) : ''}</p>
  ${url || l4 ? '' : w('Płatne', hh(r.platne || 0)) + w('Bezpłatna przerwa', r.przerwa ? nf(r.przerwa * 60, 0) + ' min' : 'brak')}${r.dod ? w('Dodatek', zl(r.dod)) : ''}${w('Netto ≈', zl(r.netto))}${r.uw && r.uw !== ST[r.status] ? w('Uwagi', `<span style="white-space:normal">${esc(r.uw)}</span>`) : ''}
  <div class="rz"><button type="button" class="kn" data-a="edytujF" data-v="${esc(r.id)}">Edytuj</button></div></form>`;
  if (!d.open) d.showModal(); d.tabIndex = -1; d.focus({ preventScroll: true }); d.scrollTop = 0;
}
function pDodaj() {
  form = null; const d = $('#arkusz');
  d.innerHTML = `<form><div class="nag"><b>Dodaj</b><button type="button" class="zam" data-a="zamknij">Zamknij</button></div><div class="lista">${[['nowa', 'Pojedyncza zmiana'], ['grafik', 'Grafik na miesiąc'], ['urlop', 'Urlop'], ['l4', 'Zwolnienie L4']].map(([a, t]) => `<button type="button" class="w mt" data-a="${a}"><span class="m b">${t}</span><span class="s">›</span></button>`).join('')}</div></form>`;
  if (!d.open) d.showModal(); d.tabIndex = -1; d.focus({ preventScroll: true });
}
const zakres = (a, b) => { const o = []; for (let d = a; d <= b && o.length < 367; d = S.addD(d, 1)) o.push(d); return o; };
function fUrlop() {
  const dni = w => zakres(w.a, w.b).filter(d => S.wd(d) < 5 && !S.swieto(d)), jest = d => st.shifts.some(s => s.date === d);
  const plan = w => { if (!w.a || !w.b || w.b < w.a) return null; const x = dni(w), n = x.filter(d => !jest(d)); return { n, pom: x.length - n.length }; };
  arkusz({ t: 'Urlop', op: 'Liczą się dni od poniedziałku do piątku, bez świąt.', b: 'Dodaj urlop', pola: [[{ k: 'a', l: 'Pierwszy dzień', t: 'date', v: C.dzis }, { k: 'b', l: 'Ostatni dzień', t: 'date', v: C.dzis }], { k: 'h', l: 'Godzin na dzień', t: 'num', v: C.u.dzien, h: `Przy etacie ${wej(st.p.etat)} pracodawca liczy ${hh(C.u.dzien)}.` }, { k: 's', l: 'Rodzaj', t: 'sel', o: [['URLOP', 'Wypoczynkowy'], ['URLOP NŻ', 'Na żądanie']], v: 'URLOP' }],
    pod: w => { const p = plan(w); if (!p) return ''; const g = p.n.length * (w.h || 0), y = w.a.slice(0, 4), l = C.u.lata[y]; return `${p.n.length} ${odm(p.n.length, 'dzień', 'dni', 'dni')} · ${h1(g)} · ok. ${zl(g * C.u.stawka * C.wspNetto)} netto${l ? `<br>Zostanie w ${y}: ${h1(l.zostalo - g)}` : ''}${p.pom ? `<br>Pominięte (mają już wpis): ${p.pom}` : ''}`; },
    ok: w => { const p = plan(w); if (!p) return 'Ostatni dzień jest przed pierwszym.'; if (!(w.h > 0)) return 'Podaj godziny.'; if (!p.n.length) return 'Brak dni do dodania w tym okresie.';
      zmien(s => p.n.forEach(d => s.shifts.push({ id: nid(), date: d, od: null, do: null, dod: 0, status: w.s, uw: 'Urlop wypoczynkowy', url: w.h, prz: null })), `Dodano urlop: ${p.n.length} ${odm(p.n.length, 'dzień', 'dni', 'dni')}`); } });
}
function fL4() {
  const plan = w => { if (!w.a || !w.b || w.b < w.a || S.diffD(w.b, w.a) > 182) return null; const o = { n: [], z: [], p: 0 }; zakres(w.a, w.b).forEach(d => { const s = st.shifts.find(x => x.date === d); !s ? o.n.push(d) : s.status === 'NIE' ? o.z.push(s.id) : s.status !== 'L4' && o.p++; }); return o; };
  const wst = (s, o) => { s.shifts.forEach(x => { if (o.z.includes(x.id)) x.status = 'L4'; }); o.n.forEach(d => s.shifts.push({ id: 'l' + d, date: d, od: null, do: null, dod: 0, status: 'L4', uw: 'L4', url: 0, prz: null })); };
  arkusz({ t: 'Zwolnienie L4', op: 'Płatne za każdy dzień kalendarzowy, także weekendy. Kwota to szacunek.', b: 'Dodaj L4', pola: [[{ k: 'a', l: 'Pierwszy dzień', t: 'date', v: C.dzis }, { k: 'b', l: 'Ostatni dzień', t: 'date', v: C.dzis }]],
    pod: w => { const o = plan(w); if (!o) return ''; const q = symul(s => wst(s, o)).rows.filter(r => r.status === 'L4' && r.date >= w.a && r.date <= w.b); return `${q.length} ${odm(q.length, 'dzień', 'dni', 'dni')} · ${zl(S.sum(q, r => r.brutto))} brutto · <b>${zl(S.sum(q, r => r.netto))} netto</b>${o.z.length ? `<br>Zaplanowane zmiany zamienione na L4: ${o.z.length}` : ''}${o.p ? `<br>Pominięte (przepracowane lub urlop): ${o.p}` : ''}`; },
    ok: w => { const o = plan(w); if (!o) return 'Sprawdź daty (okres do 182 dni).'; if (!o.n.length && !o.z.length) return 'Brak dni do dodania w tym okresie.'; zmien(s => { wst(s, o); s.shifts.forEach(x => { if (/^l\d/.test(x.id)) x.id = nid(); }); }, `Dodano L4: ${o.n.length + o.z.length} ${odm(o.n.length + o.z.length, 'dzień', 'dni', 'dni')}`); } });
}
function fPrzelew(m) {
  const e = st.pay.find(x => x.m === m), x = C.by[m], mm = C.M.filter(y => y.odb || y.l4netto || y.przelew != null).map(y => y.m).reverse(); if (!mm.includes(m)) mm.unshift(m);
  arkusz({ t: e ? 'Edycja przelewu' : 'Nowy przelew', us: e && (() => zmien(s => { s.pay = s.pay.filter(y => y.id !== e.id); }, 'Usunięto przelew')),
    pola: [{ k: 'm', l: 'Za miesiąc', t: 'sel', o: mm.map(y => [y, mies(y)]), v: m }, { k: 'kw', l: 'Kwota przelewu (zł)', t: 'num', v: e ? e.kw : '' }, { k: 'd', l: 'Data przelewu', t: 'date', v: e ? e.date : C.dzis }, { k: 'uw', l: 'Uwagi', v: e ? e.uw : '' }],
    pod: w => { const y = C.by[w.m]; if (!y) return ''; const r = w.kw ? w.kw - y.netto : null; return `Szacunek: ${zl(y.netto)}${r == null ? '' : `<br>Różnica: <b>${zn(r)}${zl(Math.abs(r))}</b> · ${Math.abs(y.netto ? r / y.netto : 0) <= st.p.tol ? 'OK' : 'SPRAWDŹ'}`}`; },
    ok: w => { if (!(w.kw > 0)) return 'Podaj kwotę przelewu.'; const in2 = st.pay.find(y => y.m === w.m && (!e || y.id !== e.id)); if (in2) return 'Przelew za ten miesiąc już jest. Edytuj go na liście.'; const n = { id: e ? e.id : nid(), m: w.m, kw: w.kw, date: w.d || null, uw: w.uw }; zmien(s => { s.pay = s.pay.filter(y => y.id !== n.id).concat(n); }, 'Zapisano przelew'); } });
}

// ---------- ekrany ----------
const poz = (a, b, k = '') => `<div class="wi"><span>${a}</span><span class="b ${k}">${b}</span></div>`;
const nagl = (t, s, x = '') => `<header><div><h1>${t}</h1>${s ? `<p class="s">${s}</p>` : ''}</div>${x}</header>`;
const wiersz = r => `<button class="w" data-a="edytuj" data-v="${esc(r.id)}"><span class="kd"><b>${+r.date.slice(8)}</b><small>${D3[r.wd]}</small></span><i class="pk ${kl(r, C.dzis)}"></i><span class="m"><p class="b">${S.jestUrlop(r.status) ? ST[r.status] + ' · ' + hh(r.platne || 0) : r.status === 'L4' ? 'L4 – chorobowe' : g0(r.od) + ' – ' + g0(r.do)}</p><p class="s">${kl(r, C.dzis) === 'PO' ? '<span class="zle b">do potwierdzenia</span>' : [por(r.pora), r.platne && !S.jestUrlop(r.status) ? hh(r.platne) : ''].filter(Boolean).join(' · ')}${r.uw && r.uw !== ST[r.status] ? (r.pora ? ' · ' : '') + esc(r.uw) : ''}</p></span><span class="r b">${zl(r.netto)}</span></button>`;

const gm = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`;
let zywa = null; // id zmiany pokazywanej teraz jako trwająca
function eHero() {
  const t = new Date(), c = C, L = S.trwa(c, t); zywa = L && L.r.id;
  const prz = r => `<div class="rz"><button class="kn" data-a="tak" data-v="${esc(r.id)}">✓ Przepracowana</button><button class="kn d" data-a="inne" data-v="${esc(r.id)}">Inne godziny</button></div>`;
  if (L) { const r = L.r, p = Math.floor(L.cz * 100);
    return `<section class="hero"><p class="s">Jesteś na zmianie · ${por(r.pora)}${r.uw ? ' · ' + esc(r.uw) : ''}</p><p class="g">${g0(r.od)} – ${g0(r.do)}</p>
    <div class="pas zm" role="progressbar" aria-label="Postęp zmiany" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p}"><i id="lvP" style="width:${L.cz * 100}%"></i></div>
    <div class="li"><span class="s">Minęło<b id="lvM">${gm(L.min)}</b></span><span class="s">Zostało<b id="lvZ">${gm(L.zost)}</b></span><span class="s">Postęp<b id="lvC">${p}%</b></span></div>
    <p class="s" style="margin-top:12px">Cała zmiana: ${hh(r.platne || 0)} płatne · ≈ ${zl(r.netto)} netto</p>${r.status === 'NIE' ? prz(r) : ''}</section>`; }
  const n = c.nast; if (!n) return `<section class="hero"><p class="g" style="font-size:24px">Brak zaplanowanych zmian</p><p class="s">Dodaj grafik na kolejny miesiąc.</p><div class="rz"><button class="kn" data-a="grafik">Dodaj grafik</button></div></section>`;
  const za = S.diffD(n.date, c.dzis), g = String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0'), po = za < 0 || (za === 0 && n.do && n.do > n.od && g >= n.do);
  return `<section class="hero"><p class="s">${po ? 'Czeka na potwierdzenie' : 'Najbliższa zmiana'} · ${za === 0 ? 'dziś' : za === 1 ? 'jutro' : za > 0 ? 'za ' + za + ' dni' : dl(n.date)}</p><p class="g">${g0(n.od)} – ${g0(n.do)}</p><p>${dt(n.date)}, ${dl(n.date)} · ${por(n.pora)}${n.uw ? ' · ' + esc(n.uw) : ''}</p>
    <div class="li"><span class="s">Płatne<b>${hh(n.platne || 0)}</b></span><span class="s">Brutto<b>${zl(n.brutto)}</b></span><span class="s">Netto ≈<b>${zl(n.netto)}</b></span></div>${prz(n)}</section>`;
}
// odświeżanie postępu zmiany bez przerysowywania ekranu
function tyk() {
  if (document.hidden || U.t !== 'start' || !$('#hero')) return;
  if (dzis() !== ost) { if (!form) { ost = dzis(); rys(); } return; }
  const L = S.trwa(C, new Date()), x = $('#lvP');
  if (L && x && zywa === L.r.id) { const p = Math.floor(L.cz * 100); x.style.width = L.cz * 100 + '%'; x.parentNode.setAttribute('aria-valuenow', p); $('#lvM').textContent = gm(L.min); $('#lvZ').textContent = gm(L.zost); $('#lvC').textContent = p + '%'; }
  else { const h = eHero(); if ($('#hero').innerHTML !== h) $('#hero').innerHTML = h; }
}
function eStart() {
  if (pusty()) return ePowitanie();
  const c = C, m = c.by[c.mies], pm = c.by[S.addM(c.mies, -1)], rok = c.dzis.slice(0, 4); let o = '';
  const dd = S.diffD(c.dyspo, c.dzis);
  o += nagl('Zarobki', `${st.p.firma ? esc(st.p.firma) + ' · ' : ''}${dt(c.dzis)}, ${dlr(c.dzis)}`);
  if (c.zalegle.length) o += `<button class="al" data-a="dopotw"><span>Do potwierdzenia: ${c.zalegle.length} ${odm(c.zalegle.length, 'zmiana', 'zmiany', 'zmian')}</span><b>Pokaż</b></button>`;
  if (dd <= 3) o += `<div class="al"><span>Dyspozycyjność</span><b>${dd === 0 ? 'dziś deadline' : dd === 1 ? 'został 1 dzień' : 'zostały ' + dd + ' dni'}</b></div>`;
  if (c.ost.length) o += `<button class="al" data-a="ostrz"><span>Ostrzeżenia w danych: ${c.ost.length}</span><b>Sprawdź</b></button>`;
  if (c.u.pula == null) o += `<button class="al" data-a="pula" data-v="${rok}"><span>Brak puli urlopu na ${rok}</span><b>Wpisz</b></button>`;
  if (!st.kopia || st.zm >= 15 || (st.zm && S.diffD(c.dzis, st.kopia) > 30)) o += `<button class="al" data-a="kopia"><span>${st.kopia ? 'Dawno nie było kopii zapasowej' : 'Nie masz jeszcze kopii zapasowej'}</span><b>Zrób teraz</b></button>`;
  o += `<div id="hero">${eHero()}</div>`;
  const pz = pm && pm.przelew != null;
  o += `<section class="ka" style="margin-top:12px"><p class="s">${mies(c.mies)} · zarobione netto</p><p class="duze">${zl(m.netto)}</p><div class="pas"><i style="width:${m.calk ? Math.min(100, m.netto / m.calk * 100) : 0}%"></i></div>
    <p class="s">Z zaplanowanymi <b>${zl(m.calk)}</b> · zmiany ${m.odb} + ${m.zapl} · ${h1(m.godz + m.godzZ)}</p></section>
    <div class="dwa"><section class="ka"><p class="s">Zarobione razem</p><p class="sr">${zl(S.sum(c.M, x => x.netto))}</p><p class="s">${h1(S.sum(c.M, x => x.godz))}</p></section>
    <section class="ka"><p class="s">${pz || !pm || !pm.netto ? 'Ostatnia wypłata' : 'Czeka na wypłatę'}</p><p class="sr">${pm && (pz || pm.netto) ? zl(pz ? pm.przelew : pm.netto) : '–'}</p><p class="s ${pz && pm.kontrola !== 'OK' ? 'zle' : ''}">${pm && (pz || pm.netto) ? pz ? 'za ' + S.MC[+pm.m.slice(5) - 1].toLowerCase() + ' · ' + pm.kontrola : 'ok. ' + 10 + ' ' + S.MCD[+c.mies.slice(5) - 1] : ''}</p></section>
    <section class="ka"><p class="s">Urlop · zostało</p><p class="sr">${h1(c.u.zostalo)}</p><p class="s">≈ ${c.u.dni} ${odm(c.u.dni, 'dzień', 'dni', 'dni')} · na żądanie ${c.u.nz} z 4</p></section>
    <button class="ka kaB" data-a="dyspo" data-v="${c.dyspo.slice(0, 7)}"><p class="s">Dyspozycyjność</p><p class="sr">${dl(c.dyspo)}</p><p class="s">${dd ? 'za ' + dd + ' ' + odm(dd, 'dzień', 'dni', 'dni') : 'dziś'} · zmień</p></button></div>`;
  o += '<h2>Kalendarz</h2>' + kalendarz() + '<h2>Miesiąc po miesiącu</h2>' + tabMies(); return o;
}
const PORY = [['Ranek', 'ranek', 'ranki', 'ranków'], ['Międzyzmiana', 'międzyzmiana', 'międzyzmiany', 'międzyzmian'], ['Zamek', 'zamek', 'zamki', 'zamków']];
const ilePor = w => PORY.map(([k]) => w.filter(r => r.pora === k && r.do).length);
function tabPory() {
  const l = C.M.map(x => [x.m, ilePor(x.rows)]).filter(x => S.sum(x[1])).reverse(), sm = [0, 1, 2].map(i => S.sum(l, x => x[1][i]));
  return `<section class="ka"><table class="tb"><thead><tr><th>Miesiąc</th><th>🌅 Ranki</th><th>☀️ Między</th><th>🌙 Zamki</th></tr></thead><tbody>${l.map(([m, n]) => `<tr><td class="b">${mies(m, 1)}</td>${n.map(x => `<td>${x || '–'}</td>`).join('')}</tr>`).join('')}</tbody><tfoot><tr><td>Razem</td>${sm.map(x => `<td>${x}</td>`).join('')}</tr></tfoot></table><p class="s" style="margin-top:10px">Razem z zaplanowanymi. Ranek zaczyna się przed ${g0(st.p.granicaRano)}, zamek kończy się od ${g0(st.p.granicaZamek)} (w niedzielę od ${g0(st.p.granicaZamekNd)}), reszta to międzyzmiany.</p></section>`;
}
function kalendarz() {
  const m = U.km || C.mies, d1 = m + '-01', x = C.by[m], map = {}, wd = S.dzienWyplaty(m), dy = S.dyspoW(st.p, m), pm = C.by[S.addM(m, -1)]; C.rows.forEach(r => { if (r.m === m) map[r.date] = r; });
  let o = `<section class="ka"><div class="nag"><button class="st" data-a="km" data-v="-1" aria-label="Poprzedni miesiąc">‹</button><button data-a="km" data-v="0"><b>${mies(m)}</b><br><span class="s">${x ? `${x.odb + x.zapl} ${odm(x.odb + x.zapl, 'zmiana', 'zmiany', 'zmian')} · ≈ ${zl(x.calk, 0)}` : 'brak wpisów'}</span></button><button class="st" data-a="km" data-v="1" aria-label="Następny miesiąc">›</button></div>${x && S.sum(ilePor(x.rows)) ? `<div class="pory">${ilePor(x.rows).map((n, i) => `<span>${PE[PORY[i][0]]} <b>${n}</b> ${odm(n, ...PORY[i].slice(1))}</span>`).join('')}</div>` : ''}<div class="kal">${D3.map(d => `<small>${d}</small>`).join('')}${'<span></span>'.repeat(S.wd(d1))}`;
  for (let i = 1; i <= S.dim(m); i++) { const d = m + '-' + String(i).padStart(2, '0'), r = map[d];
    o += `<button class="dz ${r ? kl(r, C.dzis) : S.swieto(d) || (S.wd(d) === 6 && !S.niedzieleHandlowe(+m.slice(0, 4)).includes(d)) ? 'sw' : ''} ${d === C.dzis ? 'dzis' : ''}" data-a="dzien" data-v="${d}" aria-label="${dl(d)}${r ? ', ' + ST[r.status] : ''}${d === wd ? ', wypłata' : ''}${d === dy ? ', deadline dyspozycyjności' : ''}">${d === wd || d === dy ? `<span class="zn" aria-hidden="true">${d === wd ? '💰' : ''}${d === dy ? '📝' : ''}</span>` : ''}${i}${r ? `<em>${S.jestUrlop(r.status) ? 'urlop' : r.status === 'L4' ? 'L4' : g0(r.od)}</em>` : ''}</button>`; }
  return o + `</div><div class="leg">${[['TAK', 'Odbyta'], ['NIE', 'Zaplanowana'], ['PO', 'Do potwierdzenia'], ['URLOP', 'Urlop'], ['L4', 'L4']].map(([k, l]) => `<span><i class="pk ${k}"></i>${l}</span>`).join('')}</div>
  <div class="term"><div><span>💰</span><span class="m"><b>${dl(wd)}</b><small>wypłata za ${S.MC[+S.addM(m, -1).slice(5) - 1].toLowerCase()}</small></span><span class="b">${pm && pm.przelew != null ? zl(pm.przelew) : pm && pm.calk ? '≈ ' + zl(pm.calk) : ''}</span></div>
  <div><span>📝</span><span class="m"><b>${dl(dy)}</b><small>dyspozycyjność na ${S.MC[+S.addM(m, 1).slice(5) - 1].toLowerCase()}</small></span><button class="zam" data-a="dyspo" data-v="${m}">Zmień</button></div></div></section>`;
}
function fDyspo(m) {
  const dom = S.dyspoW({ ...st.p, dyspoM: {} }, m);
  arkusz({ t: 'Deadline dyspozycyjności', op: `Dyspozycyjność na ${S.MC[+S.addM(m, 1).slice(5) - 1].toLowerCase()}. Zmiana dotyczy tylko tego miesiąca, domyślnie jest ${dl(dom)}.`, pola: [{ k: 'd', l: 'Data', t: 'date', v: S.dyspoW(st.p, m) }],
    ok: w => { if (!w.d) return 'Podaj datę.'; if (w.d.slice(0, 7) !== m) return `Wybierz dzień w miesiącu: ${mies(m).toLowerCase()}.`; zmien(s => { if (w.d === dom) delete s.p.dyspoM[m]; else s.p.dyspoM[m] = w.d; }, 'Dyspozycyjność: ' + dl(w.d)); } });
}
function tabMies() {
  const l = C.M.filter(x => x.rows.length || x.przelew != null).slice(-12);
  return `<section class="ka"><table class="tb"><thead><tr><th>Miesiąc</th><th>Zm.</th><th>Godz.</th><th>Netto</th><th>Przelew</th></tr></thead><tbody>${l.map(x => `<tr data-a="lupa" data-v="${x.m}"><td class="b">${mies(x.m, 1)}</td><td>${x.odb + x.zapl}</td><td>${nf(x.godz + x.godzZ, 1)}</td><td>${nf(x.calk)}</td><td class="${x.kontrola === 'OK' ? 'ok' : x.kontrola === 'SPRAWDŹ' ? 'zle b' : 's'}">${x.przelew == null ? 'czeka' : nf(x.przelew)}</td></tr>`).join('')}</tbody><tfoot><tr><td>Razem</td><td>${S.sum(l, x => x.odb + x.zapl)}</td><td>${nf(S.sum(l, x => x.godz + x.godzZ), 1)}</td><td>${nf(S.sum(l, x => x.calk))}</td><td>${nf(S.sum(l, x => x.przelew))}</td></tr></tfoot></table><p class="s" style="margin-top:10px">Netto razem z zaplanowanymi zmianami. Dotknij miesiąca, żeby zobaczyć szczegóły.</p></section>`;
}
const samodz = () => navigator.standalone || matchMedia('(display-mode: standalone)').matches;
function ePowitanie() {
  return nagl('Zarobki', 'Zmiany, wypłaty i urlop w telefonie') + (samodz() ? '' : `<div class="al"><span><b>Najpierw zainstaluj.</b> W Safari: Udostępnij → Do ekranu początkowego. Potem otwórz aplikację z ikony i dopiero tam zaimportuj plik – Safari i zainstalowana aplikacja mają osobne dane.</span></div>`) +
    `<section class="hero"><p class="g" style="font-size:24px">Przenieś dane z Excela</p><p class="s">Wybierz plik Zarobki.xlsm. Zostanie odczytany w telefonie i nigdzie nie jest wysyłany.</p><div class="rz"><button class="kn" data-a="import">Wybierz plik</button></div></section><div class="rz"><button class="kn d" data-a="odzera">Zacznij od zera</button></div><p class="s" style="margin-top:12px">Tym samym przyciskiem wczytasz kopię zapasową (.json). Wersja ${WER}.</p>`;
}
function eZmiany() {
  if (U.pod === 'grafik') return eGrafik();
  const f = U.f, l = f === 'plan' ? C.nie : C.rows.filter(r => r.status !== 'NIE').reverse(); let o = nagl('Zmiany', '', '<button class="dod" data-a="dodaj">+ Dodaj</button>'), m = '';
  o += `<div class="sg">${[['plan', 'Zaplanowane', C.nie.length], ['odb', 'Historia', C.rows.length - C.nie.length]].map(([k, t, n]) => `<button class="${f === k ? 'on' : ''}" data-a="filtr" data-v="${k}">${t} · ${n}</button>`).join('')}</div>`;
  if (!l.length) return o + `<div class="pusto">${f === 'plan' ? 'Brak zaplanowanych zmian. Dodaj grafik na kolejny miesiąc.' : 'Nie ma jeszcze wpisów.'}</div>`;
  for (const r of l) { if (r.m !== m) { o += `${m ? '</div>' : ''}<h2 style="display:flex;justify-content:space-between;align-items:baseline">${mies(r.m)}<span class="s">≈ ${zl(S.sum(l.filter(x => x.m === r.m), x => x.netto))}</span></h2><div class="lista">`; m = r.m; } o += wiersz(r); }
  return o + '</div><p class="s" style="margin-top:12px">Netto pojedynczych dni jest przybliżone. Dokładna suma miesiąca, z odzieżą i podatkiem, jest na ekranie Start.</p>';
}
function grSuma() {
  const m = U.gm, d = st.draft[m] || {}, ile = Object.keys(d).filter(k => grOK(d[k])); if (!ile.length) return { n: 0, t: 'Wpisz godziny przy dniach pracy.' };
  const q = symul(s => dodajGr(s, m)), r = q.rows.filter(x => ile.includes(x.date) && !C.rows.some(y => y.date === x.date));
  return { n: r.length, t: `${r.length} ${odm(r.length, 'dzień', 'dni', 'dni')} · ${h1(S.sum(r, x => x.platne))} · ≈ ${zl(S.sum(r, x => x.netto))} netto` };
}
const grOK = x => x && x.od && x.do && x.od !== x.do;
function dodajGr(s, m) { const d = s.draft[m] || {}; for (const k in d) { const x = d[k]; if (!grOK(x) || s.shifts.some(y => y.date === k)) continue; s.shifts.push({ id: nid(), date: k, od: x.od, do: x.do, dod: 0, status: 'NIE', uw: '', url: 0, prz: null }); } delete s.draft[m]; }
function eGrafik() {
  const m = U.gm = U.gm || S.addM(C.mies, 1), d = st.draft[m] || {};
  let o = nagl('Grafik', 'Puste dni = wolne', '<button class="zam" data-a="grzam">Zamknij</button>') + `<div class="nag"><button class="st" data-a="gm" data-v="-1" aria-label="Poprzedni miesiąc">‹</button><b>${mies(m)}</b><button class="st" data-a="gm" data-v="1" aria-label="Następny miesiąc">›</button></div>`;
  o += '<div class="lista"><div class="gr s"><span>Dzień</span><span style="text-align:center">Od</span><span style="text-align:center">Do</span></div>';
  for (let i = 1; i <= S.dim(m); i++) { const k = m + '-' + String(i).padStart(2, '0'), r = C.rows.find(x => x.date === k), x = d[k] || {}, sw = S.swieto(k) || (S.wd(k) === 6 && !S.niedzieleHandlowe(+m.slice(0, 4)).includes(k));
    o += `<div class="gr ${sw ? 'sw' : ''}"><b class="gd">${i}<small>${D3[S.wd(k)]}</small></b>${r ? `<span class="jest"><i class="pk ${kl(r, C.dzis)}"></i> ${r.od ? g0(r.od) + '–' + g0(r.do) + ' · ' : ''}${ST[r.status].toLowerCase()}</span>` : `<input type="time" aria-label="Od, ${dl(k)}" data-g="${k}" data-k="od" value="${esc(x.od)}"><input type="time" aria-label="Do, ${dl(k)}" data-g="${k}" data-k="do" value="${esc(x.do)}">`}</div>`; }
  const q = grSuma(); return o + `</div><div class="przy"><p id="grs">${q.t}</p><div class="rz"><button class="kn" data-a="grdodaj" id="grb" ${q.n ? '' : 'disabled'}>Dodaj do zmian</button><button class="kn d" style="flex:.6" data-a="grcz">Wyczyść</button></div></div>`;
}
document.addEventListener('change', e => { const x = e.target.closest('[data-g]'); if (!x) return; const { g, k } = x.dataset, m = g.slice(0, 7), d = st.draft[m] = st.draft[m] || {}, y = d[g] = d[g] || {}; y[k] = x.value; zapisz(); const q = grSuma(); $('#grs').textContent = q.t; $('#grb').disabled = !q.n; });

function eWyplaty() {
  const l = C.M.filter(x => x.przelew != null || x.rows.length).reverse(), z = l.filter(x => x.kontrola === 'SPRAWDŹ').length, cz = l.filter(x => x.przelew == null && x.m <= C.mies), dom = (cz[cz.length - 1] || { m: C.mies }).m;
  const wyp = m => { const d = S.dzienWyplaty(S.addM(m, 1)); return d < C.dzis ? 'termin minął ' + dl(d) : 'ok. ' + dl(d); };
  const w = x => { const pl = x.przelew == null, gr = pl && x.zapl > 0, n = x.odb + x.zapl;
    return `<button class="w" data-a="${pl && x.m >= C.mies ? 'lupa' : 'przelew'}" data-v="${x.m}"><span class="m"><p class="b">${mies(x.m)}</p><p class="s">${pl ? wyp(x.m) : `szacunek ${zl(x.netto)}${x.dataP ? ' · ' + dl(x.dataP) : ''}`}</p>${x.uwP ? `<p class="s">${esc(x.uwP)}</p>` : ''}</span><span class="r"><p class="b">${pl ? '≈ ' + zl(x.calk) : zl(x.przelew)}</p><p class="s ${x.kontrola === 'OK' ? 'ok' : x.kontrola === 'SPRAWDŹ' ? 'zle b' : ''}">${pl ? (gr ? `${n} ${odm(n, 'zmiana', 'zmiany', 'zmian')}` : 'czeka') : `${x.kontrola} · ${zn(x.rozn)}${zl(Math.abs(x.rozn))}`}</p></span></button>`; };
  const bl = (t, q) => q.length ? `<h2>${t}</h2><div class="lista">${q.map(w).join('')}</div>` : '';
  return nagl('Wypłaty', z ? `${z} do sprawdzenia` : l.some(x => x.przelew != null) ? 'Wszystkie przelewy się zgadzają' : 'Porównanie przelewów z szacunkiem') + `<div class="rz" style="margin:0 0 14px"><button class="kn" data-a="przelew" data-v="${dom}">+ Przelew</button></div>` +
    (l.length ? bl('Nadchodzące', l.filter(x => x.przelew == null).reverse()) + bl('Otrzymane', l.filter(x => x.przelew != null)) + `<p class="s" style="margin-top:12px">OK = różnica do ${pr(st.p.tol)}. SPRAWDŹ = zajrzyj na pasek: premia, potrącenie albo błąd.</p>` : '<div class="pusto">Miesiące pojawią się tu, gdy dodasz zmiany.</div>');
}
const max1 = (a, f) => Math.max(1e-9, ...a.map(f));
function eStat() {
  if (!C.tak.length) return nagl('Statystyki') + '<div class="pusto">Statystyki pojawią się po pierwszej przepracowanej zmianie.</div>';
  const s = S.staty(C), r = s.rek, F = s.prog, k = (t, a, b) => `<section class="ka"><p class="s">${t}</p><p class="sr">${a}</p><p class="s">${b}</p></section>`;
  const mt = max1(s.tyg12, x => x.h + x.z), mz = C.M.filter(x => x.calk || x.przelew).slice(-12), mm = max1(mz, x => Math.max(x.netto, x.przelew || 0)), md = max1(s.dni, x => x.h), mp = max1(s.pory, x => x.h);
  let o = nagl('Statystyki', `Ten tydzień: ${h1(s.ten.h)} · ${zn(s.ten.pr)}${nf(Math.abs(s.ten.pr) * 100, 0)}% vs średnia z 8 tyg.`);
  o += `<section class="ka"><p class="s">Prognoza netto do końca roku</p><p class="duze">${zl(F.razem)}</p><p class="s">zarobione ${zl(F.zar, 0)} + w grafiku ${zl(F.graf, 0)} + szacunek ${zl(F.szac, 0)}</p><div style="margin-top:10px">${poz('Tempo z 8 tygodni', zl(F.mies, 0) + ' / mies.')}${poz('Tempo roczne', zl(F.rok, 0))}</div></section>`;
  o += '<h2>Godziny tygodniowo</h2>' + `<section class="ka"><div class="wy">${s.tyg12.map((x, i) => `<div><small>${x.h + x.z ? nf(x.h + x.z, 0) : ''}</small><span class="sl"><i style="height:${x.z / mt * 104}px;background:var(--p)"></i><i style="height:${x.h / mt * 104}px;background:var(--a)"></i></span><small>${i % 2 ? +x.od.slice(8) + '.' + x.od.slice(5, 7) : '&nbsp;'}</small></div>`).join('')}</div><div class="leg"><span><i class="pk TAK"></i>Odbyte</span><span><i class="pk NIE"></i>Zaplanowane</span><span>tydzień od dnia</span></div></section>`;
  o += '<h2>Netto i przelewy</h2>' + `<section class="ka"><div class="wy">${mz.map(x => `<div><small>${nf(x.netto, 0)}</small><span class="pr"><i style="height:${x.netto / mm * 104}px;background:var(--a)"></i><i style="height:${(x.przelew || 0) / mm * 104}px;background:var(--pr)"></i></span><small>${S.MC[+x.m.slice(5) - 1].slice(0, 3)}</small></div>`).join('')}</div><div class="leg"><span><i class="pk TAK"></i>Zarobione netto</span><span><i class="pk" style="background:var(--pr)"></i>Przelew</span></div></section>`;
  o += '<h2>Rekordy</h2><div class="dwa" style="margin:0">' + k('Najlepszy miesiąc', zl(r.mies.netto, 0), mies(r.mies.m)) + k('Najlepszy tydzień', h1(r.tyg.h), 'od ' + dl(r.tyg.od)) + k('Najdłuższa zmiana', hh(r.zm.platne || 0), dlr(r.zm.date)) + k('Najdłuższa seria', r.seria.seria + ' ' + odm(r.seria.seria, 'dzień', 'dni', 'dni'), 'od ' + dl(S.addD(r.seria.date, 1 - r.seria.seria))) + '</div>';
  const slup = (l, m) => l.map(x => `<div class="po"><span>${x.k}</span><div style="width:${x.h / m * 100}%"></div><span class="r">${h1(x.h)}</span></div>`).join('');
  o += '<h2>Dni tygodnia</h2><section class="ka">' + slup(s.dni, md) + '</section><h2>Pora zmiany</h2><section class="ka">' + slup(s.pory.map(x => ({ ...x, k: por(x.k) })), mp) + poz('Średnio zmian w tygodniu', nf(s.zmTyg, 1)) + poz('Suma dodatków i premii', zl(s.dod)) + poz('Wynagrodzenie za urlop (brutto)', zl(s.urlBr)) + poz('Współczynnik netto', nf(C.wspNetto, 3)) + '</section>';
  const mc = i => S.MC[i - 1].toLowerCase();
  o += '<h2>Ranki, międzyzmiany i zamki</h2>' + tabPory() + '<h2>Semestr i wakacje</h2><div class="dwa" style="margin:0">' + k('Semestr', h1(s.sem.h) + ' / tydz.', zl(s.sem.n) + ' netto') + k('Wakacje', h1(s.wak.h) + ' / tydz.', zl(s.wak.n) + ' netto') + `</div><p class="s" style="margin-top:8px">Wakacje: ${mc(st.p.wakOd)} – ${mc(st.p.wakDo)}.</p>`;
  o += '<h2>Zarobki wg roku</h2>' + s.lata.map(x => `<section class="ka"><h3>${x.y}</h3>${poz('Zarobione netto', zl(x.netto))}${poz('Z zaplanowanymi', zl(x.calk))}${poz('Brutto', zl(x.brutto))}${poz('Zmiany · godziny', x.zm + ' · ' + h1(x.h))}${poz('Urlop', h1(x.url))}${poz('Średnio na miesiąc', zl(x.sr))}</section>`).join('');
  o += '<h2>Opłacalność wg długości</h2><section class="ka"><table class="tb"><thead><tr><th>Długość</th><th>Zmiany</th><th>Netto</th><th>zł/h</th><th>Płatne</th></tr></thead><tbody>' + s.dl.filter(x => x.zm).map(x => `<tr><td class="b">${x.k}</td><td>${x.zm}</td><td>${nf(x.n, 0)}</td><td>${nf(x.zlh)}</td><td>${pr(x.pl)}</td></tr>`).join('') + '</tbody></table><p class="s" style="margin-top:10px">zł/h liczone za cały czas w pracy, razem z przerwą.</p></section>';
  const lm = U.lm || C.mies, L = S.lupa(C, lm), kol = ['--a', '--p', '--url', '--l4'], sn = Math.max(1e-9, S.sum(L.l, x => x.n)), opc = C.M.map(x => x.m).reverse();
  o += `<h2 id="lupa">Miesiąc pod lupą</h2><section class="ka"><label class="f"><select data-lupa aria-label="Miesiąc">${opc.map(x => `<option value="${x}"${x === lm ? ' selected' : ''}>${mies(x)}</option>`).join('')}</select></label><p class="duze">${zl(L.x.calk)}</p><p class="s">brutto ${zl(L.x.br)} · ${h1(L.h)}</p><div class="pas" style="background:var(--l)">${L.l.map((x, i) => `<i style="width:${x.n / sn * 100}%;background:var(${kol[i]})"></i>`).join('')}</div>${L.l.filter(x => x.dni).map(x => `<div class="wi"><span><i class="pk" style="background:var(${kol[L.l.indexOf(x)]})"></i> ${x.k}<br><span class="s">${x.dni} ${odm(x.dni, 'dzień', 'dni', 'dni')} · ${h1(x.h)} · brutto ${zl(x.br)}</span></span><span class="b">${zl(x.n)}</span></div>`).join('')}${poz('Odzież i podatek', zl(L.inne))}${poz('Przelew', L.x.przelew == null ? 'jeszcze nie ma' : zl(L.x.przelew), L.x.kontrola === 'SPRAWDŹ' ? 'zle' : '')}</section>`;
  return o;
}
const mt = (a, t, k = '') => `<button class="w mt ${k}" data-a="${a}"><span class="m b">${t}</span><span class="s">›</span></button>`;
const KAT = {
  kalk: ['Kalkulatory', '<rect x="5" y="3" width="14" height="18" rx="3"/><path d="M8.5 7.5h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01"/>', [['kurl', 'Urlop'], ['ketat', 'Etat i ponadwymiar']]],
  dane: ['Dane', '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3"/>', [['kopiaM', 'Kopia zapasowa'], ['import', 'Importuj plik'], ['icsM', 'Eksport do kalendarza'], ['csvM', 'Eksport do Excela'], ['ostrz', 'Kontrola danych']]],
  ust: ['Ustawienia', '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>', [['ustawki', 'Stawki godzinowe'], ['uskl', 'Składki i podatek'], ['unetto', 'Sposób liczenia netto'], ['upula', 'Pula urlopu'], ['upraca', 'Praca i przerwy'], ['uinne', 'Dyspozycyjność, L4, kalendarz']]],
  app: ['Aplikacja', '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.5h.01"/>', [['oapp', 'O aplikacji'], ['wyczysc', 'Usuń wszystkie dane', 'x']]]
};
function eWiecej() {
  const k = KAT[U.pod];
  if (k) return nagl(k[0], '', '<button class="zam" data-a="kat" data-v="">Wróć</button>') + '<div class="lista">' + k[2].map(x => mt(...x)).join('') + '</div>';
  return nagl('Więcej') + '<div class="kaf">' + Object.entries(KAT).map(([v, [t, i]]) => `<button data-a="kat" data-v="${v}"><svg viewBox="0 0 24 24" aria-hidden="true">${i}</svg>${v === 'app' ? `<small>v${WER}</small>` : ''}<b>${t}</b></button>`).join('') + '</div>';
}
function fUst(t, pola, op, spr) { arkusz({ t, op, pola: pola.map(f => ({ ...f, v: f.pc ? st.p[f.k] * 100 : st.p[f.k] === true ? '1' : st.p[f.k] === false ? '' : st.p[f.k] })), ok: w => { for (const f of pola) if (f.t === 'num' && !f.op && !(w[f.k] >= 0)) return `Popraw pole „${f.l}”.`; const b = spr && spr(w); if (b) return b; zmien(s => pola.forEach(f => { s.p[f.k] = f.pc ? S.rnd(w[f.k] / 100, 6) : typeof st.p[f.k] === 'boolean' ? w[f.k] === '1' : f.lb ? +w[f.k] : w[f.k]; }), 'Zapisano ustawienia'); } }); }

// ---------- akcje ----------
const wynik = (t, h) => `<b>${t}</b><br>${h}`;
async function oznacz(id) {
  const r = C.rows.find(x => x.id === id), L = S.trwa(C, new Date()), uw = r.date > C.dzis ? 'Ta zmiana jeszcze się nie odbyła.' : L && L.r.id === id ? 'Ta zmiana jeszcze trwa.' : '';
  if (!await pytaj('Przepracowana?', `${S.DNI[r.wd]}, ${dl(r.date)} · <b>${g0(r.od)} – ${g0(r.do)}</b><br>Bezpłatna przerwa: ${r.przerwa ? nf(r.przerwa * 60, 0) + ' min' : 'brak'}<br>${hh(r.platne || 0)} płatne · ≈ ${zl(r.netto)} netto${uw ? `<br><b class="zle">${uw}</b>` : ''}`, 'Potwierdź')) return;
  zmien(s => { s.shifts.find(x => x.id === id).status = 'TAK'; }, () => `Przepracowana: ${dl(r.date)} · ${zl(C.rows.find(x => x.id === id).netto)} netto`);
}
async function udost(nazwa, typ, t) {
  const f = new File([t], nazwa, { type: typ });
  if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); return true; } catch (e) { if (e.name === 'AbortError') return false; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = nazwa; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3e4); return true;
}
const WER = 14;
function wczytajPlik() { const i = $('#plik'); i.value = ''; i.click(); }
function info(t, op, b) { const d = $('#pytanie'); d.onclick = d.onclose = null; d.innerHTML = `<form><div class="nag"><b>${esc(t)}</b></div><p>${esc(op)}</p>${b ? '<div class="rz"><button type="button" class="kn" id="infoOk">OK</button></div>' : ''}</form>`; if (!d.open) d.showModal(); d.tabIndex = -1; d.focus(); if (b) $('#infoOk').onclick = () => d.close(); }
async function plikWybrany(f) {
  try {
    info('Wczytuję plik…', `${f.name} · ${nf(f.size / 1024, 0)} KB`); await new Promise(r => setTimeout(r, 60));
    const b = await f.arrayBuffer(); if (!b.byteLength) throw new Error('Plik jest pusty. Jeśli leży w iCloud lub na Dysku Google, najpierw pobierz go na telefon.');
    const z = new Uint8Array(b, 0, Math.min(2, b.byteLength)); let n, pom = 0;
    if (z[0] === 0x50 && z[1] === 0x4B) { const r = await Excel.importuj(b); n = sprawdz(r.st); pom = r.pom; } else { let j; try { j = JSON.parse(new TextDecoder().decode(b)); } catch (e) { throw new Error('Nieobsługiwany plik. Wybierz Zarobki.xlsm albo kopię .json.'); } n = sprawdz(j); }
    const t = `${n.shifts.length} ${odm(n.shifts.length, 'wpis', 'wpisy', 'wpisów')}, ${n.pay.length} ${odm(n.pay.length, 'przelew', 'przelewy', 'przelewów')}`;
    $('#pytanie').close(); await new Promise(r => setTimeout(r, 30));
    if (!pusty() && !await pytaj('Zastąpić obecne dane?', `W pliku jest ${t}. Obecne dane w aplikacji (${st.shifts.length} wpisów) zostaną zastąpione.`, 'Zastąp')) return;
    popr = JSON.stringify(st); st = n; st.zm = 0; if (zapisz()) { U.t = 'start'; rys(1); toast(`Zaimportowano: ${t}${pom ? `. Wiersze do sprawdzenia: ${pom}` : ''}`, true); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); }
  } catch (e) { info('Nie udało się wczytać pliku', `${e.message || e} (${f.name}, wersja ${WER})`, 1); }
}
['change', 'input'].forEach(z => $('#plik').addEventListener(z, () => { const i = $('#plik'), f = i.files[0]; if (f && i.ost !== f) { i.ost = f; plikWybrany(f); } }));
const A = {
  tab: v => { $('#toast').classList.remove('on'); U.t = v; U.pod = null; rys(1); }, zamknij, cofnij: () => { if (popr) { st = JSON.parse(popr); popr = null; zapisz(); rys(); toast('Cofnięto'); } }, usunF: () => { const f = form.us; zamknij(); f(); },
  tak: oznacz, inne: v => fZmiana(C.rows.find(x => x.id === v), true), edytuj: v => pZmiana(C.rows.find(x => x.id === v)), edytujF: v => fZmiana(C.rows.find(x => x.id === v)), nowa: () => fZmiana(null), dzien: v => { const r = C.rows.find(x => x.date === v); r ? pZmiana(r) : fZmiana({ date: v, status: v < C.dzis ? 'TAK' : 'NIE' }); },
  km: v => { U.km = +v ? S.addM(U.km || C.mies, +v) : null; rys(); }, filtr: v => { U.f = v; rys(); }, dopotw: () => { U.t = 'zmiany'; U.f = 'plan'; rys(1); }, urlop: fUrlop, l4: fL4,
  dodaj: pDodaj, dyspo: fDyspo, grafik: () => { zamknij(); $('#toast').classList.remove('on'); U.t = 'zmiany'; U.pod = 'grafik'; rys(1); }, grzam: () => { U.pod = null; rys(1); }, gm: v => { U.gm = S.addM(U.gm, +v); rys(); },
  grcz: () => zmien(s => { delete s.draft[U.gm]; }, 'Wyczyszczono grafik'), grdodaj: () => { const n = grSuma().n; zmien(s => { dodajGr(s, U.gm); }, `Dodano dni: ${n}`); U.pod = null; U.f = 'plan'; rys(1); },
  przelew: fPrzelew, lupa: v => { U.t = 'stat'; U.lm = v; rys(1); $('#lupa') && $('#lupa').scrollIntoView(); },
  ostrz: () => { arkusz({ t: 'Kontrola danych', b: 'Zamknij', pola: [], ok: () => {} }); $('#pod').hidden = false; $('#pod').innerHTML = C.ost.length ? C.ost.map(o => `<button type="button" class="w" style="padding:6px 0" data-a="ostrzE" data-v="${esc(o.id)}"><span class="m"><b>${dlr(o.date)}</b><br>${esc(o.t)}</span><span>›</span></button>`).join('') : 'Brak ostrzeżeń: daty, godziny, święta i niedziele niehandlowe się zgadzają.'; }, ostrzE: v => A.edytuj(v),
  kopia: async () => { const k = st.kopia, z = st.zm; st.kopia = C.dzis; st.zm = 0; if (await udost(`zarobki-kopia-${C.dzis}.json`, 'application/json', JSON.stringify(st))) { zapisz(); rys(); toast('Kopia gotowa'); } else { st.kopia = k; st.zm = z; } },
  csv: () => { if (!C.rows.length) return toast('Nie ma jeszcze wpisów do eksportu.'); const n = x => x == null || x === '' ? '' : String(S.rnd(x, 2)).replace('.', ','), t = x => { x = String(x || ''); if (/^[=+\-@]/.test(x)) x = "'" + x; return /[;"\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; };
    udost(`zarobki-zmiany-${C.dzis}.csv`, 'text/csv', '\ufeff' + [['Data', 'Dzień', 'Od', 'Do', 'Godziny', 'Przerwa', 'Płatne h', 'Stawka', 'Dodatki', 'Brutto', 'Netto', 'Status', 'Uwagi']].concat(C.rows.map(r => [r.date, S.DNI[r.wd], r.od || '', r.do || '', n(r.godz), n(r.przerwa), n(r.platne), n(r.stawka), n(r.dod), n(r.brutto), n(r.netto), ST[r.status], t(r.uw)])).map(r => r.join(';')).join('\r\n')); },
  ics: () => { const x = S.ics(C, new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z'); x.n ? udost('grafik-zmiany.ics', 'text/calendar', x.t) : toast('Brak zaplanowanych zmian od dziś.'); }, kat: v => { U.pod = v || null; rys(1); }, import: wczytajPlik,
  kopiaM: () => arkusz({ t: 'Kopia zapasowa', b: 'Zapisz kopię', op: `${st.kopia ? 'Ostatnia kopia: ' + dlr(st.kopia) + '.' : 'Nie masz jeszcze żadnej kopii.'}<br>Wybierz „Zachowaj w Plikach” → iCloud Drive. Plik zawiera wszystkie dane i odtworzysz je przez „Importuj plik”.`, pola: [], ok: () => { zamknij(); A.kopia(); } }),
  icsM: () => { const n = C.nie.filter(r => r.date >= C.dzis).length; arkusz({ t: 'Eksport do kalendarza', b: 'Eksportuj', op: `${n} ${odm(n, 'zaplanowana zmiana', 'zaplanowane zmiany', 'zaplanowanych zmian')} od dziś, z przypomnieniem godzinę wcześniej (plik .ics).`, pola: [], ok: () => { zamknij(); A.ics(); } }); },
  csvM: () => arkusz({ t: 'Eksport do Excela', b: 'Eksportuj', op: 'Wszystkie zmiany w jednej tabeli (plik .csv).', pola: [], ok: () => { zamknij(); A.csv(); } }),
  oapp: () => arkusz({ t: 'O aplikacji', b: 'Zamknij', op: `Wersja ${WER}.<br><br>Dane są zapisane tylko na tym urządzeniu. Usunięcie aplikacji z ekranu początkowego je kasuje, dlatego rób kopie.<br><br>Kwoty to szacunki – rozstrzyga pasek.`, pola: [], ok: () => {} }),
  wyczysc: async () => { if (await pytaj('Usunąć wszystkie dane?', 'Znikną zmiany, przelewy i ustawienia. Bez kopii zapasowej nie da się ich później odzyskać.', 'Usuń')) { popr = JSON.stringify(st); st = S.domyslne(); zapisz(); U.t = 'start'; rys(1); toast('Usunięto dane', true); } },
  odzera: () => arkusz({ t: 'Zacznij od zera', b: 'Zaczynamy', op: 'Resztę ustawień znajdziesz później w zakładce Więcej.', pola: [{ k: 'kw', l: 'Stawka brutto (zł/h)', t: 'num' }, { k: 'od', l: 'Obowiązuje od', t: 'date', v: C.dzis.slice(0, 4) + '-01-01' }, { k: 'etat', l: 'Wymiar etatu', t: 'num', v: 1, h: 'np. 0,5 albo 0,3' }], ok: w => { if (!(w.kw > 0) || !w.od || !(w.etat > 0)) return 'Uzupełnij wszystkie pola.'; zmien(s => { s.p.stawki = [{ od: w.od, kw: w.kw }]; s.p.etat = w.etat; }, 'Gotowe – dodaj pierwszą zmianę'); } }),
  kurl: () => arkusz({ t: 'Kalkulator urlopu', b: 'Zamknij', op: `Możesz wziąć jeszcze ${C.u.dni} ${odm(C.u.dni, 'dzień', 'dni', 'dni')} (${h1(C.u.zostalo)}). Dzień = ${hh(C.u.dzien)} · ${zl(C.u.stawka)} brutto / h.`, pola: [[{ k: 'a', l: 'Pierwszy dzień', t: 'date', v: C.dzis }, { k: 'b', l: 'Ostatni dzień', t: 'date', v: S.addD(C.dzis, 4) }]], pod: w => { if (!w.a || !w.b || w.b < w.a || S.diffD(w.b, w.a) > 366) return ''; const x = S.kalkUrlop(C, S.dniRobocze(w.a, w.b)); return wynik(`${x.dni} ${odm(x.dni, 'dzień', 'dni', 'dni')} urlopu · ${h1(x.h)}`, `≈ ${zl(x.n)} netto (${zl(x.br)} brutto)<br>Zostanie: ${h1(x.zost)}`); }, ok: () => {} }),
  ketat: () => arkusz({ t: 'Etat i ponadwymiar', b: 'Zamknij', pola: [{ k: 'm', l: 'Miesiąc', t: 'sel', o: Array.from({ length: 24 }, (_, i) => S.addM(C.mies, 3 - i)).map(m => [m, mies(m)]), v: C.mies }], pod: w => { const x = S.etat(C, w.m); return poz('Dni robocze', x.dni) + poz('Norma etatu', hh(x.norma)) + poz('Urlop', hh(x.url)) + poz('Do przepracowania', hh(x.doP)) + poz('Przepracowane + zaplanowane', hh(x.prze) + ' + ' + hh(x.zap)) + poz('W ramach etatu', hh(x.w)) + poz('Ponadwymiar', hh(x.nad)); }, ok: () => {} }),
  ustawki: () => { const l = st.p.stawki; arkusz({ t: 'Stawki godzinowe', op: l.length ? 'Dotychczas: ' + l.map(x => `${zl(x.kw)} od ${dlr(x.od)}`).join(', ') + '.<br>Przy podwyżce wpisz nową datę i stawkę. Ta sama data poprawia istniejący wpis.' : '', pola: [{ k: 'od', l: 'Obowiązuje od', t: 'date', v: l.length ? '' : C.dzis.slice(0, 4) + '-01-01' }, { k: 'kw', l: 'Stawka brutto (zł/h)', t: 'num' }], us: l.length > 1 && (() => zmien(s => { s.p.stawki.sort((a, b) => a.od < b.od ? -1 : 1).pop(); }, 'Usunięto najnowszą stawkę')), ok: w => { if (!w.od || !(w.kw > 0)) return 'Podaj datę i stawkę.'; zmien(s => { s.p.stawki = s.p.stawki.filter(x => x.od !== w.od).concat({ od: w.od, kw: w.kw }).sort((a, b) => a.od < b.od ? -1 : 1); }, 'Zapisano stawkę'); } }); },
  uskl: () => { const s = C.sk(C.dzis); arkusz({ t: 'Składki i podatek', op: 'Ta sama data poprawia obecne wartości, nowa data dodaje zmianę od tego dnia.', pola: [{ k: 'od', l: 'Obowiązuje od', t: 'date', v: s.od }, [{ k: 'zus', l: 'ZUS (%)', t: 'num', v: s.zus * 100 }, { k: 'zdrow', l: 'Zdrowotna (%)', t: 'num', v: s.zdrow * 100 }], { k: 'z', l: 'PIT', t: 'sel', o: [['', 'Liczony według stawki'], ['1', '0 zł – ulga dla młodych']], v: st.p.pitZero ? '1' : '' }, [{ k: 'pit', l: 'PIT (%)', t: 'num', v: s.pit * 100 }, { k: 'kup', l: 'Koszty (zł/mies.)', t: 'num', v: s.kup }], [{ k: 'ulga', l: 'Kwota zmn. podatek', t: 'num', v: s.ulga }, { k: 'ekw', l: 'Odzież (zł/mies.)', t: 'num', v: s.ekw }]], wid: (k, w) => !(w.z && (k === 'pit' || k === 'kup' || k === 'ulga')),
    ok: w => { if (!w.od || ['zus', 'zdrow', 'pit', 'kup', 'ulga', 'ekw'].some(k => !(w[k] >= 0))) return 'Uzupełnij wszystkie pola.'; zmien(q => { q.p.pitZero = !!w.z; q.p.skl = q.p.skl.filter(x => x.od !== w.od).concat({ od: w.od, zus: S.rnd(w.zus / 100, 6), zdrow: S.rnd(w.zdrow / 100, 6), pit: S.rnd(w.pit / 100, 6), kup: w.kup, ulga: w.ulga, ekw: w.ekw }).sort((a, b) => a.od < b.od ? -1 : 1); }, 'Zapisano składki'); } }); },
  unetto: () => fUst('Sposób liczenia netto', [{ k: 'tryb', l: 'Metoda', t: 'sel', o: [['Wzór', 'Wzór – ZUS, zdrowotna, PIT, odzież'], ['Auto', `Auto – mediana z przelewów (${nf(C.wspAuto, 3)})`], ['Ręczny', 'Ręczny współczynnik']] }, { k: 'wspRecz', l: 'Współczynnik ręczny', t: 'num' }]),
  pula: v => A.upula(v), upula: v => { const y = +v || +C.dzis.slice(0, 4) + (C.u.pula != null ? 1 : 0), r = +C.dzis.slice(0, 4); arkusz({ t: 'Pula urlopu', op: 'Niewykorzystany urlop przechodzi na kolejny rok sam.', pola: [{ k: 'y', l: 'Rok', t: 'sel', o: [r - 1, r, r + 1, r + 2].map(x => [String(x), String(x)]), v: String(y) }, { k: 'h', l: 'Pula na rok (h)', t: 'num', v: st.p.pula[y] }], pod: w => { const l = C.u.lata[w.y]; return l ? `Zaległy: ${h1(l.zal)} · wykorzystany: ${h1(l.uzyte)}${l.pula != null ? ` · obecna pula: ${hh(l.pula)}` : ''}` : ''; }, ok: w => { if (!(w.h >= 0) || w.h == null) return 'Podaj liczbę godzin.'; zmien(s => { s.p.pula[w.y] = w.h; }, `Pula na ${w.y}: ${hh(w.h)}`); } }); },
  upraca: () => fUst('Praca i przerwy', [{ k: 'firma', l: 'Firma' }, { k: 'etat', l: 'Wymiar etatu', t: 'num', h: 'np. 0,3 = 3/10 etatu' }, { k: 'progPrzerwy', l: 'Przerwa, gdy zmiana dłuższa niż (h)', t: 'num' }, { k: 'dlPrzerwy', l: 'Bezpłatna przerwa (h)', t: 'num', h: '0,75 = 45 min' }, { k: 'granicaRano', l: 'Ranek – początek przed', t: 'time' }, { k: 'granicaZamek', l: 'Zamek – koniec od', t: 'time' }, { k: 'granicaZamekNd', l: 'Zamek w niedzielę – koniec od', t: 'time' }], '', w => !w.granicaRano || !w.granicaZamek || !w.granicaZamekNd ? 'Uzupełnij godziny.' : ''),
  uinne: () => fUst('Dyspozycyjność, L4, kalendarz', [{ k: 'dzDyspo', l: 'Domyślny deadline dyspozycyjności (dzień)', t: 'num', h: 'Deadline w jednym miesiącu zmienisz pod kalendarzem.' }, { k: 'tol', l: 'Tolerancja kontroli wypłat (%)', t: 'num', pc: 1 }, { k: 'stawkaUrlop', l: 'Stawka za h urlopu (zł brutto)', t: 'num', op: 1, h: `Puste = liczona sama (${zl(C.u.stawka)})` }, { k: 'procL4', l: 'Zasiłek L4 (%)', t: 'num', pc: 1 }, { k: 'wspL4', l: 'Współczynnik netto L4', t: 'num' }, { k: 'wakOd', l: 'Wakacje od', t: 'sel', lb: 1, o: S.MC.map((m, i) => [i + 1, m]) }, { k: 'wakDo', l: 'Wakacje do', t: 'sel', lb: 1, o: S.MC.map((m, i) => [i + 1, m]) }, { k: 'nazwaKal', l: 'Nazwa zmian w kalendarzu' }], '', w => !(w.dzDyspo >= 1 && w.dzDyspo <= 31 && w.dzDyspo % 1 === 0) ? 'Dzień miesiąca musi być liczbą od 1 do 31.' : +w.wakOd > +w.wakDo ? 'Wakacje muszą się kończyć po rozpoczęciu.' : '')
};
document.addEventListener('click', e => { const x = e.target.closest('[data-a]'); if (x && A[x.dataset.a]) { e.preventDefault(); A[x.dataset.a](x.dataset.v); } });
document.addEventListener('change', e => { if (e.target.matches('[data-lupa]')) { U.lm = e.target.value; rys(); } });

// kliknięcie: element ugina się i sprężyście wraca (także ten narysowany na nowo)
document.addEventListener('touchstart', () => {}, { passive: true }); // Safari włącza :active dopiero z tym nasłuchem
document.addEventListener('click', e => {
  let x = e.target.closest('button,a.kn,tr[data-a]'); if (!x || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!x.isConnected && x.dataset.a) x = document.querySelector(`[data-a="${CSS.escape(x.dataset.a)}"][data-v="${CSS.escape(x.dataset.v || '')}"]`);
  if (!x || !x.offsetWidth) return;
  const k = 1 - Math.min(.09, 14 / x.offsetWidth);
  x.animate([{ scale: 1 }, { scale: k, offset: .28 }, { scale: 1 + (1 - k) * .4, offset: .62 }, { scale: 1 }], { duration: 380, easing: 'ease-out' });
  if (x.closest('nav')) x.querySelector('svg').animate([{ transform: 'scale(.75)' }, { transform: 'scale(1.22)', offset: .5 }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
});
const IK = { start: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', zmiany: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M8 3v4M16 3v4"/>', wyplaty: '<rect x="3" y="6" width="18" height="13" rx="3"/><circle cx="12" cy="12.5" r="2.5"/>', stat: '<path d="M5 20v-7M12 20V5M19 20v-10"/>', wiecej: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>' };
function rys(gora) {
  C = S.licz(st, dzis()); $('#ekran').innerHTML = { start: eStart, zmiany: eZmiany, wyplaty: eWyplaty, stat: eStat, wiecej: eWiecej }[U.t]();
  const ZAK = [['zmiany', 'Zmiany'], ['wyplaty', 'Wypłaty'], ['start', 'Start'], ['stat', 'Statystyki'], ['wiecej', 'Więcej']], n = $('#tab');
  if (!n.children.length) n.innerHTML = '<i class="soczewka" aria-hidden="true"></i>' + ZAK.map(([k, t]) => `<button data-a="tab" data-v="${k}"><svg viewBox="0 0 24 24" aria-hidden="true">${IK[k]}</svg>${t}</button>`).join('');
  n.querySelectorAll('button').forEach(b => { const w = b.dataset.v === U.t; b.classList.toggle('on', w); w ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); });
  n.style.setProperty('--i', ZAK.findIndex(z => z[0] === U.t));
  if (gora) { scrollTo(0, 0); n.classList.remove('mini'); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) $('#ekran').animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' }); }
}
// pasek zwija się przy przewijaniu w dół i wraca przy przewijaniu w górę
let py = 0; addEventListener('scroll', () => { const y = Math.max(0, scrollY), n = $('#tab'), dol = document.documentElement.scrollHeight - innerHeight - y < 40; if (y < 60 || dol) n.classList.remove('mini'); else if (y > py + 6) n.classList.add('mini'); else if (y < py - 6) n.classList.remove('mini'); py = y; }, { passive: true });
let ost = dzis(); document.addEventListener('visibilitychange', () => { if (!document.hidden && dzis() !== ost && !form) { ost = dzis(); rys(); } else tyk(); });
setInterval(tyk, 15000);
wczytaj(); rys();
if ('serviceWorker' in navigator && navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener('controllerchange', () => { if (!form && !$('#pytanie').open) location.reload(); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
