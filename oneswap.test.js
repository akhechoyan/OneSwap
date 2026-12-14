/* One Swap automated tests.
   Run:  node oneswap.test.js
   (macOS without Node: /System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc oneswap.test.js)
   The tests load the engine and datasets straight out of the built index.html,
   so they check exactly what players run. Expected values are recomputed
   independently here (bitmask enumeration, own ranking, own age arithmetic,
   own swap analysis) rather than trusted. */
var isNode = typeof require === 'function'
var html = isNode ? require('fs').readFileSync(require('path').join(__dirname, 'index.html'), 'utf8') : readFile('index.html')
var log = isNode ? console.log : print
var now = function () { return new Date().getTime() }
function block(re) { var m = html.match(re); if (!m) throw Error('Missing block ' + re); return m[1] }
var DATA_TEXT = block(/<script type="application\/json" id="datasets">([\s\S]*?)<\/script>/)
var ENGINE_SRC = block(/<script id="engine">([\s\S]*?)<\/script>/)
function loadEngine() { return new Function(ENGINE_SRC + '\nreturn OneSwap')() } // fresh, isolated copy
function data() { return JSON.parse(DATA_TEXT) }

var E = loadEngine(), P = E.PHASE, passed = 0, failed = 0, groups = {}
function check(group, name, ok, info) {
  groups[group] = groups[group] || [0, 0]
  if (ok) { passed++; groups[group][0]++ } else { failed++; groups[group][1]++; log('FAIL [' + group + '] ' + name + (info !== undefined ? ' · ' + JSON.stringify(info) : '')) }
}
function throws(fn) { try { fn(); return false } catch (e) { return true } }

/* ---------- 1. Data validation & metadata integrity ---------- */
var DATA = E.validateDatasets(data()), DS = DATA.datasets
var byId = {}; DS.forEach(function (d) { byId[d.id] = d })
var entries = DS.reduce(function (n, d) { return n + d.items.length }, 0)
check('data', 'exactly 10 categories', DATA.categories.length === 10)
check('data', 'category names match the brief', DATA.categories.map(function (c) { return c.name }).join() === 'World,America,Movies,Food,Sports,Celebrities,Money,History,Landmarks,Animals')
check('data', 'at least 30 datasets', DS.length >= 30, DS.length)
check('data', 'at least 1,000 entries', entries >= 1000, entries)
DATA.categories.forEach(function (c, i) { check('data', c.name + ' has ≥ 2 datasets', E.datasetsOf(DATA, i).length >= 2) })
DS.forEach(function (d) {
  var A = d.items.filter(function (r) { return r[2] === 'A' }).length
  check('data', d.id + ' metadata complete', ['title', 'noun', 'measure', 'unit', 'unitLong', 'credit', 'notes', 'asOf', 'format'].every(function (k) { return typeof d[k] === 'string' && d[k].trim().length > 0 }))
  check('data', d.id + ' https source + credit', /^https:\/\/[^\s]+$/.test(d.url) && d.credit.length > 3)
  check('data', d.id + ' entry sources are https', d.items.every(function (r) { return r[4] === undefined || /^https:\/\/[^\s]+$/.test(r[4]) }))
  check('data', d.id + ' ≥ 12 entries, ≥ 8 tier A', d.items.length >= 12 && A >= 8)
  check('data', d.id + ' unique labels', new Set(d.items.map(function (r) { return r[0].toLowerCase() })).size === d.items.length)
  check('data', d.id + ' values valid for kind ' + d.kind, d.items.every(function (r) {
    if (d.kind === 'age') return /^\d{4}-\d{2}-\d{2}$/.test(r[1]) && r[1] < '2015'
    if (d.kind === 'since') return Number.isInteger(r[1]) && r[1] > 0 && r[1] <= 2026
    return Number.isSafeInteger(r[1]) && r[1] > 0
  }))
  check('data', d.id + ' question text reads cleanly', !/undefined|null/.test('Pick three ' + d.noun + ' whose combined ' + d.measure + ' is closest to the target.'))
})
check('data', 'no Super Bowl data (fails the fairness filter, documented)', !byId['sports-sb-wins'])
function mutated(fn) { var d = data(); fn(d); return throws(function () { E.validateDatasets(d) }) }
var mutations = [
  function (d) { d.datasets[0].items.push(['Total', 5, 'A']) },
  function (d) { d.datasets[1].id = d.datasets[0].id },
  function (d) { d.datasets[2].items[0][1] = 0 },
  function (d) { d.datasets[2].items[0][1] = 1.5 },
  function (d) { d.datasets[2].items[1][0] = d.datasets[2].items[0][0] },
  function (d) { d.datasets[3].url = 'http://example.com' },
  function (d) { d.datasets[4].items = d.datasets[4].items.slice(0, 11) },
  function (d) { delete d.datasets[5].unit },
  function (d) { d.datasets[6].items[0][1] = '12' },
  function (d) { d.datasets[0].items[0][2] = 'D' },
  function (d) { d.datasets[0].category = 'space' },
  function (d) { d.categories.pop() },
  function (d) { d.datasets = d.datasets.filter(function (x) { return x.category !== 'animals' }) },
  function (d) { d.datasets.filter(function (x) { return x.kind === 'age' })[0].items[0][1] = '1990-02-30' },
  function (d) { d.datasets.filter(function (x) { return x.kind === 'since' })[0].items[0][1] = 2500 },
  function (d) { d.datasets[0].step = 5 },             // both step and sig
  function (d) { delete d.datasets[7].kind },
  function (d) { d.datasets[0].items[0][4] = 'javascript:alert(1)' },
  function (d) { d.datasets[0].items.forEach(function (r) { r[2] = 'B' }) },
  function (d) { d.datasets[0].ties = 9 }
]
mutations.forEach(function (fn, i) { check('data', 'rejects broken data #' + i, mutated(fn)) })

