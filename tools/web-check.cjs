const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
 const browser = await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 let failed = false;
 for (const [name,opts] of [['desktop',{viewport:{width:1280,height:780}}],['mobile',{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1}]]) {
  const page = await browser.newPage(opts);
  const errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('console',m=>{if(m.type()==='error') console.log(name,'console:',m.text().slice(0,600))});
  page.on('requestfailed',r=>console.log(name,'request failed',r.url(),r.failure()?.errorText));
  try {
   await page.goto('https://lfafua.github.io/wzkchaojinb666/?check='+Date.now(),{waitUntil:'domcontentloaded',timeout:90000});
   assert.equal(await page.locator('script[src="app.js?v=5"]').count(),1,'Published version must include fixes');
   await page.locator('#start').click();
   await page.locator('#workshop').waitFor({state:'visible',timeout:120000});
   console.log(name,'loaded',await page.locator('#modeName').innerText());
   if(name==='mobile') await page.locator('[data-page="shelf"]').first().click();
   console.log(name,'pack',await page.locator('#pack').innerText());
   const pack=page.locator('#pack button').first();
   if(await pack.count() && await pack.isEnabled()) {await pack.click();await page.waitForTimeout(2500)}
   if(name==='mobile') await page.locator('#mobileTabs [data-page="work"]').click();
   console.log(name,'work', (await page.locator('#work').innerText()).slice(0,1200));
   console.log(name,'after pack', 'status=',await page.locator('#status').innerText(),'actions=',await page.locator('#actions').innerText(),'camera=',await page.locator('#cameraTools').innerText(),'work buttons=',JSON.stringify(await page.locator('#work button').allTextContents()));
   for (const re of [/主板.*24/,/CPU.*8/,/显卡.*8/]) {
    const cable=page.locator('#work button').filter({hasText:re}).first();
    await cable.waitFor({timeout:25000});
    await cable.click();
    await page.waitForFunction(({re})=>Array.from(document.querySelectorAll('#work button')).some(b=>new RegExp(re).test(b.textContent)&&b.textContent.includes('✓')),{re:re.source},{timeout:25000});
   }
   const boot=page.locator('#work button').filter({hasText:'开机自检'}).first();
   await boot.click();
   await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('POST'),null,{timeout:30000});
   console.log(name,'POST',await page.locator('#status').innerText());
   if(name==='mobile') await page.locator('#mobileTabs [data-page="view"]').click();
   await page.locator('#cameraTools button').filter({hasText:'背部理线'}).click();
   await page.waitForFunction(()=>document.querySelector('#viewTitle').textContent.includes('背部理线'),null,{timeout:25000});
   console.log(name,'rear view verified');
   if(name==='desktop') await page.keyboard.press('Control+s');
   else await page.locator('#fileTools button').filter({hasText:'保存'}).click();
   await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('保存'),null,{timeout:25000});
   console.log(name,'save verified');
   await page.waitForTimeout(4000);
   await page.reload({waitUntil:'domcontentloaded'});
   await page.locator('#start').click();
   await page.locator('#workshop').waitFor({state:'visible',timeout:120000});
   await page.locator('#fileTools button').filter({hasText:'读档'}).click();
   await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('载入'),null,{timeout:30000});
   console.log(name,'reload',await page.locator('#status').innerText());
   assert.equal(errors.length,0,errors.join('\n'));
  } catch(e) {failed=true;console.log(name,'FAIL',String(e),'errors',errors, 'status',await page.locator('body').innerText().then(t=>t.slice(0,1200)).catch(()=>''));await page.screenshot({path:'web-check-'+name+'.png'}).catch(()=>{})}
  await page.close();
 }
 await browser.close();
 if(failed) process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});

// Checks the published Pages branch as well as the source build.
