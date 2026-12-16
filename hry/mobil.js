/* =========================================================
   KmeťGames – dotykové ovládanie pre mobily (spoločné pre všetky hry)
   Zapne sa len na dotykových zariadeniach (alebo s ?mobil=1 v adrese).
   Na počítači nerobí nič.

   Použitie v hre:
     <script src="../mobil.js"></script>
     <script>
       Mobil.init({
         active: () => true,            // kedy ukázať ovládanie (napr. len počas hrania)
         dirs: 'wasd' | 'arrows',       // čo posiela joystick (alebo vlastné {up,down,left,right})
         look: (dx, dy) => {},          // ťahanie prstom vpravo = otáčanie kamery (nepovinné)
         tap: (x, y) => {},             // krátke ťuknutie vpravo (nepovinné; inak klik na hru)
         landscape: true,               // ukázať výzvu „otoč mobil na šírku“
         buttons: [ { t: 'E', code: 'KeyE' },                 // ťuknutie = stlačenie klávesy
                    { t: 'Beh', code: 'ShiftLeft', hold: true }, // drží sa, kým držíš prst
                    { t: 'Krčiť', code: 'ShiftLeft', hold: 'toggle' },
                    { t: '⏸', top: true, fn: () => {} },        // vlastná funkcia, malé tlačidlo hore
                    { t: 'R', code: 'KeyR', show: () => koniec } ]
       });
     </script>
   ========================================================= */
