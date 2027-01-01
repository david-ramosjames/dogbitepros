const statistics=require('./statistics')
const stateClaims=require('./state-claims')
const icons=require('./icons.json')
const states=require('./states'),guides=require('./guides'),refs=require('./references.json')
const domain='https://dogbitepros.com',pages={}
const production=process.env.PUBLIC_SITE==='true'||process.env.VERCEL_ENV==='production'
const measurementId = process.env.GA_MEASUREMENT_ID ?? 'G-9MYF62X89T'
const analyticsEnabled = production && /^G-[A-Z0-9]{6,15}$/.test(measurementId)
const live=URL.parse(process.env.LEAD_WEBHOOK)?.protocol==='https:' && !!process.env.LEAD_TOKEN?.trim()
const mode=live?'live':production?'paused':'preview'
const icon=name=>icons[name]
const arrow=icon('arrow-right'), down=icon('chevron-down')
const brand=`<img src="/assets/mark.svg" alt="" width="43" height="46">Dog Bite<span>Pros</span>`
const logo=`<a class="brand" href="/">${brand}</a>`
const cta=`<a class="btn" href="/get-help">Free review ${arrow}</a>`
const slug=s=>s.toLowerCase().replaceAll(' ','-')
const statepath=s=>'/dog-bite-laws/'+slug(s)
const resource=id=>'/guides/'+id
const e=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')
const glink=id=>`<a href="${resource(id)}">${guides[id].title} ${arrow}</a>`
const navigation=`<header><div class="wrap bar">${logo}<nav id="nav">
<a href="/#steps">What to do</a>
<details><summary>Resources ${down}</summary><div class="drop">
<a href="/guides">All dog bite guides</a>
<a href="/guides/medical-care">First aid and medical care</a>
<a href="/guides/reporting">Reporting a bite</a>
<a href="/guides/insurance">Insurance and medical bills</a>
<a href="/guides/compensation">Compensation and claims</a>
<a href="/guides/dog-bite-statistics">U.S. dog bite statistics</a>
<a href="/guides/dog-bite-risk-by-breed">Bite risk by breed</a>
</div></details>
<a href="/dog-bite-laws">Laws by state</a><a href="/#faq">FAQs</a>
</nav>${cta}<button class="menu" aria-label="Toggle navigation" aria-controls="nav" aria-expanded="false">${icon('menu')}</button></div></header>`
function render(path,title,desc,body,crumbs=[]){
const focused=path==='/get-help'
const verify=process.env.GOOGLE_SITE_VERIFICATION
const schema={'@context':'https://schema.org','@type':'WebPage',url:domain+path,name:title,description:desc,isPartOf:{'@type':'WebSite',name:'Dog Bite Pros',url:domain}}
if(crumbs.length)schema.breadcrumb={'@type':'BreadcrumbList',itemListElement:[...crumbs,[title,path]].map(([name,link],i)=>({'@type':'ListItem',position:i+1,name,item:domain+link}))}
pages[path]=`<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${e(title)} | Dog Bite Pros</title><meta name="description" content="${e(desc)}">
${path==='/'&&production&&verify&&/^[a-zA-Z0-9_-]+$/.test(verify)?'<meta name="google-site-verification" content="'+verify+'">':''}
<link rel="canonical" href="${domain+path}"><link rel="icon" href="/assets/mark.svg">
<meta property="og:title" content="${e(title)}"><meta property="og:description" content="${e(desc)}"><meta property="og:image" content="${domain}/assets/buddy.webp"><meta property="og:url" content="${domain+path}"><meta property="og:type" content="website">
<link rel="preload" href="/assets/dm.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/site.css?v=6"><script defer src="/assets/ui.js?v=6"></script>
${analyticsEnabled && path !== '/404' ? `<script defer src="/assets/analytics.js?v=1" data-measurement="${measurementId}" data-origin="${domain}"></script>` : ''}
<script type="application/ld+json">${JSON.stringify(schema)}</script></head>
<body>${focused?body:`<a class="skip" href="#main">Skip to content</a>${navigation}<main id="main">
${crumbs.length?`<div class="wrap crumbs">${crumbs.map(([name,url])=>`<a href="${url}">${name}</a>`).join(icon('chevron-right'))}</div>`:''}
${body}</main><a class="btn floating" href="/get-help"><span>Free case review</span> ${arrow}</a>
<footer><div class="wrap"><div class="footrow">${logo}<a href="/guides">Guides</a><a href="/dog-bite-laws">State laws</a><a href="/about">About us</a><a href="/privacy">Privacy</a><button type="button" hidden data-analytics-settings>Analytics choices</button></div>
<p>Dog Bite Pros is a lead generation service, not a law firm. We offer general information and connections to independent attorneys. Using this site does not create an attorney-client relationship. For legal or medical advice, consult a qualified professional.</p>
<small>© 2026 Dog Bite Pros${live||production?'':' · Preview mode'}</small></div></footer>`}</body></html>`
}
const privacy=live
  ? 'We check the incident ZIP code to find a city and state. With your permission, we send your name, phone, optional email and incident details to our intake provider to connect you with one independent partner attorney. You can add notes and photos after submitting. We resize photos and remove metadata before forwarding them.'
  : mode==='paused'
    ? 'Online requests are paused. You can view both steps without filling in any fields. The form does not send or store your answers while requests are paused.'
    : 'This test form checks the ZIP code on our server. It does not send your name, phone, email, notes or photos. Please use test details only.'
