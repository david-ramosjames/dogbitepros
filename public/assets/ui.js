const $=s=>document.querySelector(s)
const menu=$('.menu'),nav=$('nav')
function toggleMenu(open){
  if(!nav)return
  nav.classList.toggle('open',open)
  menu.setAttribute('aria-expanded',String(open))
  if(!open)$('nav details').open=false
}
if(menu)menu.onclick=()=>toggleMenu(!nav.classList.contains('open'))
document.addEventListener('click',event=>{
  if(!event.target.closest('header')||event.target.closest('a'))toggleMenu(false)
})
document.addEventListener('keydown',event=>{
  if(event.key==='Escape')toggleMenu(false)
})
$('.state-select select')?.addEventListener('change',function(){
  if(this.value)location.href=this.value
})
$('.search input')?.addEventListener('input',function(){
  const q=this.value.trim().toLowerCase()
  let count=0
  for(const item of document.querySelectorAll('.statelist a')){
    item.hidden=!(item.textContent.toLowerCase().includes(q)||item.dataset.code.toLowerCase()===q)
    if(!item.hidden)count++
  }
  $('#noresult').hidden=!!count
})
const floating=$('.floating'),card=$('#review')
if(card){
  function updateHelp(){
    if(!floating)return
    const box=card.getBoundingClientRect()
    const inView=box.top<innerHeight && box.bottom>0
    const overlap=box.bottom>innerHeight-104 && box.right>innerWidth-255 && box.top<innerHeight
    floating.classList.toggle('off',overlap || (innerWidth<=940 && inView))
  }
  updateHelp()
  new ResizeObserver(updateHelp).observe(card)
  addEventListener('scroll',updateHelp,{passive:true})
  addEventListener('resize',updateHelp)
  const incident=$('#incident'),contact=$('#contact'),extra=$('#extra'),done=$('.done')
  const {name:fullName,phone,email}=contact.elements, {zip}=incident.elements
  const err=$('#err'),live=card.dataset.mode==='live',paused=card.dataset.mode==='paused'
  const digits=()=>phone.value.replace(/\D/g,'').replace(/^1(?=\d{10}$)/,'')
  let files=[],ref,receipt,openReview
  function show(active){
    err.textContent=''
    for(const section of card.querySelectorAll('form, .done'))section.hidden=active!==section
    $('.form-title').hidden=active===extra||active===done
    card.classList.toggle('second',active===contact)
    $('.progress [aria-current]')?.removeAttribute('aria-current')
    if(active===incident||active===contact){
      $('.progress').children[active===incident?0:1].setAttribute('aria-current','step')
    }
    card.focus({preventScroll:true})
    if(location.pathname==='/get-help')scrollTo(0,0)
    else card.scrollIntoView({block:'center'})
  }
  fullName.oninput=()=>fullName.setCustomValidity('')
  phone.oninput=()=>phone.setCustomValidity('')
  phone.onblur=()=>{
    const n=digits()
    if(/^\d{10}$/.test(n))phone.value='('+n.slice(0,3)+') '+n.slice(3,6)+'-'+n.slice(6)
  }
  zip.oninput=()=>{zip.value=zip.value.replace(/\D/g,'');zip.setCustomValidity('')}
  email.oninput=()=>email.setCustomValidity('')
  function invalid(input,msg){input.setCustomValidity(msg);input.reportValidity()}
  function step(form,action){
    form.onsubmit=async event=>{
      event.preventDefault()
      const btn=form.querySelector('.submit')
      if(btn.disabled)return
      const label=btn.innerHTML
      err.textContent=''
      btn.innerText='Please wait…'
      form.querySelectorAll('button').forEach(b=>b.disabled=true)
      try{await action()}
      catch{
        err.textContent=form===extra?'Your original request is safe. Check your files and try again.':
          form===contact?'We couldn’t confirm delivery. Your answers are still here. Please try again.':
          'We couldn’t check the ZIP code. Please try again.'
      }
      finally{
        form.querySelectorAll('button').forEach(b=>b.disabled=false)
        btn.innerHTML=label
      }
    }
  }
  step(incident,async()=>{
    if(!paused){
      const code=zip.value
      if(!/^\d{5}$/.test(code))return invalid(zip,'Enter a five-digit US ZIP code.')
      const response=await fetch('/api/zip/'+code)
      if(!response.ok)throw Error()
      const valid=await response.json()
      if(code!==zip.value)return
      if(!valid)return invalid(zip,'Check the ZIP code and try again.')
    }
    openReview?.()
    show(contact)
  })
  $('.back').onclick=()=>show(incident)
  step(contact,async()=>{
    if(paused)return
    if(!/\p{L}/u.test(fullName.value)||/\p{Cc}/u.test(fullName.value))return invalid(fullName,'Enter your name.')
    if(!/^([2-9]\d{2}){2}\d{4}$/.test(digits()))return invalid(phone,'Enter a 10-digit US phone number with area code.')
    if(email.value&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value))return invalid(email,'Check your email address.')
    if(live){
      const data=new FormData(incident)
      ref??=crypto.randomUUID()
      for(const [k,v] of new FormData(contact))data.set(k,v)
      data.set('name',fullName.value.trim())
      data.set('phone',digits());data.set('ref',ref)
      const res=await fetch('/api/reviews',{method:'POST',headers:{'X-Requested-With':'DogBitePros'},body:data})
      if(res.status!==201)throw Error()
      receipt=await res.json()
      window.dispatchEvent(new Event('review-delivered'))
    }
    incident.reset();contact.reset()
    show(extra)
  })
  if(extra){
    const {photos,story}=extra.elements
    function showFiles(){
      $('#files').replaceChildren()
      files.forEach((file,i)=>{
        let row=document.createElement('div'),remove=document.createElement('button')
        row.textContent=file.name
        remove.textContent='Remove'
        remove.type='button'
        remove.onclick=()=>{files.splice(i,1);showFiles();err.textContent=''}
        row.append(remove)
        $('#files').append(row)
      })
    }
    photos.onchange=()=>{
      const next=[...files,...photos.files]
      photos.value=''
      if(next.length>3||next.reduce((n,f)=>n+f.size,0)>4000000||next.some(f=>!['image/jpeg','image/png','image/webp'].includes(f.type))){
        err.textContent='Photos not added. Choose up to 3 JPG, PNG or WebP files totaling 4 MB or less.'
        return
      }
      files=next;err.textContent='';showFiles()
    }
    function finish(){
      extra.reset();files=[];showFiles();receipt=null;ref=null;show(done)
    }
    step(extra,async()=>{
      if(!files.length&&!story.value.trim()){err.textContent='Add notes or a photo, or choose Skip and finish.';return}
      if(live){
        const data=new FormData()
        data.set('ref',ref);data.set('receipt',receipt.token)
        data.set('story',story.value)
        files.forEach(f=>data.append('photos',f))
        const res=await fetch('/api/details',{method:'POST',headers:{'X-Requested-With':'DogBitePros'},body:data})
        if(res.status!==201)throw Error()
      }
      finish()
    })
    $('.skip-extra').onclick=finish
    $('.done button').onclick=()=>show(incident)
  }
  $('.privacy-open').onclick=()=>card.querySelector('dialog').showModal()
  $('.privacy-close').onclick=()=>card.querySelector('dialog').close()
  // Move the same live form into the focused view so a visitor never retypes answers.
  const template=$('#focus-template')
  if(template){
    const previousTitle=document.title
    const home=document.createElement('div')
    const shell=template.content.firstElementChild.cloneNode(true)
    const slot=shell.querySelector('.focus-slot')
    const marker=document.createComment('Homepage intake position')
    card.before(marker)
    home.append(...document.body.childNodes)
    document.body.append(home)
    function focusView(enabled){
      if(enabled){
        home.hidden=true
        document.body.append(shell)
        slot.append(card)
        document.title='Free case review | Dog Bite Pros'
        scrollTo(0,0)
        card.focus({preventScroll:true})
      }else{
        home.hidden=false
        marker.after(card)
        shell.remove()
        document.title=previousTitle
        updateHelp()
      }
      window.dispatchEvent(new Event('review-navigation'))
    }
    openReview=()=>{
      if(location.pathname==='/get-help')return
      history.pushState({intake:true},'','/get-help')
      focusView(true)
    }
    for(const a of home.querySelectorAll('a[href="/get-help"]')){
      a.addEventListener('click',event=>{
        if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return
        event.preventDefault()
        openReview()
      })
    }
    window.addEventListener('popstate',()=>focusView(location.pathname==='/get-help'))
  }
}
