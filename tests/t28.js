// t28 : barre de présentation : boutons agrandis sur grand écran, nom de l'outil affiché 2 s au changement d'outil
const H = require('./h.js');
(async () => {
  const T = await H(), { page, check } = T;
  const name = () => page.evaluate(() => { const e = document.getElementById('pName'); return { t: e.textContent, show: e.classList.contains('show'), op: +getComputedStyle(e).opacity, disp: getComputedStyle(e).display }; });
  await page.click('#btnPresent'); await page.waitForTimeout(300);
  const sz = await page.evaluate(() => { const b = document.querySelector('.pbar [data-ptool="pen"]').getBoundingClientRect(); return [b.width, b.height]; });
  check('1280: presentation buttons 46 px', sz[0] === 46 && sz[1] === 46, JSON.stringify(sz));
  let n = await name();
  check('entering: current tool name shown', n.show && n.t === 'Stylo', JSON.stringify(n));
  await page.waitForTimeout(2400); await page.click('.pbar [data-ptool="laser"]'); await page.waitForTimeout(350);
  n = await name(); check('tool change: new name shown again', n.show && n.t === 'Pointeur laser' && n.op > .9, JSON.stringify(n));
  const ov = await page.evaluate(() => { const a = document.getElementById('pName').getBoundingClientRect(), b = document.getElementById('pbar').getBoundingClientRect(); return a.bottom <= b.top && a.left >= 0 && a.right <= innerWidth; });
  check('name sits above the bar, inside the screen', ov);
  await page.waitForTimeout(2400);
  n = await name(); check('name fades out after 2 s', !n.show && n.op < .05, JSON.stringify(n));
  await page.click('.pbar [data-ptool="eraser"]'); await page.waitForTimeout(100);
  await page.click('#pClass'); await page.waitForTimeout(100);
  n = await name(); check('Classe menu open: name hidden, menu not covered', n.disp === 'none', JSON.stringify(n));
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  n = await name(); check('leaving presentation: no name', !n.show);
  console.log('errors', JSON.stringify(T.errors)); await T.browser.close();
  // téléphone : boutons de 34 px, barre dans l'écran
  const M = await H({ viewport: { width: 360, height: 740 }, touch: true });
  await M.page.click('#btnPresent'); await M.page.waitForTimeout(300);
  const m = await M.page.evaluate(() => { const b = document.getElementById('pbar').getBoundingClientRect(), t = document.querySelector('.pbar [data-ptool="pen"]').getBoundingClientRect(); return { in: b.left >= 0 && b.right <= innerWidth, w: b.width, h: t.height }; });
  M.check('360: bar fits the screen, 34 px buttons', m.in && m.h === 34, JSON.stringify(m));
  console.log('errors', JSON.stringify(M.errors)); await M.browser.close();
})();
