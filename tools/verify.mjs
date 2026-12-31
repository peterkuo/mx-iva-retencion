import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { fixedHTML } from './history.mjs';
import { offlineHTML } from './offline.mjs';
import { isAllowedPreviewFile } from './preview.mjs';
import { validateDirectoryNames } from './directory-names.mjs';

const { messages, detectLanguage } = createRequire(import.meta.url)('../locales.js');
const calc = createRequire(import.meta.url)('../calc.js');
const read = file => readFileSync(file,'utf8').replaceAll('\r\n','\n');

test('manual update instructions require a visible update control', () => {
  const page = read('index.html');
  assert.match(page, /id="update"[^>]*hidden[^>]*>[^<]*<\/button>\s*<p data-text="browserUpdates"/);
  assert.match(read('style.css'), /#update\[hidden\]\s*\{\s*display:\s*none/);
  assert.match(page, /id="offline"[\s\S]*?<\/a>\s*<p data-text="downloadHelp"/);
  assert.doesNotMatch(read('offline.html'), /data-text="(?:updates|browserUpdates|downloadHelp)"/);
});

test('(A)-class MX-only es + en languages, complete labels and primary language fallback', () => {
  assert.deepEqual(Object.keys(messages).sort(), ['en', 'es']);
  for (const [lang, t] of Object.entries(messages)) {
    assert.equal(detectLanguage([lang]), lang);
    for (const field of Object.keys(messages.en)) assert.ok(t[field]?.trim(), lang + ' ' + field);
    for (const [, field] of read('index.html').matchAll(/data-text="([^"]+)"/g)) assert.ok(t[field], lang + ' ' + field);
  }
  assert.equal(detectLanguage(['es-MX', 'en-US']), 'es');
  assert.equal(detectLanguage(['en-GB', 'es']), 'en');
  assert.equal(detectLanguage(['pl-PL', 'es']), 'en');
  assert.equal(detectLanguage(['zh-TW', 'es']), 'en');
  assert.equal(detectLanguage([], 'es-MX'), 'es');
});

test('LAW_META constants, reviewDue UTC check, and CFDI centavo calculation accuracy', () => {
  assert.equal(calc.LAW_META.region, 'MX');
  for (const key of ['region', 'taxYear', 'effectiveFrom', 'reviewDue', 'authority', 'officialUrl']) {
    assert.ok(String(calc.LAW_META[key] || '').trim(), 'LAW_META.' + key);
  }
  assert.equal(calc.isLawReviewDue(calc.LAW_META, new Date('2026-12-28T00:00:00Z')), false);
  assert.equal(calc.isLawReviewDue(calc.LAW_META, new Date('2027-01-01T00:00:00Z')), true);

  // PFAE + Persona Moral + 16% IVA on $10,000.00 MXN (1,000,000 centavos)
  const pfae = calc.computeForward(1_000_000, { regime: 'pfae', clientType: 'moral', ivaRate: 16 });
  assert.equal(pfae.subtotalCents, 1_000_000);
  assert.equal(pfae.ivaCents, 160_000);
  assert.equal(pfae.grossTotalCents, 1_160_000);
  assert.equal(pfae.retIsrCents, 100_000);
  assert.equal(pfae.retIvaCents, 106_667);
  assert.equal(pfae.netDepositCents, 953_333);
  assert.equal(pfae.ivaPayableSatCents, 53_333);
  assert.equal(pfae.subtotalCents + pfae.ivaCents, pfae.grossTotalCents);
  assert.equal(pfae.grossTotalCents - pfae.retIsrCents - pfae.retIvaCents, pfae.netDepositCents);

  // RESICO + Persona Moral + 16% IVA on $10,000.00 MXN
  const resico = calc.computeForward(1_000_000, { regime: 'resico', clientType: 'moral', ivaRate: 16 });
  assert.equal(resico.retIsrCents, 12_500);
  assert.equal(resico.retIvaCents, 106_667);
  assert.equal(resico.netDepositCents, 1_040_833);

  // Border Zone 8% IVA + Persona Moral
  const border = calc.computeForward(1_000_000, { regime: 'pfae', clientType: 'moral', ivaRate: 8 });
  assert.equal(border.ivaCents, 80_000);
  assert.equal(border.retIvaCents, 53_333);
  assert.equal(border.netDepositCents, 1_000_000 + 80_000 - 100_000 - 53_333);

  // Persona Fisica (0% retentions)
  const fisica = calc.computeForward(1_000_000, { regime: 'pfae', clientType: 'fisica', ivaRate: 16 });
  assert.equal(fisica.retIsrCents, 0);
  assert.equal(fisica.retIvaCents, 0);
  assert.equal(fisica.netDepositCents, 1_160_000);

  // Reverse gross-up: Target $10,000.00 net under PFAE + Moral + 16% IVA
  const revPfae = calc.computeReverseFromNet(1_000_000, { regime: 'pfae', clientType: 'moral', ivaRate: 16 });
  assert.equal(revPfae.subtotalCents, 1_048_951);
  assert.equal(revPfae.netDepositCents, 1_000_000);
  assert.equal(revPfae.exactMatch, true);

  // Reverse gross-up under RESICO + Moral + 16% IVA
  const revResico = calc.computeReverseFromNet(1_000_000, { regime: 'resico', clientType: 'moral', ivaRate: 16 });
  const checkResico = calc.computeForward(revResico.subtotalCents, { regime: 'resico', clientType: 'moral', ivaRate: 16 });
  assert.equal(checkResico.netDepositCents, revResico.netDepositCents);
  assert.ok(Math.abs(revResico.netDepositCents - 1_000_000) <= 1);

  // Boundary checks (0, negative, NaN, MAX_CENTAVOS reverse)
  const zero = calc.computeReverseFromNet(0, { regime: 'pfae', clientType: 'moral', ivaRate: 16 });
  assert.equal(zero.subtotalCents, 0);
  assert.equal(zero.netDepositCents, 0);
  const maxRev = calc.computeReverseFromNet(calc.MAX_CENTAVOS, { regime: 'pfae', clientType: 'moral', ivaRate: 16 });
  assert.equal(maxRev.error, 'cap');
  assert.equal(maxRev.subtotalCents, undefined);
  assert.equal(maxRev.maxNetCents, 95333333333);
  assert.equal(calc.toCentavos('-500'), 0);
  assert.equal(calc.toCentavos('abc', 12345), 12345);
});

test('one portable file with same version and full license', () => {
  const html = read('offline.html');
  assert.equal(html,offlineHTML(),'Rebuild with node tools/offline.mjs');
  assert.ok(html.includes(read('LICENSE').trimEnd()));
  const release = read('version.js').trim().match(/^const RELEASE = '(v(?:\d{3}|[1-9]\d{3,}))';$/)?.[1];
  assert.ok(release, 'Unrecognized version.js');
  assert.ok(html.includes(read('version.js').trim()));
  // Tag-aware HTML attribute check (R136/R147): ignores JS comments, strings, variable names (src) & Blob a.href = url.
  const homeUrlRe = /^https:\/\/peterkuo\.github\.io\/webApps\/?$/;
  const feedbackUrlRe = /^https:\/\/peterkuo\.github\.io\/webApps\/feedback\/\?/;
  const staticHtml = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, m => m.slice(0, m.indexOf('>') + 1))
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');
  const badRefs = [];
  for (const m of staticHtml.matchAll(/<([a-zA-Z][\w:-]*)\b([^>]*)>/g)) {
    const tag = m[1].toLowerCase();
    for (const am of m[2].matchAll(/\b(href|src)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/gi)) {
      const val = (am[2] ?? am[3] ?? am[4] ?? '').trim();
      if (!val || val.startsWith('#') || val.startsWith('data:') || val.startsWith('blob:')) continue;
      if (tag === 'a' && am[1].toLowerCase() === 'href' && (homeUrlRe.test(val) || feedbackUrlRe.test(val))) continue;
      badRefs.push(`${tag}[${am[1]}=${val}]`);
    }
  }
  assert.deepEqual(badRefs, [], 'Unexpected external/local href or src in offline.html');
  assert.doesNotMatch(staticHtml, /google-site-verification/i);
  assert.doesNotMatch(html, /goatcounter/i);
  assert.match(html, /id="moreApps" href="https:\/\/peterkuo\.github\.io\/webApps\/" target="_blank" rel="noopener noreferrer"/);
  assert.match(html, /id="feedback" href="https:\/\/peterkuo\.github\.io\/webApps\/feedback\/\?app=[^"&]+&amp;lang=en"/);
  const indexHtml = read('index.html');
  const fbVerMatch = /https:\/\/peterkuo\.github\.io\/webApps\/feedback\/\?[^"'<>]*?(?:\?|&amp;|&)v=(v\d{3,})/.exec(indexHtml);
  if (fbVerMatch) assert.equal(fbVerMatch[1], release, 'feedback ?v= must match version.js (R142)');
  assert.match(indexHtml, /<dialog\b[^>]*aria-labelledby="guide"[\s\S]*?id="moreApps"[\s\S]*?<\/dialog>/);
  assert.doesNotMatch(indexHtml.replace(/<dialog\b[\s\S]*?<\/dialog>/, ''), /id="moreApps"|https:\/\/peterkuo\.github\.io\/webApps\//);
  assert.doesNotMatch(read('style.css'),/@import\b|url\(/i);
  assert.match(indexHtml, /href="\.\/offline.html" download=/);
});

test('keyboard shortcuts trigger the download link', () => {
  let keydown, calls = 0;
  runInNewContext(read('download.js'), {document:{
    addEventListener(type,fn) { if (type==='keydown') keydown=fn; },
    getElementById(id) { assert.equal(id,'offline');return {click(){calls++;}}; }
  }});
  for (const [ctrlKey,metaKey] of [[false,true],[true,false],[false,false]]) {
    keydown({ctrlKey,metaKey,key:'s',cancelable:true,preventDefault(){}});
  }
  assert.equal(calls,2);
});

test('cache and home screen assets are local', () => {
  const files = new Set();
  const self = {registration:{scope:'https://example.org/project/'},addEventListener(){}};
  runInNewContext(read('sw.js')+'\nfor (const f of files) seen.add(f);',
    { self, seen:files, importScripts(){}, RELEASE:'test' });
  for (const f of files) assert.ok(f.startsWith('./') && existsSync(f), f);
  for (const [,url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) assert.ok(files.has(url),url);
  const manifest=JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.scope,'./');
  assert.equal(manifest.start_url,'./');
  for (const icon of manifest.icons) assert.ok(files.has(icon.src), icon.src);
});

test('Help distinguishes browser and installed updates from fixed offline files', () => {
  const page = read('index.html');
  const file = read('offline.html');
  assert.match(page, /id="update".*data-text="checkUpdate"/);
  assert.match(page, /id="update"[\s\S]*?data-text="browserUpdates"[\s\S]*?id="offline"[\s\S]*?data-text="downloadHelp"/);
  assert.match(file, /data-text="fixedVersion"/);
  assert.doesNotMatch(file, /data-text="updates"|serviceWorker|location\.reload|id="offline"|id="update"|\bfetch\(/);
  for (const t of Object.values(messages)) {
    for (const key of ['checking','latest','updated','updateFailed','checkUpdate']) assert.ok(t[key]?.trim());
    assert.ok(t.updates.includes(t.checkUpdate) && t.downloadHelp.includes('HTML'));
    assert.ok(t.updates && t.browserUpdates && t.updates !== t.browserUpdates && t.fixedVersion.includes('HTML'));
  }
  assert.match(page, /<dialog\b(?:(?!<\/dialog>)[\s\S])*id="update"/);
});

test('a download keeps the blank HTML for the displayed release', async () => {
  const file = read('offline.html');
  for (const match of [true,false]) {
    const link = {href:'./offline.html'};
    const urls = [];
    runInNewContext(read('version.js')+'\n'+read('download.js'), {
      document:{getElementById:()=>link,addEventListener(){}},
      installedMode:true, window:{caches:{}}, navigator:{serviceWorker:{ready:Promise.resolve({scope:'https://example.org/app/'})}},
      caches:{match:async (url, options) => {
        assert.equal(options.cacheName, 'webapp:https://example.org/app/:manual');
        return new Response(match ? file : file.replace(read('version.js').trim(), "const RELEASE = 'other';"));
      }},
      URL:{createObjectURL(blob) { urls.push(blob); return 'blob:snapshot'; }}
    });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(link.href, match ? 'blob:snapshot' : './offline.html');
    if (match) assert.equal(await urls[0].text(), file);
  }
});

test('opening and worker replacement keep the installed release until a manual request', async () => {
  const events = {}, calls = [], replies = [];
  let online = 2, installed = 2;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const cache = {
    match:async () => version(installed),
    addAll:async requests => {
      calls.push('install');
      assert.ok(requests.length > 5);
      if (online === 4) throw Error('incomplete download');
      installed = online;
    }
  };
  const self = {registration:{scope:'https://example.org/app/'},
    addEventListener(type, fn) { events[type] = fn; }, skipWaiting(){}, clients:{claim(){}}};
  runInNewContext(read('sw.js'), {self, Request:class {},
    caches:{open:async () => cache, keys:async () => ['webapp:https://example.org/other/:manual']},
    fetch:async url => { calls.push(url); return version(online); }});
  let ready;
  const event = {waitUntil(p) { ready = p; }, ports:[{postMessage:n => replies.push(n)}]};
  for (const stage of ['install','activate']) {
    events[stage](event);
    await ready;
  }
  assert.deepEqual(calls, []);
  for (online of [2,3,4]) {
    events.message({...event, data:'check-and-update'});
    await ready;
  }
  assert.deepEqual(calls,['./version.js','./version.js','install','./version.js','install']);
  assert.deepEqual(replies,[2,3,null]);
  assert.equal(installed,3);
});

test('only a click checks for updates and reloads only when dialog is open', async () => {
  for (const dialogOpen of [true, false]) {
    let checks = 0, reloads = 0;
    const hint = {dataset:{text:"browserUpdates"}};
    const elements = {update:{}, updateStatus:{dataset:{}}, language:{addEventListener(){}}};
    const document = {documentElement:{lang:'en'}, visibilityState:'visible',
      getElementById:id => elements[id], querySelector:q => q==='[data-text="browserUpdates"]' ? hint : q==='dialog' ? {open:dialogOpen} : null};
    const active = {postMessage(message,[port]) {
      assert.equal(message,'check-and-update');
      checks++;
      port.postMessage(10);
    }};
    const navigator = {standalone:true,serviceWorker:{controller:active,register:async () => ({}), ready:Promise.resolve({active})}};
    runInNewContext(read('site.js'), {document, navigator, messages, RELEASE:'v009',
      matchLanguage:() => null, URLSearchParams, MessageChannel, setTimeout, clearTimeout,
      location:{protocol:'https:', search:'', reload:() => reloads++}});
    assert.equal(hint.dataset.text,'updates');
    assert.equal(hint.textContent,messages.en.updates);
    assert.equal(checks,0);
    await elements.update.onclick();
    assert.equal(checks,1);
    assert.equal(reloads,dialogOpen ? 1 : 0);
    assert.equal(elements.updateStatus.textContent,messages.en.updated);
  }
});

test('reserve extra space below the top inset', () => {
  assert.match(read('index.html'), /viewport-fit=cover/);
  const css = read('style.css');
  assert.match(css, /calc\(env\(safe-area-inset-top,\s*0px\) \+ var\(--top-gap\)\)/);
  assert.match(css, /--top-gap:\s*[1-9]\d*px/);
});

test('localized public directory names cover all 18 languages', () => {
  const names = JSON.parse(read('tools/directory-names.json'));
  assert.deepEqual(Object.keys(names).sort(),
    'en zh-TW zh-CN ja ko es pt fr de it ru tr ar hi bn id vi th'.split(' ').sort());
  validateDirectoryNames(names, 'mx-iva-retencion');
});

test('browser launches advance independently from installed windows, including offline retries',async()=>{
  const scope='https://example.org/app/';
  const events={}, state={manual:1,browser:1};
  let online=2, checks=0, broken=false;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const mode = key => key.split(':').at(-1);
  const caches = {
    open: async key=>({
      match:async()=>version(state[mode(key)]),
      addAll:async()=>{if(broken)throw Error('offline');state[mode(key)]=online;}
    }),
    match:async(file,{cacheName})=>new Response('<head></head><script src="./app.js"></script>'+state[mode(cacheName)])
  };
  const self={registration:{scope},addEventListener(k,fn){events[k]=fn;}};
  runInNewContext(read('sw.js'),{self,caches,Request:class {}, Response,URL,setTimeout,clearTimeout,
    fetch:async()=>{checks++;return version(online);}});
  async function open(search){
    let result;
    events.fetch({request:{url:scope+search,mode:'navigate',method:'GET'},respondWith(p){result=p;}});
    return (await result).text();
  }
  assert.match(await open('?lang=ja'),/navigator.standalone/);
  assert.match(await open('?__launch=installed'),/__assets=installed.*1$/);
  assert.equal(checks,0);
  assert.match(await open('?__launch=browser'),/__assets=browser.*2$/);
  assert.equal(checks,1);
  online=3;broken=true;
  assert.match(await open('?__launch=browser'),/__assets=browser.*2$/);
  assert.equal(checks,2);
  broken=false;
  assert.match(await open('?__launch=installed'),/__assets=installed.*1$/);
  assert.equal(checks,2);
  assert.match(await open('?__launch=browser'),/__assets=browser.*3$/);
  assert.deepEqual(state,{manual:1,browser:3});
});

test('one public GoatCounter visit, isolated from private URLs and offline use', () => {
  const entry = 'https://peterkuo.github.io/mx-iva-retencion/';
  const code = read('site.js').split('// Count public page visits only.')[1].split('// End page count.')[0];
  function simulate(url, online = true, frame = false) {
    const hits = [], handlers = new Set();
    const document = {
      visibilityState: 'hidden', title: 'private',
      addEventListener: (_, fn) => handlers.add(fn),
      removeEventListener: (_, fn) => handlers.delete(fn)
    };
    const self = {};
    runInNewContext(code.slice(code.indexOf('\n')), {
      location:new URL(url), navigator:{onLine:online}, window:{self,top:frame ? {} : self},
      document, fetch:(u,options) => { hits.push([new URL(u),options]); return Promise.reject(Error('blocked')); }
    });
    assert.equal(hits.length,0);
    document.visibilityState = 'visible';
    for (let i=0; i<2; i++) for (const fn of handlers) fn();
    return hits;
  }
  for (const suffix of ['?lang=ja&room=private#private','index.html']) {
    const hits = simulate(entry+suffix);
    assert.equal(hits.length,1);
    const [[u,options]] = hits;
    assert.equal(u.origin+u.pathname,'https://taione.goatcounter.com/count');
    assert.deepEqual([...u.searchParams.keys()],['p','t','rnd']);
    assert.equal(u.searchParams.get('p'),'/mx-iva-retencion/');
    assert.equal(u.searchParams.get('t'),'mx-iva-retencion');
    assert.equal(options.credentials,'omit');
    assert.equal(options.referrerPolicy,'origin');
  }
  for (const addr of ['file:///mx-iva-retencion/index.html','http://localhost/mx-iva-retencion/',
    'https://example.org/mx-iva-retencion/',entry+'other.html',entry+'offline.html',entry+'nested/']) {
    assert.equal(simulate(addr).length,0);
  }
  assert.equal(simulate(entry,false).length,0);
  assert.equal(simulate(entry,true,true).length,0);
});

test('history stays on demand, separate from offline files and automatic upgrades', () => {
  const page = read('index.html'), worker = read('sw.js');
  assert.match(page, /<dialog\b[^>]*aria-labelledby="guide"[\s\S]*?id="versions"[\s\S]*?<\/dialog>/);
  assert.match(page,/src="\.\/versions\.js"/);
  assert.ok(worker.includes("'./versions.js'"));
  assert.doesNotMatch(worker,/\.\/history\//);
  assert.doesNotMatch(read('offline.html'),/id="versions"|\.\/history\/|src="\.\/versions\.js"/);
  for (const t of Object.values(messages)) {
    for (const key of ['pastTitle','pastCurrent','pastHint','openPast','savePast','pastAll',
        'pastLoading','pastEmpty','pastUnavailable']) assert.ok(t[key]?.trim(),key);
  }
});

test('archive index is complete, newest first, with isolated, fixed, licensed copies', () => {
  const rows = JSON.parse(read('history/index.json'));
  const blocked = JSON.parse(read('tools/blocked-versions.json'));
  assert.ok(Array.isArray(rows) && Array.isArray(blocked));
  const files = ['index.json'];
  let previous = Infinity;
  for (const version of blocked) assert.match(version,/^v\d{3,}$/);
  for (const {version,date,commit} of rows) {
    assert.match(version,/^v\d{3,}$/);
    assert.ok(!blocked.includes(version),version+' is blocked');
    assert.match(date,/^\d{4}-\d{2}-\d{2}$/);
    assert.match(commit,/^[0-9a-f]{40}$/);
    const number = Number(version.slice(1));
    assert.ok(number>0 && number<previous);
    previous = number;
    const file = version+'.html';
    files.push(file);
    const html = read('history/'+file);
    assert.ok(html.includes("const RELEASE = '"+version+"';"));
    assert.match(html,/Content-Security-Policy.*default-src 'none'/);
    assert.match(html,/MIT License/);
    assert.doesNotMatch(html,/serviceWorker|goatcounter|sessionStorage|\bfetch\s*\(/i);
    for (const call of html.matchAll(/(?:localStorage\.\w+|indexedDB\.open)\((.*)/g)) {
      assert.ok(call[1].startsWith("'archive:mx-iva-retencion:"+version+":' + "),file);
    }
  }
  assert.deepEqual(readdirSync('history').sort(),files.sort());
});

test('archive builder refuses networked, unlicensed or unsupported storage copies', () => {
  const html = read('offline.html'), license = read('LICENSE');
  const version = html.match(/const RELEASE = '(v\d+)';/)[1];
  assert.match(fixedHTML(html,version,license),/Content-Security-Policy/);
  assert.throws(()=>fixedHTML(html.replace('</body>','<script>fetch(url)</script></body>'),version,license));
  assert.throws(()=>fixedHTML(html,version,''));
  assert.throws(()=>fixedHTML(html.replace('</body>','<script>localStorage.clear()</script></body>'),version,license));
});

test('preview server allows every local asset referenced by index.html and sw.js', () => {
  const files = new Set();
  const self = {registration:{scope:'https://example.org/project/'},addEventListener(){}};
  runInNewContext(read('sw.js')+'\nfor (const f of files) seen.add(f);',
    { self, seen:files, importScripts(){}, RELEASE:'test' });
  for (const [,url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) files.add(url);
  for (const f of files) {
    if (f === './') continue;
    const rel = f.replace(/^\.\//, '');
    assert.ok(isAllowedPreviewFile(rel), 'preview.mjs must allow ' + rel);
  }
});

test('qr.js helper must be called directly instead of QrEncode.encodeQR', () => {
  if (!existsSync('qr.js')) return;
  const targets = ['index.html', ...readdirSync('.').filter(f => f.endsWith('.js') && f !== 'qr.js')];
  for (const file of targets) {
    assert.doesNotMatch(read(file), /\bQrEncode\.encodeQR\b/, file + ' must call QrEncode(url, ...) directly');
  }
});

test('interactive controls with ids in index.html are wired in scripts', () => {
  const html = read('index.html');
  const scripts = readdirSync('.').filter(f => f.endsWith('.js') && f !== 'sw.js').map(read).join('\n');
  const dialogFormCloseIds = new Set(
    [...html.matchAll(/<form[^>]*method="dialog"[^>]*>[\s\S]*?<\/form>/gi)]
      .flatMap(m => [...m[0].matchAll(/<button\b[^>]*\bid="([^"]+)"/gi)].map(b => b[1]))
  );
  for (const [, tag, id] of html.matchAll(/<(button|select|input)\b[^>]*\bid="([^"]+)"/gi)) {
    if (dialogFormCloseIds.has(id)) continue;
    const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const wired = new RegExp(`(['"\`#])${escaped}\\b`).test(scripts);
    assert.ok(wired, `Orphan <${tag} id="${id}"> in index.html is never referenced by any script`);
  }
});

test('target deposit ceiling and alternate regime are separate', () => {
  for (const [ivaRate,limit] of [[16,95333333333],[8,92666666667]]) {
    const cfg = {direction:'net',clientType:'moral',regime:'pfae',ivaRate};
    for (const amountCents of [0,limit-1,limit]) {
      const {result} = calc.evaluateCfdi({...cfg,amountCents});
      assert.equal(calc.computeForward(result.subtotalCents,cfg).netDepositCents,amountCents);
    }
    for (const amountCents of [limit+1,1e11]) {
      const {result} = calc.evaluateCfdi({...cfg,amountCents});
      assert.equal(result.error,'cap');
      assert.equal(result.maxNetCents,limit);
      assert.equal(result.subtotalCents,undefined);
      const alt = calc.evaluateCfdi({...cfg,regime:'resico',amountCents});
      assert.ok(Math.abs(alt.result.diffCents)<=1);
      assert.equal(alt.comparison.error,'cap');
      assert.equal(alt.subtotalDifferenceCents,null);
      const personal = calc.evaluateCfdi({...cfg,clientType:'fisica',amountCents});
      assert.ok(Math.abs(personal.result.diffCents)<=1);
    }
  }
});

test('three-way differential (>=2,000 cases): legacy baseline x calculator-kit engine x independent BigInt oracle', () => {
  const legacy = createRequire(import.meta.url)('./calculator-kit/legacy-calc-baseline.cjs');
  const MAX_SUB = 100_000_000_000n;
  const divHalfUp = (num, den) => (num * 2n + den) / (2n * den);

  function oracleForward(sub, { regime, clientType, ivaRate }) {
    const isMoral = clientType === 'moral';
    const ivaPct = BigInt(ivaRate);
    const isrBps = isMoral ? (regime === 'resico' ? 125n : 1000n) : 0n;
    const iva = divHalfUp(sub * ivaPct, 100n);
    const gross = sub + iva;
    const retIsr = isMoral ? divHalfUp(sub * isrBps, 10_000n) : 0n;
    const retIva = isMoral ? divHalfUp(iva * 2n, 3n) : 0n;
    const totalRet = retIsr + retIva;
    return {
      subtotalCents: Number(sub),
      ivaCents: Number(iva),
      grossTotalCents: Number(gross),
      retIsrCents: Number(retIsr),
      retIvaCents: Number(retIva),
      totalRetentionsCents: Number(totalRet),
      netDepositCents: Number(gross - totalRet),
      ivaPayableSatCents: Number(iva - retIva)
    };
  }

  function oracleReverse(target, opts) {
    const maxNet = BigInt(oracleForward(MAX_SUB, opts).netDepositCents);
    if (target > maxNet) return { error: 'cap', targetNetCents: Number(target), maxNetCents: Number(maxNet), exactMatch: false };
    if (target === 0n) return { ...oracleForward(0n, opts), targetNetCents: 0, exactMatch: true, diffCents: 0 };
    const isMoral = opts.clientType === 'moral';
    const ivaPct = BigInt(opts.ivaRate);
    const isrBps = isMoral ? (opts.regime === 'resico' ? 125n : 1000n) : 0n;
    const slopeNum = 30000n + 300n * ivaPct - (isMoral ? 3n * isrBps + 200n * ivaPct : 0n);
    let approx = divHalfUp(target * 30000n, slopeNum);
    if (approx > MAX_SUB) approx = MAX_SUB;
    const lo = approx > 5n ? approx - 5n : 0n;
    const hi = approx + 5n < MAX_SUB ? approx + 5n : MAX_SUB;
    let best = null, bestAbs = null;
    for (let s = lo; s <= hi; s++) {
      const f = oracleForward(s, opts);
      const d = BigInt(f.netDepositCents) - target;
      const ad = d < 0n ? -d : d;
      if (best === null || ad < bestAbs || (ad === bestAbs && d >= 0n && BigInt(best.netDepositCents) < target)) {
        best = f; bestAbs = ad;
      }
    }
    return { ...best, targetNetCents: Number(target), exactMatch: bestAbs === 0n, diffCents: best.netDepositCents - Number(target) };
  }

  let seed = 20270101 >>> 0;
  const nextRand = () => {
    seed = (seed + 0x6D2B79F5) >>> 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) >>> 0;
  };
  const combos = [];
  for (const regime of ['pfae', 'resico'])
    for (const clientType of ['moral', 'fisica'])
      for (const ivaRate of [16, 8])
        combos.push({ regime, clientType, ivaRate });

  const cases = [];
  // Representative & boundary & nested-rounding edge values
  const edgeAmounts = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 14, 15, 16, 25, 50, 99, 100, 101, 333, 999, 1000,
    500_000, 1_000_000, 2_500_000, 5_000_000, 10_000_000, 92_666_666_666, 92_666_666_667, 92_666_666_668,
    95_333_333_332, 95_333_333_333, 95_333_333_334, 99_999_999_999, 100_000_000_000];
  for (const opts of combos) {
    for (const amt of edgeAmounts) {
      cases.push({ direction: 'subtotal', amountCents: amt, ...opts });
      cases.push({ direction: 'net', amountCents: amt, ...opts });
    }
  }
  // Fixed-seed random legal values across all 8 combos (1,500 random cases)
  for (let i = 0; i < 1500; i++) {
    const opts = combos[nextRand() % combos.length];
    const dir = (nextRand() & 1) === 0 ? 'subtotal' : 'net';
    const hi = nextRand() % 23;
    const lo = nextRand();
    const amt = Number(((BigInt(hi) << 32n) | BigInt(lo)) % (MAX_SUB + 1n));
    cases.push({ direction: dir, amountCents: amt, ...opts });
  }
  assert.ok(cases.length >= 2000, 'Expected >= 2000 differential cases, got ' + cases.length);

  for (const c of cases) {
    const leg = legacy.evaluateCfdi(c);
    const cur = calc.evaluateCfdi(c);
    assert.deepEqual(cur, leg, 'Legacy vs kit drift on ' + JSON.stringify(c));
    const exp = c.direction === 'net'
      ? oracleReverse(BigInt(c.amountCents), c)
      : { ...oracleForward(BigInt(c.amountCents), c), targetNetCents: null, exactMatch: true, diffCents: 0 };
    if (exp.error) {
      assert.equal(cur.result.error, 'cap');
      assert.equal(cur.result.maxNetCents, exp.maxNetCents);
    } else {
      for (const [k, v] of Object.entries(exp)) {
        assert.equal(cur.result[k], v, `Oracle mismatch ${k} on ${JSON.stringify(c)}`);
      }
      // Property invariants
      assert.equal(cur.result.subtotalCents + cur.result.ivaCents, cur.result.grossTotalCents);
      assert.equal(cur.result.grossTotalCents - cur.result.retIsrCents - cur.result.retIvaCents, cur.result.netDepositCents);
      assert.equal(cur.result.ivaPayableSatCents, cur.result.ivaCents - cur.result.retIvaCents);
      if (c.direction === 'net') assert.ok(Math.abs(cur.result.diffCents) <= 1);
    }
  }
});

test('migration, corrupt-storage resilience, and bidirectional rollback drill on state.v1', () => {
  const key = 'mx-iva-retencion.state.v1';
  const v2Key = 'mx-iva-retencion.state.v2';
  const map = new Map();
  const storage = {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(String(k), String(v)),
    removeItem: k => map.delete(k)
  };
  const v1Initial = { schemaVersion: 1, amountCents: 2_500_000, direction: 'net', regime: 'resico', clientType: 'moral', ivaRate: 8, concept: 'Consultoría' };
  storage.setItem(key, JSON.stringify(v1Initial));
  const upgrade = s => ({ ...calc.normalizeConfig(s), schemaVersion: 2 });
  const downgrade = s => ({ ...calc.normalizeConfig(s), schemaVersion: 1 });

  // Upgrade v1 -> v2 (preserving v1 key intact)
  const v2 = upgrade(JSON.parse(storage.getItem(key)));
  storage.setItem(v2Key, JSON.stringify(v2));
  assert.deepEqual(JSON.parse(storage.getItem(key)), v1Initial);

  // Edit in v2 & project losslessly back to v1
  const v2Edited = upgrade({ ...v2, amountCents: 5_000_000, concept: 'Diseño UI' });
  storage.setItem(v2Key, JSON.stringify(v2Edited));
  storage.setItem(key, JSON.stringify(downgrade(v2Edited)));

  // Simulate rollback to v1 & add/edit data
  storage.removeItem(v2Key);
  const v1Rolled = JSON.parse(storage.getItem(key));
  assert.equal(v1Rolled.amountCents, 5_000_000);
  assert.equal(v1Rolled.regime, 'resico');
  assert.equal(v1Rolled.ivaRate, 8);
  assert.equal(v1Rolled.concept, 'Diseño UI');

  const v1AfterEdit = downgrade({ ...v1Rolled, clientType: 'fisica', amountCents: 7_500_000 });
  storage.setItem(key, JSON.stringify(v1AfterEdit));

  // Re-upgrade to v2 verifies zero data loss
  const v2Re = upgrade(JSON.parse(storage.getItem(key)));
  assert.equal(v2Re.clientType, 'fisica');
  assert.equal(v2Re.amountCents, 7_500_000);
  assert.equal(v2Re.concept, 'Diseño UI');

  // Corrupt payload safely falls back via normalizeConfig
  const recovered = calc.normalizeConfig(JSON.parse('{"amountCents": -999, "ivaRate": 99}'));
  assert.equal(recovered.amountCents, 0);
  assert.equal(recovered.ivaRate, 16);
});

test('mutation check catches flat-vs-nested IVA retention rounding and cap boundary faults', () => {
  const flat15 = Math.round((15 * 16 * 2) / 300);
  const nested15 = calc.computeForward(15, { regime: 'pfae', clientType: 'moral', ivaRate: 16 }).retIvaCents;
  assert.notEqual(flat15, nested15, 'Mutation flat-vs-nested rounding must be distinguishable at 15c');
  assert.equal(nested15, 1);

  const atCap = calc.computeReverseFromNet(95_333_333_333, { regime: 'pfae', clientType: 'moral', ivaRate: 16 });
  const overCap = calc.computeReverseFromNet(95_333_333_334, { regime: 'pfae', clientType: 'moral', ivaRate: 16 });
  assert.equal(atCap.error, undefined);
  assert.equal(overCap.error, 'cap');
});

test('locale switch preserves exact numeric calculation outputs', () => {
  const baseCfg = { amountCents: 1_234_567, direction: 'subtotal', regime: 'pfae', clientType: 'moral', ivaRate: 16 };
  const before = calc.evaluateCfdi(baseCfg).result;
  assert.equal(detectLanguage(['es-MX']), 'es');
  assert.equal(detectLanguage(['en-US']), 'en');
  const after = calc.evaluateCfdi(baseCfg).result;
  assert.deepEqual(after, before);
});
