(function () {
  'use strict';
  var base = new URL('recipes/', new URL('.', location.href));
  var cache = new Map();
  function hashName(name) {
    var hash = 2166136261;
    for (var i = 0; i < name.length; i++) hash = Math.imul(hash ^ name.charCodeAt(i), 16777619);
    return (hash >>> 0) & 63;
  }
  function load(file, binary) {
    if (cache.has(file)) {
      var existing = cache.get(file);
      cache.delete(file); cache.set(file, existing);
      return existing;
    }
    var promise = (async function () {
      var controller = new AbortController();
      var timeout = setTimeout(function () { controller.abort(); }, 20000);
      try {
        var response = await fetch(new URL(file, base).href, {signal: controller.signal});
        if (!response.ok) throw new Error('Recipe file unavailable: ' + file);
        if (!binary) return await response.json();
        var buffer = await response.arrayBuffer();
        if (buffer.byteLength % 12) throw new Error('Invalid recipe file');
        return new DataView(buffer);
      } finally { clearTimeout(timeout); }
    }());
    cache.set(file, promise);
    promise.catch(function () { if (cache.get(file) === promise) cache.delete(file); });
    while (cache.size > 32) cache.delete(cache.keys().next().value);
    return promise;
  }
  async function elementId(name) {
    var names = await load('names-' + hashName(name) + '.json');
    return Object.prototype.hasOwnProperty.call(names, name) ? names[name] : null;
  }
  window.LocalCraftRecipes = {
    combine: async function (first, second) {
      try {
        var ids = await Promise.all([elementId(first.trim()), elementId(second.trim())]);
        if (ids[0] === null || ids[1] === null) return {result: 'Nothing', unknown: true};
        var a = Math.min(ids[0], ids[1]), b = Math.max(ids[0], ids[1]);
        var bucket = ((Math.imul(a, 31) ^ b) >>> 0) & 255;
        var data = await load('pairs-' + bucket + '.bin', true);
        var low = 0, high = data.byteLength / 12 - 1;
        while (low <= high) {
          var middle = Math.floor((low + high) / 2), offset = middle * 12;
          var x = data.getUint32(offset, true), y = data.getUint32(offset + 4, true);
          if (x < a || (x === a && y < b)) low = middle + 1;
          else if (x > a || (x === a && y > b)) high = middle - 1;
          else {
            var id = data.getUint32(offset + 8, true);
            var elements = await load('elements-' + Math.floor(id / 4096) + '.json');
            var element = elements[id % 4096];
            if (!element) throw new Error('Missing result element');
            return {result: element[1], emoji: element[0], isNew: false};
          }
        }
        return {result: 'Nothing', unknown: true};
      } catch (error) {
        return {result: 'Nothing', error: true};
      }
    }
  };
}());