/* ---------- 2. Date-based values ---------- */
check('dates', 'age the day before a birthday', E.fullYears('1956-07-09', '2026-07-08') === 69)
check('dates', 'age on the birthday', E.fullYears('1956-07-09', '2026-07-09') === 70)
check('dates', 'leap-day birth on 28 Feb (non-leap year)', E.fullYears('2000-02-29', '2025-02-28') === 24 && E.fullYears('2000-02-29', '2025-03-01') === 25)
var dHanks = byId['celebs-actors'], D2026 = E.dayOf(Date.UTC(2026, 11, 14)), D2027 = E.dayOf(Date.UTC(2027, 6, 10))
function resolvedValue(ds, label, day) { return E.resolveItems(ds, day).filter(function (r) { return r[0] === label })[0][1] }
check('dates', 'ages advance over time', resolvedValue(dHanks, 'Tom Hanks', D2027) === resolvedValue(dHanks, 'Tom Hanks', D2026) + 1)
check('dates', '"since" = puzzle year − year', resolvedValue(byId['history-events'], 'Moon landing (Apollo 11)', D2026) === 2026 - 1969)

/* ---------- 3. Boards: independent verification ---------- */
var TRIOS = []
for (var mask = 0; mask < 256; mask++) { var ids = []; for (var bit = 0; bit < 8; bit++) if (mask >> bit & 1) ids.push(bit); if (ids.length === 3) TRIOS.push(ids) }
function ownValue(ds, row, day) {        // independent re-implementation of resolveItems
  var ref = new Date(day * 86400000).toISOString().slice(0, 10)
  if (ds.kind === 'value') return row[1]
  if (ds.kind === 'since') return +ref.slice(0, 4) - row[1]
  var y = +ref.slice(0, 4) - +row[1].slice(0, 4); return ref.slice(5) < row[1].slice(5) ? y - 1 : y
}
var stats = { boards: 0, relaxed: 0, near: 0, comp: 0, improvable: 0, retries: 0, ms: 0 }
function verifyBoard(b, tag, g) {
  var ds = b.dataset, names = b.cards.map(function (c) { return c[0] })
  stats.boards++
  check(g, tag + ' 8 distinct cards', b.cards.length === 8 && new Set(names).size === 8)
  check(g, tag + ' cards come from the dataset with correct values', b.cards.every(function (c) {
    var row = ds.items.filter(function (r) { return r[0] === c[0] })[0]; return row && ownValue(ds, row, b.day) === c[1] && row[2] === c[2]
  }))
  var tiers = b.cards.map(function (c) { return c[2] })
  check(g, tag + ' tiers: ≥ 6 A, ≤ 2 B, no C', tiers.filter(function (t) { return t === 'A' }).length >= 6 && tiers.filter(function (t) { return t === 'B' }).length <= 2 && tiers.indexOf('C') < 0)
  var vals = b.cards.map(function (c) { return c[1] }).sort(function (x, y) { return x - y }), same = 0
  for (var i = 1; i < 8; i++) if (vals[i] === vals[i - 1]) same++
  check(g, tag + ' variety: ties allowed ' + (ds.ties || 1) + ', no dominating outlier', same <= (ds.ties || 1) && vals[7] <= 3 * vals[6] && vals[0] < 0.8 * vals[7], vals)
  var sums = TRIOS.map(function (t) { return t.reduce(function (s, k) { return s + b.cards[k][1] }, 0) })
  check(g, tag + ' all 56 totals', b.trios.length === 56 && JSON.stringify(sums.slice().sort(function (x, y) { return x - y })) === JSON.stringify(b.trios.map(function (t) { return t.sum })))
  var errs = sums.map(function (s) { return Math.abs(s - b.target) }), sorted = errs.slice().sort(function (x, y) { return x - y })
  check(g, tag + ' unique optimum', sorted[0] < sorted[1], sorted.slice(0, 2))
  check(g, tag + ' optimum within 2%', sorted[0] * 50 <= b.target)
  var near = errs.filter(function (e) { return e * 10 <= b.target }).length
  var comp = TRIOS.filter(function (t, k) { return errs[k] * 20 <= b.target })
  check(g, tag + ' within-10% count in range (≥ 5 strict, ≥ 3 fallback, < 28)', near < 28 && near >= (b.quality.relaxed ? 3 : 5), near)
  var target = b.target, step = ds.step
  var rounded = step ? target % step === 0 : String(target).replace(/0+$/, '').length <= ds.sig
  check(g, tag + ' target is a round number for the dataset', target > 0 && rounded, target)
  check(g, tag + ' engine best = true optimum', JSON.stringify(b.best.ids) === JSON.stringify(TRIOS[errs.indexOf(sorted[0])]))
  // Swap analysis: all 15 replacements for all 56 starting trios, recomputed here.
  var improvable = 0
  TRIOS.forEach(function (t, k) {
    var options = 0, better = false
    t.forEach(function (outId) {
      for (var inId = 0; inId < 8; inId++) if (t.indexOf(inId) < 0) {
        options++
        var s2 = sums[k] - b.cards[outId][1] + b.cards[inId][1]
        if (Math.abs(s2 - target) < errs[k]) better = true
      }
    })
    if (options !== 15) improvable = -999
    if (better) improvable++
  })
  check(g, tag + ' swap analysis matches (15 replacements × 56 trios)', improvable === b.quality.improvable, [improvable, b.quality.improvable])
  if (!b.quality.relaxed) {
    var shared = [0, 1, 2, 3, 4, 5, 6, 7].filter(function (id) { return comp.every(function (t) { return t.indexOf(id) >= 0 }) })
    check(g, tag + ' strict: ≥ 3 competitive trios, no card in all of them', comp.length >= 3 && shared.length === 0)
    check(g, tag + ' strict: ≤ 4 trapped trios', 55 - improvable <= 4)
  } else stats.relaxed++
  var allRanks = TRIOS.every(function (trio, k) {
    var rank = 1 + errs.filter(function (x) { return x < errs[k] }).length, m = E.measure(b, trio)
    return m.rank === rank && m.error === errs[k] && m.sum === sums[k] && m.score === Math.round(1000 * (56 - rank) / 55)
  })
  check(g, tag + ' rank & score of every trio', allRanks)
  check(g, tag + ' best scores 1000', E.measure(b, b.best.ids).score === 1000)
  stats.near += near; stats.comp += comp.length; stats.improvable += improvable; stats.retries += b.quality.retry ? 1 : 0
}

