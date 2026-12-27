const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const {once}=require('events')
const cheerio=require('cheerio')
const claims=require('./claims.json')
const states=require('./states')
assert.equal(Object.keys(claims[2019]).length,51)
assert.equal(Object.values(claims[2019]).reduce((s,[n])=>s+n,0),17802)
assert.equal((Object.values(claims[2019]).reduce((s,[n,c])=>s+n*c,0)/17802).toFixed(2),'44759.83')
assert.equal(Object.keys(claims[2025]).length,11)
assert.equal(Object.values(claims[2025]).reduce((s,[n])=>s+n,0),14827)
delete process.env.VERCEL_ENV
delete process.env.VERCEL
delete process.env.PUBLIC_SITE
const localFetch=global.fetch
const deliveries=[]
let failedRef
const mockURL='https://unit-test.invalid/ingest'
global.fetch=async (url,opt)=>{
 if(String(url).startsWith('http://127.0.0.1:'))return localFetch(url,opt)
 assert.equal(url,mockURL)
 assert.equal(opt.headers.Authorization,'Bearer test-only')
 const record=JSON.parse(opt.body)
 assert.equal(opt.headers['Idempotency-Key'],record.ref+'-'+record.event)
 if(!failedRef){
   failedRef=record.ref
   return new Response(null,{status:503})
 }
 deliveries.push(record)
 return new Response('{}',{status:201})
}
async function run(live,browser){
 if(live){process.env.PUBLIC_SITE='true';process.env.LEAD_WEBHOOK=mockURL;process.env.LEAD_TOKEN='test-only'}
 else{delete process.env.LEAD_WEBHOOK;delete process.env.LEAD_TOKEN}
 for(const path of ['./site','./server'])delete require.cache[require.resolve(path)]
 const server=require('./server').listen(0,'127.0.0.1')
 await once(server,'listening')
 const origin='http://127.0.0.1:'+server.address().port
 const page=await browser.newPage({viewport:{width:390,height:844}})
 page.setDefaultTimeout(3500)
 const errors=[]
 page.on('pageerror',err=>errors.push(err))
 const calls=[]
 page.on('request',r=>{if(r.method()==='POST')calls.push(r.url())})
 try{
  const {pages}=require('./site')
  const xml=await (await fetch(origin+'/sitemap.xml')).text()
  const titles=new Set()
  for(const route of Object.keys(pages)){
   const res=await fetch(origin+route)
   assert.equal(res.status,200)
   assert.equal(res.headers.has('x-robots-tag'),!live)
   assert(xml.includes('https://dogbitepros.com'+route+'</loc>'))
   const $=cheerio.load(await res.text())
   assert.equal($('h1').length,1)
   if(route.startsWith('/dog-bite-laws/')){
    const name=Object.keys(states).find(n=>route.endsWith('/'+n.toLowerCase().replaceAll(' ','-')))
    const [code]=states[name]
    const [n,cost]=claims[2019][code]
    const baseline=$('.claim-year').last()
    assert.equal(baseline.find('strong').text(),'2019')
    assert.equal(baseline.find('span').eq(0).text(),n.toLocaleString('en-US'))
    assert.equal(baseline.find('span').eq(1).text(),'$'+Math.round(cost).toLocaleString('en-US'))
    assert.equal(baseline.find('span').eq(2).text(),'$44,760')
    assert($('.claim-sources a').length>=2)
    if(code==='TX')assert($('.claim-intro').text().includes('8.3% above'))
    if(code==='CT')assert($('.claims').text().includes('Unlisted'))
   }
   if(route==='/get-help'){
    assert.equal($('a,nav,footer,.floating').length,0)
    assert.equal($('#incident').length,1)
   }else{
    assert.equal($('header .btn').attr('href'),'/get-help')
    assert.equal($('.floating').attr('href'),'/get-help')
    assert.equal($('a[href="/#review"]').length,0)
   }
   assert(!titles.has($('title').text()))
   titles.add($('title').text())
   JSON.parse($('script[type="application/ld+json"]').text())
   for(const link of $('a[href]').toArray()){
     const href=$(link).attr('href')
     if(href.startsWith('http')||href.startsWith('tel:'))continue
     const [base,hash]=href.split('#')
     assert(pages[base||route],href+' missing')
     if(hash)assert(pages[base||route].includes('id="'+hash+'"'),route+href)
   }
  }
  assert.equal(titles.size,70)
  assert.equal((await fetch(origin+'/bad')).status,404)
  assert.equal(await (await fetch(origin+'/api/zip/78704')).json(),true)
  assert.equal(await (await fetch(origin+'/api/zip/00000')).json(),false)
  const post=async(path,obj)=>{
    const body=new FormData()
    for(const [k,v] of Object.entries(obj))body.append(k,v)
    return fetch(origin+path,{method:'POST',body,headers:{'X-Requested-With':'DogBitePros'}})
  }
  const lead={victim:'self',when:'week',phone:'5125550145',zip:'78704',email:'',ref:crypto.randomUUID()}
  assert.equal((await post('/api/reviews',{...lead,name:'Test Person'})).status,live?400:403)
  for(const name of [undefined,'   ','123','a'.repeat(101),'Sam\nTest']){
   const record={...lead,consent:'yes'}
   if(name!==undefined)record.name=name
   assert.equal((await post('/api/reviews',record)).status,live?400:403)
  }
  assert.equal((await post('/api/details',{ref:crypto.randomUUID(),story:'test',receipt:'invalid'})).status,403)
  await page.goto(origin)
  if(!live){
    for(const w of [320,375,390,430,740,768,940,1024,1280,1440,1920]){
     await page.setViewportSize({width:w,height:w<375?640:w<390?667:844})
     await page.evaluate(()=>document.fonts.ready)
     assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+w)
    }
    await page.setViewportSize({width:390,height:844})
    await page.click('.menu')
    await page.click('nav a[href="/dog-bite-laws"]')
    assert.equal(await page.locator('.floating span').textContent(),'Free case review')
    await page.fill('.search input','TX')
    await page.click('.statelist a[data-code="TX"]')
    assert(page.url().endsWith('/texas'))
    await page.click('.floating')
    await page.waitForSelector('#incident')

    assert.equal(page.url(),origin+'/get-help')
    await page.goto(origin+'/guides/dog-bite-statistics')
    assert(await page.isVisible('.count'))
    await page.check('input[value=cost]')
    assert(await page.isVisible('.cost'))
    assert(!(await page.isVisible('.count')))
    await page.selectOption('.state-select select',{label:'Texas'})
    await page.waitForURL(origin+'/dog-bite-laws/texas#claims')
    assert(await page.isVisible('#claims'))
    await page.goBack()
    await page.click('.start-link')
    assert.equal(page.url(),origin+'/get-help')
    await page.goto(origin)
    await page.check('input[value="self"]')
    await page.fill('[name=zip]','90210')
    await page.locator('#faq').scrollIntoViewIfNeeded()
    await page.waitForSelector('.floating:visible')
    await page.locator('#faq summary').first().click()
    assert(await page.locator('#faq details').first().evaluate(n=>n.open))
    await page.click('.floating')
    assert.equal(page.url(),origin+'/get-help')
    assert.equal(await page.inputValue('[name=zip]'),'90210')
    assert(!(await page.isVisible('nav,footer')))
    await page.goBack()
    assert(await page.isVisible('.hero'))
    await page.click('.bar .btn')
    assert.equal(await page.inputValue('[name=zip]'),'90210')
  }else{
    await page.goto(origin+'/get-help')
  }
  await page.check('input[value="self"]')
  await page.selectOption('#incident select','week')
  await page.fill('[name=zip]','00000')
  await page.click('#incident button')
  await page.waitForFunction(()=>document.querySelector('[name=zip]').validationMessage.length>0)
  await page.fill('[name=zip]','78704')
  await page.click('#incident button')
  await page.fill('[name=name]',"  Zoë O’Neil  ")
  await page.fill('[name=phone]','12345')
  await page.click('.privacy-open')
  assert(await page.isVisible('dialog'))
  await page.click('.privacy-close')
  assert.equal(await page.inputValue('[name=phone]'),'12345')
  await page.click('.back')
  assert.equal(await page.inputValue('[name=zip]'),'78704')
  await page.click('#incident button')
  assert.equal(await page.inputValue('[name=name]'),"  Zoë O’Neil  ")
  await page.fill('[name=phone]','5125550145')
  await page.fill('[name=email]','review@example.invalid')
  await page.click('#contact .submit')
  assert(await page.isVisible('#contact'))
  assert.equal(calls.length,0)
  await page.check('[name=consent]')
  await page.fill('[name=name]','   ')
  await page.click('#contact .submit')
  assert(await page.isVisible('#contact'))
  assert.equal(calls.length,0)
  await page.fill('[name=name]',"  Zoë O’Neil  ")
  await page.click('#contact .submit')
  if(live){
    await page.waitForSelector('#err:not(:empty)')
    assert.match(await page.textContent('#err'),/confirm delivery/)
    assert.equal(deliveries.length,0)
    assert(await page.isVisible('#contact'))
    assert.equal(await page.inputValue('[name=name]'),'  Zoë O’Neil  ')
    assert.equal(await page.inputValue('[name=zip]'),'78704')
    await page.click('#contact .submit')
  }
  await page.waitForSelector('#extra')
  assert.equal(deliveries.length,live?1:0)
  await page.fill('textarea','Sample only')
  await page.setInputFiles('[type=file]',{name:'bad.txt',mimeType:'text/plain',buffer:Buffer.from('invalid')})
  assert((await page.textContent('#err')).includes('not added'))
  await page.setInputFiles('[type=file]','public/assets/step1.webp')
  await page.click('#files button')
  await page.setInputFiles('[type=file]','public/assets/step1.webp')
  await page.click('#extra .submit')
  await page.waitForSelector('.done')
  assert.equal(calls.length,live?3:0)
  if(live){
   const [a,b]=deliveries
   assert.equal(a.ref,failedRef)
   assert.equal(a.name,'Zoë O’Neil');assert.equal(a.phone,'5125550145')
   assert.equal(a.email,'review@example.invalid');assert.equal(a.zip,'78704')
   assert.equal(a.city,'Austin');assert.equal(a.state,'TX');assert.equal(a.consent,'yes')
   assert.equal(a.event,'review');assert.equal(b.event,'details');assert.equal(a.ref,b.ref)
   assert.equal(b.photos.length,1);assert(!a.story);assert(!b.phone)
  }
  await page.click('.done button')
  await page.check('input[value="other"]')
  await page.selectOption('#incident select','today')
  await page.fill('[name=zip]','00501')
  await page.click('#incident button')
  assert.equal(await page.inputValue('[name=name]'),'')
  await page.fill('[name=name]','Alex Test')
  await page.fill('[name=phone]','2125550117')
  await page.check('[name=consent]')
  await page.click('#contact .submit')
  await page.click('.skip-extra')
  await page.waitForSelector('.done')
  if(live){
    assert.equal(deliveries.length,3)
    assert.equal(deliveries[2].state,'NY')
    assert.equal(deliveries[2].zip,'00501')
  }
  assert.deepEqual(errors,[])
  console.log(live?'Mocked delivery passed':'Preview passed',titles.size,'routes')
 }finally{await page.close();server.close()}
}
async function productionCheck(browser){
 delete process.env.LEAD_TOKEN
 delete process.env.LEAD_WEBHOOK
 delete process.env.PUBLIC_SITE
 process.env.VERCEL_ENV='production'
 for(const path of ['./site','./server'])delete require.cache[require.resolve(path)]
 const server=require('./server').listen(0,'127.0.0.1')
 await once(server,'listening')
 const origin='http://127.0.0.1:'+server.address().port
 const page=await browser.newPage({viewport:{width:320,height:700}})
 page.setDefaultTimeout(4500)
 const calls=[]
 page.on('request',r=>{if(r.method()==='POST'||r.url().includes('/api/'))calls.push(r.url())})
 try{
   const urls=await (await fetch(origin+'/sitemap.xml')).text()
   assert.equal(urls.match(/<loc>/g).length,69)
   assert(!urls.includes('/get-help'))
   assert((await (await fetch(origin+'/robots.txt')).text()).includes('Allow: /'))
   assert(!(await fetch(origin)).headers.has('x-robots-tag'))
   assert.match((await fetch(origin+'/get-help')).headers.get('x-robots-tag'),/noindex/)
   for(const [route,html] of Object.entries(require('./site').pages)){
     const $=cheerio.load(html)
     if(route!=='/get-help'){
       assert.equal($('header .btn').attr('href'),'/get-help',route)
       assert.equal($('.floating').attr('href'),'/get-help',route)
     }
     if(route==='/'||route==='/get-help'){
       assert.equal($('#review[data-mode=paused]').length,1)
       assert.equal($('#contact [name=name][required]').length,1)
       assert.equal($('#contact .submit[disabled]').length,1)
       assert.equal($('form[action]').length,0)
       assert.equal($('#extra,.done,[type=file]').length,0)
     }
   }
   for(const url of ['/','/dog-bite-laws/texas','/dog-bite-laws/connecticut','/dog-bite-laws/district-of-columbia']){
     await page.goto(origin+url)
     await page.evaluate(()=>document.fonts.ready)
     assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Overflow on '+url)
     if(url==='/')assert(await page.isVisible('#incident'))
     else {
       await page.click('.claims summary')
       assert(await page.isVisible('.claims details p'))
     }
   }
   for(const [path,button] of [['/guides/what-to-do','.bar .btn'],['/dog-bite-laws/texas','.floating']]){
     await page.goto(origin+path)
     await page.click(button)
     await page.waitForURL(origin+'/get-help')
     assert(await page.isVisible('.focus-slot #incident'))
     await page.click('#incident .submit')
     assert(await page.isVisible('[name=name]'))
     assert(await page.isDisabled('#contact .submit'))
   }
   await page.goto(origin)
   await page.check('[value=self]')
   await page.selectOption('[name=when]','week')
   await page.fill('[name=zip]','00501')
   await page.click('#incident .submit')
   assert.equal(page.url(),origin+'/get-help')
   await page.fill('[name=name]','Test Person')
   await page.fill('[name=phone]','5125550145')
   await page.check('[name=consent]')
   await page.press('[name=phone]','Enter')
   assert(await page.isDisabled('#contact .submit'))
   assert(!(await page.isVisible('#extra')))
   for(const selector of ['.bar .btn','.floating']){
     await page.goBack()
     await page.waitForSelector('.hero')
     if(selector==='.floating')await page.locator('#faq').scrollIntoViewIfNeeded()
     await page.click(selector)
     assert.equal(page.url(),origin+'/get-help')
     assert(await page.isVisible('.focus-slot #contact'))
     assert.equal(await page.inputValue('[name=name]'),'Test Person')
     assert.equal(await page.inputValue('[name=zip]'),'00501')
   }
   await page.click('.back')
   assert.equal(await page.inputValue('[name=when]'),'week')
   assert(await page.isChecked('[value=self]'))
   assert.deepEqual(calls,[])
   assert.equal((await fetch(origin+'/api/reviews',{method:'POST',headers:{'X-Requested-With':'DogBitePros'}})).status,403)
   assert.equal((await fetch(origin+'/api/details',{method:'POST',headers:{'X-Requested-With':'DogBitePros'}})).status,403)
   for(const [url,token] of [[mockURL,''],['example@example.invalid','test-only'],['http://unit-test.invalid','test-only']]){
     process.env.LEAD_WEBHOOK=url
     process.env.LEAD_TOKEN=token
     delete require.cache[require.resolve('./site')]
     assert.equal(require('./site').mode,'paused')
   }
   console.log('Production with delivery paused passed. Both steps visible, no form data sent, 69 indexable pages.')
 }finally{await page.close();server.close()}
}
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']})
 try{await run(false,browser);await run(true,browser);await productionCheck(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
