(function () {
  var preference = null;
  try { preference = localStorage.getItem('netowl-tema'); } catch (e) {}
  var light = preference === 'light' ||
    (preference !== 'dark' && window.matchMedia('(prefers-color-scheme: light)').matches);
  document.documentElement.classList.add(light ? 'light' : 'dark');
})();
