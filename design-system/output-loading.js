/* Text stays application-specific; loading presentation is shared. */
(function (root) {
  'use strict';
  const document = root.document;
  if (!document?.documentElement?.dataset?.kioskApp) return;
  if (root.EduvizeOutputLoadingInstalled) return;
  root.EduvizeOutputLoadingInstalled = true;
  const app = document.documentElement.dataset.kioskApp;
  const labels = {
    documents: 'Načítám dokumenty…',
    gallery: 'Načítám fotogalerii…',
    kiosk: 'Načítám kiosek…',
    'school-calendar': 'Načítám školní kalendář…',
    holidays: 'Načítám svátky…',
  };
  if (!document.querySelector('link[href*="/output-loading.css"]')) {
    const stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = '/eduvize-styly/design-system/output-loading.css?v=20261213-gallery-first-paint-r1';
    document.head.append(stylesheet);
  }
  if (app === 'school-systems') {
    function parentStatus() {
      try {
        if (root.location.hash === '#sis-frame=1' && root.parent !== root && root.parent.location.origin === root.location.origin)
          return root.parent.EduvizeSchoolStatus || null;
      } catch (_) {}
      return null;
    }
    function show(message = 'Načítám školní informace…', loading = true) {
      let main = document.querySelector('main.sis-screen');
      if (!main) { main = document.createElement('main'); main.className = 'sis-screen'; document.body.append(main); }
      const owner = parentStatus();
      if (owner) {
        main.hidden = true;
        document.documentElement.removeAttribute('data-edu-output-ready');
        owner.show(message, loading);
        return;
      }
      let status = document.getElementById('sisStartup');
      if (!status) {
        status = document.createElement('p'); status.id = 'sisStartup';
        status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite');
        document.body.append(status);
      }
      status.className = loading ? 'edu-output-loading edu-output-loading--screen' : 'edu-output-message edu-output-message--screen';
      status.dataset.eduOutputState = loading ? 'loading' : 'message';
      status.textContent = message;
      main.hidden = true;
      document.documentElement.removeAttribute('data-edu-output-ready');
    }
    function ready(revealContent = true) {
      const main = document.querySelector('main.sis-screen');
      if (main && revealContent) main.hidden = false;
      if (parentStatus()) {
        document.documentElement.dataset.eduOutputReady = 'true';
        return;
      }
      document.getElementById('sisStartup')?.remove();
      document.documentElement.dataset.eduOutputReady = 'true';
    }
    root.EduvizeSchoolStatus = Object.freeze({loading: () => show(), message: text => show(text, false), show, ready});
  }
  const loadingText = /^(?:Načítám|Načítání|Připravuji)(?:\s|…|$)/i;
  const tracked = new WeakSet();
  function decorate(node) {
    if (!(node instanceof Element) || tracked.has(node)) return;
    tracked.add(node);
    // Components with an explicit state already use the shared state classes.
    // Their wording must not change their appearance during a preview refresh.
    if (node.dataset.eduOutputState) return;
    const update = () => {
      const current = (node.textContent || '').trim();
      const active = loadingText.test(current);
      const gallery = node.classList.contains('gallery-message');
      const screen = node.parentElement === document.body;
      const label = gallery ? 'Načítám fotogalerii…' : labels[app];
      if (active && label && (gallery || screen) &&
          /(?:webovou galerii školy|publikovan(?:ý|ou|é)|Připravuji náhled|Načítám album)/i.test(current) && current !== label) {
        node.textContent = label;
      }
      node.classList.toggle('edu-output-loading', active);
      node.classList.toggle('edu-output-loading--screen', active && screen);
      node.classList.toggle('edu-output-loading--stage', active && gallery);
      node.classList.toggle('edu-output-loading--inline', active && !screen && !gallery);
    };
    update();
    new MutationObserver(update).observe(node, { childList: true, characterData: true, subtree: true });
  }
  function scan(host) {
    host.querySelectorAll('[data-edu-loading], [role="status"], .gallery-message, #quote, #names, #holiday, #rows .message').forEach(decorate);
  }
  function init() {
    scan(document);
    const header = document.querySelector('.edu-output-header');
    if (header) {
      const position = () => {
        const visible = header.getClientRects().length > 0;
        const bottom = visible ? header.getBoundingClientRect().bottom : 0;
        document.documentElement.style.setProperty('--edu-loading-top', `${Math.max(0, Math.round(bottom))}px`);
      };
      position();
      if (root.ResizeObserver) new ResizeObserver(position).observe(header);
      const shell = header.closest('.web-shell, .shell');
      if (shell) new MutationObserver(position).observe(shell, { attributes: true, attributeFilter: ['hidden'] });
    }
    const stage = document.getElementById('stage');
    if (stage?.classList.contains('gallery-stage')) {
      new MutationObserver(() => scan(stage)).observe(stage, { childList: true });
    }
    document.documentElement.dataset.eduLoadingReady = '1';
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})(typeof window === 'undefined' ? globalThis : window);
