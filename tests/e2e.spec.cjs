const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');
const path=require('node:path');

test('representative formats, pixels, sizing, errors, fallback decoders and ZIP', async({page})=>{
  await page.goto('/tests/index.html');
  await expect(page).toHaveTitle(/QA (PASSED|FAILED)/,{timeout:60000});
  const results=await page.locator('pre').innerText();
  expect(results).toContain('17 passed, 0 failed');
});

test('standalone bundle converts, invalidates stale output and downloads JPEG',async({page})=>{
  const errors=[],remote=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith('http://127.0.0.1:18342/'))remote.push(r.url());});
  await page.goto('/ImageConvertor.html');
  await page.getByRole('button',{name:'Try a sample'}).click();
  await expect(page.locator('#count')).toHaveText('1');
  await page.getByRole('button',{name:'Convert to JPEG',exact:true}).click();
  await expect(page.locator('#status')).toContainText('1 JPEG ready.');
  await page.getByRole('button',{name:'Small',exact:true}).click();
  await expect(page.locator('.row-download')).toHaveCount(0);
  await page.getByLabel('Maximum width').fill('900');
  await page.getByRole('button',{name:'Convert to JPEG',exact:true}).click();
  await expect(page.locator('#preview-info')).toContainText('900 × 600');
  const pending=page.waitForEvent('download');
  await page.getByRole('link',{name:'Save Mountain-sample-converted.jpg'}).click();
  const download=await pending,bytes=await fs.readFile(await download.path());
  expect(bytes.subarray(0,2).toString('hex')).toBe('ffd8');
  expect(bytes.subarray(-2).toString('hex')).toBe('ffd9');
  expect(remote).toEqual([]);expect(errors).toEqual([]);
});

test('WebP batch download preserves unique filenames and rejects corrupt input',async({page})=>{
  const source=await fs.readFile(path.join(__dirname,'test.js'),'utf8');
  const fixtures=JSON.parse(source.split('\n')[0].slice('const fixtures='.length,-1));
  await page.goto('/ImageConvertor.html');
  const payloads=['transparent.webp','photo.webp'].map(name=>({name:'same.webp',mimeType:'image/webp',buffer:Buffer.from(fixtures[name],'base64')}));
  payloads.push({name:'broken.png',mimeType:'image/png',buffer:Buffer.from('not an image')});
  await page.locator('#files').setInputFiles(payloads);
  await expect(page.locator('#count')).toHaveText('3');
  await expect(page.locator('.error')).toContainText('Unsupported or damaged');
  await page.getByRole('button',{name:'Convert to JPEG',exact:true}).click();
  await expect(page.locator('#status')).toContainText('2 JPEGs ready. 1 file');
  const names=await page.locator('.row-download').evaluateAll(links=>links.map(a=>a.download));
  expect(names).toEqual(['same-converted.jpg','same-converted-2.jpg']);
  const pending=page.waitForEvent('download');await page.getByRole('button',{name:'Download ZIP'}).click();
  const bytes=await fs.readFile(await (await pending).path());
  const {unzipSync}=require('../vendor/fflate.min.js');
  expect(Object.keys(unzipSync(bytes))).toEqual(names);
});

test('mobile layout fits the viewport',async({page})=>{
  await page.setViewportSize({width:390,height:844});await page.goto('/ImageConvertor.html');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
  await expect(page.getByRole('button',{name:'Choose images'})).toBeVisible();
});
