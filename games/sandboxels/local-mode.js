(function () {
  'use strict';
  window.open = function () { return { focus: function () {} }; };
  function clean(root) {
    var links = root.querySelectorAll ? root.querySelectorAll('a[href]') : [];
    links.forEach(function (link) {
      var href = link.getAttribute('href');
      if (!href || href[0] === '#' || href.indexOf('blob:') === 0 || link.hasAttribute('download')) return;
      var url = new URL(href, location.href);
      if (url.origin !== location.origin || url.pathname.indexOf(new URL('.', location.href).pathname) !== 0) {
        link.removeAttribute('href'); link.removeAttribute('target');
      }
    });
    var controls = root.querySelectorAll ? root.querySelectorAll('[onclick]') : [];
    controls.forEach(function (control) {
      if (/window\.open\(|https?:\/\//.test(control.getAttribute('onclick'))) control.hidden = true;
    });
  }
  document.addEventListener('click', function (event) {
    var link = event.target.closest && event.target.closest('a');
    if (!link || !link.getAttribute('href')) return;
    var href = link.getAttribute('href');
    if (href[0] === '#' || href.indexOf('blob:') === 0 || link.hasAttribute('download')) return;
    var url = new URL(href, location.href);
    if (url.origin !== location.origin) { event.preventDefault(); event.stopImmediatePropagation(); }
  }, true);
  document.addEventListener('DOMContentLoaded', function () {
    clean(document);
    new MutationObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.type === 'attributes') clean(entry.target.parentElement || document);
        entry.addedNodes.forEach(function (node) { if (node.nodeType === 1) clean(node.parentElement || document); });
      });
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['href'] });
  });
}());