(function () {
  const forced = /[?&]mobil=1\b/.test(location.search);
  const off = /[?&]mobil=0\b/.test(location.search);
  const coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  const fine = window.matchMedia && matchMedia('(any-pointer: fine)').matches;
  const zapnute = !off && (forced || coarse || (navigator.maxTouchPoints > 0 && !fine));

  const KEYS = { Space: ' ', Enter: 'Enter', Escape: 'Escape', Tab: 'Tab',
    ShiftLeft: 'Shift', ShiftRight: 'Shift', ControlLeft: 'Control', ControlRight: 'Control',
    ArrowUp: 'ArrowUp', ArrowDown: 'ArrowDown', ArrowLeft: 'ArrowLeft', ArrowRight: 'ArrowRight' };
  const keyOf = code => KEYS[code] || (/^Key[A-Z]$/.test(code) ? code.slice(3).toLowerCase()
    : /^Digit\d$/.test(code) ? code.slice(5) : code);

  const down = new Set();
  function send(type, code) {
    if (type === 'keydown') { if (down.has(code)) return; down.add(code); }
    else { if (!down.has(code)) return; down.delete(code); }
    document.dispatchEvent(new KeyboardEvent(type, { code, key: keyOf(code), bubbles: true, cancelable: true }));
  }
  const tapKey = code => { send('keydown', code); setTimeout(() => send('keyup', code), 60); };
  const releaseAll = () => [...down].forEach(c => send('keyup', c));

  const Mobil = { zapnute, key: tapKey, press: c => send('keydown', c), release: c => send('keyup', c), releaseAll, init };
  window.Mobil = Mobil;
  if (!zapnute) return;

  // Uzamknutie myši na mobile neexistuje – aby hry nehlásili chyby, urobíme z neho „nič“
  try {
    Element.prototype.requestPointerLock = function () { return Promise.resolve(); };
  } catch (e) {}

  function init(cfg) {
    if (!zapnute) return Mobil;   // na počítači nič nemeníme
    cfg = cfg || {};
    const DIRS = cfg.dirs === 'arrows' ? { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' }
      : (cfg.dirs && typeof cfg.dirs === 'object') ? cfg.dirs
      : { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD' };
    const active = cfg.active || (() => true);

    const css = document.createElement('style');
    css.textContent = `
#mbl{position:fixed;inset:0;z-index:2147483000;pointer-events:none;font-family:system-ui,Arial,sans-serif;
  -webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
#mbl .z{position:absolute;top:0;bottom:0;pointer-events:auto;touch-action:none}
#mbl .zl{left:0;width:42%}
#mbl .zr{right:0;width:58%}
#mbl .base,#mbl .knob{position:absolute;border-radius:50%;pointer-events:none;display:none}
#mbl .base{width:120px;height:120px;margin:-60px 0 0 -60px;border:2px solid rgba(255,255,255,.35);background:rgba(0,0,0,.18)}
#mbl .knob{width:54px;height:54px;margin:-27px 0 0 -27px;background:rgba(255,255,255,.35);border:2px solid rgba(255,255,255,.6)}
#mbl .hint{position:absolute;left:22px;bottom:calc(22px + env(safe-area-inset-bottom));width:110px;height:110px;border-radius:50%;
  border:2px dashed rgba(255,255,255,.25);pointer-events:none;display:grid;place-items:center;color:rgba(255,255,255,.45);font-size:12px;text-align:center}
#mbl .btns{position:absolute;right:calc(14px + env(safe-area-inset-right));bottom:calc(14px + env(safe-area-inset-bottom));
  display:flex;flex-wrap:wrap-reverse;flex-direction:row-reverse;gap:10px;width:230px;pointer-events:none}
#mbl .top{position:absolute;top:calc(8px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);display:flex;gap:8px;pointer-events:none}
#mbl .top.right{left:auto;right:calc(8px + env(safe-area-inset-right));transform:none}
#mbl .top.left{left:calc(8px + env(safe-area-inset-left));transform:none}
#mbl button{all:unset;box-sizing:border-box!important;pointer-events:auto;touch-action:none;
  font-family:system-ui,-apple-system,"Segoe UI","Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",Arial,sans-serif!important;
  text-transform:none!important;letter-spacing:0!important;color:#fff!important;border:2px solid rgba(255,255,255,.55)!important;
  background:rgba(0,0,0,.38)!important;border-radius:50%!important;width:66px!important;height:66px!important;font-size:14px!important;
  font-weight:700!important;line-height:1.05!important;padding:0!important;margin:0!important;display:grid!important;place-items:center;text-align:center;
  text-shadow:0 1px 3px #000;box-shadow:none!important;-webkit-tap-highlight-color:transparent;cursor:pointer}
#mbl button small{font-size:10px;font-weight:600;opacity:.85}
#mbl button.big{width:80px!important;height:80px!important;font-size:16px!important}
#mbl .top button{width:44px!important;height:44px!important;font-size:17px!important;border-radius:12px!important}
#mbl button.on{background:rgba(255,255,255,.45)!important;color:#000!important;text-shadow:none}
#mbl button[style*="display: none"]{display:none!important}
#mbl .rot{position:fixed;left:50%;top:14px;transform:translateX(-50%);pointer-events:auto;background:rgba(0,0,0,.82);color:#fff;
  padding:10px 16px;border-radius:12px;font-size:14px;border:1px solid rgba(255,255,255,.3);display:none;white-space:nowrap}`;
    document.head.appendChild(css);

    const root = document.createElement('div');
    root.id = 'mbl';
    root.innerHTML = '<div class="z zl"><div class="hint">pohyb</div><div class="base"></div><div class="knob"></div></div>' +
      '<div class="z zr"></div><div class="btns"></div><div class="top"></div><div class="rot">📱↻ Otoč mobil na šírku · ťukni pre zavretie</div>';
    document.body.appendChild(root);
    const zl = root.querySelector('.zl'), zr = root.querySelector('.zr');
    const base = root.querySelector('.base'), knob = root.querySelector('.knob'), hint = root.querySelector('.hint');
    const rot = root.querySelector('.rot');
    if (!cfg.look && !cfg.tap) zr.style.display = 'none';

    // ---------- joystick ----------
    let joy = null;
    const R = 55;
    function setDirs(nx, ny) {
      const want = new Set();
      if (ny < -0.38) want.add(DIRS.up);
      if (ny > 0.38) want.add(DIRS.down);
      if (nx < -0.38) want.add(DIRS.left);
      if (nx > 0.38) want.add(DIRS.right);
      for (const c of Object.values(DIRS)) { if (want.has(c)) send('keydown', c); else send('keyup', c); }
    }
    zl.addEventListener('pointerdown', e => {
      e.preventDefault();
      if (joy) return;
      joy = { id: e.pointerId, x: e.clientX, y: e.clientY };
      try { zl.setPointerCapture(e.pointerId); } catch (_) {}
      base.style.display = knob.style.display = 'block'; hint.style.display = 'none';
      base.style.left = knob.style.left = e.clientX + 'px';
      base.style.top = knob.style.top = e.clientY + 'px';
    });
    zl.addEventListener('pointermove', e => {
      if (!joy || e.pointerId !== joy.id) return;
      let dx = e.clientX - joy.x, dy = e.clientY - joy.y;
      const d = Math.hypot(dx, dy);
      if (d > R) { dx *= R / d; dy *= R / d; }
      knob.style.left = joy.x + dx + 'px'; knob.style.top = joy.y + dy + 'px';
      setDirs(dx / R, dy / R);
      if (cfg.move) cfg.move(dx / R, dy / R);
    });
    function endJoy(e) {
      if (!joy || (e && e.pointerId !== joy.id)) return;
      joy = null; base.style.display = knob.style.display = 'none';
      setDirs(0, 0);
      if (cfg.move) cfg.move(0, 0);
    }
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => zl.addEventListener(t, endJoy));

    // ---------- otáčanie kamery / ťuknutie ----------
    const looks = new Map();
    zr.addEventListener('pointerdown', e => {
      e.preventDefault();
      looks.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), moved: 0 });
      try { zr.setPointerCapture(e.pointerId); } catch (_) {}
    });
    zr.addEventListener('pointermove', e => {
      const L = looks.get(e.pointerId); if (!L) return;
      const dx = e.clientX - L.x, dy = e.clientY - L.y;
      L.x = e.clientX; L.y = e.clientY;
      L.moved = Math.max(L.moved, Math.hypot(e.clientX - L.sx, e.clientY - L.sy));
      if (cfg.look && (dx || dy)) cfg.look(dx * (cfg.lookSpeed || 1), dy * (cfg.lookSpeed || 1));
    });
    function endLook(e) {
      const L = looks.get(e.pointerId); if (!L) return;
      looks.delete(e.pointerId);
      if (e.type === 'pointerup' && L.moved < 12 && performance.now() - L.t < 300) {
        if (cfg.tap) cfg.tap(e.clientX, e.clientY);
        else clickThrough(e.clientX, e.clientY);
      }
    }
    ['pointerup', 'pointercancel'].forEach(t => zr.addEventListener(t, endLook));

    function clickThrough(x, y) {
      root.style.visibility = 'hidden';
      const el = document.elementFromPoint(x, y);
      root.style.visibility = '';
      if (!el) return;
      const o = { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, buttons: 1 };
      el.dispatchEvent(new MouseEvent('mousedown', o));
      el.dispatchEvent(new MouseEvent('mouseup', Object.assign({}, o, { buttons: 0 })));
      el.dispatchEvent(new MouseEvent('click', Object.assign({}, o, { buttons: 0 })));
    }

    // ---------- tlačidlá ----------
    const btnBox = root.querySelector('.btns'), topBox = root.querySelector('.top');
    if (cfg.topAt === 'right' || cfg.topAt === 'left') topBox.classList.add(cfg.topAt);
    const list = (cfg.buttons || []).slice();
    if (cfg.fullscreen !== false && document.documentElement.requestFullscreen) {
      list.push({ t: '⛶', top: true, fn: () => {
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        else document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => {
          try { if (cfg.landscape && screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); } catch (_) {}
        }).catch(() => {});
      } });
    }
    const made = list.map(b => {
      const el = document.createElement('button');
      el.type = 'button';
      el.innerHTML = b.t;
      if (b.big) el.className = 'big';
      (b.top ? topBox : btnBox).appendChild(el);
      let on = false;
      el.addEventListener('pointerdown', e => {
        e.preventDefault(); e.stopPropagation();
        try { el.setPointerCapture(e.pointerId); } catch (_) {}
        if (b.hold === 'toggle') {
          on = !on; el.classList.toggle('on', on);
          if (b.code) send(on ? 'keydown' : 'keyup', b.code);
          if (b.fn) b.fn(on);
          return;
        }
        el.classList.add('on');
        if (b.fn) b.fn(true);
        if (b.code) { if (b.hold) send('keydown', b.code); else tapKey(b.code); }
      });
      const up = e => {
        if (b.hold === 'toggle') return;
        el.classList.remove('on');
        if (b.hold && b.code) send('keyup', b.code);
        if (b.up) b.up();
      };
      ['pointerup', 'pointercancel'].forEach(t => el.addEventListener(t, up));
      el.addEventListener('contextmenu', e => e.preventDefault());
      return { b, el, reset() { if (on) { on = false; el.classList.remove('on'); if (b.code) send('keyup', b.code); if (b.fn) b.fn(false); } } };
    });

    // ---------- otoč na šírku ----------
    let rotClosed = !cfg.landscape;
    rot.addEventListener('pointerdown', e => { e.stopPropagation(); rotClosed = true; rot.style.display = 'none'; });

    // ---------- zobrazovanie podľa stavu hry ----------
    let wasOn = null;
    function tick() {
      let on = false;
      try { on = !!active(); } catch (_) {}
      if (on !== wasOn) {
        wasOn = on;
        zl.style.display = on ? '' : 'none';
        if (cfg.look || cfg.tap) zr.style.display = on ? '' : 'none';
        if (!on) {
          endJoy(); looks.clear();
          made.forEach(m => { if (m.b.hold === 'toggle' && !m.b.keepToggle) m.reset(); });
          releaseAll();
        }
      }
      for (const m of made) {
        let vis = on;
        if (m.b.show) { try { vis = !!m.b.show(on); } catch (_) { vis = false; } }
        else if (m.b.t === '⛶') vis = true;
        const d = vis ? '' : 'none';
        if (m.el.style.display !== d) m.el.style.display = d;
      }
      rot.style.display = (!rotClosed && innerHeight > innerWidth) ? 'block' : 'none';
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
    addEventListener('blur', releaseAll);
    document.addEventListener('visibilitychange', () => { if (document.hidden) releaseAll(); });
    return Mobil;
  }
})();
