/*
 * Recording aid: shows a circle where a finger touches the screen (or where the mouse is pressed).
 * It is OFF unless the address has touches=1, for example:
 *   https://cpsc481-fall2026-t02-gr1.github.io/?touches=1
 * Normal visitors never see it. It is for screen recordings (the video), because an iPhone has no setting for it.
 * The circle stays while the finger is down, follows it when it moves (scrolling, dragging), and fades out when it lifts.
 */
(function () {
  'use strict';

  if (!/[?&]touches=1(&|$)/.test(location.search + location.hash)) return;

  var style = document.createElement('style');
  style.textContent =
    '.touch-dot { position: fixed; z-index: 1000; width: 52px; height: 52px; margin: -26px 0 0 -26px; border-radius: 50%;' +
    ' background: rgba(0, 0, 0, 0.28); border: 3px solid #fff; box-shadow: 0 0 0 1.5px rgba(0, 0, 0, 0.55);' +
    ' pointer-events: none; opacity: 1; transform: scale(1); transition: opacity 0.35s, transform 0.35s; }' +
    '.touch-dot.is-off { opacity: 0; transform: scale(1.5); }' +
    '@media (prefers-reduced-motion: reduce) { .touch-dot { transition: none; } }';
  document.head.appendChild(style);

  var dots = {}; // one circle per finger, by touch id ("mouse" for the mouse)

  function start(id, x, y) {
    end(id, true);
    var d = document.createElement('div');
    d.className = 'touch-dot';
    d.style.left = x + 'px';
    d.style.top = y + 'px';
    document.body.appendChild(d);
    dots[id] = d;
  }

  function move(id, x, y) {
    var d = dots[id];
    if (!d) return;
    d.style.left = x + 'px';
    d.style.top = y + 'px';
  }

  function end(id, now) {
    var d = dots[id];
    if (!d) return;
    delete dots[id];
    if (now) { d.remove(); return; }
    d.classList.add('is-off');
    setTimeout(function () { d.remove(); }, 400);
  }

  function each(e, fn) {
    for (var i = 0; i < e.changedTouches.length; i++) {
      var t = e.changedTouches[i];
      fn('t' + t.identifier, t.clientX, t.clientY);
    }
  }

  // Touch screens (these events keep coming while the page scrolls)
  document.addEventListener('touchstart', function (e) { each(e, start); }, { passive: true, capture: true });
  document.addEventListener('touchmove', function (e) { each(e, move); }, { passive: true, capture: true });
  document.addEventListener('touchend', function (e) { each(e, function (id) { end(id); }); }, { passive: true, capture: true });
  document.addEventListener('touchcancel', function (e) { each(e, function (id) { end(id); }); }, { passive: true, capture: true });

  // Mouse (a computer, or Chrome's phone view)
  document.addEventListener('mousedown', function (e) { start('mouse', e.clientX, e.clientY); }, true);
  document.addEventListener('mousemove', function (e) { move('mouse', e.clientX, e.clientY); }, true);
  document.addEventListener('mouseup', function () { end('mouse'); }, true);
})();