const form=require('./intake')(icon,mode,privacy)
const focusTitle='Free case review'
const shell=`<main class="focus-shell"><div class="brand">${brand}</div><div class="focus-slot"></div><p class="disclosure">Dog Bite Pros connects you with independent attorneys. We are not a law firm.</p></main>`
render('/get-help',focusTitle,'Free dog bite case review form for incident details and contact information.',shell.replace('class="focus-slot">','class="focus-slot">'+form.replace('<h2>Free case review</h2>','<h1>Free case review</h1>')))
const steps=[
['Get medical care','Wash the wound with soap and water. Get prompt care for any broken skin.','medical-care'],
['Save the evidence','Take photos when it’s safe. Keep the owner’s details and any witness contacts.','evidence'],
['Report the bite','Call local animal control or the police. Ask for a copy of the report.','reporting'],
['Know your options','Learn how insurance, medical bills and a possible claim fit together.','compensation']]
const faq=[
['Do I need a doctor for a small dog bite?','Yes, if the skin broke. Even a tiny puncture can get infected. Seek care promptly and ask about tetanus and rabies.','medical-care'],
['What if I don’t know the dog’s vaccination status?','Contact a clinician and your health department urgently. Describe the dog and where it went. Never delay care while you look for the owner.','rabies'],
['Will the dog be put down if I report the bite?','A report does not automatically mean euthanasia. Health officials may arrange observation. Local rules, health, past incidents and the severity of the bite can affect the outcome.','reporting'],
['Who pays my medical bills?','You can use your health coverage while you look into the owner’s liability insurance. Homeowners or renters policies may cover the injury, subject to policy terms and exclusions.','insurance'],
['Can I make a claim if the dog has never bitten before?','Possibly. Some states allow claims without a prior bite. Others look at warning signs, handling or whether a local leash rule applied.','first-bite'],
['How much is my dog bite claim worth?','There’s no reliable flat amount. Medical costs, missed work, scarring, future care and the evidence of responsibility can all matter.','compensation'],
['Is Dog Bite Pros a law firm?','No. We provide information and help people request contact from independent attorneys. There is no charge to request a review. Ask the attorney about fees before agreeing to representation.',null]]
const statePicker=(anchor='')=>`<label class="state-select">${icon('map-pin')}<select aria-label="Find your state"><option value="">Select a state</option>${Object.keys(states).map(s=>`<option value="${statepath(s)}${anchor}">${s}</option>`).join('')}</select></label>`
const home=`<template id="focus-template">${shell}</template><section class="hero"><div class="scene"><img src="/assets/buddy.webp" alt="" width="2172" height="724" fetchpriority="high"></div><div class="wrap hero-inner">
<div class="intro"><h1>Bitten by a dog?<br><span>We can <em>help.<svg viewBox="0 0 175 18" preserveAspectRatio="none" aria-hidden="true"><path d="M3 13Q67 -5 171 10Q176 11 171 14Q80 7 6 17Q0 17 3 13" fill="#ff514a"/></svg></em></span></h1>
<p>Learn what to do after a bite and how to request a free review from an attorney.</p></div>
${form}</div></section>
<section class="wrap section" id="steps"><h2>What to do after a dog bite</h2>
<div class="steps">${steps.map(([name,copy,id],i)=>`<a href="${resource(id)}"><img alt="" loading="lazy" width="126" height="114" src="/assets/step${i}.webp"><div><h3>${name} ${arrow}</h3><p>${copy}</p></div></a>`).join('')}</div>
<p class="urgent">For severe bleeding or immediate danger, call <a href="tel:911">911</a>.</p>
<a class="inline" href="/guides/what-to-do">See the full do’s and don’ts ${arrow}</a><div class="call">${cta}</div></section>
<section class="state-band"><div class="wrap"><div><h2>Dog bite laws by state</h2><p>Choose the state where the bite happened.</p></div><div>${statePicker()}<a href="/dog-bite-laws">Browse all state guides ${arrow}</a></div></div></section>
${statistics.summary(arrow)}
<section class="wrap section questions" id="faq"><h2>Common dog bite questions</h2>${faq.map(([q,a,g])=>`<details><summary>${q}${icon('plus')}</summary><p>${a}</p><a href="${g?resource(g):'/about'}">Read more ${arrow}</a></details>`).join('')}<a class="inline" href="/guides">Explore all guides ${arrow}</a><div class="call">${cta}</div></section>`
render('/','Dog Bite Help & Free Case Review','Learn what to do after a dog bite, explore the law in your state and find out how a free case review works.',home)

