const express=require('express'),multer=require('multer'),sharp=require('sharp'),zipcodes=require('zipcodes')
const {pages,domain,notFound,production,mode}=require('./site')
const app=express()
const endpoint=process.env.LEAD_WEBHOOK
const indexed=production
const listed=Object.keys(pages).filter(path=>mode!=='paused'||path!=='/get-help')
app.disable('x-powered-by')
app.use((req,res,next)=>{
  res.set({'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','Content-Security-Policy':"default-src 'self'; script-src 'self' https://www.googletagmanager.com; style-src 'self'; img-src 'self' blob: https://*.google-analytics.com https://www.googletagmanager.com; connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com; frame-ancestors 'self'; object-src 'none'; base-uri 'none'; form-action 'self'"})
  if(!indexed || (mode==='paused'&&req.path==='/get-help') || (process.env.VERCEL==='1' && req.hostname!=='dogbitepros.com'))res.set('X-Robots-Tag','noindex, nofollow')
  next()
})
app.use('/assets',express.static(__dirname+'/public/assets',{maxAge:'1h'}))
app.get('/robots.txt',(req,res)=>res.type('text').send('User-agent: *\n'+(indexed?'Allow: /\nDisallow: /api/\nSitemap: '+domain+'/sitemap.xml':'Disallow: /')+'\n'))
app.get('/sitemap.xml',(req,res)=>res.type('xml').send('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+listed.map(x=>'<url><loc>'+domain+x+'</loc></url>').join('')+'</urlset>'))
const lookup=zip=>typeof zip==='string' && /^\d{5}$/.test(zip) && zipcodes.lookup(zip)?.country==='US' && zipcodes.lookup(zip)
app.get('/api/zip/:zip',(req,res)=>{
 const place=lookup(req.params.zip)
 res.set('Cache-Control','no-store').json(Boolean(place))
})
const upload=multer({limits:{files:3,fileSize:5*1024*1024,fields:5,fieldSize:9000,parts:10}}).array('photos',3)
const attempts=new Map()
setInterval(()=>attempts.clear(),60000).unref()
const {createHmac,timingSafeEqual}=require('node:crypto')
function sign(ref,exp){return createHmac('sha256',process.env.LEAD_TOKEN).update(ref+'.'+exp).digest('hex')}
function verify(ref,receipt){
 if(typeof receipt!=='string'||!/^\d{13}\.[a-f0-9]{64}$/.test(receipt))return false
 const [exp,sig]=receipt.split('.')
 return +exp>Date.now()&&timingSafeEqual(Buffer.from(sig),Buffer.from(sign(ref,exp)))
}
const okRef=ref=>typeof ref==='string'&&/^[0-9a-f]{8}-([a-f0-9]{4}-){3}[0-9a-f]{12}$/.test(ref)
app.use('/api',(req,res,next)=>{
 res.set('Cache-Control','no-store')
 if(mode!=='live'||req.method!=='POST'||req.headers['x-requested-with']!=='DogBitePros'||req.get('sec-fetch-site')==='cross-site')return res.sendStatus(403)
 const n=attempts.get(req.ip)||0
 if(n>=30)return res.sendStatus(429)
 attempts.set(req.ip,n+1)
 next()
})
async function forward(payload){
 const result=await fetch(endpoint,{method:'POST',redirect:'error',headers:{'Content-Type':'application/json','Authorization':'Bearer '+process.env.LEAD_TOKEN,'Idempotency-Key':payload.ref+'-'+payload.event},signal:AbortSignal.timeout(15000),body:JSON.stringify({...payload,received:new Date().toISOString()})})
 if(!result.ok)throw Error()
}
app.post('/api/reviews',multer({limits:{fields:8,fieldSize:512}}).none(),async(req,res)=>{
 const {name,phone,zip,victim,when,consent,email='',ref}=req.body||{}
 if(typeof name!=='string'||name.length>100||!/\p{L}/u.test(name)||/\p{Cc}/u.test(name))return res.sendStatus(400)
 const place=lookup(zip)
 if(!okRef(ref)||!place||typeof phone!=='string'||!/^([2-9]\d{2}){2}\d{4}$/.test(phone)||typeof email!=='string'||email.length>254||(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))||consent!=='yes'||!['self','other','none'].includes(victim)||!['today','week','month','half','year','older','unsure'].includes(when))return res.sendStatus(400)
 try{
   await forward({event:'review',ref,name:name.trim(),phone,email,zip,city:place.city,state:place.state,when,victim,consent,consentVersion:'review-v1'})
   const exp=Date.now()+3600000
   res.status(201).json({token:exp+'.'+sign(ref,exp)})
 }catch{res.sendStatus(502)}
})
app.post('/api/details',upload,async(req,res)=>{
 const {story='',ref,receipt}=req.body||{}
 if(!okRef(ref)||!verify(ref,receipt))return res.sendStatus(403)
 if(req.files.reduce((size,file)=>size+file.size,0)>4000000)return res.sendStatus(413)
 if(typeof story!=='string'||story.length>2000||(!story.trim()&&!req.files?.length))return res.sendStatus(400)
 const photos=[]
 try{
   for(const file of req.files||[]){
    const photo=sharp(file.buffer,{limitInputPixels:50000000})
    const info=await photo.metadata()
    if(!['jpeg','png','webp'].includes(info.format)||info.pages>1)return res.sendStatus(400)
    const data=await photo.rotate().resize({width:1800,height:1800,fit:'inside',withoutEnlargement:true}).jpeg({quality:85}).toBuffer()
    photos.push(data.toString('base64'))
   }
 }catch{return res.sendStatus(400)}
 try{
   await forward({event:'details',ref,story,photos})
   res.sendStatus(201)
 }catch{res.sendStatus(502)}
})

app.use((error,req,res,next)=>res.sendStatus(error instanceof multer.MulterError?400:500))
app.get(/.*/,(req,res)=>{
 const path=req.path
 if(Object.hasOwn(pages,path))return res.send(pages[path])
 if(path.endsWith('/')&&Object.hasOwn(pages,path.slice(0,-1)))return res.redirect(301,path.slice(0,-1))
 res.status(404).send(notFound)
})
if(require.main===module)app.listen(process.env.PORT||3000,'0.0.0.0')
module.exports=app
