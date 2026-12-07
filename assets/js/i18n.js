/**
 * Bilíngue PT/EN — script clássico (síncrono) carregado no fim do <body>,
 * aplica o idioma salvo antes da primeira pintura. O HTML já vem em PT.
 * Elementos: [data-pt][data-en] (innerHTML) · [data-pt-aria][data-en-aria] · [data-pt-href][data-en-href]
 */
(function () {
  var KEY = 'plm-lang';
  var stored = null;
  try { stored = localStorage.getItem(KEY); } catch (e) { /* storage blocked */ }
  var current = stored === 'en' ? 'en' : 'pt';

  function apply(lang) {
    current = lang === 'en' ? 'en' : 'pt';
    try { localStorage.setItem(KEY, current); } catch (e) { /* ignore */ }
    document.documentElement.lang = current === 'pt' ? 'pt-BR' : 'en';

    var nodes = document.querySelectorAll('[data-pt][data-en]');
    for (var i = 0; i < nodes.length; i++) {
      var text = nodes[i].getAttribute('data-' + current);
      if (text !== null && nodes[i].innerHTML !== text) nodes[i].innerHTML = text;
    }
    var aria = document.querySelectorAll('[data-pt-aria][data-en-aria]');
    for (var j = 0; j < aria.length; j++) aria[j].setAttribute('aria-label', aria[j].getAttribute('data-' + current + '-aria'));
    var hrefs = document.querySelectorAll('[data-pt-href][data-en-href]');
    for (var k = 0; k < hrefs.length; k++) hrefs[k].setAttribute('href', hrefs[k].getAttribute('data-' + current + '-href'));

    var opts = document.querySelectorAll('[data-lang-opt]');
    for (var o = 0; o < opts.length; o++) {
      var on = opts[o].getAttribute('data-lang-opt') === current;
      opts[o].classList.toggle('is-active', on);
    }
    var btn = document.getElementById('lang-btn');
    if (btn) btn.setAttribute('aria-label', current === 'pt' ? 'PT / EN — Switch to English' : 'PT / EN — Mudar para português');

    document.dispatchEvent(new CustomEvent('plm:lang', { detail: { lang: current } }));
  }

  window.PLM_LANG = {
    get: function () { return current; },
    set: apply,
    toggle: function () { apply(current === 'pt' ? 'en' : 'pt'); },
  };

  apply(current);
})();