/* Daily: 1,100 consecutive days */
var START = E.dayOf(Date.UTC(2026, 11, 1)), DAYS = 1100, E2 = loadEngine(), DATA2 = E2.validateDatasets(data())
var perCat = {}, perDs = {}, prevCat = -1, consecutive = 0, blockOk = true, lastByCat = {}, sameDsTwice = 0, lastCards = {}, overlap = [], t0 = now()
for (var d = START; d < START + DAYS; d++) {
  var b = E.dailyBoard(DATA, d), b2 = E2.dailyBoard(DATA2, d)
  check('daily', E.dateKey(d) + ' deterministic in a fresh engine', JSON.stringify([b.dataset.id, b.cards, b.target]) === JSON.stringify([b2.dataset.id, b2.cards, b2.target]))
  check('daily', E.dateKey(d) + ' dataset belongs to the spun category', b.dataset.category === DATA.categories[b.categoryIndex].id)
  verifyBoard(b, E.dateKey(d), 'daily')
  perCat[b.categoryIndex] = (perCat[b.categoryIndex] || 0) + 1
  perDs[b.dataset.id] = (perDs[b.dataset.id] || 0) + 1
  if (b.categoryIndex === prevCat) consecutive++
  prevCat = b.categoryIndex
  if (lastByCat[b.categoryIndex] === b.dataset.id) sameDsTwice++
  lastByCat[b.categoryIndex] = b.dataset.id
  var labels = b.cards.map(function (c) { return c[0] })
  if (lastCards[b.dataset.id]) overlap.push(labels.filter(function (l) { return lastCards[b.dataset.id].indexOf(l) >= 0 }).length)
  lastCards[b.dataset.id] = labels
}
stats.ms = now() - t0
for (var blk = Math.ceil(START / 10); blk < Math.floor((START + DAYS) / 10); blk++) {
  var seen = {}; for (var j = 0; j < 10; j++) seen[E.dailyTopicIndex(10, blk * 10 + j)] = 1
  if (Object.keys(seen).length !== 10) blockOk = false
}
check('rotation', 'every category used', Object.keys(perCat).length === 10, perCat)
check('rotation', 'each 10-day block uses all 10 categories', blockOk)
check('rotation', 'no category on two consecutive days', consecutive === 0, consecutive)
check('rotation', 'every dataset appears in 1,100 days', DS.every(function (x) { return perDs[x.id] > 0 }), DS.filter(function (x) { return !perDs[x.id] }).map(function (x) { return x.id }))
check('rotation', 'a category never repeats its previous dataset', sameDsTwice === 0, sameDsTwice)
DATA.categories.forEach(function (c, ci) {   // each cycle of m appearances visits all m datasets once
  var list = E.datasetsOf(DATA, ci), m = list.length, ok = true
  for (var cyc = 2; cyc < 8; cyc++) {
    var visited = {}
    for (var a = cyc * m; a < cyc * m + m; a++) {
      // find the day in block `a` where category ci is played
      for (var dd = a * 10; dd < a * 10 + 10; dd++) if (E.dailyTopicIndex(10, dd) === ci) visited[E.dailyPick(DATA, dd).dataset.id] = 1
    }
    if (Object.keys(visited).length !== m) ok = false
  }
  check('rotation', c.name + ': all ' + m + ' datasets used before any repeats', ok)
})
var avgOverlap = overlap.reduce(function (a, x) { return a + x }, 0) / overlap.length
check('rotation', 'consecutive puzzles of a dataset share < 2 entries on average', avgOverlap < 2, avgOverlap.toFixed(2))
check('performance', '1,100 Daily boards generated in < 20 s', stats.ms < 20000, stats.ms)
check('daily', 'consecutive days differ', JSON.stringify(E.dailyBoard(DATA, START).cards) !== JSON.stringify(E.dailyBoard(DATA, START + 1).cards))

