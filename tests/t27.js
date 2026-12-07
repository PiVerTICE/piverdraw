// t27 : activités intégrées (LearningApps, YouTube…) : lecture du code collé, nettoyage à l'import, cadre isolé qui suit le zoom,
// sélection (carte et poignées, pas de rotation), plein écran, hors ligne, export (carte + lien PDF), présentation
const H = require('./h.js');
const LA = '<iframe src="https://learningapps.org/watch?app=1450023" style="border:0px;width:100%;height:500px" allowfullscreen="true" webkitallowfullscreen="true" mozallowfullscreen="true"></iframe>';
(async () => {
  const T = await H(), { page, check } = T;
  const A = (f, a) => page.evaluate(f, a);
  // ---------- 1. Lecture de ce que l'enseignant colle ----------
  const parsed = await A(() => {
    const f = __piverdraw.embedSrc;
    return {
      la: f('<iframe src="https://learningapps.org/watch?app=1450023" style="border:0px;width:100%;height:500px" allowfullscreen="true"></iframe>'),
      single: f("<iframe width='560' src='https://www.geogebra.org/material/iframe/id/abc123'></iframe>"),
      amp: f('<iframe src="https://h5p.org/h5p/embed/617?a=1&amp;b=2"></iframe>'),
      view: f('https://learningapps.org/view1450023'),
      bare: f('learningapps.org/1450023'),
      disp: f('https://learningapps.org/display?v=pabc123'),
      yt: f('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10'),
      ytb: f('https://youtu.be/dQw4w9WgXcQ'),
      http: f('<iframe src="http://example.org/x"></iframe>'),
      proto: f('<iframe src="//example.org/y"></iframe>'),
      script: f('<script>alert(1)</script>'),
      div: f('<div onclick="x()">https://example.org</div>'),
      js: f('<iframe src="javascript:alert(1)"></iframe>'),
      data: f('<iframe src="data:text/html,<b>x</b>"></iframe>'),
      self: f(location.origin + '/index.html'),
      creds: f('https://user:pw@example.org/'),
      empty: f('   '),
    };
  });
  check('paste: LearningApps embed code → its address', parsed.la === 'https://learningapps.org/watch?app=1450023', parsed.la);
  check('paste: single quotes and &amp; decoded', parsed.single === 'https://www.geogebra.org/material/iframe/id/abc123' && parsed.amp === 'https://h5p.org/h5p/embed/617?a=1&b=2', parsed.single + ' ' + parsed.amp);
  check('paste: LearningApps share links converted to the embed address', parsed.view === 'https://learningapps.org/watch?app=1450023' && parsed.bare === 'https://learningapps.org/watch?app=1450023' && parsed.disp === 'https://learningapps.org/watch?v=pabc123', JSON.stringify([parsed.view, parsed.bare, parsed.disp]));
  check('paste: YouTube links → privacy-enhanced embed', parsed.yt === 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ' && parsed.ytb === parsed.yt, parsed.yt);
  check('paste: http and //host upgraded to https', parsed.http === 'https://example.org/x' && parsed.proto === 'https://example.org/y', parsed.http + ' ' + parsed.proto);
  check('paste: scripts, other HTML, javascript:, data:, own site, credentials, empty → refused', ['script', 'div', 'js', 'data', 'self', 'creds', 'empty'].every(k => parsed[k] === ''), JSON.stringify(parsed));

  // ---------- 2. Nettoyage à l'import (fichier .json piégé) ----------
  const norm = await A(() => {
    const p = __piverdraw.normalize({ pages: [{ objects: [
      { t: 'embed', id: 'ok1', x: 10, y: 20, w: 99999, h: 5, src: 'https://learningapps.org/watch?app=1', title: 'x'.repeat(200), rot: 1, onload: 'evil', html: '<script>' },
      { t: 'embed', id: 'bad1', x: 0, y: 0, w: 400, h: 300, src: 'javascript:alert(1)' },
      { t: 'embed', id: 'bad2', x: 0, y: 0, w: 400, h: 300, src: 'http://example.org' },
      { t: 'embed', id: 'bad3', x: 'a', y: 0, w: 400, h: 300, src: 'https://example.org' },
      { t: 'embed', id: 'bad4', x: 0, y: 0, w: 400, h: 300, src: location.origin + '/' },
      { t: 'embed', id: 'ok2', x: 0, y: 0, w: 400, h: 300, src: 'https://example.org/a', title: 42, locked: true },
    ] }] });
    return p.pages[0].objects;
  });
  const o1 = norm.find(o => o.id === 'ok1'), o2 = norm.find(o => o.id === 'ok2');
  check('import: only https embeds of another site kept', norm.length === 2 && !!o1 && !!o2, JSON.stringify(norm.map(o => o.id)));
  check('import: size clamped, title cut to 80, unknown and rot fields dropped', o1.w === 6000 && o1.h === 120 && o1.title.length === 80 && !('rot' in o1) && !('onload' in o1) && !('html' in o1), JSON.stringify(o1).slice(0, 200));
  check('import: non-text title dropped, locked kept', !('title' in o2) && o2.locked === true);

  // ---------- 3. Insertion par la boîte de dialogue ----------
  await page.click('#btnFile'); await page.click('[data-act="embed"]'); await page.waitForTimeout(100);
  check('dialog: opens from Fichier, Insert disabled while empty', await page.isVisible('#emCode') && await page.isDisabled('#emOk'));
  await page.fill('#emCode', '<script>alert(1)</script>'); await page.waitForTimeout(50);
  check('dialog: other code refused with a message', await page.isDisabled('#emOk') && /iframe/.test(await page.textContent('#emHint')));
  await page.fill('#emCode', LA); await page.waitForTimeout(50);
  check('dialog: embed code recognised', !(await page.isDisabled('#emOk')) && /LearningApps/.test(await page.textContent('#emHint')));
  await page.fill('#emTitle', 'Les fractions');
  const u0 = (await T.st()).undo; await page.click('#emOk'); await page.waitForTimeout(200);
  let objs = await T.objs(); const e = objs.find(o => o.t === 'embed');
  check('insert: one object, one undo step, title kept, tool = select', !!e && e.title === 'Les fractions' && e.src === 'https://learningapps.org/watch?app=1450023' && (await T.st()).undo === u0 + 1 && (await T.st()).tool === 'select');
  const fr = await A(() => { const f = document.querySelector('.emb iframe'), b = document.querySelector('.emb').getBoundingClientRect(); return { src: f && f.getAttribute('src'), sb: f && f.getAttribute('sandbox'), vis: getComputedStyle(document.querySelector('.emb')).visibility, w: b.width, h: b.height, top: b.top }; });
  check('frame: isolated iframe with the address, visible', fr.src === 'https://learningapps.org/watch?app=1450023' && /allow-scripts/.test(fr.sb) && !/allow-top-navigation/.test(fr.sb) && fr.vis === 'visible', JSON.stringify(fr));
  const geo = await A(() => { const v = __piverdraw.view(), o = __piverdraw.page().objects.find(q => q.t === 'embed'), c = document.getElementById('cv').getBoundingClientRect(), b = document.querySelector('.emb').getBoundingClientRect(), bar = Math.min(72, Math.max(32, o.h * .1));
    return { dx: b.left - (c.left + v.tx + o.x * v.z), dy: b.top - (c.top + v.ty + (o.y + bar) * v.z), dw: b.width - o.w * v.z }; });
  check('frame: placed exactly over the card body', Math.abs(geo.dx) < 1 && Math.abs(geo.dy) < 1 && Math.abs(geo.dw) < 1, JSON.stringify(geo));
  await page.click('#zIn'); await page.waitForTimeout(100);
  const fr2 = await A(() => document.querySelector('.emb').getBoundingClientRect().width);
  check('frame: follows the zoom', fr2 > fr.w * 1.2, fr.w + ' → ' + fr2);
  await page.click('#zFit'); await page.waitForTimeout(100);
  check('frame: no reload on zoom (same element, same src)', (await A(() => document.querySelectorAll('.emb iframe').length)) === 1);

  // ---------- 4. Sélection par la barre de titre : carte, poignées, pas de rotation ----------
  const barOf = () => A(() => { const o = __piverdraw.page().objects.find(q => q.t === 'embed'); return { x: o.x + o.w / 2, y: o.y + 10 }; });
  let barPt = await barOf();
  await T.click([barPt.x, barPt.y]);
  check('select: click on the title bar selects it', (await T.st()).sel === 1);
  const st = await A(() => ({ off: document.querySelector('.emb').classList.contains('off'), rot: document.getElementById('selRot').hidden, full: document.getElementById('selFull').hidden, open: document.getElementById('selOpen').hidden, lnk: document.getElementById('selLink').textContent.trim(), col: document.querySelector('[data-g="color"]').hidden }));
  check('select: frame hidden (card + handles shown), no rotate, Plein écran / Ouvrir / Modifier, no colours', st.off && st.rot && !st.full && !st.open && /Modifier/.test(st.lnk) && st.col, JSON.stringify(st));
  // déplacer, agrandir
  const before = (await T.objs()).find(o => o.t === 'embed');
  await T.drag([barPt.x, barPt.y], [barPt.x + 100, barPt.y + 50]);
  let after = (await T.objs()).find(o => o.t === 'embed');
  check('move by the title bar', Math.abs(after.x - before.x - 100) < 2 && Math.abs(after.y - before.y - 50) < 2);
  await T.drag([after.x + after.w, after.y + after.h], [after.x + after.w + 200, after.y + after.h + 100]);
  const big = (await T.objs()).find(o => o.t === 'embed');
  check('resize with the corner handle', big.w > after.w + 150 && big.h > after.h + 50 && !big.rot, JSON.stringify([after.w, after.h, big.w, big.h]));
  await T.drag([big.x + big.w, big.y + big.h], [big.x - 2000, big.y - 2000]);
  const small = (await T.objs()).find(o => o.t === 'embed');
  check('resize: never below the minimum size', small.w >= 160 && small.h >= 120, JSON.stringify([small.w, small.h]));
  await page.keyboard.press('ControlOrMeta+z'); await page.waitForTimeout(100);
  // rotation d'un groupe avec un trait : l'activité ne pivote pas
  await A(() => { __piverdraw.S.sel.clear(); });
  await page.click('[data-tool="pen"]'); await T.drag([200, 700], [400, 760]); await page.click('[data-tool="select"]');
  await page.keyboard.press('ControlOrMeta+a'); await page.waitForTimeout(80);
  check('mixed selection: rotate available', !(await page.isHidden('#selRot')));
  await page.click('#selRot'); await page.waitForTimeout(100);
  const rot = (await T.objs()).find(o => o.t === 'embed');
  check('mixed rotation: the activity moves but never gets an angle', !('rot' in rot));
  await page.keyboard.press('ControlOrMeta+z'); await page.waitForTimeout(80);
  await page.keyboard.press('Escape'); await page.waitForTimeout(80);
  check('deselect: live frame back', !(await A(() => document.querySelector('.emb').classList.contains('off'))));

  // ---------- 5. Plein écran ----------
  barPt = await barOf(); await T.click([barPt.x, barPt.y]); await page.click('#selFull'); await page.waitForTimeout(100);
  const fs = await A(() => { const b = document.querySelector('.emb').getBoundingClientRect(); return { full: document.querySelector('.emb').classList.contains('full'), w: b.width, h: b.height, W: innerWidth, H: innerHeight, bar: getComputedStyle(document.querySelector('.emb .embbar')).display, ttl: document.querySelector('.emb .embttl').textContent }; });
  check('full screen: covers the window, title bar with name', fs.full && fs.w === fs.W && fs.h === fs.H && fs.bar === 'flex' && fs.ttl === 'Les fractions', JSON.stringify(fs));
  await page.keyboard.press('Escape'); await page.waitForTimeout(80);
  check('full screen: Escape leaves it', !(await A(() => document.querySelector('.emb').classList.contains('full'))));
  await page.click('.emb .embfull'); await page.waitForTimeout(80);
  await page.click('.emb .embclose'); await page.waitForTimeout(80);
  check('full screen: title-bar button opens it, « Quitter » closes it', !(await A(() => document.querySelector('.emb').classList.contains('full'))));

  // ---------- 6. Export : carte avec QR code, lien cliquable dans le PDF ----------
  const ex = await A(async () => {
    const pg = __piverdraw.page(); await new Promise(r => setTimeout(r, 300));
    const { canvas } = __piverdraw.renderExport(pg, 1600, 1); const g = canvas.getContext('2d'), o = pg.objects.find(q => q.t === 'embed'), r = __piverdraw.exportRect(pg), s = canvas.width / r.w;
    const px = (x, y) => Array.from(g.getImageData(Math.round((x - r.x) * s), Math.round((y - r.y) * s), 1, 1).data);
    return { bar: px(o.x + o.w * .5, o.y + 5), qrZone: (() => { const d = g.getImageData(Math.round((o.x + o.w * .62 - r.x) * s), Math.round((o.y + o.h * .3 - r.y) * s), Math.round(o.w * .3 * s), Math.round(o.h * .5 * s)).data; let dark = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 60) dark++; return dark; })() };
  });
  check('export: card drawn (teal title bar)', ex.bar[0] < 40 && ex.bar[1] > 100 && ex.bar[2] > 100, JSON.stringify(ex.bar));
  check('export: QR code drawn on the card', ex.qrZone > 500, String(ex.qrZone));
  const pdfLinks = await A(async () => { const o = __piverdraw.page().objects.find(q => q.t === 'embed'); const out = __piverdraw.buildPDF([{ w: 100, h: 100, iw: 1, ih: 1, jpeg: new Uint8Array([0]), links: [{ url: o.src, x0: 0, y0: 0, x1: 10, y1: 10 }] }]); return (await out.text()).includes('/URI (https://learningapps.org/watch?app=1450023)'); });
  check('export PDF: the card is a clickable link', pdfLinks);
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 8000 }).catch(() => null), page.click('#btnFile').then(() => page.click('[data-act="pdfout"]'))]);
  check('export PDF: runs without error', !!dl && T.errors.length === 0, JSON.stringify(T.errors));

  // ---------- 7. Hors ligne ----------
  await T.ctx.setOffline(true); await page.evaluate(() => window.dispatchEvent(new Event('offline'))); await page.waitForTimeout(150);
  await A(() => { const d = JSON.parse(JSON.stringify(__piverdraw.serialize())); __piverdraw.loadProject(__piverdraw.normalize({ pages: [{ objects: [] }] })); __piverdraw.syncEmbeds(); __piverdraw.loadProject(__piverdraw.normalize(d)); });   // comme une ouverture de l'application sans connexion
  await page.waitForTimeout(200);
  const off = await A(() => { const m = document.querySelector('.emb .embmsg'), f = document.querySelector('.emb iframe'); return { msg: m && !m.hidden && m.textContent, noSrc: !f.getAttribute('src') }; });
  check('offline: message shown, no frame loaded', /hors ligne/.test(off.msg || '') && off.noSrc, JSON.stringify(off));
  await T.ctx.setOffline(false); await page.evaluate(() => window.dispatchEvent(new Event('online'))); await page.waitForTimeout(150);
  check('back online: frame loads', (await A(() => document.querySelector('.emb iframe').getAttribute('src'))) === 'https://learningapps.org/watch?app=1450023');

  // ---------- 8. Présentation, autre page, suppression ----------
  await page.click('#btnPresent'); await page.waitForTimeout(200);
  check('presentation: frame live', !(await A(() => document.querySelector('.emb').classList.contains('off'))));
  await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  await page.click('#pgAdd'); await page.waitForTimeout(100);
  check('other page: frame hidden but kept (activity state survives)', await A(() => { const e = document.querySelector('.emb'); return !!e && e.classList.contains('off'); }));
  await page.click('.thumb[data-i="0"]'); await page.waitForTimeout(100);
  await page.click('[data-tool="select"]'); barPt = await barOf(); await T.click([barPt.x, barPt.y]); await page.keyboard.press('Delete'); await page.waitForTimeout(100);
  check('delete: frame removed', (await A(() => document.querySelectorAll('.emb').length)) === 0);
  await page.screenshot({ path: 'shot-embed.png' });
  console.log('errors', JSON.stringify(T.errors)); await T.browser.close();

  // ---------- 9. Téléphone 360 px : menu, carte quand l'activité est trop petite ----------
  const M = await H({ viewport: { width: 360, height: 740 }, touch: true });
  await M.page.evaluate(src => { __piverdraw.addObject({ t: 'embed', id: 'e1', x: 300, y: 200, w: 960, h: 634, src }); }, 'https://learningapps.org/watch?app=1450023');
  await M.page.waitForTimeout(150);
  const m = await M.page.evaluate(() => { const e = document.querySelector('.emb'), b = e.getBoundingClientRect(); return { off: e.classList.contains('off'), w: b.width, sw: document.documentElement.scrollWidth <= innerWidth }; });
  M.check('360 px: no horizontal overflow; small frame shows the card or the live frame', m.sw, JSON.stringify(m));
  await M.page.click('#btnFile'); M.check('360 px: menu item reachable', await M.page.isVisible('[data-act="embed"]'));
  console.log('errors', JSON.stringify(M.errors)); await M.browser.close();
})();
