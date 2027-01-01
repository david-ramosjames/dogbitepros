// Only a public production page can start Analytics. No form value is read here.
;(() => {
  const script = document.currentScript
  const id = script.dataset.measurement
  if (!/^G-[A-Z0-9]+$/.test(id) || location.origin !== script.dataset.origin) return

  const key = 'analytics-consent-v1'
  const disabled = 'ga-disable-' + id
  const gpc = navigator.globalPrivacyControl === true
  let loaded = false
  let allowed = false
  let lastPage = ''
  const settings = document.createElement('section')
  settings.className = 'analytics-choice'
  settings.setAttribute('aria-label', 'Optional analytics')
  settings.innerHTML =
    '<span>Allow Google Analytics cookies to count visits and completed requests? <a href="/privacy">Privacy policy</a></span><div><button type="button" data-consent="no">Decline</button><button type="button" data-consent="yes">Allow</button></div>'
  document.body.prepend(settings)
  const choices = document.querySelectorAll('[data-analytics-settings]')
  for (const button of choices) {
    button.hidden = gpc
    button.addEventListener('click', () => {
      button.closest('dialog')?.close()
      settings.hidden = false
      settings.scrollIntoView({ block: 'start' })
      settings.querySelector('button').focus()
    })
  }
  function read() {
    try {
      return localStorage.getItem(key)
    } catch {
      return null
    }
  }
  // Report broad content groups. Never copy a URL query, fragment, state or guide slug.
  function page() {
    const group = location.pathname.split('/')[1]
    const route = [
      'get-help',
      'states',
      'guides',
      'dog-bite-laws',
      'about',
      'privacy',
      'faq',
      'checklist',
    ].includes(group)
      ? '/' + group
      : group
        ? '/resources'
        : '/'
    return { page_location: location.origin + route, page_title: route === '/' ? 'Home' : route.slice(1) }
  }
  function referrer() {
    try {
      const host = new URL(document.referrer).hostname
      for (const domain of [
        'google.com',
        'bing.com',
        'yahoo.com',
        'duckduckgo.com',
        'facebook.com',
        'instagram.com',
      ]) {
        if (host === domain || host.endsWith('.' + domain)) return 'https://' + domain + '/'
      }
    } catch {}
    return ''
  }
  function tag() {
    window.dataLayer.push(arguments)
  }
  function view() {
    if (!allowed) return
    const info = page()
    if (lastPage === info.page_location) return
    tag('event', 'page_view', { ...info, page_referrer: lastPage || referrer() })
    lastPage = info.page_location
  }
  function start() {
    if (allowed) return
    allowed = true
    window[disabled] = false
    window.dataLayer ||= []
    if (!loaded) {
      tag('consent', 'default', {
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
        analytics_storage: 'denied',
      })
    }
    // Set the page and consent defaults before the Google tag initializes.
    // The container may otherwise send the original document URL autonomously.
    tag('consent', 'update', { analytics_storage: 'granted' })
    const config = {
      ...page(),
      page_referrer: referrer(),
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_domain: 'none',
      cookie_flags: 'SameSite=Lax;Secure',
      cookie_expires: 60 * 60 * 24 * 90,
    }
    tag('set', config)
    if (!loaded) tag('js', new Date())
    tag('config', id, config)
    if (!loaded) {
      const tagScript = document.createElement('script')
      tagScript.async = true
      tagScript.referrerPolicy = 'no-referrer'
      tagScript.src = 'https://www.googletagmanager.com/gtag/js?id=' + id
      document.head.append(tagScript)
      loaded = true
    }
    view()
  }
  function stop() {
    window[disabled] = true
    if (allowed) tag('consent', 'update', { analytics_storage: 'denied' })
    allowed = false
    lastPage = ''
    for (const name of ['_ga', '_ga_' + id.slice(2)]) {
      document.cookie = name + '=; Max-Age=0; Path=/; SameSite=Lax; Secure'
    }
  }
  function apply(value) {
    settings.hidden = gpc || value === 'yes' || value === 'no'
    if (!gpc && value === 'yes') start()
    else stop()
  }
  settings.addEventListener('click', (event) => {
    const value = event.target.dataset.consent
    if (!value) return
    try {
      localStorage.setItem(key, value)
    } catch {}
    apply(value)
  })
  window.addEventListener('storage', (e) => {
    if (e.key === key || e.key === null) apply(read())
  })
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) apply(read())
  })
  window.addEventListener('review-navigation', view)
  window.addEventListener('review-delivered', () => {
    if (allowed && document.getElementById('review')?.dataset.mode === 'live') {
      tag('event', 'generate_lead', page())
    }
  })
  apply(read())
})()
