/* DATA DETECTIVE — randomness isolation for the Supabase library.
   supabase.js draws Math.random() once while it loads (a localStorage self-test).
   The game's own Math.random sequence (trace clock) must stay exactly as it would be
   without the online layer, so while supabase.js loads it gets a private generator.
   js/player/core.js restores the original Math.random immediately afterwards. */
(function () {
  "use strict";
  if (window.__ddMR) return;
  window.__ddMR = Math.random;
  Math.random = function () { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 4294967296; };
})();
