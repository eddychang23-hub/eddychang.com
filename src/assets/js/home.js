/* home.js: the homepage only. Three paths, the dashboard phones and the market chart. */
// Three paths: the photograph follows the row under the pointer or the keyboard focus.
(function () {
  var peek = document.querySelector('[data-peek]'); if (!peek) return;
  var rows = peek.querySelectorAll('[data-peek-to]'), imgs = peek.querySelectorAll('[data-peek-for]');
  function show(name) {
    rows.forEach(function (r) { r.classList.toggle('on', r.dataset.peekTo === name); });
    imgs.forEach(function (i) { i.classList.toggle('on', i.dataset.peekFor === name); });
  }
  rows.forEach(function (r) {
    r.addEventListener('pointerenter', function () { show(r.dataset.peekTo); peek.classList.add('live'); });
    r.addEventListener('focus', function () { show(r.dataset.peekTo); peek.classList.add('live'); });
    r.addEventListener('pointerleave', function () { peek.classList.remove('live'); });
    r.addEventListener('blur', function () { peek.classList.remove('live'); });
  });
})();
// Working with me: selling / buying switcher. Without script both panels simply show.
(function () {
  var work = document.getElementById('work'); if (!work) return;
  var tabs = [].slice.call(work.querySelectorAll('[role="tab"]'));
  var panels = { selling: document.getElementById('panel-selling'), buying: document.getElementById('panel-buying') };
  work.classList.add('js');
  function pick(name, focus) {
    tabs.forEach(function (t) {
      var on = t.id === 'tab-' + name;
      t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1;
      if (on && focus) t.focus();
    });
    Object.keys(panels).forEach(function (k) { panels[k].hidden = work.dataset.mode === 'switch' && k !== name; });
    work.dataset.side = name;
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { pick(t.id.replace('tab-', '')); });
    t.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); pick(tabs[(i + 1) % 2].id.replace('tab-', ''), true); }
    });
  });
  // The paths above set the side before jumping here.
  document.querySelectorAll('[data-peek-to="selling"], [data-peek-to="buying"]').forEach(function (a) {
    a.addEventListener('click', function () { pick(a.dataset.peekTo); });
  });
  pick('selling');
  work.querySelectorAll('[data-swap]').forEach(function (b) {
    b.addEventListener('click', function () {
      pick(b.dataset.swap);
      var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      work.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
      document.getElementById('tab-' + b.dataset.swap).focus({ preventScroll: true });
    });
  });
  // Seller phone: tap a stage to see what happens there.
  var STAGE = [
    "We're getting your home ready for photos on Thu, Dec 3, and to go live on Mon, Dec 7.",
    "Your home is live. Every showing and what the buyers thought.",
    "Every offer side by side: its terms, the contract and what you'd walk away with.",
    "Your offer is accepted. Each condition and its deadline, until the sale is firm.",
    "Keys, the final clean and what to leave for the new owners."
  ];
  // The timeline and the cards below move together: Getting Ready, On the Market and Offers each have a card;
  // every stage has a card; the net sheet at the end keeps whichever stage you came from.
  var sNow = document.getElementById('sd-now'), sWords = document.getElementById('sd-words');
  var steps = work.querySelectorAll('.sdsteps button');
  function selectStep(i) {
    steps.forEach(function (o, k) { o.setAttribute('aria-pressed', k === i); });
    sNow.textContent = steps[i].textContent;
    sWords.textContent = STAGE[i];
  }
  steps.forEach(function (b, i) {
    b.addEventListener('click', function () { selectStep(i); if (track) goStg(i); });
  });
  // Seller phone: the stages swipe sideways; dots and arrows follow along.
  var track = document.getElementById('stg-track');
  var slides = track ? track.querySelectorAll('.stg') : [], dots = work.querySelectorAll('.stg-dots button'), arrows = work.querySelectorAll('.stg-arrow');
  function stgAt() { return Math.round(track.scrollLeft / (slides[1].offsetLeft - slides[0].offsetLeft)); }
  function goStg(i) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    track.scrollTo({ left: slides[i].offsetLeft - slides[0].offsetLeft, behavior: still ? 'auto' : 'smooth' });
    markStg(i);
  }
  var stgCur = 0, stgFrom = 0; // the net sheet keeps the stage of the card you came from
  function markStg(n) {
    var i = typeof n === 'number' ? n : (n === undefined ? stgCur : stgAt()); stgCur = i;
    dots.forEach(function (d, k) { if (k === i) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
    arrows[0].disabled = i === 0; arrows[1].disabled = i === slides.length - 1;
    if (i < 5) stgFrom = i;
    if (steps.length) selectStep(stgFrom);
  }
  if (track) {
    var stgT; track.addEventListener('scroll', function () { clearTimeout(stgT); stgT = setTimeout(function () { markStg(true); }, 80); }, { passive: true });
    dots.forEach(function (d, k) { d.addEventListener('click', function () { goStg(k); }); });
    arrows.forEach(function (b) { b.addEventListener('click', function () { goStg(stgCur + (+b.dataset.stg)); }); });
    window.addEventListener('resize', function () { if (slides.length > 1) track.scrollLeft = slides[stgCur].offsetLeft - slides[0].offsetLeft; });
    markStg();
  }
  work.querySelectorAll('.todo button').forEach(function (b) {
    b.addEventListener('click', function () { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); });
  });

  // Seller phone: toggle between latest 3 and earlier 4 showings; the net sheet recalculates as the price moves.
  var hm = document.getElementById('hmore'), hl = document.getElementById('hlist');
  if (hm) hm.addEventListener('click', function () { var o = hl.classList.toggle('open'); hm.setAttribute('aria-expanded', o); hm.textContent = o ? 'Back to Latest 3 Showings' : 'See 4 Earlier Showings'; });
  var netPrice = 595000, cad = function (n) { return '$' + Math.round(n).toLocaleString('en-CA'); };
  function net() {
    var comm = Math.min(netPrice, 100000) * 0.07 + Math.max(netPrice - 100000, 0) * 0.03, gst = comm * 0.05;
    document.getElementById('net-price').textContent = cad(netPrice);
    var sell = comm + gst + 1200, close = sell + 3000 + 350 + 450 + 700 + 300;
    document.getElementById('net-sell').textContent = '−' + cad(sell);
    document.getElementById('net-close').textContent = '−' + cad(close);
    document.getElementById('net-total').textContent = cad(netPrice - close - 312400);
  }
  // Seller phone: two offers to compare; each opens its own contract and net sheet.
  var OFFERS = [
    { got: 'Wed, Dec 16', price: 580000, until: 'Thu, Dec 17<br>5:00 p.m.', untilLong: '5:00 p.m., Dec 17, 2026', dep: 10000, buyer: 'Sam Sample',
      rows: [['Financing Condition', 'Until Dec 23'], ['Home Inspection', 'Until Dec 21'], ['Closing Day', 'Feb 1, 2027']],
      cond: 'Home inspection until 9:00 p.m., Dec 21, 2026. Financing until 9:00 p.m., Dec 23, 2026.',
      poss: 'Feb 1, 2027', inc: 'Fridge, stove, washer, dryer', incLong: 'Fridge, stove, washer, dryer and window coverings. <b>Not included:</b> dining room light.' },
    { got: 'Thu, Dec 17', price: 595000, until: 'Fri, Dec 18<br>12:00 p.m.', untilLong: '12:00 p.m., Dec 18, 2026', dep: 15000, buyer: 'Jordan Example',
      rows: [['Sale of Their Home', 'Until Jan 15'], ['Financing Condition', 'Until Dec 28'], ['Home Inspection', 'Until Dec 22'], ['Closing Day', 'Mar 1, 2027']],
      cond: 'Sale of the buyer’s home at 88 Sample Cres NW until 9:00 p.m., Jan 15, 2027. Home inspection until 9:00 p.m., Dec 22, 2026. Financing until 9:00 p.m., Dec 28, 2026.',
      poss: 'Mar 1, 2027', inc: 'Fridge, stove, washer, dryer, dining room light', incLong: 'Fridge, stove, washer, dryer, window coverings and the dining room light.' }
  ];
  var ARROW = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>';
  var CHEV = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>';
  var ofBody = document.getElementById('of-body'), ofSlide = ofBody ? ofBody.closest('.stg') : null, ofCur = 0;
  function ofRender(i) {
    var o = OFFERS[i], li = function (k, v, w) { return '<li><span>' + k + '</span><b' + (w ? ' class="wrap"' : '') + '>' + v + '</b></li>'; };
    if (ofSlide) ofSlide.classList.remove('ct-mode');
    ofBody.innerHTML =
      '<div class="of-sum">' +
      '<div class="ofhead"><div><span class="ofk">Offer received ' + o.got + '</span><b class="ofprice">' + cad(o.price) + '</b><span class="ofsub">You’re listed at $589,900</span></div><span class="ofexp">Open Until<b>' + o.until + '</b></span></div>' +
      '<ul class="nlist oflist">' + li('Deposit', cad(o.dep)) + o.rows.map(function (r) { return li(r[0], r[1]); }).join('') + li('Included', o.inc, true) + '</ul>' +
      '<button type="button" class="ofrow" data-act="net"><span class="ofrow-t"><b>Your Net Sheet</b><span>What you’d walk away with at ' + cad(o.price) + '</span></span><span class="ofrow-i">' + ARROW + '</span></button>' +
      '<button type="button" class="ofrow" data-act="ct" aria-expanded="false" aria-controls="ct-doc"><span class="ofrow-t"><b>Review the Contract</b><span>Signed by the buyer ' + o.got + '</span></span><span class="ofrow-i ofrow-chev">' + CHEV + '</span></button>' +
      '</div>' +
      '<div class="ct" id="ct-doc" hidden>' +
        '<button type="button" class="ct-back" data-act="ct">‹ Back to Offer ' + (i + 1) + '</button>' +
        '<p class="ct-h">Residential Purchase Contract</p><p class="ct-s">Sample.</p><ol>' +
        '<li><b>Parties.</b> Buyer: ' + o.buyer + '. Seller: Hana Sample.</li>' +
        '<li><b>Property.</b> 123 Main St NW, Edmonton, Alberta. Plan 0000000, Block 1, Lot 23.</li>' +
        '<li><b>Price and deposit.</b> ' + cad(o.price) + '. A ' + cad(o.dep) + ' deposit within 24 hours of acceptance, held in trust by the buyer’s brokerage.</li>' +
        '<li><b>Conditions.</b> ' + o.cond + '</li>' +
        '<li><b>Closing Day.</b> ' + o.poss + '. Taxes and utilities adjusted to that day.</li>' +
        '<li><b>Included.</b> ' + o.incLong + '</li>' +
        '<li><b>Seller to provide.</b> A Real Property Report with city compliance before closing day.</li>' +
        '<li><b>Open until.</b> ' + o.untilLong + '.</li></ol>' +
        '<div class="ct-sig"><div><span class="ct-line signed">' + o.buyer + '</span><span>Buyer, signed ' + o.got.replace(/^\w+, /, '') + '</span></div><div><span class="ct-line"></span><span>Seller</span></div></div></div>';
  }
  var ofTabs = work.querySelectorAll('[data-offer]');
  ofTabs.forEach(function (t) {
    t.addEventListener('click', function () {
      ofCur = +t.dataset.offer;
      ofTabs.forEach(function (o) { o.setAttribute('aria-pressed', o === t); });
      ofRender(ofCur);
    });
  });
  if (ofBody) ofBody.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b) return;
    if (b.dataset.act === 'net') { netPrice = OFFERS[ofCur].price; net(); goStg(5); return; }
    var doc = document.getElementById('ct-doc'), sum = ofBody.querySelector('.of-sum'), open = doc.hidden;
    doc.hidden = !open;
    if (sum) sum.hidden = open;
    if (ofSlide) ofSlide.classList.toggle('ct-mode', open);
    var trigger = ofBody.querySelector('.ofrow[data-act="ct"]');
    if (trigger) trigger.setAttribute('aria-expanded', open);
    if (open) { var back = doc.querySelector('.ct-back'); if (back) back.focus(); }
    else if (trigger) { trigger.focus(); }
  });
  net();
  work.querySelectorAll('[data-net]').forEach(function (b) { b.addEventListener('click', function () { netPrice = Math.max(400000, Math.min(800000, netPrice + (+b.dataset.net))); net(); }); });

  // Buyer phone: three homes; open one, switch its tabs, rate it. Everything here is made up.
  var box = document.getElementById('buyer-ui'); if (!box) return;
  var HOMES = [
    { addr: '123 Main St NW', price: 589900, beds: 4, baths: '3.5', sqft: '2,146', year: 2012, garage: 'Double Garage Attached', bsmt: 'Full / Fully Finished', listed: 'Nov 20, 2026', was: 599900, sold: 'Jun 2019', soldAt: 512000,
      mls: 'E0000123', photo: 'assets/img/mls-main.jpg', bedsAb: 3, bathsP: '3.1', ens: 1, ext: 'Vinyl, Stone', floor: 'Carpet, Vinyl Plank', rooms: [['Living Room', '4.62x4.10', 'M'], ['Kitchen', '4.35x3.20', 'M'], ['Primary Bedroom', '4.80x4.11', 'U'], ['Bedroom 2', '3.40x3.05', 'U'], ['Bonus Room', '5.10x4.20', 'U']], style: '2 Storey', area: 'Sample Heights', lot: '4,510 sq ft', heat: 'Forced Air-1', tax: '$5,415 / 2026', feats: 'Air Conditioner, Ceiling 9 ft., Deck, Walk-in Pantry', remarks: 'Bright two storey on a quiet street with an open main floor, a bonus room upstairs and a finished basement with a fourth bedroom.' },
    { addr: '456 Elm St NW', price: 624900, beds: 4, baths: '2.5', sqft: '2,310', year: 2016, garage: 'Double Garage Attached', bsmt: 'Full / Unfinished', listed: 'Nov 12, 2026', was: 0, sold: 'Aug 2016', soldAt: 548000,
      mls: 'E0000456', photo: 'assets/img/mls-elm.jpg', bedsAb: 4, bathsP: '2.1', ens: 1, ext: 'Vinyl', floor: 'Carpet, Vinyl Plank, Ceramic Tile', rooms: [['Living Room', '4.90x4.25', 'M'], ['Kitchen', '4.40x3.35', 'M'], ['Den', '3.10x3.00', 'M'], ['Primary Bedroom', '4.95x4.20', 'U'], ['Bedroom 2', '3.50x3.10', 'U']], style: '2 Storey', area: 'Sample Park', lot: '4,880 sq ft', heat: 'Forced Air-1', tax: '$5,736 / 2026', feats: 'Ceiling 9 ft., Deck, Upper Floor Laundry', remarks: 'Built in 2016 with a den on the main floor, laundry upstairs and an unfinished basement ready for your plans.' },
    { addr: '789 Oak Ave NW', price: 612000, beds: 5, baths: '3.5', sqft: '2,204', year: 2008, garage: 'Triple Garage Attached', bsmt: 'Full / Fully Finished', listed: 'Nov 26, 2026', was: 0, sold: 'Apr 2014', soldAt: 455000,
      mls: 'E0000789', photo: 'assets/img/mls-oak.jpg', bedsAb: 4, bathsP: '3.1', ens: 1, ext: 'Stucco, Stone', floor: 'Carpet, Hardwood, Ceramic Tile', rooms: [['Living Room', '4.70x4.30', 'M'], ['Kitchen', '4.20x3.60', 'M'], ['Primary Bedroom', '4.60x4.00', 'U'], ['Bedroom 2', '3.30x3.10', 'U'], ['Recreation Room', '6.10x4.40', 'B']], style: '2 Storey', area: 'Sample Ridge', lot: '5,920 sq ft', heat: 'Forced Air-1', tax: '$5,618 / 2026', feats: 'Wet Bar, Deck, Fire Pit', remarks: 'Five bedrooms on a pie lot with a triple garage, a finished basement and room for the whole family.' }
  ];
  var HOUSE = '<svg viewBox="0 0 64 48" aria-hidden="true"><path d="M8 24 32 6l24 18"/><path d="M14 20v22h36V20"/><path d="M27 42V30h10v12"/><path d="M18 26h6v6h-6zM40 26h6v6h-6z"/><path d="M43 12v-4h5v8"/></svg>';
  var TABS = ['MLS Sheet', 'History', 'Expenses', 'Feedback'];
  var state = { open: 0, tab: 0, fb: HOMES.map(function () { return { like: -1, stars: [0, 0, 0], score: 0, note: '' }; }) };
  var STAR = '<svg viewBox="0 0 14 14"><use href="#s1"/></svg>';
  function money(n) { return '$' + Math.round(n).toLocaleString('en-CA'); }
  function payment(p) { var r = Math.pow(1 + 0.0385 / 2, 1 / 6) - 1; return p * r / (1 - Math.pow(1 + r, -300)); }
  function li(k, v) { return '<li><span>' + k + '</span><b>' + v + '</b></li>'; }
  function panel(h, i) {
    var t = state.tab, f = state.fb[i];
    if (t === 0) {
      var f2 = function (k, v) { return '<span class="pk">' + k + '</span><span class="pv">' + v + '</span>'; };
      var rooms = h.rooms.map(function (r) { return '<tr><th>' + r[0] + '</th><td>' + r[1] + '</td><td>' + r[2] + '</td></tr>'; }).join('');
      return '<div class="pg">' +
        '<div class="pg-top"><span class="pg-type">Single Family</span><span class="pg-st">ACTIVE</span><span class="pg-price">' + money(h.price) + ' <small>(LP)</small></span></div>' +
        '<div class="pg-addr">' + h.addr.toUpperCase() + '</div>' +
        '<div class="pg-main"><span class="pg-photo"><img src="' + h.photo + '" alt="Drawing of ' + h.addr + '" width="640" height="480"></span><div class="pg-f">' +
          f2('Area/City', 'Edmonton') + f2('Community', h.area) + f2('Building Type', 'Detached Single Family') + f2('Style', h.style) + f2('Yr Built', h.year) + f2('Tax Amt/Yr', h.tax) +
          f2('Beds/Beds Ab.', h.beds + ' / ' + h.bedsAb) + f2('Baths/Ensuites', h.bathsP + ' / ' + h.ens) +
        '</div></div>' +
        '<div class="pg-mls">' + h.mls + '</div>' +
        '<p class="pg-rem">' + h.remarks + '</p>' +
        '<table class="pg-rooms"><tr><th>Room</th><td>Size (m)</td><td>Lvl</td></tr>' + rooms + '</table>' +
        '<p class="pg-l"><b>HEATING SOURCE</b> Natural Gas <b>HEATING TYPE</b> ' + h.heat + '</p>' +
        '<p class="pg-l"><b>EXTERIOR</b> ' + h.ext + ' <b>FLOORING</b> ' + h.floor + '</p>' +
        '<p class="pg-l"><b>BASEMENT</b> ' + h.bsmt + ' <b>PARKING</b> ' + h.garage + '</p>' +
        '<p class="pg-l"><b>AMENITIES/FEATURES</b> ' + h.feats + '</p>' +
        '<p class="pg-foot">Sample sheet. INFORMATION HEREIN DEEMED RELIABLE BUT NOT GUARANTEED</p></div>';
    }
    if (t === 1) return '<ul class="hist">' + (h.was ? li('Price Change, Nov 28', money(h.price)) : '') + li('Listed, ' + h.listed, money(h.was || h.price)) + li('Last Sold, ' + h.sold, money(h.soldAt)) + li('Year Built', h.year) + li('Property Tax', h.tax) + '</ul><p class="hist-note">Full listing and sale history saved for every home you tour.</p>';
    if (t === 2) {
      var loan = h.price * 0.8, pay = payment(loan), tax = h.price * 0.00918 / 12;
      return '<div class="box4"><div><span>Purchase Price</span><b>' + money(h.price) + '</b></div><div><span>Interest Rate</span><b>3.85%</b></div>' +
        '<div><span>Mortgage Payment</span><b>' + money(pay) + ' <i>/mo</i></b><small>on ' + money(loan) + ' over 25 yrs</small></div>' +
        '<div><span>Down Payment</span><b>' + money(h.price * 0.2) + ' <i>/ 20%</i></b><small>No CMHC</small></div></div>' +
        '<p class="fbq">Monthly Costs</p><ul class="costs">' + li('Mortgage Payment', money(pay)) + li('Property Tax', money(tax)) + li('Utilities', '$400') + li('Home Insurance', '$150') + li('Internet / Cable', '$90') +
        li('<strong>Total</strong>', '<strong>' + money(pay + tax + 640) + '</strong>') + '</ul>';
    }
    var rates = ['Area and Location', 'Space and Layout', 'Condition and Finishes'].map(function (name, r) {
      var st = ''; for (var n = 1; n <= 5; n++) st += '<button type="button" data-star="' + r + ':' + n + '" aria-label="' + name + ', ' + n + ' of 5" class="' + (n <= f.stars[r] ? 'on' : '') + '">' + STAR + '</button>';
      return '<li><span>' + name + '</span><span class="ustars">' + st + '</span></li>';
    }).join('');
    var sc = ''; for (var k = 1; k <= 10; k++) sc += '<button type="button" data-score="' + k + '" class="' + (k === f.score ? 'on' : '') + '">' + k + '</button>';
    return '<p class="fbq">Do you like the home?</p><div class="yn"><button type="button" data-like="1" class="' + (f.like === 1 ? 'on' : '') + '">Yes</button><button type="button" data-like="0" class="' + (f.like === 0 ? 'on' : '') + '">No</button></div>' +
      '<p class="fbq">How does it rate?</p><ul class="rates">' + rates + '</ul>' +
      '<p class="fbq">Overall, 10 being perfect</p><div class="score">' + sc + '</div>' +
      '<p class="fbq">Notes</p><textarea class="fbnote" rows="3" data-note placeholder="What you liked, what you didn’t, questions to ask…">' + f.note.replace(/</g, '&lt;') + '</textarea>';
  }
  function render() {
    var html = '<div class="top"><b class="hi">Hi Sam</b><span class="sub">3 homes toured</span></div>';
    HOMES.forEach(function (h, i) {
      var on = i === state.open;
      html += '<div class="card' + (on ? ' on' : '') + '"><button type="button" class="hc" data-open="' + i + '" aria-expanded="' + on + '"><span class="hph"><img src="' + h.photo + '" alt="" width="640" height="480"></span><span class="hinfo"><b>' + h.addr + ', Edmonton</b><span class="hprice">' + money(h.price) + '</span><span class="hmeta">' + h.beds + ' bed, ' + h.baths + ' bath, ' + h.sqft + ' sq ft</span></span></button>';
      if (on) {
        html += '<div class="tabs" role="tablist">' + TABS.map(function (t, j) { return '<button type="button" role="tab" data-tab="' + j + '" aria-selected="' + (j === state.tab) + '">' + t + '</button>'; }).join('') + '</div><div class="tab-panel">' + panel(h, i) + '</div>';
      }
      html += '</div>';
    });
    if (state.open === -1) html += '<p class="buyer-empty">Tap any home above to view its MLS sheet, history, monthly budget and notes.</p>';
    box.innerHTML = html;
  }
  box.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var f = state.fb[state.open], d = b.dataset;
    if (d.open !== undefined) { var n = +d.open; state.open = n === state.open ? -1 : n; render(); box.querySelector('[data-open="' + n + '"]').focus(); return; }
    if (d.tab !== undefined) { state.tab = +d.tab; render(); box.querySelector('[data-tab="' + d.tab + '"]').focus(); return; }
    if (d.like !== undefined) { f.like = +d.like; b.parentNode.querySelectorAll('button').forEach(function (o) { o.classList.toggle('on', o === b); }); return; }
    if (d.score !== undefined) { f.score = +d.score; b.parentNode.querySelectorAll('button').forEach(function (o) { o.classList.toggle('on', o === b); }); return; }
    if (d.star !== undefined) { var p = d.star.split(':'), r = +p[0], v = +p[1]; f.stars[r] = v; b.parentNode.querySelectorAll('button').forEach(function (o, i) { o.classList.toggle('on', i < v); }); }
  });
  box.addEventListener('input', function (e) { if (e.target.matches('[data-note]')) state.fb[state.open].note = e.target.value; });
  render();
})();
// Market chart. Real monthly averages (Greater Edmonton); last 12 months against the 12 before.
(function () {
  var D = {"months":["2024-11","2024-12","2025-01","2025-02","2025-03","2025-04","2025-05","2025-06","2025-07","2025-08","2025-09","2025-10","2025-11","2025-12","2026-01","2026-02","2026-03","2026-04","2026-05","2026-06","2026-07","2026-08","2026-09","2026-10"],"series":{"all":[435090,434528,437630,448061,460744,470075,462625,463586,463079,461192,452946,455232,447315,455425,448121,455137,471029,478756,491162,484381,475011,469710,466883,457641],"detached":[539612,538501,560324,565127,575818,584420,576848,572112,578706,569865,553940,560596,554627,566931,555989,571476,590147,589046,603837,593207,585725,576086,569941,550510],"semi":[401769,408572,420114,421887,430137,434891,439881,439839,429828,420792,433760,428966,423608,422078,422964,442180,436997,423569,433214,434635,425390,424322,413083,410683],"row":[288722,292490,312077,300530,314521,314977,306882,309463,296501,301820,303382,297377,289605,297535,296227,308393,308137,313193,309554,303372,292756,297978,289417,297691],"apartment":[200266,204210,203105,215121,218099,218342,214108,214888,209787,218056,207491,202963,205314,193638,224364,212133,212054,226713,206135,220533,213938,215419,209441,213245]}};
  var NAMES = { all: 'All Types', detached: 'Detached', semi: 'Half Duplex', row: 'Townhouse', apartment: 'Apartment' };
  var MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  var svg = document.getElementById('chart-svg'); if (!svg) return;
  var tip = document.getElementById('chart-tip'), read = document.getElementById('chart-read'), tableBox = document.getElementById('chart-table');
  var NS = 'http://www.w3.org/2000/svg', type = 'all', at = 11, active = false, W = 0, H = 0, P = { l: 0, r: 0, t: 18, b: 26 };
  var months = D.months.slice(12).map(function (m) { var p = m.split('-'); return { short: MON[+p[1] - 1], y: +p[0] }; });
  function money(v) { return '$' + Math.round(v).toLocaleString('en-CA'); }
  function el(n, a) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); return e; }
  function change(now, then) { var c = (now / then - 1) * 100; return Math.abs(c) < 0.05 ? 'level with' : (c > 0 ? 'up ' : 'down ') + Math.abs(c).toFixed(1) + '% on'; }
  function series() { var s = D.series[type]; return { then: s.slice(0, 12), now: s.slice(12) }; }
  function draw() {
    var r = svg.getBoundingClientRect(); W = r.width; H = r.height;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var s = series(), all = s.now.concat(s.then), lo = Math.min.apply(null, all), hi = Math.max.apply(null, all);
    var step = [5000, 10000, 20000, 25000, 50000].filter(function (x) { return (hi - lo) / x <= 4; })[0] || 100000;
    lo = Math.floor(lo / step) * step; hi = Math.ceil(hi / step) * step;
    var x = function (i) { return P.l + (W - P.l - P.r) * i / 11; }, y = function (v) { return P.t + (H - P.t - P.b) * (1 - (v - lo) / (hi - lo)); };
    for (var v = lo; v <= hi + 1; v += step) {
      svg.appendChild(el('line', { class: 'grid', x1: P.l, x2: W - P.r, y1: y(v), y2: y(v) }));
      var t = el('text', { x: 0, y: y(v) - 6, 'text-anchor': 'start' }); t.textContent = '$' + Math.round(v / 1000) + 'K'; svg.appendChild(t);
    }
    var every = W < 520 ? 2 : 1;
    months.forEach(function (m, i) {
      if ((11 - i) % every) return;
      var t = el('text', { x: x(i), y: H - 6, 'text-anchor': i === 0 ? 'start' : i === 11 ? 'end' : 'middle' }); t.textContent = m.short; svg.appendChild(t);
    });
    function path(a) { return a.map(function (v, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1); }).join(' '); }
    svg.appendChild(el('path', { class: 'then', d: path(s.then) }));
    svg.appendChild(el('path', { class: 'now', d: path(s.now) }));
    if (active) svg.appendChild(el('line', { class: 'cross', x1: x(at), x2: x(at), y1: P.t, y2: H - P.b }));
    svg.appendChild(el('circle', { class: 'dot-then', cx: x(at), cy: y(s.then[at]), r: 4 }));
    svg.appendChild(el('circle', { class: 'dot-now', cx: x(at), cy: y(s.now[at]), r: 4 }));
    svg._x = x;
    var m = months[at];
    read.textContent = '';
    var b = document.createElement('b'); b.textContent = money(s.now[at]);
    var full = D.series[type], prev = full[12 + at - 1];
    function chg(now, then, label, title) {
      var pct = (now / then - 1) * 100, dir = pct >= 0 ? 'up' : 'down', w = document.createElement('span'); w.className = 'pair';
      var c = document.createElement('span'); c.className = 'chg ' + (Math.abs(pct) < 1 ? 'flat' : dir) + ' ' + dir + '-dir';
      var tri = document.createElementNS(NS, 'svg'); tri.setAttribute('aria-hidden', 'true');
      var use = document.createElementNS(NS, 'use'); use.setAttribute('href', '#tri'); tri.appendChild(use);
      var sr = document.createElement('span'); sr.className = 'sr'; sr.textContent = dir + ' ';
      c.append(tri, sr, Math.abs(pct).toFixed(1) + '%');
      var per = document.createElement('span'); per.className = 'per'; per.textContent = label;
      w.append(c, ' ', per); return w;
    }
    var when = document.createElement('span'); when.className = 'when'; when.append(m.short + ' ' + m.y + ' ', b);
    read.append(when, chg(s.now[at], s.then[at], 'vs Last Year'), chg(s.now[at], prev, 'vs Last Month'));
  }
  function showTip(show) {
    if (!show) { tip.hidden = true; return; }
    var s = series(), m = months[at];
    tip.textContent = '';
    var a = document.createElement('span'); a.className = 'm'; a.textContent = m.short + ' ' + m.y;
    var b1 = document.createElement('b'); b1.textContent = money(s.now[at]);
    var c = document.createElement('span'); c.className = 'm'; c.textContent = m.short + ' ' + (m.y - 1) + ': ' + money(s.then[at]);
    tip.append(a, b1, c); tip.hidden = false;
    var left = svg._x(at) + 12; if (left + tip.offsetWidth > W) left = svg._x(at) - 12 - tip.offsetWidth;
    tip.style.left = Math.max(0, left) + 'px';
  }
  function table() {
    var s = series(), t = document.createElement('table'), h = t.createTHead().insertRow();
    ['Month', 'This Year', 'Last Year'].forEach(function (x) { var th = document.createElement('th'); th.textContent = x; h.appendChild(th); });
    var body = t.createTBody();
    months.forEach(function (m, i) { var r = body.insertRow(); [m.short + ' ' + m.y, money(s.now[i]), money(s.then[i])].forEach(function (x) { r.insertCell().textContent = x; }); });
    tableBox.textContent = ''; tableBox.appendChild(t);
  }
  function nearest(e) { var r = svg.getBoundingClientRect(); var i = Math.round((e.clientX - r.left - P.l) / (W - P.l - P.r) * 11); return Math.max(0, Math.min(11, i)); }
  svg.addEventListener('pointermove', function (e) { at = nearest(e); active = true; draw(); showTip(true); });
  svg.addEventListener('pointerdown', function (e) { at = nearest(e); active = true; draw(); showTip(true); });
  // The picked month stays where it was left; only a mouse leaving hides the floating box.
  svg.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { at = 11; active = false; draw(); showTip(false); } });
  svg.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); at = Math.max(0, Math.min(11, at + (e.key === 'ArrowRight' ? 1 : -1))); active = true; draw(); showTip(true); }
  });
  svg.addEventListener('blur', function () { showTip(false); });
  document.querySelectorAll('.chart-types button').forEach(function (b) {
    b.addEventListener('click', function () {
      type = b.dataset.type;
      document.querySelectorAll('.chart-types button').forEach(function (o) { o.setAttribute('aria-pressed', o === b); });
      draw(); table();
    });
  });
  // A tap or click anywhere outside the chart (other than the type buttons) puts it back on the latest month.
  document.addEventListener('pointerdown', function (e) {
    if (svg.contains(e.target) || (e.target.closest && e.target.closest('.chart-types, .chart-toggle'))) return;
    if (active || at !== 11 || !tip.hidden) { at = 11; active = false; draw(); showTip(false); }
  });
  // Chart or table: one or the other, switched from under the price line.
  var toggle = document.getElementById('chart-toggle'), plot = svg.parentNode, legend = document.querySelector('.chart-legend');
  toggle.addEventListener('click', function () {
    var asTable = tableBox.hidden;
    tableBox.hidden = !asTable; plot.hidden = asTable; legend.hidden = asTable;
    toggle.setAttribute('aria-pressed', asTable); toggle.textContent = asTable ? 'Show as a Chart' : 'Show as a Table';
    if (!asTable) draw();
  });
  window.addEventListener('resize', draw);
  draw(); table();
})();

