(() => {
  const mount = () => {
    if (!document.body || document.querySelector('.gs-story-footer')) return;
    const footer = document.createElement('footer');
    footer.className = 'gs-story-footer';
    footer.setAttribute('aria-label', 'Golpo Solpo tagline');
    const badge = document.createElement('div');
    badge.setAttribute('data-award-badge', '');
    badge.setAttribute('data-type', 'golden-kitty');
    badge.setAttribute('data-label', 'Unforgettable Bites. Untold Stories.');
    badge.setAttribute('role', 'img');
    badge.textContent = 'Unforgettable Bites. Untold Stories.';
    footer.appendChild(badge);
    document.body.appendChild(footer);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
  else mount();
})();
