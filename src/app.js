/* =====================================================================
   One Swap — application controller
   Connects the engine (rules), the quiz table (artwork) and the page.
   Flow: user input → dispatch(action) → engine.transition → save → render.
   render() always redraws from state, so the screen can never drift
   from the rules.
   ===================================================================== */
(function () {
  'use strict'
  var E = OneSwap, P = E.PHASE
  var $ = function (id) { return document.getElementById(id) }

  /* ---------- Small helpers ---------- */
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;') }
  function fmt(n) { return n.toLocaleString('en-US') }
  /**
   * Number display. Scoring always uses exact integers; only the text is
   * shortened. 'compact' and 'usd' datasets show millions/billions with up to
   * three significant digits ("39.5 million people", "$2.94 billion").
   */
  function sig3(x) { return String(+x.toPrecision(3)) }
  function big(n, short) {
    if (n >= 1e12) return sig3(n / 1e12) + (short ? 'T' : ' trillion')
    if (n >= 1e9) return sig3(n / 1e9) + (short ? 'B' : ' billion')
    if (n >= 1e6) return sig3(n / 1e6) + (short ? 'M' : ' million')
    return fmt(n)
  }
  function compactish(t) { return t.format === 'compact' || t.format === 'usd' }
  function digits(t, n) { var s = compactish(t) ? big(n, true) : fmt(n); return t.format === 'usd' ? '$' + s : s }   // short, for the hub
  function value(t, n) {                                                                                               // readable, with unit
    var s = compactish(t) ? big(n) : fmt(n)
    return t.format === 'usd' ? '$' + s : s + ' ' + t.unit
  }
  function exact(t, n) { return t.format === 'usd' ? '$' + fmt(n) : fmt(n) + ' ' + t.unit }                              // full precision
  function unitText(t) { return t.unitLong }
  function offsetText(t, m, target) { return m.error === 0 ? 'Exact hit' : value(t, m.error) + (m.sum > target ? ' over' : ' under') }
  /** The question sentence shown after the spin. */
  function question(t) { return 'Pick three ' + t.noun + ' whose combined ' + t.measure + ' is closest to the target.' }
  function asOfText(t) { return t.kind === 'value' ? 'Data: ' + t.asOf + '.' : 'Counted on the puzzle date (' + E.dateKey(current().board.day) + ', UTC).' }
  // Details (birth dates, years, portions) can give the answer away, so they appear only on the scorecard.
  function cardLabel(card) {
    return esc(card[0]) + (card[3] ? ' <span class="meta-inline">(' + esc(card[3]) + ')</span>' : '') +
      (card[4] ? ' <a class="src-link" href="' + esc(card[4]) + '" target="_blank" rel="noopener noreferrer" aria-label="Source for ' + esc(card[0]) + '">↗</a>' : '')
  }
  var ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII']
  var ICON = {
    stats: 'M5 19V11M10 19V5M15 19v-6M20 19V8M3 19.5h18',
    help: 'M9.2 9a2.9 2.9 0 1 1 4.2 2.6c-.9.5-1.4 1.1-1.4 2.1v.5M12 17.2v.3M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
    soundOn: 'M4 9.5h3.5L12 5.5v13l-4.5-4H4ZM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11',
    soundOff: 'M4 9.5h3.5L12 5.5v13l-4.5-4H4ZM16 10l4 4M20 10l-4 4',
    close: 'M6 6l12 12M18 6 6 18', check: 'M5 12.5l4.2 4L19 7', plus: 'M12 6v12M6 12h12', minus: 'M6 12h12',
    swap: 'M4 8h14l-3.5-3.5M20 16H6l3.5 3.5', share: 'M8 12h8M12 8l4 4-4 4M4 5v14h16'
  }
  function icon(k) { return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="' + ICON[k] + '"/></svg>' }
  function announce(text) { $('live').textContent = ''; setTimeout(function () { $('live').textContent = text }, 30) }
  var motionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null
  function reduced() { return !!(motionQuery && motionQuery.matches) }

  /* ---------- Data (validated before anything is drawn) ---------- */
  var data, cats
  try { data = E.validateDatasets(JSON.parse($('datasets').textContent)); cats = data.categories }
  catch (err) {
    $('room').innerHTML = '<p class="fatal">The question cards could not be loaded (' + esc(err.message) + ').</p>'
    return
  }

  /* ---------- Storage (never throws; see engine.createStore) ---------- */
  var backend
  try { backend = window.localStorage; backend.getItem('probe') } catch (e) { backend = null }
  var store = E.createStore(backend || { getItem: function () { throw Error('blocked') }, setItem: function () { throw Error('blocked') } })

  /* ---------- Application state ---------- */
  var sound = QuizTable.createSound()
  var table = QuizTable.create($('table'), cats, sound)
  var app = {
    mode: 'daily',
    day: E.dayOf(Date.now()),
    daily: null,          // { kind, day, board, state }
    practice: null,       // { kind, board, state } — never written to storage
    history: E.cleanHistory(store.get('history')),
    practiceRounds: 0,
    revealFx: false,      // play the count-up once, right after Check Total
    awardFx: false
  }
  function loadDaily(day) {
    return { kind: 'daily', day: day, board: E.dailyBoard(data, day), state: E.resume(store.get('daily.' + day)) }
  }
  app.daily = loadDaily(app.day)
  function current() { return app.mode === 'daily' ? app.daily : app.practice }

  function persist(session) {
    if (session.kind !== 'daily') return // Practice never touches storage or stats
    store.set('daily.' + session.day, session.state)
    if (session.state.phase === P.RESULTS && app.history[session.day] === undefined) {
      app.history[session.day] = E.measure(session.board, E.finalIds(session.state)).score
      store.set('history', app.history)
    }
    $('storageNote').hidden = store.healthy
  }

  /**
   * The single entry point for game actions. Illegal actions (double clicks,
   * clicks during a spin, a second swap…) are rejected by the engine and
   * simply ignored here.
   */
  function advance(session, action) {
    var before = session.state, after = E.transition(before, action)
    if (after === before) return false
    session.state = after
    persist(session)
    if (session === current()) {
      if (before.phase === P.SELECTING && after.phase === P.TOTAL_REVEALED) app.revealFx = true
      if (after.phase === P.RESULTS) app.awardFx = true
      render()
      speak(session, before, action)
    }
    return true
  }
  function dispatch(action) { checkRollover(); return advance(current(), action) }

  /* ---------- Spinning ---------- */
  function spin() {
    var session = current()
    if (!advance(session, { type: 'SPIN' })) return
    announce('The table is turning.')
    try {
      table.spinTo(session.board.categoryIndex, {
        reduced: reduced(),
        done: function () { advance(session, { type: 'SPIN_DONE' }); if (session === current()) focusFirstCard() }
      })
    } catch (e) { advance(session, { type: 'SPIN_DONE' }) } // never leave the player behind an animation
  }
  /** Leaving a session mid-spin completes the spin instantly. */
  function settle(session) { if (session && session.state.phase === P.SPINNING) advance(session, { type: 'SPIN_DONE' }) }
  function focusFirstCard() { var c = document.querySelector('.card:enabled'); if (c) c.focus({ preventScroll: true }) }

  /* ---------- Practice ---------- */
  function newPractice() {
    var choice = $('topic').value, idx
    if (choice !== '') idx = +choice
    else {
      // Random category, avoiding today's Daily and the previous practice category when possible.
      var avoid = [app.daily.board.categoryIndex, app.practice ? app.practice.board.categoryIndex : -1]
      var pool = cats.map(function (_, i) { return i }).filter(function (i) { return avoid.indexOf(i) < 0 })
      idx = pool[Math.floor(Math.random() * pool.length)]
    }
    var board, dailyCards = app.daily.board.cards.map(function (c) { return c[0] }).join('|')
    for (var i = 0; i < 6; i++) {
      board = E.practiceBoard(data, idx, Date.now() + '.' + (++app.practiceRounds) + '.' + Math.random(), app.day, $('dataset').value)
      if (board.cards.map(function (c) { return c[0] }).join('|') !== dailyCards) break
    }
    app.practice = { kind: 'practice', board: board, state: E.initialState() }
  }
  function setMode(mode) {
    checkRollover()
    if (mode === app.mode && (mode === 'daily' || app.practice)) return
    settle(current())
    app.mode = mode
    if (mode === 'practice' && !app.practice) newPractice()
    render()
    var spinBtn = $('btnSpin'); if (spinBtn) spinBtn.focus({ preventScroll: true })
  }
  function restartPractice() {
    settle(app.practice); app.mode = 'practice'; newPractice(); render(); window.scrollTo(0, 0)
    var b = $('btnSpin'); if (b) b.focus({ preventScroll: true })
  }

  /* ---------- UTC rollover & countdown ---------- */
  function checkRollover() {
    var today = E.dayOf(Date.now())
    if (today === app.day) return false
    app.day = today
    app.daily = loadDaily(today)
    app.history = E.cleanHistory(store.get('history'))
    if (app.mode === 'daily') { if ($('modal').open) $('modal').close(); render() }
    else renderChrome()
    return true
  }
  function clock(ms) {
    var s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60)
    return [h, m, s % 60].map(function (x) { return String(x).padStart(2, '0') }).join(':')
  }
  function tick() {
    checkRollover()
    var left = clock(E.msUntilNextDay(Date.now()))
    document.querySelectorAll('.countdown,#countdown').forEach(function (el) { el.textContent = left })
  }

  /* ---------- Rendering ---------- */
  function renderChrome() {
    var daily = app.mode === 'daily'
    $('modeDaily').setAttribute('aria-pressed', String(daily))
    $('modePractice').setAttribute('aria-pressed', String(!daily))
    $('practiceBar').hidden = daily
    var st = E.summarize(app.history, app.day)
    $('btnStats').innerHTML = icon('stats') + '<span class="count" aria-hidden="true">' + st.streak + '</span>'
    $('btnStats').setAttribute('aria-label', 'Statistics, current streak ' + st.streak + (st.streak === 1 ? ' day' : ' days'))
    $('footDate').textContent = (daily ? 'Daily · ' : 'Practice · off the record · ') +
      new Date(app.day * E.DAY_MS).toLocaleDateString('en-GB', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
    $('storageNote').hidden = store.healthy
  }

  function render() {
    var session = current(), b = session.board, s = session.state, t = b.dataset
    var focusId = document.activeElement && document.activeElement.id
    renderChrome()
    $('room').setAttribute('data-phase', s.phase)

    // The table: idle before the spin, resting on the category afterwards.
    if (s.phase === P.READY) { table.idle(); table.setHub('Spin to begin', null) }
    else if (s.phase === P.SPINNING) table.setHub('The table turns', null)
    else {
      table.point(b.categoryIndex)
      if (s.phase === P.RESULTS) table.setHub('SCORE', fmt(E.measure(b, E.finalIds(s)).score), 'of 1,000')
      else table.setHub('TARGET', digits(t, b.target), unitText(t))
    }

    var waiting = s.phase === P.READY || s.phase === P.SPINNING
    $('intro').hidden = !waiting
    $('sheet').hidden = waiting
    if (waiting) renderIntro(session)
    else if (s.phase === P.RESULTS) renderResults(session)
    else renderQuestion(session)
    if (focusId && $(focusId) && document.activeElement === document.body) $(focusId).focus({ preventScroll: true })
    tick()
  }

  function renderIntro(session) {
    var spinning = session.state.phase === P.SPINNING
    var title = session.kind === 'daily'
      ? 'Daily question · ' + new Date(session.day * E.DAY_MS).toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'long' })
      : 'Practice round'
    $('intro').innerHTML = '<p class="kicker">' + esc(title) + '</p>' +
      '<p class="lede">Ten sealed envelopes. Three choices. One swap.</p>' +
      '<button type="button" class="btn btn-spin" id="btnSpin"' + (spinning ? ' disabled' : '') + '>' + (spinning ? 'The table turns…' : 'Spin the Table') + '</button>'
    $('btnSpin').onclick = spin
  }

  function questionHead(session, label) {
    var b = session.board, t = b.dataset
    return '<header class="q-head"><div><p class="kicker">' + (session.kind === 'daily' ? 'Daily' : 'Practice') + ' · ' + ROMAN[b.categoryIndex] + ' · ' + esc(cats[b.categoryIndex].name) + '</p>' +
      '<' + label + '>' + esc(t.title) + '</' + label + '><p class="edition">' + esc(question(t)) + ' <span class="asof">' + esc(asOfText(t)) + '</span></p></div>' +
      '<div class="target"><span class="label">Target</span><span class="value num">' + digits(t, b.target) + '</span><span class="unit">' + esc(unitText(t)) + '</span></div></header>'
  }

  function renderQuestion(session) {
    var b = session.board, s = session.state, t = b.dataset, p = s.picks
    var selecting = s.phase === P.SELECTING, swapping = s.phase === P.SWAPPING
    var html = questionHead(session, 'h1')
    if (!selecting) {
      var m = E.measure(b, p)
      html += '<div class="reveal" id="reveal" tabindex="-1"><div><span class="label">Your total</span><br><span class="total num" id="revealTotal">' + value(t, app.revealFx ? 0 : m.sum) + '</span></div>' +
        '<span class="gap' + (app.revealFx ? ' pending' : '') + '" id="revealGap">' + offsetText(t, m, b.target) + '</span></div>'
    }
    var msg, count
    if (selecting) { msg = 'Choose three ' + esc(t.noun) + ' closest to the target.'; count = p.length + ' of 3 chosen' }
    else if (!swapping) { msg = 'Keep your trio, or tap a pick to swap it.'; count = '1 swap left' }
    else if (s.add === null) { msg = 'Now choose a replacement for <b>' + esc(b.cards[s.out][0]) + '</b>.'; count = 'Swapping' }
    else { msg = 'Swap <b>' + esc(b.cards[s.out][0]) + '</b> for <b>' + esc(b.cards[s.add][0]) + '</b>? This is final.'; count = 'Confirm swap' }
    html += '<div class="instruction"><span>' + msg + '</span><span class="count">' + count + '</span></div><div class="grid" role="group" aria-label="Options">'
    b.cards.forEach(function (card, i) {
      var picked = p.indexOf(i) >= 0, out = i === s.out, incoming = i === s.add
      var cls = 'card', tag = '', mark = 'plus', disabled = false, label = card[0]
      if (selecting) { if (picked) { cls += ' picked'; mark = 'check' } else disabled = p.length === 3 }
      else if (out) { cls += ' out'; tag = 'Out'; mark = 'minus'; label += ', being swapped out' }
      else if (incoming) { cls += ' in'; tag = 'In'; mark = 'swap'; label += ', incoming replacement' }
      else if (picked) { cls += ' picked locked'; mark = 'check'; label += ', in your trio' }
      else if (swapping) { cls += ' option'; label += ', available replacement' }
      else disabled = true
      html += '<button type="button" class="' + cls + '" id="card' + i + '" data-card="' + i + '"' + (disabled ? ' disabled' : '') +
        ' aria-pressed="' + (picked && !out || incoming) + '" aria-label="' + esc(label) + '">' +
        '<span class="name"><span>' + esc(card[0]) + '</span>' +
        (tag ? '<span class="tag">' + tag + '</span>' : '') + '</span><span class="mark">' + icon(mark) + '</span></button>'
    })
    html += '</div><div class="actions">'
    if (selecting) html += '<button type="button" class="btn btn-primary" id="btnCheck"' + (p.length === 3 ? '' : ' disabled') + '>Check Total</button>'
    else if (!swapping) html += '<button type="button" class="btn btn-quiet" id="btnKeep">Keep original</button>'
    else html += '<button type="button" class="btn btn-quiet" id="btnCancel">Cancel swap</button><button type="button" class="btn btn-primary" id="btnConfirm"' + (s.add === null ? ' disabled' : '') + '>Confirm swap</button>'
    html += '</div>'
    $('sheet').innerHTML = html
    $('sheet').querySelectorAll('.card').forEach(function (el) {
      el.onclick = function () { var c = +el.getAttribute('data-card'); dispatch(E.cardAction(current().state, c)) }
    })
    bind('btnCheck', { type: 'CHECK' }); bind('btnKeep', { type: 'KEEP' }); bind('btnCancel', { type: 'CANCEL_SWAP' }); bind('btnConfirm', { type: 'CONFIRM' })
    if (app.revealFx) { app.revealFx = false; countUp(session) }
  }
  function bind(id, action) { var el = $(id); if (el) el.onclick = function () { dispatch(action) } }

  /** Suspense: the total rolls up before the distance appears. */
  var countJob = 0
  function countUp(session) {
    var t = session.board.dataset, m = E.measure(session.board, session.state.picks), job = ++countJob
    var el = $('revealTotal'), gap = $('revealGap'), start = null, duration = 1100
    $('reveal').focus({ preventScroll: true })
    function done() { if (job !== countJob) return; el.textContent = value(t, m.sum); gap.classList.remove('pending') }
    if (reduced()) return done()
    setTimeout(done, duration + 400) // safety net if frames are throttled
    requestAnimationFrame(function step(now) {
      if (job !== countJob || !document.body.contains(el)) return
      if (start === null) start = now
      var k = Math.min(1, (now - start) / duration), eased = 1 - Math.pow(1 - k, 3)
      el.textContent = value(t, Math.round(m.sum * eased))
      if (k < 1) requestAnimationFrame(step); else done()
    })
  }

  function renderResults(session) {
    var b = session.board, s = session.state, t = b.dataset
    var ids = E.finalIds(s), fin = E.measure(b, ids), first = E.measure(b, s.picks), swapped = s.out !== null
    var gain = first.error - fin.error, optimal = fin.rank === 1
    var rows = function (list) {
      return list.map(function (i) { return '<div class="row"><span>' + cardLabel(b.cards[i]) + '</span><span>' + exact(t, b.cards[i][1]) + '</span></div>' }).join('') +
        '<div class="row total"><span>Total</span><span>' + value(t, E.sumOf(b.cards, list)) + '</span></div>'
    }
    var verdict, vClass = ''
    if (!swapped) verdict = 'You kept your original trio.'
    else {
      verdict = esc(b.cards[s.out][0]) + ' → ' + esc(b.cards[s.add][0]) + ': '
      if (gain > 0) { verdict += 'the swap brought you ' + value(t, gain) + ' closer.'; vClass = 'better' }
      else if (gain < 0) { verdict += 'the swap moved you ' + value(t, -gain) + ' further away.'; vClass = 'worse' }
      else verdict += 'the swap left the distance unchanged.'
    }
    var html = '<p class="kicker">Scorecard · ' + (session.kind === 'daily' ? 'Daily · ' + E.dateKey(session.day) : 'Practice') + ' · ' + esc(cats[b.categoryIndex].name) + '</p>' +
      '<h2>' + esc(t.title) + '</h2><p class="edition">' + esc(question(t)) + ' <span class="asof">' + esc(asOfText(t)) + '</span></p>'
    if (optimal) html += '<div class="award" role="note"><svg viewBox="0 0 48 48" aria-hidden="true" class="' + (app.awardFx ? 'draw' : '') + '">' + QuizTable.OWL_PATHS + '</svg>' +
      '<div><strong>The owl’s seal</strong><span>You found the single best trio of all 56.</span></div></div>'
    html += '<div class="score-row"><div class="score"><span class="big num" id="finalScore">' + fmt(fin.score) + '</span><span class="of">/ 1,000</span></div>' +
      '<div class="rank"><strong>Rank ' + fin.rank + ' of 56</strong>among all possible trios</div></div>' +
      '<dl class="ledger"><dt>Target</dt><dd>' + value(t, b.target) + '</dd>' +
      '<dt>Original total</dt><dd>' + value(t, first.sum) + '<small>' + offsetText(t, first, b.target) + '</small></dd>' +
      '<dt>Final total</dt><dd>' + value(t, fin.sum) + '<small>' + offsetText(t, fin, b.target) + '</small></dd></dl>' +
      '<p class="verdict ' + vClass + '">' + verdict + '</p>' +
      '<section class="trio"><h3>' + (optimal ? 'Your trio · the optimal combination' : 'Your final trio') + '</h3>' + rows(ids) + '</section>' +
      (optimal ? '' : '<section class="trio"><h3>Optimal combination · rank 1</h3>' + rows(b.best.ids) + '</section>') +
      '<details><summary>All eight values</summary>' + b.cards.map(function (c, i) {
        return '<div class="row"><span>' + cardLabel(c) + (ids.indexOf(i) >= 0 ? '<span class="flag">YOURS</span>' : '') + (b.best.ids.indexOf(i) >= 0 ? '<span class="flag">BEST</span>' : '') + '</span><span>' + exact(t, c[1]) + '</span></div>'
      }).join('') + '</details>' +
      '<p class="source">Source: <a href="' + esc(t.url) + '" target="_blank" rel="noopener noreferrer">' + esc(t.credit) + '</a>. ' + esc(t.notes) + ' Values in ' + esc(t.unitLong) + '.</p>' +
      '<div class="actions"><button type="button" class="btn btn-quiet" id="btnShare">' + icon('share') + ' Share result</button>' +
      '<button type="button" class="btn btn-primary" id="btnNext">' + (session.kind === 'daily' ? 'Play Practice' : 'Next round') + '</button></div>' +
      (session.kind === 'daily' ? '<p class="next-note">Next Daily in <span class="countdown num"></span> (00:00 UTC)</p>' : '<p class="next-note">Practice rounds never affect your Daily statistics.</p>')
    $('sheet').innerHTML = html
    $('btnShare').onclick = function () { share(session, fin, swapped) }
    $('btnNext').onclick = restartPractice
    if (app.awardFx) {
      app.awardFx = false
      $('sheet').classList.remove('enter'); void $('sheet').offsetWidth; $('sheet').classList.add('enter')
      if (optimal) sound.award()
      $('finalScore').setAttribute('tabindex', '-1'); $('finalScore').focus({ preventScroll: true })
    }
  }

  /** Screen-reader narration of what just happened. */
  function speak(session, before, action) {
    var b = session.board, s = session.state, t = b.dataset
    if (s.phase === P.SELECTING && before.phase === P.SPINNING) return announce('Category ' + cats[b.categoryIndex].name + ': ' + t.title + '. ' + question(t) + ' Target ' + value(t, b.target) + '.')
    if (action.type === 'TOGGLE') return announce(b.cards[action.card][0] + (s.picks.indexOf(action.card) >= 0 ? ' chosen. ' : ' removed. ') + s.picks.length + ' of 3 chosen.')
    if (s.phase === P.TOTAL_REVEALED && before.phase === P.SELECTING) { var m = E.measure(b, s.picks); return announce('Your total is ' + value(t, m.sum) + ', ' + offsetText(t, m, b.target) + '.') }
    if (s.phase === P.SWAPPING) return announce(s.add === null ? 'Swapping out ' + b.cards[s.out][0] + '. Choose a replacement.' : 'Replacement ' + b.cards[s.add][0] + '. Press Confirm swap.')
    if (action.type === 'CANCEL_SWAP' || (before.phase === P.SWAPPING && s.phase === P.TOTAL_REVEALED)) return announce('Swap cancelled.')
    if (s.phase === P.RESULTS) { var f = E.measure(b, E.finalIds(s)); announce('Score ' + f.score + ' of 1000. Rank ' + f.rank + ' of 56 possible trios.') }
  }

  /* ---------- Share, modals ---------- */
  function share(session, fin, swapped) {
    var t = session.board.dataset
    var text = 'One Swap · ' + (session.kind === 'daily' ? 'Daily ' + E.dateKey(session.day) : 'Practice') + '\n' +
      cats[session.board.categoryIndex].name + ' · ' + t.title + ' · target ' + value(t, session.board.target) + '\n' +
      fmt(fin.score) + '/1,000 · rank ' + fin.rank + ' of 56 · ' + (swapped ? 'one swap' : 'kept original')
    function fallback() {
      modal('Copy your result', '<p class="note">Select and copy the text below.</p><textarea id="copyText" readonly aria-label="Result text"></textarea>')
      $('copyText').value = text; $('copyText').select()
    }
    try {
      navigator.clipboard.writeText(text).then(function () { $('btnShare').innerHTML = icon('check') + ' Copied'; announce('Result copied to clipboard.') }, fallback)
    } catch (e) { fallback() }
  }
  function modal(title, body) {
    $('modalTitle').textContent = title; $('modalBody').innerHTML = body
    if (!$('modal').open) { try { $('modal').showModal() } catch (e) { $('modal').setAttribute('open', '') } }
  }
  function showStats() {
    var st = E.summarize(app.history, app.day), today = app.history[app.day]
    var cell = function (v, l) { return '<div><b>' + (v === null ? '–' : fmt(v)) + '</b><span>' + l + '</span></div>' }
    modal('Statistics', '<div class="stat-grid">' + cell(st.played, 'Played') + cell(st.streak, 'Streak') + cell(st.bestStreak, 'Best streak') +
      cell(st.best, 'Personal best') + cell(st.average, 'Average') + cell(today === undefined ? null : today, 'Today') + '</div>' +
      '<p class="note">Daily results only, stored in this browser. Practice rounds are never counted.</p>')
  }
  function showHelp() {
    modal('How to play', '<ol><li>Spin the table. The pointer reveals the category and the centre shows the target.</li>' +
      '<li>Choose three of the eight options. Their values stay hidden.</li>' +
      '<li>Check Total to see your sum and how far it is from the target. Over and under count the same.</li>' +
      '<li>Keep your trio, or swap exactly one pick for one unpicked option. You won’t know the effect until you confirm, and the swap is final.</li></ol>' +
      '<p>Your score compares your final trio with all 56 possible trios: the closest earns 1,000, the farthest 0. It is a rank among combinations, not among players.</p>' +
      '<p class="note">Everyone gets the same Daily until 00:00 UTC. Practice is unlimited. Keys 1–8 choose options.</p>')
  }
  function showSources() {
    var t = current().board.dataset
    modal('Sources & rules', '<p><b>This round:</b> ' + esc(t.title) + ' (' + esc(t.asOf) + '). ' + esc(t.notes) + '</p>' +
      cats.map(function (c, i) {
        return '<h3 class="src-cat">' + ROMAN[i] + ' · ' + esc(c.name) + '</h3><ul class="src-list">' + E.datasetsOf(data, i).map(function (x) {
          return '<li>' + esc(x.title) + ' (' + esc(x.asOf) + '): <a href="' + esc(x.url) + '" target="_blank" rel="noopener noreferrer">' + esc(x.credit) + '</a></li>'
        }).join('') + '</ul>'
      }).join('') +
      '<p class="note">Values are a fixed snapshot (data ' + esc(data.version) + ', engine ' + E.VERSION + ') and never update live. Ages and “years since” values are counted on the puzzle date. Rank = 1 + number of trios strictly closer to the target; ties share a rank. Score = round(1000 × (56 − rank) ÷ 55).</p>')
  }

  /* ---------- Wiring ---------- */
  $('brandOwl').innerHTML = QuizTable.OWL_PATHS
  $('btnHelp').innerHTML = icon('help')
  $('modalClose').innerHTML = icon('close')
  function soundButton() {
    $('btnSound').innerHTML = icon(sound.on ? 'soundOn' : 'soundOff')
    $('btnSound').setAttribute('aria-pressed', String(sound.on))
    $('btnSound').title = sound.on ? 'Sound on' : 'Sound off'
  }
  soundButton()
  $('btnSound').onclick = function () {
    if (!sound.set(!sound.on)) { $('btnSound').title = 'Sound is not supported in this browser'; return }
    soundButton(); if (sound.on) sound.chime()
    announce(sound.on ? 'Sound on.' : 'Sound off.')
  }
  $('modeDaily').onclick = function () { setMode('daily') }
  $('modePractice').onclick = function () { setMode('practice') }
  $('btnStats').onclick = showStats
  $('btnHelp').onclick = showHelp
  $('btnSources').onclick = showSources
  $('modalClose').onclick = function () { $('modal').close ? $('modal').close() : $('modal').removeAttribute('open') }
  $('modal').addEventListener('click', function (e) { if (e.target === $('modal')) $('modal').close() }) // click on backdrop
  $('topic').innerHTML = '<option value="">Any category</option>' + cats.map(function (x, i) { return '<option value="' + i + '">' + ROMAN[i] + ' · ' + esc(x.name) + '</option>' }).join('')
  function fillDatasets() {
    var i = $('topic').value
    $('dataset').innerHTML = '<option value="">Any question</option>' + (i === '' ? '' : E.datasetsOf(data, +i).map(function (d) {
      return '<option value="' + esc(d.id) + '">' + esc(d.title) + '</option>' }).join(''))
    $('dataset').disabled = i === ''
  }
  fillDatasets()
  $('topic').onchange = function () { fillDatasets(); restartPractice() }
  $('dataset').onchange = restartPractice
  $('btnNewRound').onclick = restartPractice
  document.addEventListener('keydown', function (e) {
    if ($('modal').open || e.altKey || e.ctrlKey || e.metaKey || /^(SELECT|TEXTAREA|INPUT)$/.test(e.target.tagName)) return
    var n = +e.key
    if (n >= 1 && n <= 8) { var el = $('card' + (n - 1)); if (el && !el.disabled) { el.click(); el.focus({ preventScroll: true }) } }
  })
  render()
  setInterval(tick, 1000)
  window.addEventListener('focus', tick)
  document.addEventListener('visibilitychange', tick)
  window.OneSwapApp = { app: app, render: render, dispatch: dispatch, checkRollover: checkRollover } // for debugging and browser tests
})()