const root=[['Home','/']]
const banner=`<div class="banner"><h2>Need help after a bite?</h2>${cta}</div>`
const article=(title,desc,text,links,related)=>`<article class="wrap article"><h1>${title}</h1><p class="lede">${desc}</p>${related?'<a class="inline start-link" href="/get-help">Free case review '+arrow+'</a>':''}${text}
${links?`<div class="sources"><h3>Sources and further reading</h3>${links.map(([name,url])=>`<a href="${url}">${name} ${icon('arrow-up-right')}</a>`).join('')}</div>`:''}
${banner}${related?`<h2>Related guides</h2><div class="list">${related.map(glink).join('')}<a href="/dog-bite-laws">Find the law in your state ${arrow}</a></div>`:''}</article>`
render('/guides','Dog bite resources','Answers to questions about dog bite first aid, reporting, insurance, evidence and legal options.',
`<section class="wrap directory"><h1>Dog bite resources</h1>${[...new Set(Object.values(guides).map(g=>g.group))].map(group=>`<h2>${group}</h2><div class="list">${Object.keys(guides).filter(id=>guides[id].group===group).map(glink).join('')}</div>`).join('')}${banner}</section>`,root)
const stateComparison=`<h2>How does my state compare?</h2>
<p>Choose a state to see claim counts and average costs alongside the U.S. average for the same year. The 2019 data covers all 50 states and D.C. Newer reports list selected states.</p>
${statePicker('#claims')}`
for(const [key,g] of Object.entries(guides)){
const text=g.sections.map(([q,a],index)=>`<h2>${q}</h2><p>${a}</p>${key==='dog-bite-statistics'&&index===0?statistics.chart+stateComparison:''}`).join('')
render(resource(key),g.title,g.answer,article(g.title,g.answer,text,g.sources,g.related),[...root,['Guides','/guides']])
}
render('/dog-bite-laws','Dog bite laws by state','Look up dog bite liability rules, claim counts and average costs in all 50 states and Washington, D.C.',
`<section class="wrap directory"><h1>Dog bite laws by state</h1><p class="lede">Where did the bite happen? Find local rules, insurance claim statistics and what to document.</p><label class="search">${icon('search')}<input aria-label="Search by state or abbreviation" placeholder="Search by state or abbreviation" type="search"></label><div class="statelist list">${Object.entries(states).map(([state,[code]])=>`<a data-code="${code}" href="${statepath(state)}">${state} ${arrow}</a>`).join('')}</div><p hidden id="noresult">No matching states. Try the state name or two-letter abbreviation.</p>${banner}</section>`,root)
for(const [s,[code,title,rule,evidence,authority]] of Object.entries(states)){
const sources=refs[s]||[[authority,'https://www.mwl-law.com/wp-content/uploads/2018/02/DOG-BITE-LAWS-CHART.pdf']]
const text=`<h2>Who could be responsible?</h2><p>${rule}</p>${stateClaims(s,code)}<h2>What should I document?</h2><p>${evidence}</p>
<h2>How do I report a bite in ${s}?</h2><p>Contact animal control or local police where the bite happened. Include the location, time, dog description and owner’s details if available. Ask the local health department about rabies follow-up. Keep the report number.</p>
<h2>How long do I have to act?</h2><p>Ask a ${s} attorney promptly about the filing deadline for your situation. The type of claim, age of the injured person and involvement of a public agency can change the timing. Don’t assume a bite report or insurance claim pauses a court deadline.</p>`
render(statepath(s),s+' dog bite laws',title,article(s+' dog bite laws',title,text,sources,['reporting','insurance','evidence']),[...root,['Laws by state','/dog-bite-laws']])
}
render('/about','About Dog Bite Pros','How Dog Bite Pros helps people understand their options after a dog bite.',article('About Dog Bite Pros','We help people across the U.S. find information and request a free dog bite case review.',`<h2>How it works</h2><p>Dog Bite Pros is a lead generation service. When requests are open, we use the ZIP code where the bite happened to look for a participating attorney. With your permission, we share your name, contact information and incident details with one independent attorney. Availability varies by area. A match and a particular outcome are never guaranteed.</p>
<h2>What does it cost?</h2><p>There is no charge to request a review. If you decide to hire an attorney, discuss fees and expenses directly with them before signing.</p><h2>What are the limits?</h2><p>We are not a law firm or a medical provider. Our guides are general education. A submission does not create an attorney-client relationship, file a report or preserve a legal deadline.</p>`,null,null),root)
render('/privacy','Privacy policy','How Dog Bite Pros handles information in the review form.',article('Privacy policy',privacy,`<h2>What the site processes</h2><p>Our host processes network requests, including your IP address. We use no advertising cookies.</p>
<h2>Optional Google Analytics</h2><p>If you choose Allow, Google Analytics uses cookies to count visits to sections of this site and completed review requests. Google receives a browser identifier, device and network information, a general page category and, for some visits, the referring search engine or social network. We do not include names, contact details, ZIP codes, incident descriptions, photos or other form answers in analytics events. We disable Google advertising features.</p>
<p>Declining has no effect on the form or guides. We store your choice in this browser and honor Global Privacy Control. Change your choice below to stop future measurement and clear this site’s analytics cookies. <a href="https://policies.google.com/technologies/partner-sites">How Google uses data</a></p>
<button type="button" hidden data-analytics-settings>Analytics choices</button>
<h2>Contact details and photos</h2><p>Use your own contact information. Avoid sending identification documents, intimate photos or other people’s personal details. Submissions are not protected by attorney-client privilege.</p>`,null,null),root)
render('/404','Page not found','The requested page could not be found.',article('Page not found','Try the home page or browse the dog bite guides.','<a href="/guides">All resources</a>'),root)
const notFound=pages['/404']
delete pages['/404']
module.exports={pages,notFound,domain,production,mode}
