(function () {
  'use strict';
  var status;
  function notify(message) {
    if (!status) {
      status = document.createElement('div');
      status.setAttribute('role', 'status');
      status.style.cssText = 'position:fixed;left:12px;right:12px;top:12px;z-index:1000;padding:12px 16px;background:#fff2d7;border:1px solid #bd841b;border-radius:6px;font:14px/1.4 sans-serif;color:#382b13;cursor:pointer';
      status.addEventListener('click', function () { status.remove(); status = null; });
      document.body.appendChild(status);
    }
    status.textContent = message;
  }
  var original = window.LocalCraftRecipes.combine;
  window.LocalCraftRecipes.combine = async function () {
    var result = await original.apply(this, arguments);
    if (result.error) notify('Could not load the local recipes. Check your connection and try again.');
    else if (result.unknown) notify('This combination is not in the local recipe library. This version uses known recipes and cannot generate new ones.');
    else if (status) { status.remove(); status = null; }
    return result;
  };
}());