/* Practice: 120 boards for every dataset, plus dataset selection */
var dsT0 = now()
DS.forEach(function (ds) {
  var ci = DATA.categories.map(function (c) { return c.id }).indexOf(ds.category)
  for (var k = 0; k < 120; k++) {
    var pb = E.practiceBoard(DATA, ci, 'test.' + k, START + k * 7, ds.id)
    if (k === 0) check('practice', ds.id + ' dataset selection honoured', pb.dataset.id === ds.id && pb.categoryIndex === ci)
    verifyBoard(pb, ds.id + ' practice ' + k, 'datasets')
  }
})
var dsMs = now() - dsT0
check('performance', 'average generation < 25 ms per board', dsMs / (DS.length * 120) < 25, (dsMs / (DS.length * 120)).toFixed(2))
var anyDs = {}; for (var k2 = 0; k2 < 60; k2++) anyDs[E.practiceBoard(DATA, 4, 'any.' + k2, START).dataset.id] = 1
check('practice', '"Any question" spreads over the category\'s datasets', Object.keys(anyDs).length === E.datasetsOf(DATA, 4).length, Object.keys(anyDs))

/* ---------- 4. Regression fixture (2020 Census) ---------- */
var us = byId['us-pop']
var names = ['Texas', 'Florida', 'Michigan', 'Georgia', 'Ohio', 'North Carolina', 'Illinois', 'California']
var cards = names.map(function (n) { return us.items.filter(function (i) { return i[0] === n })[0] })
var fx = { dataset: us, cards: cards, target: 50000000, trios: E.enumerateTrios(cards) }
var best = fx.trios.slice().sort(function (a, c) { return Math.abs(a.sum - 5e7) - Math.abs(c.sum - 5e7) })[0]
var m = E.measure(fx, best.ids)
check('fixture', 'optimum is Texas, Georgia, Michigan', best.ids.map(function (i) { return cards[i][0] }).sort().join() === 'Georgia,Michigan,Texas')
check('fixture', 'total 49,934,744 · error 65,256 · rank 1 · 1000 pts', m.sum === 49934744 && m.error === 65256 && m.rank === 1 && m.score === 1000, m)
check('fixture', 'example TX+GA+OH = 51,656,861', E.measure(fx, [0, 3, 4]).sum === 51656861)
check('fixture', 'judgeTarget accepts the fixture target', !!E.judgeTarget(cards, fx.trios, 50000000, true))
check('fixture', 'roundTarget: 2 significant digits / step', E.roundTarget(49934744, { sig: 2 }) === 50000000 && E.roundTarget(1415, { sig: 2 }) === 1400 && E.roundTarget(137, { step: 5 }) === 135)

