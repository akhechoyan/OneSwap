"""Source adapters for the One Swap data pipeline (development tool only).

Every network response is cached in data/snapshots/, so a build is
reproducible offline and the exact source material can be inspected.
Run with --refresh to fetch everything again.
Network calls go through curl because some Python installs ship without CA
certificates.
"""
import csv, hashlib, time, io, json, pathlib, re, subprocess, sys, urllib.parse, zipfile
from wikitable import tables_from_html

ROOT = pathlib.Path(__file__).resolve().parent.parent
SNAP = ROOT / 'data' / 'snapshots'
SNAP.mkdir(parents=True, exist_ok=True)
UA = 'OneSwapDataBuilder/1.0 (university coursework; offline game data snapshot)'
REFRESH = '--refresh' in sys.argv


def fetch(url, name=None, binary=False, data=None):
    """GET (or POST form data) a URL once and cache the body in data/snapshots/."""
    key = name or hashlib.sha1((url + (data or '')).encode()).hexdigest()[:16]
    path = SNAP / key
    if path.exists() and not REFRESH:
        return path.read_bytes() if binary else path.read_text(encoding='utf-8')
    cmd = ['curl', '-sSL', '-m', '180', '-A', UA, '-w', '\n%{http_code}', url]
    if data is not None:
        cmd += ['--data-urlencode', data]
    for attempt in range(8):            # polite pacing; back off when rate-limited
        time.sleep(1.5)
        res = subprocess.run(cmd, capture_output=True)
        body, _, code = res.stdout.rpartition(b'\n')
        if res.returncode == 0 and code == b'200':
            break
        print(f'  fetch {code.decode() or res.returncode} for {key}; retrying', file=sys.stderr)
        time.sleep(min(300, 20 * 2 ** attempt))
    else:
        raise RuntimeError('could not fetch ' + url)
    path.write_bytes(body)
    return body if binary else body.decode('utf-8')


# ---------- World Bank ----------
def worldbank(indicator, year):
    """{ISO3: value} for one indicator and year (World Bank Open Data API)."""
    url = f'https://api.worldbank.org/v2/country/all/indicator/{indicator}?format=json&date={year}&per_page=400'
    rows = json.loads(fetch(url, f'worldbank-{indicator}-{year}.json'))[1]
    return {r['countryiso3code']: r['value'] for r in rows if r['value'] is not None and r['countryiso3code']}


# ---------- Wikipedia ----------
def wiki_tables(page):
    url = 'https://en.wikipedia.org/w/api.php?' + urllib.parse.urlencode(
        {'action': 'parse', 'page': page, 'prop': 'text|revid', 'format': 'json', 'redirects': 1})
    j = json.loads(fetch(url, 'wikipedia-' + re.sub(r'\W+', '_', page) + '.json'))
    return tables_from_html(j['parse']['text']['*']), j['parse'].get('revid')


def wiki_url(page):
    return 'https://en.wikipedia.org/wiki/' + urllib.parse.quote(page.replace(' ', '_'), safe='(),_')


def qids_for_titles(titles):
    """English Wikipedia article titles → Wikidata QIDs (follows redirects)."""
    out = {}
    for i in range(0, len(titles), 50):
        batch = titles[i:i + 50]
        url = 'https://en.wikipedia.org/w/api.php?' + urllib.parse.urlencode(
            {'action': 'query', 'prop': 'pageprops', 'ppprop': 'wikibase_item', 'redirects': 1,
             'titles': '|'.join(batch), 'format': 'json'})
        j = json.loads(fetch(url, 'titles-' + hashlib.sha1('|'.join(batch).encode()).hexdigest()[:12] + '.json'))
        q = j['query']
        alias = {}
        for n in q.get('normalized', []) + q.get('redirects', []):
            alias[n['from']] = n['to']
        by_title = {p['title']: p.get('pageprops', {}).get('wikibase_item') for p in q['pages'].values()}
        for t in batch:
            final = t
            while final in alias:
                final = alias[final]
            if by_title.get(final):
                out[t] = by_title[final]
    return out


# ---------- Wikidata ----------
def sparql(query, name):
    body = fetch('https://query.wikidata.org/sparql?format=json', name, data='query=' + query)
    return json.loads(body)['results']['bindings']


def wd_dates(qids, prop, name, min_precision=11):
    """{qid: [(iso_date, precision)]} for a date property, best-ranked statements only."""
    values = ' '.join('wd:' + q for q in qids)
    rows = sparql(f'''SELECT ?item ?t ?p ?rank WHERE {{ VALUES ?item {{ {values} }}
      ?item p:{prop} ?st. ?st wikibase:rank ?rank; psv:{prop} [wikibase:timeValue ?t; wikibase:timePrecision ?p]. }}''', name)
    return _best(rows, lambda r: (r['t']['value'][:10] if not r['t']['value'].startswith('-') else None, int(r['p']['value'])),
                 keep=lambda v: v[0] and v[1] >= min_precision)


