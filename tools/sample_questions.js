/* Prints generated questions as Markdown for human review.
   jsc tools/sample_questions.js > data/review_sample.md   (run from the OneSwap folder) */
var html = readFile('index.html')
var data = JSON.parse(html.match(/<script type="application\/json" id="datasets">([\s\S]*?)<\/script>/)[1])
var E = new Function(html.match(/<script id="engine">([\s\S]*?)<\/script>/)[1] + '\nreturn OneSwap')()
E.validateDatasets(data)
function line(b, tag) {
  var d = b.dataset
  return '- **' + tag + '** · ' + data.categories[b.categoryIndex].name + ' / ' + d.title + ' — Pick three ' + d.noun + ' whose combined ' + d.measure +
    ' is closest to **' + b.target.toLocaleString('en-US') + ' ' + d.unit + '**. Options: ' +
    b.cards.map(function (c) { return c[0] + ' [' + c[2] + '] (' + c[1].toLocaleString('en-US') + ')' }).join('; ')
}
var start = E.dayOf(Date.UTC(2026, 11, 14))
print('# Generated question sample\n\n## 60 consecutive Dailies from 2026-12-14\n')
for (var d = start; d < start + 60; d++) print(line(E.dailyBoard(data, d), E.dateKey(d)))
print('\n## One Practice question per dataset\n')
data.datasets.forEach(function (ds) {
  var ci = data.categories.map(function (c) { return c.id }).indexOf(ds.category)
  print(line(E.practiceBoard(data, ci, 'review', start, ds.id), ds.id))
})