/* ---------- 5. Scoring and ties ---------- */
var tieCards = [['A', 10], ['B', 10], ['C', 20], ['D', 30], ['E', 40], ['F', 50], ['G', 60], ['H', 70]]
var tb = { dataset: us, cards: tieCards, target: 100, trios: E.enumerateTrios(tieCards) }
var a1 = E.measure(tb, [0, 2, 7]), a2 = E.measure(tb, [1, 2, 7]) // both 100 → exact, tied
check('scoring', 'identical sums share rank 1 and 1000 pts', a1.rank === 1 && a2.rank === 1 && a1.score === 1000)
var o1 = E.measure(tb, [0, 1, 7]), u1 = E.measure(tb, [0, 2, 6]) // 90 vs 90 → under; 110 vs 90 symmetric
var o2 = E.measure(tb, [0, 3, 7]) // 110, over by 10
check('scoring', 'over and under by the same amount tie', o2.error === 10 && u1.error === 10 && o2.rank === u1.rank)
var worst = TRIOS.map(function (t) { return E.measure(tb, t) }).sort(function (x, y) { return y.error - x.error })[0]
check('scoring', 'score bounds 0..1000', TRIOS.every(function (t) { var s = E.measure(tb, t).score; return s >= 0 && s <= 1000 }) && worst.rank <= 56)
check('scoring', 'rank 56 → 0 pts, rank 2 → 982', Math.round(1000 * 0 / 55) === 0 && Math.round(1000 * 54 / 55) === 982)

