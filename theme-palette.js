(function () {
  'use strict';
  var KEY = 'gs-palette-mode';
  var root = document.documentElement;
  var mode = 'midnight';
  try { mode = localStorage.getItem(KEY) === 'classic' ? 'classic' : 'midnight'; } catch (_) {}
  var css = document.createElement('link');
  css.rel = 'stylesheet'; css.href = '/theme-palette.css';
  document.head.appendChild(css);
  function apply(value) {
    mode = value === 'midnight' ? 'midnight' : 'classic';
    if (mode === 'midnight') root.setAttribute('data-gs-palette', 'midnight');
    else root.removeAttribute('data-gs-palette');
    try { localStorage.setItem(KEY, mode); } catch (_) {}
    var b = document.querySelector('.gs-palette-toggle');
    if (b) {
      b.setAttribute('aria-pressed', mode === 'midnight' ? 'true' : 'false');
      b.setAttribute('aria-label', mode === 'midnight' ? 'Switch to the existing color palette' : 'Switch to the midnight color palette');
      var label = b.querySelector('.gs-palette-toggle-label');
      if (label) label.textContent = mode === 'midnight' ? 'Midnight palette' : 'Classic palette';
    }
  }
  function install() {
    if (!document.body || document.querySelector('.gs-palette-toggle')) return;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'gs-palette-toggle';
    b.setAttribute('aria-pressed', mode === 'midnight' ? 'true' : 'false');
    b.setAttribute('aria-label', mode === 'midnight' ? 'Switch to the existing color palette' : 'Switch to the midnight color palette');
    b.innerHTML = '<span class="gs-palette-track" aria-hidden="true"></span><span class="gs-palette-toggle-label"></span>';
    b.addEventListener('click', function () { apply(mode === 'midnight' ? 'classic' : 'midnight'); });
    document.body.appendChild(b);
    apply(mode);
  }
  apply(mode);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install, { once: true }); else install();
  window.addEventListener('storage', function (e) { if (e.key === KEY) apply(e.newValue); });
})();
