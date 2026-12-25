// Opens the preview like a visitor would and checks the main features.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..', process.argv[3] || 'preview'), out = process.argv[2] || '/tmp';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.bin': 'application/octet-stream' };
const srv = http.createServer((q, r) => { const f = path.join(root, q.url === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(f)] || 'text/plain' }); r.end(d) }) }).listen(0);
(async () => {
  const url = `http://localhost:${srv.address().port}/`, b = await chromium.launch(), bad = [];
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  p.on('pageerror', e => bad.push('JS: ' + e.message)); p.on('console', m => m.type() === 'error' && !/fonts|ERR_/.test(m.text()) && bad.push(m.text()));
  await p.goto(url, { waitUntil: 'domcontentloaded' }); await p.waitForSelector('.reel'); await p.waitForTimeout(2500);
  await p.screenshot({ path: out + '/home.png' }); 
  for (let y = 0; y < 4200; y += 500) { await p.evaluate(y => scrollTo(0, y), y); await p.waitForTimeout(150) } await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(800);
  await p.screenshot({ path: out + '/full.png', fullPage: true });
  const blank = await p.$$eval('main:not([hidden]) img.ph', L => L.filter(i => !i.naturalWidth && i.getBoundingClientRect().right > 0 && i.getBoundingClientRect().left < innerWidth).length); if (blank) bad.push('blank photos ' + blank);
  const look = () => p.evaluate(() => ({ items: [...document.querySelectorAll('.reel .info')].map(e => e.innerText.replace(/\n/g, ' | ')), tot: document.querySelector('.tot')?.innerText, msg: document.querySelector('#sum p').innerText }));
  for (const [o, B, s] of [['casual', 10000], ['casual', 12000, 'east'], ['casual', 30000, 'west'], ['eid', 8000], ['eid', 25000, 'west'], ['university', 8000], ['office', 15000], ['wedding', 40000], ['wedding', 60000, 'west'], ['gym', 6000], ['gym', 3000]]) {
    await p.fill('#budget', String(B)); await p.click(`#occ [data-v=${o}]`); if (s) await p.$eval(`#sty [data-v=${s}]`, e => e.click());
    const r = await look(), t = +(r.tot || '0').replace(/\D/g, ''); if (t > B) bad.push(`over budget ${o} ${B} ${t}`);
    console.log(o, s || '', B, JSON.stringify(r));
  }
  await p.fill('#budget', '15000'); await p.click('#occ [data-v=office]'); const was = (await look()).items; await p.click('[data-swap="1"]'); const now = (await look()).items;
  if (was[1] === now[1] || was[0] !== now[0]) bad.push('swap');
  await p.click('[data-lock="0"]'); await p.click('.go'); if ((await look()).items[0] !== now[0]) bad.push('lock');
  await p.click('#saveFit'); await p.waitForTimeout(1500);
  await p.click('#surprise'); if (!await p.$('.reel')) bad.push('surprise'); await p.click('.run button:nth-child(4)', { force: true }).catch(e => bad.push('brand tile ' + e.message.slice(0, 80))); await p.waitForTimeout(200); console.log('brand tile ->', await p.inputValue('#fBrand'), await p.innerText('#count')); await p.click('#clear');
  await p.click('nav [data-nav=shop]'); await p.waitForTimeout(700); await p.screenshot({ path: out + '/shop.png' });
  await p.click('#tabs [data-c=watches]'); await p.selectOption('#fPrice', '4000-7000'); console.log('watches 4-7k', await p.innerText('#count'));
  await p.click('#clear'); await p.fill('#q', 'black hoodies'); await p.waitForTimeout(400); console.log('black hoodies', await p.innerText('#count'));
  await p.waitForTimeout(600); await p.click('.grid .heart'); await p.click('.grid .open'); await p.waitForTimeout(500); await p.screenshot({ path: out + '/dialog.png' });
  await p.click('[data-around]'); await p.waitForTimeout(1800); console.log('around', JSON.stringify(await look()));
  await p.click('nav [data-nav=saved]'); await p.waitForTimeout(500); await p.screenshot({ path: out + '/saved.png' });
  const m = await b.newPage({ viewport: { width: 375, height: 800 } }); m.on('pageerror', e => bad.push('mobile ' + e.message));
  await m.goto(url); await m.waitForSelector('.reel'); await m.waitForTimeout(2200);
  for (const h of ['home', 'shop', 'saved']) { await m.goto(url + '#' + h); await m.waitForTimeout(300); const w = await m.evaluate(() => document.documentElement.scrollWidth); if (w > 375) bad.push(`mobile ${h} wide ${w}`) }
  await m.goto(url + '#home'); await m.waitForTimeout(500); await m.screenshot({ path: out + '/mhome.png', clip: { x: 0, y: 0, width: 375, height: 2700 }, fullPage: true });
  await m.goto(url + '#shop'); await m.waitForTimeout(700); await m.screenshot({ path: out + '/mshop.png' });
  console.log(bad.length ? 'PROBLEMS ' + JSON.stringify(bad) : 'ALL OK'); await b.close(); srv.close();
})().catch(e => { console.log('FAILED', e.message); process.exit(1) });