/* Reviews: a new order on every visit, one row that scrolls sideways, arrows on wider screens. */
(function () {
  var row = document.getElementById('quotes');
  if (!row) return;
  var items = Array.prototype.slice.call(row.children);
  for (var i = items.length - 1; i > 0; i--) { var k = Math.floor(Math.random() * (i + 1)); var t = items[i]; items[i] = items[k]; items[k] = t; }
  items.forEach(function (el) { row.appendChild(el); });
  row.scrollLeft = 0;
  var nav = document.querySelector('.rev-nav');
  if (!nav) return;
  var prev = nav.querySelector('[data-dir="-1"]'), next = nav.querySelector('[data-dir="1"]');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function step() { var f = row.children[0], g = row.children[1]; return f && g ? g.offsetLeft - f.offsetLeft : row.clientWidth; }
  function update() {
    var max = row.scrollWidth - row.clientWidth;
    nav.hidden = max <= 2;
    prev.disabled = row.scrollLeft <= 2;
    next.disabled = row.scrollLeft >= max - 2;
  }
  nav.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    row.scrollBy({ left: Number(b.dataset.dir) * step(), behavior: reduce ? 'auto' : 'smooth' });
  });
  row.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
})();

/* Placeholder links (listings and explore) do nothing until the listings feed is wired in. */
document.addEventListener('click', function (e) {
  var a = e.target.closest && e.target.closest('a[data-soon]');
  if (a) e.preventDefault();
});
