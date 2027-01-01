module.exports=(icon,mode,privacy)=>{
const arrow=icon('arrow-right'),live=mode==='live',paused=mode==='paused'
// Only the live form has a network submission target, even without JavaScript.
const submitTo=path=>live?`method="post" action="/api/${path}"`:'method="dialog" autocomplete="off"'
return `<div class="card" id="review" tabindex="-1" data-mode="${mode}" aria-label="Free case review" role="region">
<div class="form-title"><h2>Free case review</h2>
${paused?'<div class="availability"><strong>Requests are paused.</strong> You can view both steps without entering any details.</div>':`<p>${icon('clock-3')} About 1 minute <i></i> No obligation</p>`}
<div class="progress"><span aria-current="step">1. Incident details</span><span>2. Contact info</span></div></div>
<form id="incident" ${submitTo('reviews')} ${paused?'novalidate':''}>
<fieldset><legend>Who was bitten by a dog?</legend>
<div class="choices">${[['self','I was'],['other','Someone else'],['none','No bite']].map(([v,t])=>`<label><input name="victim" type="radio" value="${v}" required><span>${t}</span></label>`).join('')}</div></fieldset>
<div class="fields">
<label><span class="long">When did it happen?</span><span class="short">How long ago?</span><span class="input">${icon('calendar-days')}<select name="when" required><option value="" disabled selected>Select time</option><option value="today">Today</option><option value="week">1–7 days ago</option><option value="month">8–30 days ago</option><option value="half">1–6 months ago</option><option value="year">6–12 months ago</option><option value="older">Over 1 year ago</option><option value="unsure">Not sure</option></select>${icon('chevron-down')}</span></label>
<label><span class="long">ZIP code where it happened</span><span class="short">Incident ZIP</span><span class="input">${icon('map-pin')}<input name="zip" inputmode="numeric" autocomplete="off" maxlength="5" placeholder="ZIP code" required></span></label>
</div>
<button class="btn submit" type="submit">Continue ${arrow}</button>
<p class="privacy">${icon('lock-keyhole')} ${paused?'No form details are sent':'Shared only with your permission'}</p>
</form>
<form id="contact" ${submitTo('reviews')} hidden>
<button type="button" class="back">${icon('arrow-left')} Edit incident details</button>
<div class="fields">
<label>Your full name<input type="text" name="name" autocomplete="${paused?'off':'name'}" maxlength="100" required placeholder="Full name"></label>
<label>Phone number<span class="input">${icon('phone')}<input name="phone" autocomplete="${paused?'off':'tel'}" type="tel" inputmode="tel" required placeholder="(555) 234-0123"></span></label>
<label>Email address <span class="muted">(optional)</span><input type="email" autocomplete="${paused?'off':'email'}" name="email" placeholder="you@example.com" maxlength="254"></label>
</div>
<label class="agree"><input type="checkbox" required name="consent" value="yes"><span>I agree that Dog Bite Pros may share my information with one independent partner attorney and that both may call or email me about this request.</span></label>
<p class="consent">${mode==='preview'?'Preview only. Use test details. Nothing will be sent. ':''}Dog Bite Pros is not a law firm. <button class="privacy-open" type="button">Privacy policy</button></p>
<button class="btn submit" type="submit" ${paused?'disabled':''}>${paused?'Requests paused':'Request my free review '+arrow}</button>
</form>
${paused?'':`<form id="extra" ${submitTo('details')} hidden>
<h2>${live?'Request received':'Preview complete'}</h2><p>${live?'Your request is saved. You can add a few more details for the attorney.':'This was a test. Nothing was saved or shared. You can try adding optional details below.'}</p>
<div class="extra"><label>What happened? <span class="muted">(optional)</span><textarea name="story" rows="3" maxlength="2000" placeholder="Share what you remember."></textarea></label>
<label class="file">${icon('camera')} Add photos (optional)<input type="file" name="photos" accept="image/jpeg,image/png,image/webp" multiple></label>
<small>Up to 3 JPG, PNG or WebP files, 4 MB total. Avoid IDs, faces and identifying details.</small><div id="files" aria-live="polite"></div></div>
<button class="btn submit" type="submit">Add to my request ${arrow}</button><button class="skip-extra" type="button">Skip and finish</button>
</form>
<div hidden class="done">${icon('circle-check')}<h2>${live?'Thank you':'Test finished'}</h2><p>${live?'Keep your phone nearby for a call about your request.':'No details or photos were sent and no one will call.'}</p><button type="button">${live?'Start a new request':'Try again'}</button></div>`}
<dialog aria-labelledby="priv-title"><h2 id="priv-title">Privacy policy</h2>
<p>${privacy}</p>
<p>The host processes network requests, including your IP address. If you allow Google Analytics cookies, we count visits and successful requests without including your form answers. Leave out identification documents, intimate photos and other people’s personal details. Submissions are not protected by attorney-client privilege.</p>
<button type="button" hidden data-analytics-settings>Analytics choices</button>
<button type="button" class="btn privacy-close">Back to my request</button></dialog>
<div id="err" role="alert"></div><noscript>Please enable JavaScript to use this form.</noscript></div>`}
