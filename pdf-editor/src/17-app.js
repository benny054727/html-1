/* ---------- App: offline support and installing to the home screen ---------- */
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').then(reg => {
      // an app left open in the background never reloads by itself: look for a new version whenever it comes back
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
    }).catch(e => console.warn('offline support unavailable', e));
  });
  // a new version took over while this one is running: offer to switch (the work is saved first)
  // (the very first install also takes over, but that is not an update)
  let ranBy = navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (ranBy) $('updateBar').hidden = false;
    ranBy = navigator.serviceWorker.controller;
  });
}
$('updateBtn').onclick = async () => {
  $('updateBtn').disabled = true;
  try { finishInline(); await autosave(true); } catch (_) {}
  location.reload();
};
const APP_VERSION = (document.querySelector('script[src*="app.js?v="]')?.getAttribute('src').match(/v=(\d+)/) || [])[1] || '';
$('appVersion').textContent = APP_VERSION ? 'גרסה ' + APP_VERSION : '';
let installEvent = null;
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function showInstall(on) { $('installBtn').hidden = !on; $('installMenuBtn').hidden = !on; }
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e; showInstall(true); });
window.addEventListener('appinstalled', () => { installEvent = null; showInstall(false); toast('האפליקציה הותקנה. אפשר לפתוח אותה ממסך הבית.', 4000); });
async function promptInstall() {
  closeSheets();
  if (!installEvent) return;
  installEvent.prompt();
  try { await installEvent.userChoice; } catch (_) {}
  installEvent = null; showInstall(false);
}
$('installBtn').onclick = promptInstall;
$('installMenuBtn').onclick = promptInstall;
// iPhone and iPad have no install prompt: explain the Share menu instead
if (/iphone|ipad|ipod/i.test(navigator.userAgent) && !standalone()) $('iosHint').hidden = false;

/* ---------- iPhone: pinch and keyboard ----------
   In the editor a two-finger pinch zooms the page only (Safari would also zoom the whole app). */
['gesturestart', 'gesturechange', 'gestureend'].forEach(t => document.addEventListener(t, (e) => { if (edActive()) e.preventDefault(); }, { passive: false }));
/* The iPhone keyboard covers the bottom of the screen without resizing it: keep the text being typed in view */
function keepTypingVisible() {
  const vv = window.visualViewport, el = ed.inline && $('stage').querySelector('.ov.inline');
  if (!vv || !el || !edActive()) return;
  const r = el.getBoundingClientRect(), body = $('edBody').getBoundingClientRect();
  const bottom = Math.min(body.bottom, vv.offsetTop + vv.height) - 16, top = body.top + 60;
  if (r.bottom > bottom) $('edBody').scrollTop += r.bottom - bottom;
  else if (r.top < top) $('edBody').scrollTop -= top - r.top;
  positionFmtBar();
}
if (window.visualViewport) { visualViewport.addEventListener('resize', keepTypingVisible); visualViewport.addEventListener('scroll', keepTypingVisible); }

/* Test hook: the automated tests (tests/run.mjs) reach a few pure helpers when the page is opened with #selftest */
if (location.hash === '#selftest') window.__mypdf = { IOS, bidiRuns, isHebrew, paperName, pageNumberText, pagesText, looksLikePdf, escapeHtml, fieldSize };
