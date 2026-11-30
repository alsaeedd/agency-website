// AdSense loader. The tag is injected only after the page goes idle or the
// visitor first interacts, so it never competes with first paint. The
// google-adsense-account meta in <head> stays for site verification.
(function () {
  var done = false
  function load() {
    if (done) return
    done = true
    var s = document.createElement('script')
    s.async = true
    s.crossOrigin = 'anonymous'
    s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7138183978612183'
    document.head.appendChild(s)
  }
  ;['pointerdown', 'keydown', 'touchstart', 'scroll'].forEach(function (e) {
    addEventListener(e, load, { once: true, passive: true })
  })
  function idle() {
    if ('requestIdleCallback' in window) requestIdleCallback(load, { timeout: 4000 })
    else setTimeout(load, 3000)
  }
  if (document.readyState === 'complete') idle()
  else addEventListener('load', idle, { once: true })
})()