/* ---------- 6. State machine ---------- */
function run(s, actions) { return actions.reduce(function (st, a) { return E.transition(st, a) }, s) }
var s0 = E.initialState()
check('state', 'starts READY', s0.phase === P.READY)
check('state', 'cannot pick before spinning', E.transition(s0, { type: 'TOGGLE', card: 0 }) === s0)
check('state', 'cannot check before spinning', E.transition(s0, { type: 'CHECK' }) === s0)
var spinning = E.transition(s0, { type: 'SPIN' })
check('state', 'SPIN → SPINNING', spinning.phase === P.SPINNING)
check('state', 'double SPIN ignored', E.transition(spinning, { type: 'SPIN' }) === spinning)
check('state', 'no picks while spinning', E.transition(spinning, { type: 'TOGGLE', card: 1 }) === spinning)
var sel = E.transition(spinning, { type: 'SPIN_DONE' })
check('state', 'SPIN_DONE → SELECTING', sel.phase === P.SELECTING)
check('state', 'late SPIN_DONE ignored', E.transition(sel, { type: 'SPIN_DONE' }) === sel)
;[-1, 8, 3.5, '2', null, undefined, NaN, Infinity].forEach(function (bad) {
  check('bounds', 'rejects card ' + String(bad), E.transition(sel, { type: 'TOGGLE', card: bad }) === sel)
})
check('bounds', 'rejects unknown action', E.transition(sel, { type: 'HACK' }) === sel && E.transition(sel, null) === sel && E.transition(sel, {}) === sel)
var s3 = run(sel, [{ type: 'TOGGLE', card: 0 }, { type: 'TOGGLE', card: 1 }, { type: 'TOGGLE', card: 2 }])
check('state', 'CHECK needs 3 picks', E.transition(run(sel, [{ type: 'TOGGLE', card: 0 }]), { type: 'CHECK' }).phase === P.SELECTING)
check('state', 'fourth pick refused', E.transition(s3, { type: 'TOGGLE', card: 3 }) === s3)
var desel = E.transition(s3, { type: 'TOGGLE', card: 1 })
check('state', 'deselect works', desel.picks.join() === '0,2' && s3.picks.join() === '0,1,2')
var rev = E.transition(s3, { type: 'CHECK' })
check('state', 'CHECK → TOTAL_REVEALED', rev.phase === P.TOTAL_REVEALED && rev.picks.join() === '0,1,2')
check('state', 'picks locked after check', E.transition(rev, { type: 'TOGGLE', card: 0 }) === rev && E.transition(rev, { type: 'CHECK' }) === rev)
check('state', 'cannot choose replacement before outgoing', E.transition(rev, { type: 'CHOOSE_IN', card: 5 }) === rev)
check('state', 'cannot confirm without swap', E.transition(rev, { type: 'CONFIRM' }) === rev)
var sw = E.transition(rev, { type: 'CHOOSE_OUT', card: 1 })
check('state', 'CHOOSE_OUT → SWAPPING', sw.phase === P.SWAPPING && sw.out === 1 && sw.add === null)
check('state', 'unpicked card cannot go out', E.transition(rev, { type: 'CHOOSE_OUT', card: 6 }) === rev)
check('state', 'confirm needs replacement', E.transition(sw, { type: 'CONFIRM' }) === sw)
check('state', 'picked card cannot come in', E.transition(sw, { type: 'CHOOSE_IN', card: 2 }) === sw)
check('state', 'KEEP not allowed mid-swap', E.transition(sw, { type: 'KEEP' }) === sw)
var sw2 = run(sw, [{ type: 'CHOOSE_IN', card: 5 }, { type: 'CHOOSE_IN', card: 6 }])
check('state', 'replacement can be changed', sw2.add === 6)
check('state', 'replacement can be cleared', E.transition(sw2, { type: 'CHOOSE_IN', card: 6 }).add === null)
check('state', 'outgoing can be changed', E.transition(sw2, { type: 'CHOOSE_OUT', card: 0 }).out === 0)
var cancelled = E.transition(sw2, { type: 'CANCEL_SWAP' })
check('cancel', 'CANCEL_SWAP → TOTAL_REVEALED, nothing pending', cancelled.phase === P.TOTAL_REVEALED && cancelled.out === null && cancelled.add === null && cancelled.picks.join() === '0,1,2')
check('cancel', 'tapping the outgoing card again cancels', E.transition(sw, { type: 'CHOOSE_OUT', card: 1 }).phase === P.TOTAL_REVEALED)
var swapped = E.transition(sw2, { type: 'CONFIRM' })
check('swap', 'CONFIRM → RESULTS with swap applied', swapped.phase === P.RESULTS && E.finalIds(swapped).join() === '0,6,2')
check('swap', 'original picks never mutated', swapped.picks.join() === '0,1,2' && rev.picks.join() === '0,1,2')
var after = ['SPIN', 'CHECK', 'KEEP', 'CONFIRM', 'CANCEL_SWAP'].every(function (t) { return E.transition(swapped, { type: t }) === swapped }) &&
  E.transition(swapped, { type: 'CHOOSE_OUT', card: 0 }) === swapped && E.transition(swapped, { type: 'CHOOSE_IN', card: 7 }) === swapped
