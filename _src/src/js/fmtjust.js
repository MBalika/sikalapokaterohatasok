/* fmtjust 2026-12-04: (1) a legalabb haromsoros szovegblokk mindig sorkizart, (2) a relaciojel az ertekehez tapad, (3) a szavak kozotti nyillanc a nyil elott torhet */
(function () {
  if (typeof window === 'undefined' || window.__fmtJust) return; window.__fmtJust = 1;
  var NB = ' ', SHY = '­', doc = document;
  var st = doc.createElement('style');
  st.textContent = 'html body .fj.fj.fj.fj.fj{text-align:justify!important;hyphens:manual;-webkit-hyphens:manual}html body .fj.fj.fj.fj.fj-c{text-align-last:center!important}html body .fj.fj.fj.fj.fj-l{text-align-last:auto!important}html body .fj.fj.fj.fj>.fj-kc{text-align:center!important;text-align-last:center!important}html body .fj.fj.fj.fj>.fj-kl{text-align:left!important;text-align-last:auto!important}';
  (doc.head || doc.documentElement).appendChild(st);
  var SKIP = 'svg,math,.f,script,style,button,select,option,textarea,input,code,pre,table,nav,h1,h2,h3,h4,h5,h6,summary,label,.nojust,[contenteditable]';
  var RE_REL = /(^|[\s( „])([≤≥≈<>~±]) (?=[\p{N}\p{L}(])/gu;
  var RE_ARR = /([\p{L}­]{3}[)”]?)[  ]→[  ](?=[(„]?[\p{L}­]{3})/gu;
  var RE_WORD = /^[(„]?[\p{L}]{6,}[.,;:!?)”]*$/u;
  var hy = null, memo = new WeakMap(), busy = false, dirty = false, timer = 0, lastW = 0;
  function root() { return doc.body; }
  function fixText(n) {
    var s = n.nodeValue, o = s;
    if (/[≤≥≈<>~±] /.test(s)) s = s.replace(RE_REL, '$1$2' + NB);
    if (s.indexOf('→') >= 0) s = s.replace(RE_ARR, '$1 →' + NB);
    if (s !== o) n.nodeValue = s;
  }
  function lines(el, cap) {
    var r = doc.createRange(); r.selectNodeContents(el); var rs = r.getClientRects(), tops = [];
    for (var i = 0; i < rs.length; i++) { var q = rs[i]; if (!q.width || !q.height) continue; var f = false; for (var j = 0; j < tops.length; j++) if (Math.abs(tops[j] - q.top) < q.height * 0.6) { f = true; break; } if (!f) { tops.push(q.top); if (tops.length >= (cap || 3)) return tops.length; } }
    return tops.length;
  }
  function glue(el) {
    var w = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) { var s = n.nodeValue, o = s; if (s.indexOf(' ') < 0) continue;
      s = s.replace(/ ([=\u2264\u2265\u2248\u00D7\u00B1<>]) (?=\S)/g, NB + '$1' + NB).replace(/(\d) (?=[a-zA-Z\u00B5\u00B0%\u2030][\p{L}\u00B2\u00B3\/%]{0,4}(?![\p{L}]))/gu, '$1' + NB);
      if (s !== o) n.nodeValue = s; }
  }
  function hyphenate(el) {
    if (!hy || el.textContent.indexOf(SHY) >= 0) return;
    var w = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT), n, list = [];
    while ((n = w.nextNode())) list.push(n);
    list.forEach(function (n) {
      var p = n.parentElement; if (!p || p.closest('sub,sup,code,.nb,.nw,.f,.formula') || getComputedStyle(p).whiteSpace.indexOf('nowrap') >= 0) return;
      var parts = n.nodeValue.split(' '), ch = false;
      for (var i = 0; i < parts.length; i++) if (RE_WORD.test(parts[i])) { var h = hy(parts[i]); if (h && h !== parts[i]) { parts[i] = h; ch = true; } }
      if (ch) n.nodeValue = parts.join(' ');
    });
  }
  function check(el) {
    if (el.closest(SKIP) || !el.offsetParent) return;
    if (el.closest('.formula,.eq') && /[=\u2264\u2265\u2248]/.test(el.textContent)) return;   /* keplet: marad kozepen */
    var w = el.clientWidth, len = el.textContent.length, m = memo.get(el);
    if (m && m[0] === w && m[1] === len) return; memo.set(el, [w, len]);
    var cs = getComputedStyle(el), fs = parseFloat(cs.fontSize) || 16, lh = parseFloat(cs.lineHeight) || fs * 1.4;
    if (el.offsetHeight < lh * 2.5) { if (el.classList.contains('fj') && lines(el) < 2) el.classList.remove('fj', 'fj-c', 'fj-l'); return; }
    if (el.classList.contains('fj')) return;
    var ta = cs.textAlign; if (ta === 'justify' && !el.classList.contains('rag')) return;
    if (parseInt(cs.fontWeight, 10) >= 600 || fs >= 22 || cs.whiteSpace.indexOf('pre') === 0 || cs.whiteSpace === 'nowrap') return;
    var kids = [], kl = 0;
    for (var c = el.firstElementChild; c; c = c.nextElementSibling) { if (c.tagName === 'BR') continue; var kc = getComputedStyle(c), d = kc.display; if (d.indexOf('inline') === 0 || d === 'contents' || d === 'none') continue; if (kc.position === 'absolute' || kc.position === 'fixed') continue; if (d !== 'block' && d !== 'list-item') return; var k = lines(c, 3); if (k >= 3) return; kl += k; kids.push([c, kc.textAlign]); }
    if (kids.length > 3) return;
    if (lines(el, 3 + kl) < 3 + kl) return;
    kids.forEach(function (q) { q[0].classList.add(q[1].indexOf('center') >= 0 ? 'fj-kc' : q[1] === 'justify' ? 'fj-kj' : 'fj-kl'); });
    el.classList.add('fj', ta.indexOf('center') >= 0 ? 'fj-c' : 'fj-l'); glue(el); hyphenate(el);
  }
  function scan() {
    if (busy) { dirty = true; return; } busy = true; dirty = false; window.__fmtJustBusy = 1;
    var W = doc.documentElement.clientWidth;
    if (lastW && W !== lastW) { memo = new WeakMap(); doc.querySelectorAll('.fj').forEach(function (e) { e.classList.remove('fj', 'fj-c', 'fj-l'); }); }
    lastW = W;
    var w = doc.createTreeWalker(root(), NodeFilter.SHOW_TEXT), seen = new Set(), disp = new Map();
    function isInline(e) { var d = disp.get(e); if (d === undefined) { d = getComputedStyle(e).display.indexOf('inline') === 0; disp.set(e, d); } return d; }
    function step() {
      var t0 = performance.now(), n;
      while ((n = w.nextNode())) {
        if (n.nodeValue.length > 2 && n.nodeValue.trim()) {
          var el = n.parentElement;
          if (el && !el.closest('svg,script,style,textarea,code,pre')) {
            fixText(n);
            while (el && el !== doc.body && isInline(el)) el = el.parentElement;
            if (el && !seen.has(el)) { seen.add(el); check(el); }
          }
        }
        if (performance.now() - t0 > 10) { setTimeout(step, 0); return; }
      }
      busy = false; window.__fmtJustBusy = 0; if (dirty) later(200);
    }
    step();
  }
  function later(ms) { clearTimeout(timer); timer = setTimeout(scan, ms || 250); }
  function start() {
    scan();
    var H = window.Hyphenopoly;
    if (H && H.hyphenators) { var en = (doc.documentElement.lang || 'hu').toLowerCase().indexOf('en') === 0; var pr = H.hyphenators[en ? 'en-gb' : 'hu'] || H.hyphenators[en ? 'en-us' : 'hu']; if (pr && pr.then) pr.then(function (f) { hy = function (s) { return f(s); }; doc.querySelectorAll('.fj').forEach(hyphenate); }).catch(function () {}); }
    try { new MutationObserver(function (recs) {
      var ch = false;
      for (var a = 0; a < recs.length; a++) { var r0 = recs[a]; if (r0.type !== 'attributes') { ch = true; continue; } var t0 = r0.target; if (t0.classList && t0.classList.contains('rag') && !t0.classList.contains('fj')) { memo.delete(t0); check(t0); } }
      if (!ch) return;
      if (busy || recs.length > 40) { later(300); return; }
      var seen = new Set(), k = 0;
      for (var i = 0; i < recs.length; i++) {
        if (recs[i].type === 'attributes') continue; var t = recs[i].target, e = t.nodeType === 1 ? t : t.parentElement; if (!e || !e.isConnected || e.closest('svg,script,style,textarea,code,pre')) continue;
        var w = doc.createTreeWalker(t, NodeFilter.SHOW_TEXT), n = t.nodeType === 3 ? t : w.nextNode();
        while (n) { if (++k > 300) { later(300); return; } if (n.nodeValue.length > 2 && n.nodeValue.trim()) { fixText(n); var el = n.parentElement; while (el && el !== doc.body && getComputedStyle(el).display.indexOf('inline') === 0) el = el.parentElement; if (el && !seen.has(el)) { seen.add(el); check(el); } } n = t.nodeType === 3 ? null : w.nextNode(); }
      }
    }).observe(root(), { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['class'] }); } catch (e) {}
    addEventListener('resize', function () { later(250); });
    addEventListener('load', function () { later(300); });
    doc.addEventListener('click', function () { later(450); }, true);
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { memo = new WeakMap(); later(100); });
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start); else start();
})();
/* /fmtjust */