def wd_quantity(qids, prop, name):
    """{qid: [amount in SI units]} using Wikidata's normalised values (metres, seconds…)."""
    values = ' '.join('wd:' + q for q in qids)
    rows = sparql(f'''SELECT ?item ?v ?rank WHERE {{ VALUES ?item {{ {values} }}
      ?item p:{prop} ?st. ?st wikibase:rank ?rank; psn:{prop}/wikibase:quantityAmount ?v. }}''', name)
    return _best(rows, lambda r: float(r['v']['value']))


def wd_alive(qids, name):
    values = ' '.join('wd:' + q for q in qids)
    rows = sparql(f'SELECT ?item WHERE {{ VALUES ?item {{ {values} }} ?item wdt:P570 ?d. }}', name)
    dead = {r['item']['value'].rsplit('/', 1)[1] for r in rows}
    return {q for q in qids if q not in dead}


def wd_first_inauguration(qids, name):
    """{qid: earliest start date of 'position held: President of the United States'}."""
    values = ' '.join('wd:' + q for q in qids)
    rows = sparql(f'''SELECT ?item ?t WHERE {{ VALUES ?item {{ {values} }}
      ?item p:P39 ?st. ?st ps:P39 wd:Q11696; pq:P580 ?t. }}''', name)
    out = {}
    for r in rows:
        q = r['item']['value'].rsplit('/', 1)[1]
        out[q] = min(out.get(q, '9999'), r['t']['value'][:10])
    return out


def _best(rows, value, keep=lambda v: True):
    """Prefer 'preferred' rank statements; drop deprecated; de-duplicate values."""
    by = {}
    for r in rows:
        q = r['item']['value'].rsplit('/', 1)[1]
        rank = r['rank']['value'].rsplit('#', 1)[1]
        if rank == 'DeprecatedRank':
            continue
        v = value(r)
        if keep(v):
            by.setdefault(q, {}).setdefault(rank, set()).add(v)
    return {q: sorted(r.get('PreferredRank') or r.get('NormalRank') or []) for q, r in by.items()}


def wd_url(qid):
    return 'https://www.wikidata.org/wiki/' + qid


# ---------- AnAge (Human Ageing Genomic Resources) ----------
def anage():
    raw = fetch('https://genomics.senescence.info/species/dataset.zip', 'anage_dataset.zip', binary=True)
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        text = z.read('anage_data.txt').decode('latin-1')
    return {f'{r["Genus"]} {r["Species"]}': r for r in csv.DictReader(io.StringIO(text), delimiter='\t')}


# ---------- USDA FoodData Central, SR Legacy (April 2018 release) ----------
class USDA:
    URL = 'https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip'

    def __init__(self):
        raw = fetch(self.URL, 'usda_sr_legacy_2018-04.zip', binary=True)
        z = zipfile.ZipFile(io.BytesIO(raw))
        base = 'FoodData_Central_sr_legacy_food_csv_2018-04/'
        read = lambda n: csv.DictReader(io.TextIOWrapper(z.open(base + n), encoding='utf-8'))
        self.foods = {r['description']: r['fdc_id'] for r in read('food.csv')}
        self.units = {r['id']: r['name'] for r in read('measure_unit.csv')}
        wanted = {'1008': 'kcal', '1003': 'protein', '2000': 'sugar', '1057': 'caffeine'}
        self.nutr = {}
        for r in read('food_nutrient.csv'):
            if r['nutrient_id'] in wanted:
                self.nutr[(r['fdc_id'], wanted[r['nutrient_id']])] = float(r['amount'])
        self.portions = {}
        for r in read('food_portion.csv'):
            desc = ' '.join(x for x in (r['amount'], self.units.get(r['measure_unit_id'], ''), r['modifier'], r['portion_description']) if x and x != 'undetermined').strip()
            self.portions.setdefault(r['fdc_id'], []).append((desc, float(r['gram_weight'])))

    def per_portion(self, description, nutrient, portion_pattern):
        """Nutrient amount for one portion = amount per 100 g × portion grams / 100."""
        fid = self.foods[description]
        matches = [p for p in self.portions.get(fid, []) if re.search(portion_pattern, p[0], re.I)]
        if len(matches) != 1:
            raise ValueError(f'{description}: portion /{portion_pattern}/ matched {matches or self.portions.get(fid)}')
        per100 = self.nutr.get((fid, nutrient))
        if per100 is None:
            raise ValueError(f'{description}: no {nutrient}')
        label, grams = matches[0]
        return per100 * grams / 100, label, grams, fid