check('swap', 'no second swap or undo after RESULTS', after)
check('swap', 'double CONFIRM ignored', E.transition(swapped, { type: 'CONFIRM' }) === swapped)
var kept = E.transition(rev, { type: 'KEEP' })
check('keep', 'KEEP → RESULTS with original trio', kept.phase === P.RESULTS && E.finalIds(kept).join() === '0,1,2' && kept.out === null)
check('keep', 'no swap after keeping', E.transition(kept, { type: 'CHOOSE_OUT', card: 0 }) === kept)
// A swap that makes things worse is allowed and scored honestly.
var wb = { dataset: us, cards: tieCards, target: 60, trios: E.enumerateTrios(tieCards) } // picks 0,1,4 = 60 exactly
var w = run(E.initialState(), [{ type: 'SPIN' }, { type: 'SPIN_DONE' }, { type: 'TOGGLE', card: 0 }, { type: 'TOGGLE', card: 1 }, { type: 'TOGGLE', card: 4 }, { type: 'CHECK' }, { type: 'CHOOSE_OUT', card: 4 }, { type: 'CHOOSE_IN', card: 7 }, { type: 'CONFIRM' }])
var wFirst = E.measure(wb, w.picks), wFinal = E.measure(wb, E.finalIds(w))
check('swap', 'worsening swap is final and scored', w.phase === P.RESULTS && wFirst.score === 1000 && wFinal.error === 30 && wFinal.score < 1000)
check('state', 'cardAction maps phases', E.cardAction(sel, 3).type === 'TOGGLE' && E.cardAction(rev, 0).type === 'CHOOSE_OUT' && E.cardAction(sw, 6).type === 'CHOOSE_IN' && E.cardAction(swapped, 0).type === 'NONE')

/* ---------- 7. Persistence, corrupt and blocked storage ---------- */
function memoryBackend() { var m = {}; return { getItem: function (k) { return k in m ? m[k] : null }, setItem: function (k, v) { m[k] = String(v) }, dump: m } }
var be = memoryBackend(), st1 = E.createStore(be)
check('storage', 'save succeeds', st1.set('daily.1', sw2) === true && st1.healthy)
var reloaded = E.createStore(be).get('daily.1') // a "reload": new store, same backend
check('storage', 'state survives reload unchanged', JSON.stringify(reloaded) === JSON.stringify(sw2) && E.isValidState(reloaded))
check('storage', 'keys are versioned', Object.keys(be.dump).every(function (k) { return k.indexOf(E.VERSION + '.') === 0 }))
check('storage', 'SPINNING resumes as SELECTING after reload', E.resume(JSON.parse(JSON.stringify(spinning))).phase === P.SELECTING)
check('storage', 'every phase round-trips', [s0, sel, s3, rev, sw, sw2, swapped, kept].every(function (x) { return JSON.stringify(E.resume(JSON.parse(JSON.stringify(x)))) === JSON.stringify(x) || x.phase === P.SPINNING }))
be.setItem(E.VERSION + '.daily.2', '{not json')
check('storage', 'corrupt JSON reads as null', E.createStore(be).get('daily.2') === null)
var corrupt = [null, 7, 'x', [], {}, { phase: 'RESULTS', picks: [1, 2, 3], out: 1, add: null }, { phase: 'SELECTING', picks: [1, 1] }, { phase: 'SWAPPING', picks: [0, 1, 2], out: 0, add: 1 },
  { phase: 'SELECTING', picks: [0, 1, 2, 3], out: null, add: null }, { phase: 'TOTAL_REVEALED', picks: [0, 9, 2], out: null, add: null }, { phase: 'HACKED', picks: [], out: null, add: null }]
check('storage', 'corrupt states reset to READY', corrupt.every(function (x) { return !E.isValidState(x) && E.resume(x).phase === P.READY }))
var blocked = E.createStore({ getItem: function () { throw Error('SecurityError') }, setItem: function () { throw Error('QuotaExceeded') } })
check('storage', 'blocked storage: set reports failure, no throw', blocked.set('daily.3', rev) === false && blocked.healthy === false)
check('storage', 'blocked storage: memory fallback keeps this visit', JSON.stringify(blocked.get('daily.3')) === JSON.stringify(rev))
check('storage', 'history cleaned', JSON.stringify(E.cleanHistory({ '100': 900, '101': 1001, 'x': 5, '102': -1, '103': 2.5, '104': 0 })) === JSON.stringify({ '100': 900, '104': 0 }) && JSON.stringify(E.cleanHistory([1, 2])) === '{}')

