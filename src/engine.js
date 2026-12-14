/* =====================================================================
   One Swap — game engine
   Pure logic only: no DOM, no clock reads, no Math.random.
   Everything here is deterministic, so the same inputs always produce
   the same boards, scores and state transitions (and can be unit tested).
   ===================================================================== */
var OneSwap = (function () {
  'use strict'

  // Bump VERSION whenever the data or the generator changes: it is part of
  // every Daily seed and of every storage key, so old saves never clash.
  var VERSION = 'os.2026.12.3'
  var DAY_MS = 86400000
  var CARDS = 8, PICKS = 3, TRIOS = 56 // C(8,3) = 8·7·6 / 3! = 56

  /** The six phases of a round. Only transition() may move between them. */
  var PHASE = Object.freeze({
    READY: 'READY', SPINNING: 'SPINNING', SELECTING: 'SELECTING',
    TOTAL_REVEALED: 'TOTAL_REVEALED', SWAPPING: 'SWAPPING', RESULTS: 'RESULTS'
  })

  /* ---------- UTC calendar ---------- */
  function dayOf(ms) { return Math.floor(ms / DAY_MS) }               // days since 1970-01-01 UTC
  function dateKey(day) { return new Date(day * DAY_MS).toISOString().slice(0, 10) }
  function msUntilNextDay(ms) { return (dayOf(ms) + 1) * DAY_MS - ms }

  /* ---------- Data validation ---------- */
  // Rejects anything that could make a puzzle wrong: missing sources or
  // metadata, duplicate labels, bad tiers, impossible values or dates.
  var KINDS = { value: 1, age: 1, since: 1 }
  function isIsoDate(s) {
    return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) === s
  }
  function validateDatasets(data) {
    if (!data || !Array.isArray(data.categories) || !Array.isArray(data.datasets)) throw Error('Data must have categories and datasets')
    if (data.categories.length !== 10) throw Error('Need exactly ten categories (one per sector)')
    var cats = {}, ids = {}
    data.categories.forEach(function (c) {
      if (!c || !/^[a-z]+$/.test(c.id) || cats[c.id] !== undefined || typeof c.name !== 'string' || !c.name.trim()) throw Error('Bad category ' + (c && c.id))
      cats[c.id] = 0
    })
    data.datasets.forEach(function (d) {
      var where = 'Dataset ' + (d && d.id)
      if (!d || !/^[a-z0-9-]+$/.test(d.id) || ids[d.id]) throw Error(where + ': missing or duplicate id')
      ids[d.id] = true
      if (cats[d.category] === undefined) throw Error(where + ': unknown category')
      cats[d.category]++
      ;['title', 'noun', 'measure', 'unit', 'unitLong', 'credit', 'notes', 'asOf', 'format'].forEach(function (k) {
        if (typeof d[k] !== 'string' || !d[k].trim()) throw Error(where + ': missing ' + k)
      })
      if (!KINDS[d.kind]) throw Error(where + ': unknown kind')
      if (!/^https:\/\/\S+$/.test(d.url)) throw Error(where + ': source must be an https link')
      var rounding = (d.step !== undefined) + (d.sig !== undefined)
      if (rounding !== 1 || (d.step !== undefined && (!Number.isSafeInteger(d.step) || d.step <= 0)) ||
          (d.sig !== undefined && [1, 2, 3].indexOf(d.sig) < 0)) throw Error(where + ': needs exactly one valid step or sig')
      if (d.ties !== undefined && [1, 2, 3].indexOf(d.ties) < 0) throw Error(where + ': ties must be 1–3')
      if (!Array.isArray(d.items) || d.items.length < 12) throw Error(where + ': needs at least 12 entries')
      var seen = {}, tierA = 0
      d.items.forEach(function (row) {
        var label = row[0], value = row[1], tier = row[2]
        if (typeof label !== 'string' || !label.trim()) throw Error(where + ': empty label')
        var key = label.trim().toLowerCase()
        if (seen[key]) throw Error(where + ': duplicate label ' + label)
        seen[key] = true
        if (/^(total|sum|all|other|others|world|average)\b/i.test(label)) throw Error(where + ': aggregate row ' + label)
        if (['A', 'B', 'C'].indexOf(tier) < 0) throw Error(where + ': bad tier for ' + label)
        if (tier === 'A') tierA++
        if (d.kind === 'value' && (!Number.isSafeInteger(value) || value <= 0 || value > Number.MAX_SAFE_INTEGER / 3)) throw Error(where + ': bad value for ' + label)
        if (d.kind === 'age' && !isIsoDate(value)) throw Error(where + ': bad birth date for ' + label)
        if (d.kind === 'since' && (!Number.isSafeInteger(value) || value < 1 || value > 2100)) throw Error(where + ': bad year for ' + label)
        if (row[3] !== undefined && row[3] !== null && (typeof row[3] !== 'string' || !row[3].trim())) throw Error(where + ': bad detail for ' + label)
        if (row[4] !== undefined && !/^https:\/\/\S+$/.test(row[4])) throw Error(where + ': bad entry source for ' + label)
        if (row.length > 5) throw Error(where + ': extra fields for ' + label)
      })
      if (tierA < 8) throw Error(where + ': needs at least 8 tier-A entries')
    })
    Object.keys(cats).forEach(function (c) { if (!cats[c]) throw Error('Category ' + c + ' has no datasets') })
    return data
  }

  /* ---------- Seeded randomness ---------- */
  // FNV-1a turns the seed text into 32 bits; mulberry32 then produces a
  // fast, well-mixed stream. Same text → same stream on every device.
  function createRng(text) {
    var h = 2166136261
    for (var i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
    return function () {
      var t = h = (h + 0x6D2B79F5) | 0
      t = Math.imul(t ^ (t >>> 15), t | 1)
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
  }
  // Fisher–Yates shuffle on a copy (never mutates the source list).
  function shuffle(list, rng) {
    var a = list.slice()
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x
    }
    return a
  }

  /* ---------- Date-based values ---------- */
  // 'age'   → full years from a birth date to the puzzle's UTC day
  // 'since' → calendar years from a year to the puzzle's year
  // Values are resolved per puzzle, so ages stay correct without data edits.
  function fullYears(iso, refIso) {
    var y = +refIso.slice(0, 4) - +iso.slice(0, 4)
    return refIso.slice(5) < iso.slice(5) ? y - 1 : y
  }
  /** Entries of a dataset with numeric values for `day`: [label, value, tier, detail, src]. */
  function resolveItems(ds, day) {
    var ref = dateKey(day), out = []
    ds.items.forEach(function (r) {
      var v = ds.kind === 'age' ? fullYears(r[1], ref) : ds.kind === 'since' ? +ref.slice(0, 4) - r[1] : r[1]
      if (Number.isSafeInteger(v) && v > 0) out.push([r[0], v, r[2], r[3] || null, r[4] || null])
    })
    return out
  }

  /* ---------- Exhaustive combinatorial search ---------- */
  function sumOf(cards, ids) { return ids.reduce(function (s, i) { return s + cards[i][1] }, 0) }

  /** All 56 unordered trios (a<b<c), sorted by total. Small enough to brute-force. */
  function enumerateTrios(cards) {
    var all = []
    for (var a = 0; a < CARDS - 2; a++)
      for (var b = a + 1; b < CARDS - 1; b++)
        for (var c = b + 1; c < CARDS; c++) all.push({ ids: [a, b, c], sum: sumOf(cards, [a, b, c]) })
    return all.sort(function (x, y) { return x.sum - y.sum })
  }

  /** Target rounding: a fixed step (e.g. 5 years) or 2 significant digits (e.g. 49,000,000). */
  function roundTarget(n, ds) {
    if (ds.step) return Math.round(n / ds.step) * ds.step
    var unit = Math.pow(10, Math.max(0, Math.floor(Math.log10(n)) + 1 - ds.sig))
    return Math.round(n / unit) * unit
  }

  /**
   * Board variety filter (before any target is tried):
   *  - at most `ties` pairs of equal values (default 1; small-count datasets such as
   *    championships allow up to 3) and one pair of near-equal values (within 1%),
   *  - no dominating outlier: the largest value is at most 3× the second largest,
   *  - real spread: the smallest value is below 80% of the largest.
   */
  function variedEnough(cards, ties) {
    var v = cards.map(function (c) { return c[1] }).sort(function (a, b) { return a - b })
    var same = 0, close = 0
    for (var i = 1; i < v.length; i++) {
      if (v[i] === v[i - 1]) same++
      else if (100 * (v[i] - v[i - 1]) <= v[i]) close++
    }
    return same <= (ties || 1) && close <= 1 && v[7] <= 3 * v[6] && v[0] < 0.8 * v[7]
  }

  /**
   * Swap analysis: for each of the 56 starting trios, try all 15 one-card
   * replacements (3 cards out × 5 cards in). A trio is "improvable" when at
   * least one replacement gets strictly closer to the target.
   */
  function swapStats(cards, trios, target) {
    var improvable = 0
    trios.forEach(function (t) {
      var err = Math.abs(t.sum - target), better = false
      for (var o = 0; o < 3 && !better; o++)
        for (var c = 0; c < CARDS && !better; c++)
          if (t.ids.indexOf(c) < 0 && Math.abs(t.sum - cards[t.ids[o]][1] + cards[c][1] - target) < err) better = true
      if (better) improvable++
    })
    return { improvable: improvable, trapped: TRIOS - 1 - improvable } // trapped = non-optimal trios no swap can improve
  }

  /**
   * Puzzle quality filter. A target passes the strict level when:
   *  - exactly one trio is closest (unique optimum) and it is within 2%,
   *  - 5–27 trios are within 10% (several good answers, fewer than half),
   *  - at least 3 trios are within 5% ("competitive") and no card is in all of them,
   *  - at most 4 non-optimal trios are "trapped" (no single swap improves them).
   * The relaxed level (used only as a validated fallback) keeps the unique
   * ≤2% optimum and asks for 3–27 near trios.
   * Returns { best, near, competitive, improvable, trapped } or null.
   */
  function judgeTarget(cards, trios, target, relaxed) {
    var near = 0, comp = [], ranked
    trios.forEach(function (t) {
      var e = Math.abs(t.sum - target)
      if (10 * e <= target) near++
      if (20 * e <= target) comp.push(t)
    })
    if (near > 27 || near < (relaxed ? 3 : 5)) return null
    ranked = trios.slice().sort(function (x, y) { return Math.abs(x.sum - target) - Math.abs(y.sum - target) })
    var e0 = Math.abs(ranked[0].sum - target), e1 = Math.abs(ranked[1].sum - target)
    if (50 * e0 > target || e0 >= e1) return null
    var shared = comp.length ? comp[0].ids.filter(function (id) { return comp.every(function (t) { return t.ids.indexOf(id) >= 0 }) }) : []
    if (!relaxed && (comp.length < 3 || shared.length)) return null
    var sw = swapStats(cards, trios, target)
    if (!relaxed && sw.trapped > 4) return null
    return { best: ranked[0], near: near, competitive: comp.length, improvable: sw.improvable, trapped: sw.trapped }
  }

  /**
   * Builds one board from a dataset and a seed string.
   * 1. Resolve values for the puzzle day; drop tier C. Each deal uses 6–8 tier-A
   *    entries and 0–2 tier-B entries, preferring the `fresh` order first so
   *    nearby puzzles reuse as few entries as possible.
   * 2. Skip deals that fail the variety filter.
   * 3. Candidate targets = middle-range trio sums (ranks 11–46 of 56), rounded.
   *    Try them in shuffled order until one passes judgeTarget().
   * Bounded: 120 strict deals, then 120 relaxed deals, for the seed and up to
   * three derived retry seeds; the test suite checks thousands of seeds for
   * every dataset, and the call throws only if all of them fail.
   */
  function generateBoard(ds, seed, day, fresh) {
    // Bounded fallback: up to 4 derived seeds (still deterministic) before giving up.
    for (var r = 0; r < 4; r++) {
      var b = attempt(ds, r ? seed + '|retry' + r : String(seed), day, fresh)
      if (b) { b.seed = String(seed); b.quality.retry = r; return b }
    }
    throw Error('No valid board for ' + ds.id + ' / ' + seed)
  }
  function attempt(ds, seed, day, fresh) {
    var rng = createRng(VERSION + '|' + ds.id + '|' + seed)
    var items = resolveItems(ds, day)
    var A = items.filter(function (r) { return r[2] === 'A' }), B = items.filter(function (r) { return r[2] === 'B' })
    var order = fresh ? fresh(A) : shuffle(A, rng)
    for (var tries = 0; tries < 240; tries++) {
      var relaxed = tries >= 120, nb = Math.min(B.length, Math.floor(rng() * 3)) // 0–2 tier-B cards
      if (A.length < CARDS - nb) nb = CARDS - A.length
      if (nb > 2 || nb > B.length) throw Error('Not enough recognisable entries in ' + ds.id)
      var widen = Math.min(A.length, CARDS - nb + 2 + Math.floor(tries / 4))
      var pick = shuffle(order.slice(0, widen), rng).slice(0, CARDS - nb).concat(shuffle(B, rng).slice(0, nb))
      var cards = shuffle(pick, rng)
      if (!variedEnough(cards, ds.ties)) continue
      var trios = enumerateTrios(cards), seen = {}, candidates = []
      trios.slice(10, 46).forEach(function (t) {
        var r = roundTarget(t.sum, ds)
        if (r > 0 && !seen[r]) { seen[r] = true; candidates.push(r) }
      })
      candidates = shuffle(candidates, rng)
      for (var k = 0; k < candidates.length; k++) {
        var q = judgeTarget(cards, trios, candidates[k], relaxed)
        if (q) return { dataset: ds, seed: String(seed), day: day, cards: cards, target: candidates[k], trios: trios,
          best: q.best, quality: { near: q.near, competitive: q.competitive, improvable: q.improvable, trapped: q.trapped, relaxed: relaxed, tries: tries + 1 } }
      }
    }
    return null
  }

  /**
   * Category rotation: every block of 10 days uses a seeded shuffle of the
   * ten categories, so each one appears once per block and the order still
   * feels unpredictable. If a block would start with the category that ended
   * the previous block, its first two entries swap: no category two days running.
   */
  function blockOrder(count, block, salt) {
    var ids = []; for (var i = 0; i < count; i++) ids.push(i)
    return shuffle(ids, createRng(VERSION + '|rotation|' + salt + block))
  }
  function cycleSlot(count, n, salt) {
    // With two items, swapping the first pair would also change the last one, so just alternate.
    if (count < 3) return count === 2 ? (n + blockOrder(2, 0, salt)[0]) % 2 : 0
    var block = Math.floor(n / count), order = blockOrder(count, block, salt)
    if (blockOrder(count, block - 1, salt)[count - 1] === order[0]) { var x = order[0]; order[0] = order[1]; order[1] = x }
    return order[n - block * count]
  }
  function dailyTopicIndex(count, day) { return cycleSlot(count, day, '') }

  function datasetsOf(data, categoryIndex) {
    var id = data.categories[categoryIndex].id
    return data.datasets.filter(function (d) { return d.category === id })
  }

  /**
   * Dataset rotation inside a category: the category's n-th appearance is
   * block n, so its datasets are visited in a seeded order, all of them before
   * any repeats (and never the same dataset twice in a row).
   * Entry freshness: each appearance of a dataset starts from a different
   * slice of one seeded ordering of its tier-A entries.
   */
  function dailyPick(data, day) {
    var ci = dailyTopicIndex(data.categories.length, day), appearance = Math.floor(day / data.categories.length)
    var list = datasetsOf(data, ci)
    var di = cycleSlot(list.length, appearance, data.categories[ci].id + '|')
    var visit = Math.floor(appearance / list.length)
    return { categoryIndex: ci, dataset: list[di], visit: visit }
  }

  function freshOrder(ds, visit) {
    return function (A) {
      var per = Math.max(1, Math.floor(A.length / CARDS)), round = Math.floor(visit / per)
      var base = shuffle(A, createRng(VERSION + '|fresh|' + ds.id + '|' + round)), at = (visit % per) * CARDS
      return base.slice(at).concat(base.slice(0, at))
    }
  }

  /** The Daily board: a pure function of (data, version, UTC day). */
  function dailyBoard(data, day) {
    var p = dailyPick(data, day)
    var b = generateBoard(p.dataset, 'daily|' + dateKey(day), day, freshOrder(p.dataset, p.visit))
    b.categoryIndex = p.categoryIndex
    return b
  }
  /**
   * Practice board: the caller supplies entropy (and optionally a dataset id),
   * so Daily seeds are never touched. Date-based values use `day`.
   */
  function practiceBoard(data, categoryIndex, entropy, day, datasetId) {
    var list = datasetsOf(data, categoryIndex), rng = createRng('pick|' + entropy)
    var ds = list.filter(function (d) { return d.id === datasetId })[0] || list[Math.floor(rng() * list.length)]
    var b = generateBoard(ds, 'practice|' + entropy, day)
    b.categoryIndex = categoryIndex
    return b
  }

  /* ---------- Scoring ---------- */
  // rank = 1 + number of trios with a strictly smaller error (ties share a rank)
  // score = round(1000 · (56 − rank) / 55)  → rank 1 = 1000, rank 56 = 0
  function measure(board, ids) {
    var sum = sumOf(board.cards, ids), error = Math.abs(sum - board.target)
    var better = board.trios.filter(function (t) { return Math.abs(t.sum - board.target) < error }).length
    var rank = 1 + better
    return { sum: sum, error: error, rank: rank, score: Math.round(1000 * (TRIOS - rank) / (TRIOS - 1)) }
  }

  /* ---------- State machine ---------- */
  function initialState() { return { phase: PHASE.READY, picks: [], out: null, add: null } }
  function isCard(n) { return Number.isInteger(n) && n >= 0 && n < CARDS }

  /** Structural check used for every transition and for anything loaded from storage. */
  function isValidState(s) {
    if (!s || typeof s !== 'object' || !PHASE[s.phase] || !Array.isArray(s.picks)) return false
    var p = s.picks
    if (p.length > PICKS || !p.every(isCard) || new Set(p).size !== p.length) return false
    if (s.out !== null && !isCard(s.out)) return false
    if (s.add !== null && !isCard(s.add)) return false
    switch (s.phase) {
      case PHASE.READY: case PHASE.SPINNING: return p.length === 0 && s.out === null && s.add === null
      case PHASE.SELECTING: return s.out === null && s.add === null
      case PHASE.TOTAL_REVEALED: return p.length === 3 && s.out === null && s.add === null
      case PHASE.SWAPPING: return p.length === 3 && p.indexOf(s.out) >= 0 && (s.add === null || p.indexOf(s.add) < 0)
      case PHASE.RESULTS: return p.length === 3 && (s.out === null ? s.add === null : p.indexOf(s.out) >= 0 && s.add !== null && p.indexOf(s.add) < 0)
    }
    return false
  }

  /**
   * transition(state, action) → next state.
   * Illegal actions return the SAME object, so callers can detect rejection
   * with `next === state`. Original picks are copied, never mutated.
   *   READY          --SPIN-->          SPINNING
   *   SPINNING       --SPIN_DONE-->     SELECTING
   *   SELECTING      --TOGGLE(card)-->  SELECTING   (max 3, deselect allowed)
   *   SELECTING      --CHECK-->         TOTAL_REVEALED (needs exactly 3)
   *   TOTAL_REVEALED --KEEP-->          RESULTS
   *   TOTAL_REVEALED --CHOOSE_OUT(p)--> SWAPPING
   *   SWAPPING       --CHOOSE_OUT(p)--> SWAPPING (change) / TOTAL_REVEALED (same card)
   *   SWAPPING       --CHOOSE_IN(c)-->  SWAPPING (set / change / clear replacement)
   *   SWAPPING       --CANCEL_SWAP-->   TOTAL_REVEALED
   *   SWAPPING       --CONFIRM-->       RESULTS (needs a replacement; final)
   *   RESULTS is terminal: no second swap, no undo.
   */
  function transition(s, action) {
    if (!isValidState(s) || !action || typeof action.type !== 'string') return s
    var n = { phase: s.phase, picks: s.picks.slice(), out: s.out, add: s.add }
    var c = action.card, type = action.type
    switch (s.phase) {
      case PHASE.READY:
        if (type !== 'SPIN') return s
        n.phase = PHASE.SPINNING; break
      case PHASE.SPINNING:
        if (type !== 'SPIN_DONE') return s
        n.phase = PHASE.SELECTING; break
      case PHASE.SELECTING:
        if (type === 'TOGGLE' && isCard(c)) {
          var at = n.picks.indexOf(c)
          if (at >= 0) n.picks.splice(at, 1)
          else if (n.picks.length < PICKS) n.picks.push(c)
          else return s
        } else if (type === 'CHECK' && n.picks.length === PICKS) n.phase = PHASE.TOTAL_REVEALED
        else return s
        break
      case PHASE.TOTAL_REVEALED:
        if (type === 'KEEP') n.phase = PHASE.RESULTS
        else if (type === 'CHOOSE_OUT' && s.picks.indexOf(c) >= 0) { n.phase = PHASE.SWAPPING; n.out = c }
        else return s
        break
      case PHASE.SWAPPING:
        if (type === 'CHOOSE_OUT' && s.picks.indexOf(c) >= 0) {
          if (c === s.out) { n.phase = PHASE.TOTAL_REVEALED; n.out = n.add = null } else n.out = c
        } else if (type === 'CHOOSE_IN' && isCard(c) && s.picks.indexOf(c) < 0) n.add = s.add === c ? null : c
        else if (type === 'CANCEL_SWAP') { n.phase = PHASE.TOTAL_REVEALED; n.out = n.add = null }
        else if (type === 'CONFIRM' && s.add !== null) n.phase = PHASE.RESULTS
        else return s
        break
      default: return s // RESULTS
    }
    return isValidState(n) ? n : s
  }

  /** Maps a card tap to the right action for the current phase. */
  function cardAction(s, card) {
    if (s.phase === PHASE.SELECTING) return { type: 'TOGGLE', card: card }
    if (s.phase === PHASE.TOTAL_REVEALED || s.phase === PHASE.SWAPPING)
      return { type: s.picks.indexOf(card) >= 0 ? 'CHOOSE_OUT' : 'CHOOSE_IN', card: card }
    return { type: 'NONE' }
  }
  /** After a reload an interrupted spin resumes as a playable question. */
  function resume(s) {
    if (!isValidState(s)) return initialState()
    return s.phase === PHASE.SPINNING ? transition(s, { type: 'SPIN_DONE' }) : s
  }
  /** The trio being scored: the original picks with the swap applied (if any). */
  function finalIds(s) { return s.picks.map(function (i) { return i === s.out && s.add !== null ? s.add : i }) }

  /* ---------- History & statistics ---------- */
  // history = { "<utc day number>": score } — one entry per completed Daily.
  function cleanHistory(h) {
    var out = {}
    if (h && typeof h === 'object' && !Array.isArray(h))
      Object.keys(h).forEach(function (k) {
        var v = h[k]
        if (/^\d{1,6}$/.test(k) && Number.isInteger(v) && v >= 0 && v <= 1000) out[k] = v
      })
    return out
  }
  /** Consecutive completed days ending today (or yesterday, if today is unplayed). */
  function streak(history, day) {
    var d = history[day] !== undefined ? day : day - 1, n = 0
    while (history[d] !== undefined) { n++; d-- }
    return n
  }
  function summarize(history, day) {
    var days = Object.keys(history).map(Number).sort(function (a, b) { return a - b })
    var scores = days.map(function (d) { return history[d] }), best = 0, run = 0
    days.forEach(function (d, i) { run = i && days[i - 1] === d - 1 ? run + 1 : 1; if (run > best) best = run })
    return {
      played: days.length, streak: streak(history, day), bestStreak: best,
      best: scores.length ? Math.max.apply(null, scores) : null,
      average: scores.length ? Math.round(scores.reduce(function (a, b) { return a + b }, 0) / scores.length) : null
    }
  }

  /* ---------- Storage that cannot crash the game ---------- */
  // Wraps localStorage (or any getItem/setItem object). Every call is guarded:
  // corrupt JSON reads as null, blocked storage falls back to memory so the
  // current visit stays fully playable.
  function createStore(backend, prefix) {
    var memory = {}, healthy = true
    prefix = prefix || VERSION + '.'
    return {
      get: function (key) {
        try {
          var raw = backend.getItem(prefix + key)
          if (raw !== null) return JSON.parse(raw)
        } catch (e) { if (!(e instanceof SyntaxError)) healthy = false }
        return key in memory ? JSON.parse(memory[key]) : null
      },
      set: function (key, value) {
        memory[key] = JSON.stringify(value)
        try { backend.setItem(prefix + key, memory[key]); return true } catch (e) { healthy = false; return false }
      },
      get healthy() { return healthy }
    }
  }

  return {
    VERSION: VERSION, DAY_MS: DAY_MS, PHASE: PHASE,
    dayOf: dayOf, dateKey: dateKey, msUntilNextDay: msUntilNextDay,
    validateDatasets: validateDatasets, createRng: createRng, shuffle: shuffle,
    sumOf: sumOf, enumerateTrios: enumerateTrios, judgeTarget: judgeTarget, roundTarget: roundTarget,
    resolveItems: resolveItems, fullYears: fullYears, variedEnough: variedEnough, swapStats: swapStats,
    generateBoard: generateBoard, dailyTopicIndex: dailyTopicIndex, dailyPick: dailyPick, datasetsOf: datasetsOf,
    dailyBoard: dailyBoard, practiceBoard: practiceBoard,
    measure: measure, initialState: initialState, isValidState: isValidState, transition: transition,
    cardAction: cardAction, resume: resume, finalIds: finalIds,
    cleanHistory: cleanHistory, streak: streak, summarize: summarize, createStore: createStore
  }
})()
