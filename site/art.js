/* Drawings built from repeated parts: destinations, tins, train, skyline and the home poster. */
const DEST = [
  { name: 'Dadar', hi: 'दादर', c: '#e2381f' }, { name: 'Churchgate', hi: 'चर्चगेट', c: '#8a5a33' },
  { name: 'Andheri', hi: 'अंधेरी', c: '#2f62d9' }, { name: 'Bandra', hi: 'वांद्रे', c: '#ee6fa4' },
  { name: 'Borivali', hi: 'बोरिवली', c: '#3f9b35' }, { name: 'Kurla', hi: 'कुर्ला', c: '#f58420' },
  { name: 'Thane', hi: 'ठाणे', c: '#7a3fb0' }, { name: 'Byculla', hi: 'भायखळा', c: '#3a3230' },
  { name: 'Vashi', hi: 'वाशी', c: '#f5cf2b' }];
const markInk = i => i === 8 ? '#8f7200' : DEST[i].c;
const Art = {
  tin: i => i < 0
    ? '<svg class="body" style="color:#d9b98a"><use href="#tin"/></svg><svg class="body" viewBox="0 0 100 46"><path d="M4 20Q30 12 50 24T96 18M34 44Q46 30 50 24Q56 34 66 44" fill="none" stroke="#1d1512" stroke-width="2.200"/><path d="M50 24Q34 8 40 5T50 24Q62 6 66 10T50 24Z" fill="#e2381f" stroke="#1d1512" stroke-width="2.200"/></svg>'
    : `<svg class="body" style="color:${DEST[i].c}"><use href="#tin"/></svg><svg class="mark" style="--c:${markInk(i)}"><use href="#m${i}"/></svg>`,
  chip: i => `<svg viewBox="0 0 24 24" style="background:#fff8e6;color:${markInk(i)}"><use href="#m${i}"/></svg>`,
  rack: cap => {
    const top = cap === 4 ? 66 : 158, k = '#1d1512';
    return `<svg viewBox="0 0 126 276" aria-hidden="true">
<ellipse cx="66" cy="270" rx="58" ry="6" fill="#084f54"/>
<rect class="slot" x="2" y="${top - 6}" width="122" height="${262 - top}" rx="10" fill="#fff8e6" fill-opacity=".2" stroke="#f7b718" stroke-width="4"/>
<g stroke="${k}" stroke-width="2.600" fill="#dfe6e9"><rect x="5" y="${top}" width="7" height="${254 - top}" rx="3"/><rect x="114" y="${top}" width="7" height="${254 - top}" rx="3"/>
${cap === 4 ? '<path d="M3 252H123L117 265H9Z"/>' : '<path d="M1 251H125V263H1Z" fill="#c98544"/><circle cx="26" cy="264" r="8.500" fill="#e2381f"/><circle cx="100" cy="264" r="8.500" fill="#e2381f"/>'}</g>
<use class="lid" href="#lid" y="10" width="126" height="60"/></svg>`;
  },
  train: (i, side = 2) => {
    const c = i == null ? '#0d7377' : DEST[i].c, k = '#1d1512'; let s = '';
    const win = (x, w, who) => `<rect x="${x}" y="62" width="${w}" height="50" rx="5" fill="#5b1a10"/>${who ? `<circle cx="${x + w / 2}" cy="97" r="13" fill="#a5643a"/><path d="M${x + w / 2 - 14} 90Q${x + w / 2} 70 ${x + w / 2 + 14} 90Z" fill="#fff8e6"/><path d="M${x + w / 2 - 6} 101q6 6 12 0" stroke="${k}" stroke-width="3" fill="none"/>` : ''}<path d="M${x} 78h${w}M${x} 95h${w}" stroke="#dfe6e9" stroke-width="2.500"/><rect x="${x}" y="62" width="${w}" height="50" rx="5" fill="none" stroke="${k}" stroke-width="3.500"/>`;
    for (let n = -side; n <= side; n++) {
      const x = 750 + n * 420 - 205;
      s += `<rect x="${x}" y="40" width="410" height="130" rx="12" fill="#e2381f" stroke="${k}" stroke-width="4"/><path d="M${x + 6} 40Q${x + 12} 27 ${x + 30} 27H${x + 380}Q${x + 398} 27 ${x + 404} 40Z" fill="#dfe6e9" stroke="${k}" stroke-width="4"/>
<rect x="${x + 2}" y="121" width="406" height="19" fill="${c}"/><path d="M${x} 121h410M${x} 140h410" stroke="${k}" stroke-width="3"/><rect x="${x + 2}" y="150" width="406" height="18" fill="#a92312"/>
${win(x + 22, 48, n % 2)}${win(x + 80, 48, 0)}${win(x + 282, 48, !(n % 2))}${win(x + 340, 48, 0)}
<rect x="${x + 148}" y="58" width="114" height="112" fill="#5b1a10" stroke="${k}" stroke-width="4"/><rect x="${x + 202}" y="58" width="6" height="112" fill="#dfe6e9" stroke="${k}" stroke-width="2"/>
<g fill="${k}"><circle cx="${x + 70}" cy="178" r="15"/><circle cx="${x + 120}" cy="178" r="15"/><circle cx="${x + 290}" cy="178" r="15"/><circle cx="${x + 340}" cy="178" r="15"/></g>`;
    }
    const name = i == null ? 'Any stop' : DEST[i].name, w = i == null ? 190 : 96 + name.length * 19;
    s += `<rect x="${750 - w / 2}" y="2" width="${w}" height="50" rx="7" fill="#f7b718" stroke="${k}" stroke-width="4"/>`;
    s += i == null ? `<text x="750" y="38" text-anchor="middle">${name}</text>` : `<circle cx="${750 - w / 2 + 28}" cy="27" r="18" fill="#fff8e6" stroke="${k}" stroke-width="3"/><svg x="${750 - w / 2 + 16}" y="15" width="24" height="24" style="color:${markInk(i)}"><use href="#m${i}"/></svg><text x="${750 + 20}" y="38" text-anchor="middle">${name}</text>`;
    return `<svg viewBox="0 0 1500 200" style="font:32px var(--sign);fill:${k}">${s}</svg>`;
  },
  skyline: () => {
    let a = ''; for (let i = 0; i < 9; i++) a += `<path d="M${40 + i * 80} 300V232a25 25 0 0 1 50 0V300Z M${40 + i * 80} 196V176a25 25 0 0 1 50 0V196Z"/>`;
    const tower = (x, h) => `<path d="M${x} 300V${h}H${x + 60}V300ZM${x - 6} ${h}H${x + 66}L${x + 52} ${h - 16}Q${x + 50} ${h - 52} ${x + 30} ${h - 66}Q${x + 10} ${h - 52} ${x + 8} ${h - 16}ZM${x + 28} ${h - 62}V${h - 92}H${x + 32}V${h - 62}Z"/>`;
    return `<svg viewBox="0 0 800 300"><g fill="#ee8a1d"><path d="M20 300V150H780V300ZM310 150V122H490V150Z"/><path d="M318 122Q322 44 400 32 478 44 482 122ZM396 36V4H404V36Z"/>${tower(20, 120)}${tower(720, 120)}${tower(225, 104)}${tower(515, 104)}</g><g fill="#f9c23a">${a}<circle cx="400" cy="92" r="19"/></g><path d="M400 92V79M400 92L409 96" stroke="#ee8a1d" stroke-width="4"/></svg>`;
  },
  poster: () => {
    const k = '#1d1512';
    const carrier = (x, base, tiers) => {
      const n = tiers.length, h = 34; let s = '';
      tiers.forEach((t, i) => { const y = base - h * (i + 1); s += `<svg x="${x}" y="${y}" width="74" height="34" viewBox="0 0 100 46" style="color:${DEST[t].c}"><use href="#tin"/></svg><circle cx="${x + 37}" cy="${y + 20}" r="9.500" fill="#fff8e6"/><svg x="${x + 30.5}" y="${y + 13.5}" width="13" height="13" style="color:${markInk(t)}"><use href="#m${t}"/></svg>`; });
      return s + `<svg x="${x - 9.6}" y="${base - h * n - 43}" width="93.200" height="44.400" viewBox="0 0 126 60"><use href="#lid"/></svg>`;
    };
    return `<svg viewBox="0 0 640 700" preserveAspectRatio="xMidYMax meet">
<path d="M92 700C96 560 150 490 246 470H394C490 490 544 560 548 700Z" fill="#fff8e6" stroke="${k}" stroke-width="6"/>
<path d="M430 480C500 500 540 570 545 697H452C462 610 452 540 430 480Z" fill="#e5cf9e"/>
<path d="M252 452H388V478Q320 560 252 478Z" fill="#7d4524" stroke="${k}" stroke-width="6"/>
<path d="M250 470L320 566L390 470L412 484L334 610H306L228 484Z" fill="#fff8e6" stroke="${k}" stroke-width="6" stroke-linejoin="round"/>
<path d="M320 612V700" stroke="${k}" stroke-width="5"/><g fill="${k}"><circle cx="334" cy="636" r="5"/><circle cx="334" cy="670" r="5"/></g>
<g stroke="${k}" stroke-width="6" stroke-linejoin="round"><path d="M100 640C56 540 60 420 104 322L172 340C158 420 168 480 214 526Z" fill="#fff8e6"/><path d="M540 640C584 540 580 420 536 322L468 340C482 420 472 480 426 526Z" fill="#e5cf9e"/>
<path d="M106 326C108 296 112 270 120 246H172C176 280 174 312 168 342Z" fill="#a5643a"/><path d="M534 326C532 296 528 270 520 246H468C464 280 466 312 472 342Z" fill="#8a4e2b"/></g>
<ellipse cx="238" cy="384" rx="17" ry="25" fill="#8a4e2b" stroke="${k}" stroke-width="6"/><ellipse cx="402" cy="384" rx="17" ry="25" fill="#8a4e2b" stroke="${k}" stroke-width="6"/>
<path d="M240 330H400V400C400 456 362 488 320 488S240 456 240 400Z" fill="#a5643a" stroke="${k}" stroke-width="6"/>
<path d="M372 332H397V400C397 452 364 482 326 485 366 462 380 404 372 332Z" fill="#8a4e2b"/>
<g fill="none" stroke="${k}" stroke-width="7" stroke-linecap="round"><path d="M264 358Q280 346 296 356M344 356Q360 346 376 358"/></g>
<ellipse cx="281" cy="379" rx="13" ry="12" fill="#fff8e6"/><ellipse cx="359" cy="379" rx="13" ry="12" fill="#fff8e6"/><circle cx="283" cy="380" r="7" fill="${k}"/><circle cx="357" cy="380" r="7" fill="${k}"/>
<path d="M320 376Q306 408 320 411Q331 412 334 405" fill="none" stroke="${k}" stroke-width="5" stroke-linecap="round"/>
<path d="M290 444Q320 470 350 444Q320 451 290 444Z" fill="#fff8e6" stroke="${k}" stroke-width="4"/>
<path d="M320 420C300 412 276 418 258 440C284 446 306 442 320 432C334 442 356 446 382 440C364 418 340 412 320 420Z" fill="${k}"/>
<path d="M228 338C226 296 244 272 268 266H372C396 272 414 296 412 338Q320 318 228 338Z" fill="#fff8e6" stroke="${k}" stroke-width="6" stroke-linejoin="round"/><path d="M372 269C392 276 407 298 408 333L376 328Q384 296 372 269Z" fill="#e5cf9e"/><path d="M236 308Q320 288 404 308" fill="none" stroke="${k}" stroke-width="4"/>
<path d="M250 252H390V270Q320 280 250 270Z" fill="#e2381f" stroke="${k}" stroke-width="6"/>
${carrier(44, 206, [6, 3])}${carrier(140, 206, [2, 0, 5])}${carrier(236, 206, [8, 4, 3, 0])}${carrier(332, 206, [0, 2, 6, 5])}${carrier(428, 206, [4, 8, 2])}${carrier(524, 206, [5, 3])}
<rect x="22" y="204" width="596" height="48" rx="5" fill="#c98544" stroke="${k}" stroke-width="6"/><path d="M25 236H615V249H25Z" fill="#94592a"/><path d="M25 226H615M130 207V250M510 207V250" stroke="${k}" stroke-width="4"/>
<g fill="#a5643a" stroke="${k}" stroke-width="5"><rect x="112" y="214" width="17" height="42" rx="8"/><rect x="128" y="212" width="17" height="44" rx="8"/><rect x="144" y="212" width="17" height="44" rx="8"/><rect x="160" y="215" width="16" height="40" rx="8"/><rect x="464" y="215" width="16" height="40" rx="8"/><rect x="479" y="212" width="17" height="44" rx="8"/><rect x="495" y="212" width="17" height="44" rx="8"/><rect x="511" y="214" width="17" height="42" rx="8"/></g>
</svg>`;
  }
};