/* ---------- 8. Streaks & statistics ---------- */
check('stats', 'streak counts today', E.streak({ 100: 5, 99: 6, 98: 7, 96: 1 }, 100) === 3)
check('stats', 'streak survives until today is played', E.streak({ 99: 6, 98: 7 }, 100) === 2)
check('stats', 'missed day breaks streak', E.streak({ 98: 7 }, 100) === 0)
var sum = E.summarize({ 90: 1000, 91: 500, 92: 0, 95: 800 }, 95)
check('stats', 'summary values', sum.played === 4 && sum.streak === 1 && sum.bestStreak === 3 && sum.best === 1000 && sum.average === 575, sum)
check('stats', 'empty summary', JSON.stringify(E.summarize({}, 5)) === JSON.stringify({ played: 0, streak: 0, bestStreak: 0, best: null, average: null }))

/* ---------- 9. UTC rollover ---------- */
var lastMs = Date.UTC(2026, 11, 31, 23, 59, 59, 999), nextMs = lastMs + 1
check('utc', 'day changes exactly at 00:00 UTC', E.dayOf(nextMs) === E.dayOf(lastMs) + 1 && E.dateKey(E.dayOf(nextMs)) === '2027-01-01')
check('utc', 'countdown hits 1 ms before midnight', E.msUntilNextDay(lastMs) === 1 && E.msUntilNextDay(nextMs) === E.DAY_MS)
check('utc', 'new day → new board', JSON.stringify(E.dailyBoard(DATA, E.dayOf(lastMs)).cards) !== JSON.stringify(E.dailyBoard(DATA, E.dayOf(nextMs)).cards))
check('utc', 'same day, any hour → same board', JSON.stringify(E.dailyBoard(DATA, E.dayOf(Date.UTC(2027, 0, 1, 0, 0, 1))).cards) === JSON.stringify(E.dailyBoard(DATA, E.dayOf(Date.UTC(2027, 0, 1, 23, 59))).cards))

/* ---------- 10. Practice isolation ---------- */
var before = JSON.stringify(E.dailyBoard(DATA, START))
for (var q = 0; q < 50; q++) E.practiceBoard(DATA, q % 10, 'iso.' + q, START)
check('practice', 'practice generation never changes Daily', JSON.stringify(E.dailyBoard(DATA, START)) === before)
check('practice', 'practice seeds differ from Daily seeds', E.practiceBoard(DATA, 0, 'a', START).seed.indexOf('practice|') === 0 && E.dailyBoard(DATA, START).seed.indexOf('daily|') === 0)
check('practice', 'practice gives fresh boards', new Set([0, 1, 2, 3, 4].map(function (k) { return JSON.stringify(E.practiceBoard(DATA, 2, 'fresh' + k, START).cards) })).size > 1)
var appSrc = block(/<script id="app">([\s\S]*?)<\/script>/)
check('practice', 'app never persists practice sessions', /if \(session\.kind !== 'daily'\) return/.test(appSrc))
check('purity', 'engine has no Math.random / Date.now / DOM', !/Math\.random|Date\.now|document\.|window\./.test(ENGINE_SRC.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')))

/* ---------- Summary ---------- */
Object.keys(groups).forEach(function (g) { log('  ' + g + ': ' + groups[g][0] + ' passed' + (groups[g][1] ? ', ' + groups[g][1] + ' FAILED' : '')) })
log('  boards verified: ' + stats.boards + ' · fallback (relaxed) ' + (100 * stats.relaxed / stats.boards).toFixed(1) + '% · retry seeds used ' + stats.retries +
  ' · avg within-10% ' + (stats.near / stats.boards).toFixed(1) + ' · avg competitive (≤5%) ' + (stats.comp / stats.boards).toFixed(1) +
  ' · trios improvable by one swap ' + (100 * stats.improvable / stats.boards / 55).toFixed(1) + '% · avg entry overlap ' + avgOverlap.toFixed(2) +
  ' · 1,100 Dailies in ' + stats.ms + ' ms · ' + DS.length * 120 + ' practice boards in ' + dsMs + ' ms')
log((failed ? 'FAILED' : 'PASSED') + ' · ' + passed + ' checks passed, ' + failed + ' failed · ' + DAYS + ' daily puzzles, ' + DS.length + ' datasets × 120 practice boards')
if (failed && isNode) process.exit(1)
