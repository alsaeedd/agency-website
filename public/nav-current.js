// Static pages: on narrow screens the header nav scrolls sideways. Keep the current tab in view and
// fade only the edges that hide more tabs (data-sx = start | mid | end drives the mask in pages.css).
(function () {
  var n = document.querySelector('.site-nav');
  if (!n) return;
  var a = n.querySelector('[aria-current]');
  function edge() {
    var max = n.scrollWidth - n.clientWidth, p = Math.abs(n.scrollLeft);
    n.setAttribute('data-sx', max < 2 ? 'none' : p < 2 ? 'start' : p > max - 2 ? 'end' : 'mid');
  }
  if (a && n.scrollWidth > n.clientWidth + 1) {
    var r = a.getBoundingClientRect(), nr = n.getBoundingClientRect();
    n.scrollLeft += r.left + r.width / 2 - (nr.left + nr.width / 2);
  }
  edge();
  n.addEventListener('scroll', edge, { passive: true });
  addEventListener('resize', edge, { passive: true });
})();
