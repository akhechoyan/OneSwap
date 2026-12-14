"""Build src/datasets.json for One Swap from public sources (development tool).

    python3 -I tools/collect_data.py            # uses cached snapshots in data/snapshots/
    python3 -I tools/collect_data.py --refresh  # fetches every source again

Editorial choices (entities, tiers, wording) live in catalog.py. Every number
comes from a source fetched here; nothing numeric is typed in by hand.
Entries whose value is missing, ambiguous (several conflicting values) or
imprecise are left out and listed in data/build_log.txt.
"""
import datetime, json, pathlib, re, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import catalog as C
import sources as S

ROOT = S.ROOT
LOG = []
SNAPSHOT_DATE = '2026-12-14'


def log(msg):
    LOG.append(msg)


def parse(entry):
    """'*Label=key' → (label, key, tier)."""
    tier = 'B' if entry.startswith('*') else 'A'
    entry = entry.lstrip('*')
    label, _, key = entry.partition('=')
    key = key or label
    if '=' not in entry:
        label = re.sub(r'\s*\([^)]*\)$', '', label)
    return label, key, tier


def num(text):
    m = re.search(r'-?[\d,]+(?:\.\d+)?', text.replace('−', '-'))
    return float(m.group(0).replace(',', '')) if m else None


def full_years(born, on):
    b, d = datetime.date.fromisoformat(born), datetime.date.fromisoformat(on)
    return d.year - b.year - ((d.month, d.day) < (b.month, b.day))


def dataset(**kw):
    kw.setdefault('kind', 'value')
    kw.setdefault('format', 'int')
    kw.setdefault('notes', '')
    return kw


def item(label, value, tier, detail=None, src=None):
    row = [label, value, tier, detail, src]
    while row[-1] is None:
        row.pop()
    return row


# ---------------------------------------------------------------- WORLD
def world():
    out = []
    specs = [
        ('world-pop', 'Population', 'SP.POP.TOTL', 2023, 'population', 'people', 'people', 'compact'),
        ('world-area', 'Land area', 'AG.LND.TOTL.K2', 2023, 'land area', 'km²', 'square kilometres', 'compact'),
        ('world-gdp', 'Economy size (GDP)', 'NY.GDP.MKTP.CD', 2023, 'GDP', 'US$', 'US dollars, current prices', 'usd'),
    ]
    for did, title, ind, year, measure, unit, unit_long, fmt in specs:
        data = S.worldbank(ind, year)
        items = []
        for e in C.COUNTRIES:
            label, iso, tier = parse(e)
            if iso in data:
                items.append(item(label, round(data[iso]), tier))
            else:
                log(f'{did}: no {year} value for {label}')
        out.append(dataset(id=did, category='world', title=title, noun='countries', measure=f'{measure} ({year})',
                           unit=unit, unitLong=unit_long, format=fmt, sig=2, asOf=str(year),
                           credit=f'World Bank Open Data, indicator {ind}',
                           url=f'https://data.worldbank.org/indicator/{ind}',
                           notes=f'World Bank values for calendar year {year}, rounded to whole units.', items=items))
    return out


# ---------------------------------------------------------------- AMERICA
def america():
    out = []
    tables, rev = S.wiki_tables('List of U.S. states and territories by population')
    pops = {r[1]: num(r[3]) for r in tables[0][2:] if len(r) > 3}
    tables, rev_a = S.wiki_tables('List of U.S. states and territories by area')
    area = {r[0]: num(r[4]) for r in tables[0][2:] if len(r) > 4}
    tables, rev_e = S.wiki_tables('United States Electoral College')
    ev = {}
    for r in tables[0][1:]:
        n = num(r[0])
        for st in re.split(r',\s*', r[1]):
            ev[st.strip().rstrip('*').strip()] = int(n)
    tables, rev_s = S.wiki_tables('List of U.S. states by date of admission to the Union')
    admitted = {r[1]: re.search(r'\d{4}', r[2]).group(0) for r in tables[0][1:]}
    admitted_date = {r[1]: r[2] for r in tables[0][1:]}

    def build(did, title, values, measure, unit, unit_long, page, revid, extra, fmt='int', kind='value', detail=None):
        items = []
        for e in C.STATES:
            label, key, tier = parse(e)
            if key in values and values[key]:
                v = values[key] if kind == 'since' else int(values[key])
                items.append(item(label, v, tier, detail(key) if detail else None))
            else:
                log(f'{did}: missing {label}')
        return dataset(id=did, category='america', title=title, noun='states', measure=measure, unit=unit,
                       unitLong=unit_long, format=fmt, kind=kind, url=permalink(page, revid),
                       credit='Wikipedia: ' + page, items=items, **extra)

    out.append(build('us-pop', 'State population (2020 census)', pops, 'population (2020 census)', 'people', 'people',
                     'List of U.S. states and territories by population', rev,
                     dict(sig=2, asOf='April 1, 2020', notes='2020 United States census counts (April 1, 2020), as tabulated from the Census Bureau.'),
                     fmt='compact'))
    out.append(build('us-area', 'State land area', area, 'land area', 'sq mi', 'square miles',
                     'List of U.S. states and territories by area', rev_a,
                     dict(sig=2, asOf='2010 Census Bureau measurement', notes='Land area only (water excluded), in square miles, as tabulated from the U.S. Census Bureau.'),
                     fmt='compact'))
    out.append(build('us-ev', 'Electoral votes', ev, 'electoral votes (2024–2028 elections)', 'votes', 'electoral votes',
                     'United States Electoral College', rev_e,
                     dict(step=5, ties=2, asOf='2020 apportionment', notes='Electoral votes for the 2024 and 2028 presidential elections, based on the 2020 census apportionment.')))
    years = {k: int(v) for k, v in admitted.items()}
    out.append(build('us-statehood', 'Years as a state', years, 'years as a state', 'years', 'calendar years since admission',
                     'List of U.S. states by date of admission to the Union', rev_s,
                     dict(step=10, asOf='puzzle date',
                          notes='Counted in calendar years: puzzle year minus the year the state ratified the Constitution or was admitted.'),
                     kind='since', detail=lambda k: 'admitted ' + re.sub(r'\s*\(.*', '', admitted_date[k])))

    tables, rev_c = S.wiki_tables('List of United States cities by population')
    cities = {(r[0], r[1]): num(r[3]) for r in tables[1][2:] if len(r) > 3}
    items = []
    for e in C.CITIES:
        label, key, tier = parse(e)
        name, st = key.split('|')
        if (name, st) in cities:
            items.append(item(label, int(cities[(name, st)]), tier))
        else:
            log(f'us-cities: missing {label}')
    out.append(dataset(id='us-cities', category='america', title='City population (2020 census)', noun='cities',
                       measure='population (2020 census, city limits)', unit='people', unitLong='people', format='compact',
                       sig=2, asOf='April 1, 2020', credit='Wikipedia: List of United States cities by population',
                       url=permalink('List of United States cities by population', rev_c),
                       notes='2020 census population inside city limits (not metro areas).', items=items))
    return out


def permalink(page, revid):
    return f'https://en.wikipedia.org/w/index.php?title={page.replace(" ", "_")}&oldid={revid}' if revid else S.wiki_url(page)


# ---------------------------------------------------------------- Wikidata helpers
def resolve(entries, did):
    parsed = [parse(e) for e in entries]
    qids = S.qids_for_titles([k for _, k, _ in parsed])
    rows = []
    for label, key, tier in parsed:
        if key in qids:
            rows.append((label, qids[key], tier))
        else:
            log(f'{did}: no Wikipedia/Wikidata match for "{key}"')
    return rows


def single(values, did, label):
    if not values:
        log(f'{did}: no value for {label}')
        return None
    if all(isinstance(v, float) for v in values) and len({round(v) for v in values}) == 1:
        values = [values[0]]   # e.g. 3425 vs 3425.04: same value once rounded
    if len(values) > 1:
        log(f'{did}: {label} has conflicting values {values} — excluded')
        return None
    return values[0]


def ages(did, title, entries, noun, category, note):
    rows = resolve(entries, did)
    qids = [q for _, q, _ in rows]
    born = S.wd_dates(qids, 'P569', f'wd-{did}-born.json')
    alive = S.wd_alive(qids, f'wd-{did}-alive.json')
    items = []
    for label, q, tier in rows:
        if q not in alive:
            log(f'{did}: {label} has a date of death — excluded')
            continue
        b = single(born.get(q), did, label)
        if b:
            items.append(item(label, b[0], tier, 'born ' + b[0], S.wd_url(q)))
    return dataset(id=did, category=category, title=title, noun=noun, measure='age', unit='years', unitLong='years old',
                   kind='age', step=5, asOf='puzzle date', credit='Wikidata (date of birth, P569)',
                   url='https://www.wikidata.org/wiki/Property:P569',
                   notes=note + ' Age in full years on the puzzle date (UTC), computed from each birth date. '
                         f'Only people with a day-precise birth date and no recorded death as of {SNAPSHOT_DATE}.',
                   items=items)


def since(did, title, rows, years, noun, category, measure, credit, url, note, step=10, detail='{}'):
    items = []
    for label, q, tier in rows:
        y = years.get(q)
        if y:
            items.append(item(label, y, tier, detail.format(y), S.wd_url(q)))
        else:
            log(f'{did}: no unambiguous year for {label}')
    return dataset(id=did, category=category, title=title, noun=noun, measure=measure, unit='years',
                   unitLong='calendar years', kind='since', step=step, asOf='puzzle date', credit=credit, url=url,
                   notes=note + ' Counted in calendar years: puzzle year minus the year shown.', items=items)


def year_of(dates):
    """Single year from date statements (year precision or better); None if they disagree."""
    ys = sorted({int(d[0][:4]) for d in dates or []})
    return ys[0] if len(ys) == 1 else None


# ---------------------------------------------------------------- MOVIES
def movies():
    out = []
    tables, rev = S.wiki_tables('List of highest-grossing films')
    items = []
    for r in tables[0][1:]:
        title = re.sub(r'[†‡*]+', '', r[2]).strip()
        year = r[4][:4]
        gross = num(r[3])
        if int(year) >= 2025:
            log(f'movies-gross: {title} ({year}) is recent and still earning — excluded')
            continue
        tier = 'B' if any(title.startswith(b.split(' (')[0]) and (b in title or '(' not in b) for b in C.GROSSING_TIER_B) else 'A'
        items.append(item(f'{title} ({year})', int(gross), tier, f'released {year}'))
    out.append(dataset(id='movies-gross', category='movies', title='Worldwide box office', noun='films',
                       measure='worldwide box-office gross', unit='US$', unitLong='US dollars (not adjusted for inflation)',
                       format='usd', sig=2, asOf='Wikipedia snapshot ' + SNAPSHOT_DATE,
                       credit='Wikipedia: List of highest-grossing films', url=permalink('List of highest-grossing films', rev),
                       notes='Lifetime worldwide theatrical gross in nominal US dollars (no inflation adjustment), top 50 films.',
                       items=items))

    rows = resolve(C.FILMS, 'movies')
    qids = [q for _, q, _ in rows]
    dur = S.wd_quantity(qids, 'P2047', 'wd-films-duration.json')
    items = []
    for label, q, tier in rows:
        v = single(dur.get(q), 'movies-runtime', label)
        if v:
            items.append(item(label, round(v / 60), tier, None, S.wd_url(q)))
    out.append(dataset(id='movies-runtime', category='movies', title='Running time', noun='films', measure='running time',
                       unit='min', unitLong='minutes', step=10, asOf='original theatrical release',
                       credit='Wikidata (duration, P2047)', url='https://www.wikidata.org/wiki/Property:P2047',
                       notes='Running time of the original release in minutes. Films with several listed cuts (conflicting durations) are excluded.',
                       items=items))
    rel = S.wd_dates(qids, 'P577', 'wd-films-release.json', min_precision=9)
    years = {q: min(int(d[0][:4]) for d in v) for q, v in rel.items() if v}
    out.append(since('movies-age', 'Years since release', rows, years, 'films', 'movies', 'years since release',
                     'Wikidata (publication date, P577)', 'https://www.wikidata.org/wiki/Property:P577',
                     'Year of first public release anywhere.', step=5, detail='released {}'))
    return out


# ---------------------------------------------------------------- FOOD
def food():
    usda = S.USDA()
    specs = [
        ('food-fastfood', 'Fast-food calories', C.FAST_FOOD, 'kcal', 'calories', 'menu items', 'calories', 'Calories', 50),
        ('food-sugar', 'Sugar', C.SUGAR, 'sugar', 'sugar', 'foods and drinks', 'g', 'Total sugars', 5),
        ('food-protein', 'Protein', C.PROTEIN, 'protein', 'protein', 'foods', 'g', 'Protein', 5),
        ('food-fruit', 'Fruit calories', C.FRUIT, 'kcal', 'calories', 'fruits', 'calories', 'Calories', 10),
    ]
    longs = {'calories': 'kilocalories (Calories)', 'mg': 'milligrams', 'g': 'grams'}
    out = []
    for did, title, rows, nutrient, measure, noun, unit, nname, step in specs:
        items = []
        for label, desc, portion in rows:
            tier = 'B' if label.startswith('*') else 'A'
            label = label.lstrip('*')
            if desc not in usda.foods:
                full = [d for d in usda.foods if d.startswith(desc)]
                if len(full) != 1:
                    log(f'{did}: USDA description not unique/found for {label}: {full[:3]}')
                    continue
                desc = full[0]
            try:
                v, plabel, grams, fid = usda.per_portion(desc, nutrient, portion)
            except ValueError as err:
                log(f'{did}: {err}')
                continue
            if round(v) <= 0:
                log(f'{did}: {label} rounds to 0 — excluded')
                continue
            items.append(item(label, round(v), tier, f'USDA portion “{plabel}” = {grams:g} g',
                              f'https://fdc.nal.usda.gov/food-details/{fid}/nutrients'))
        out.append(dataset(id=did, category='food', title=title, noun=noun, measure=f'{measure} per serving', unit=unit,
                           unitLong=longs[unit], step=step, asOf='USDA SR Legacy (April 2018)',
                           credit='USDA FoodData Central, SR Legacy', url='https://fdc.nal.usda.gov/download-datasets',
                           notes=f'{nname} for the stated serving = USDA amount per 100 g × the USDA portion weight ÷ 100, '
                                 'rounded to a whole number. Restaurant recipes may have changed since this release.',
                           items=items))
    return out


# ---------------------------------------------------------------- SPORTS
def sports():
    out = []
    def franchise(name):
        """'Boston / New England Patriots' → 'New England Patriots'; 'New York Highlanders / Yankees' → 'New York Yankees'."""
        parts = [x.strip() for x in re.sub(r'[†‡*]+', '', name).split('/')]
        return parts[-1] if ' ' in parts[-1] else parts[0].rsplit(' ', 1)[0] + ' ' + parts[-1]

    tables, rev = S.wiki_tables('List of World Series champions')
    last_ws = [r[0] for r in tables[0][1:] if re.match(r'^\d{4}$', r[0]) and 'not played' not in r[1]][-1]
    items = []
    for r in tables[1][1:]:
        label = franchise(r[0])
        label = C.WORLD_SERIES_LABELS.get(label, label)
        if num(r[1]) and int(num(r[1])) > 0 and label not in C.NBA_DEFUNCT:
            items.append(item(label, int(num(r[1])), 'B' if label in C.MLB_TIER_B else 'A'))
    out.append(dataset(id='sports-world-series', category='sports', title='World Series titles', noun='MLB teams',
                       measure='World Series titles', unit='titles', unitLong='World Series championships', step=1, ties=3,
                       asOf=f'through the {last_ws} World Series', credit='Wikipedia: List of World Series champions',
                       url=permalink('List of World Series champions', rev),
                       notes=f'Championships won by each franchise through {last_ws}; franchises that moved or were renamed keep their history.',
                       items=items))

    rows = resolve(C.FRANCHISES, 'sports-franchise-age')
    inc = S.wd_dates([q for _, q, _ in rows], 'P571', 'wd-franchises-inception.json', min_precision=9)
    out.append(since('sports-franchise-age', 'Team age', rows, {q: year_of(v) for q, v in inc.items()}, 'pro teams', 'sports',
                     'years since founding', 'Wikidata (inception, P571)', 'https://www.wikidata.org/wiki/Property:P571',
                     'Founding year of the franchise (NFL, NBA, MLB, NHL); teams whose sources disagree on the year are excluded.',
                     step=10, detail='founded {}'))

    tables, rev = S.wiki_tables('List of NBA champions')
    last_year = [r[0] for r in tables[1][1:] if re.match(r'^\d{4}$', r[0])][-1]
    items = []
    for r in tables[2][1:]:
        label = re.sub(r'\s*\(.*', '', re.sub(r'[†‡*]+', '', r[0])).strip()
        w = int(num(r[1]) or 0)
        if w <= 0 or label in C.NBA_DEFUNCT:
            continue
        items.append(item(label, w, 'B' if label in C.NBA_TIER_B else 'A'))
    out.append(dataset(id='sports-nba', category='sports', title='NBA championships', noun='NBA teams',
                       measure='NBA championships', unit='titles', unitLong='NBA/BAA championships', step=1, ties=3,
                       asOf=f'through the {last_year} Finals', credit='Wikipedia: List of NBA champions',
                       url=permalink('List of NBA champions', rev),
                       notes=f'League titles won by each current franchise through the {last_year} NBA Finals; defunct teams omitted.',
                       items=items))

    country_tier = {parse(e)[0]: parse(e)[2] for e in C.COUNTRIES}
    tables, rev = S.wiki_tables('All-time Olympic Games medal table')
    items = []
    for r in tables[0][2:]:
        name = re.sub(r'\s*\([A-Z]{3}\).*', '', r[0]).strip()
        if name in country_tier and num(r[5]):
            items.append(item(name, int(num(r[5])), country_tier[name]))
    out.append(dataset(id='sports-olympic-all', category='sports', title='All-time Summer Olympic medals', noun='countries',
                       measure='all-time Summer Olympic medals', unit='medals', unitLong='medals (gold + silver + bronze)',
                       sig=2, asOf='through Paris 2024', credit='Wikipedia: All-time Olympic Games medal table',
                       url=permalink('All-time Olympic Games medal table', rev),
                       notes='Total Summer Games medals by National Olympic Committee; predecessor teams (e.g. Soviet Union, West Germany) are counted separately and not added.',
                       items=items))
    tables, rev = S.wiki_tables('2024 Summer Olympics medal table')
    items = []
    for r in tables[0][1:]:
        name = re.sub(r'[†‡*]+', '', r[1]).strip()
        if name in country_tier and num(r[5]):
            items.append(item(name, int(num(r[5])), country_tier[name]))
    out.append(dataset(id='sports-paris-2024', category='sports', title='Paris 2024 medals', noun='countries',
                       measure='total medals at Paris 2024', unit='medals', unitLong='medals (gold + silver + bronze)',
                       step=5, asOf='Paris 2024', credit='Wikipedia: 2024 Summer Olympics medal table',
                       url=permalink('2024 Summer Olympics medal table', rev),
                       notes='Total medals won at the 2024 Summer Olympics in Paris, after official reallocations.', items=items))
    out.append(ages('sports-athlete-ages', 'Athlete ages', C.ATHLETES, 'athletes', 'sports', 'Famous athletes, active or retired.'))
    return out


# ---------------------------------------------------------------- CELEBRITIES
def celebs():
    return [
        ages('celebs-actors', 'Actor ages', C.ACTORS, 'actors', 'celebs', 'Film and TV actors.'),
        ages('celebs-musicians', 'Musician ages', C.MUSICIANS, 'musicians', 'celebs', 'Singers and musicians.'),
        ages('celebs-public', 'Public figure ages', C.PUBLIC_FIGURES, 'public figures', 'celebs',
             'TV hosts, business leaders, royals and politicians.'),
    ]


# ---------------------------------------------------------------- MONEY
def money():
    out = []
    page = 'List of largest companies by revenue'
    tables, rev = S.wiki_tables(page)
    rev_items, emp_items = [], []
    for r in tables[0][2:]:
        name = r[1].strip()
        if name not in C.REVENUE_TIER_A and name not in C.REVENUE_TIER_B:
            log(f'money-revenue: {name} not in the editorial list (unfamiliar to the audience) — excluded')
            continue
        tier = 'A' if name in C.REVENUE_TIER_A else 'B'
        if num(r[3]):
            rev_items.append(item(name, round(num(r[3]) * 1e9), tier, r[2]))
        if num(r[5]):
            emp_items.append(item(name, int(num(r[5])), tier, r[2]))
    common = dict(category='money', noun='companies', credit='Wikipedia: ' + page, url=permalink(page, rev),
                  asOf='latest fiscal year in the list (snapshot ' + SNAPSHOT_DATE + ')', sig=2)
    out.append(dataset(id='money-revenue', title='Company revenue', measure='annual revenue', unit='US$',
                       unitLong='US dollars per year', format='usd',
                       notes='Annual revenue in US dollars for well-known companies among the 50 largest by revenue (most recent fiscal year listed; values given to the nearest $0.1 billion or better).',
                       items=rev_items, **common))
    rows = resolve(C.COMPANIES, 'money-founded')
    inc = S.wd_dates([q for _, q, _ in rows], 'P571', 'wd-companies-inception.json', min_precision=9)
    years = {q: year_of(v) for q, v in inc.items()}
    out.append(since('money-founded', 'Company age', rows, years, 'companies', 'money', 'years since founding',
                     'Wikidata (inception, P571)', 'https://www.wikidata.org/wiki/Property:P571',
                     'Founding year; companies whose sources disagree on the year are excluded.', step=10,
                     detail='founded {}'))
    return out


# ---------------------------------------------------------------- HISTORY
def history():
    out = []
    rows = resolve(C.HISTORIC_PEOPLE, 'history-lifespan')
    qids = [q for _, q, _ in rows]
    born = S.wd_dates(qids, 'P569', 'wd-history-born.json')
    died = S.wd_dates(qids, 'P570', 'wd-history-died.json')
    items = []
    for label, q, tier in rows:
        b, d = single(born.get(q), 'history-lifespan', label + ' (birth)'), single(died.get(q), 'history-lifespan', label + ' (death)')
        if b and d:
            items.append(item(label, full_years(b[0], d[0]), tier, f'{b[0][:4]}–{d[0][:4]}', S.wd_url(q)))
    out.append(dataset(id='history-lifespan', category='history', title='Age at death', noun='historical figures',
                       measure='age at death', unit='years', unitLong='years', step=5, asOf='fixed',
                       credit='Wikidata (P569 date of birth, P570 date of death)', url='https://www.wikidata.org/wiki/Property:P570',
                       notes='Full years lived, from day-precise birth and death dates.', items=items))

    rows = resolve(C.PRESIDENTS, 'history-presidents')
    qids = [q for _, q, _ in rows]
    born = S.wd_dates(qids, 'P569', 'wd-presidents-born.json')
    terms = S.sparql('SELECT ?item ?s ?e WHERE { VALUES ?item { %s } ?item p:P39 ?st. ?st ps:P39 wd:Q11696; pq:P580 ?s. '
                     'OPTIONAL { ?st pq:P582 ?e } }' % ' '.join('wd:' + q for q in qids), 'wd-presidents-terms.json')
    by = {}
    for t in terms:
        q = t['item']['value'].rsplit('/', 1)[1]
        by.setdefault(q, set()).add((t['s']['value'][:10], t.get('e', {}).get('value', '')[:10]))
    inaug, days = [], []
    for label, q, tier in rows:
        b = single(born.get(q), 'history-presidents', label)
        spans = sorted(by.get(q, []))
        if not b or not spans:
            log(f'history-presidents: incomplete data for {label}')
            continue
        inaug.append(item(label, full_years(b[0], spans[0][0]), tier, 'inaugurated ' + spans[0][0][:4], S.wd_url(q)))
        if all(e for _, e in spans):
            total = sum((datetime.date.fromisoformat(e) - datetime.date.fromisoformat(s)).days for s, e in spans)
            days.append(item(label, total, tier, ', '.join(f'{s[:4]}–{e[:4]}' for s, e in spans), S.wd_url(q)))
        else:
            log(f'history-days: {label} has a term in progress — excluded')
    pres = dict(category='history', noun='presidents', credit='Wikidata (position held: President of the United States)',
                url='https://www.wikidata.org/wiki/Q11696')
    out.append(dataset(id='history-inauguration', title='Age at first inauguration', measure='age at first inauguration',
                       unit='years', unitLong='years old', step=5, ties=3, asOf='fixed',
                       notes='Full years between birth and the start of the first presidential term.', items=inaug, **pres))
    out.append(dataset(id='history-days', title='Days as president', measure='days in office', unit='days',
                       unitLong='days', sig=2, asOf='completed presidencies',
                       notes='Days between the start and end dates of each term (all terms added). A president still in office is excluded.',
                       items=days, **pres))

    rows = resolve(C.EVENTS, 'history-events')
    qids = [q for _, q, _ in rows]
    years = {}
    for prop in ('P585', 'P580', 'P577', 'P619', 'P1619', 'P571'):
        got = S.wd_dates([q for q in qids if q not in years], prop, f'wd-events-{prop}.json', min_precision=9)
        for q, v in got.items():
            y = year_of(v)
            if y and q not in years:
                years[q] = y
    out.append(since('history-events', 'Years since famous events', rows, years, 'events', 'history', 'years since it happened',
                     'Wikidata (point in time / start time / date)', 'https://www.wikidata.org/wiki/Property:P585',
                     'Year of the event from Wikidata (point in time, start time, publication, launch, opening or inception, first available).',
                     step=10))
    return out


# ---------------------------------------------------------------- LANDMARKS
def landmarks():
    out = []
    rows = resolve(C.STRUCTURES, 'landmarks')
    qids = [q for _, q, _ in rows]
    hts = S.wd_quantity(qids, 'P2048', 'wd-structures-height.json')
    items = []
    for label, q, tier in rows:
        v = single(hts.get(q), 'landmarks-height', label)
        if v and v >= 10:
            items.append(item(label, round(v), tier, None, S.wd_url(q)))
    out.append(dataset(id='landmarks-height', category='landmarks', title='Height of famous structures', noun='landmarks',
                       measure='height', unit='m', unitLong='metres', step=25, asOf='Wikidata snapshot ' + SNAPSHOT_DATE,
                       credit='Wikidata (height, P2048)', url='https://www.wikidata.org/wiki/Property:P2048',
                       notes='Height in metres, rounded to the nearest metre. Structures with several conflicting heights (roof vs tip) are excluded.',
                       items=items))
    opened = S.wd_dates(qids, 'P1619', 'wd-structures-opening.json', min_precision=9)
    inception = S.wd_dates([q for q in qids if not opened.get(q)], 'P571', 'wd-structures-inception.json', min_precision=9)
    years = {}
    for q in qids:
        y = year_of(opened.get(q)) or year_of(inception.get(q))
        if y and y > 0:
            years[q] = y
    out.append(since('landmarks-age', 'Years since opening', rows, years, 'landmarks', 'landmarks', 'years since opening',
                     'Wikidata (P1619 official opening, else P571 inception)', 'https://www.wikidata.org/wiki/Property:P1619',
                     'Year of official opening (or, if none is recorded, inception). Ancient sites without a precise year are excluded.',
                     step=10, detail='since {}'))
    rows = resolve(C.MOUNTAINS, 'landmarks-mountains')
    elev = S.wd_quantity([q for _, q, _ in rows], 'P2044', 'wd-mountains-elevation.json')
    items = []
    for label, q, tier in rows:
        v = single(elev.get(q), 'landmarks-mountains', label)
        if v:
            items.append(item(label, round(v), tier, None, S.wd_url(q)))
    out.append(dataset(id='landmarks-mountains', category='landmarks', title='Mountain heights', noun='mountains',
                       measure='summit elevation', unit='m', unitLong='metres above sea level', sig=2,
                       asOf='Wikidata snapshot ' + SNAPSHOT_DATE, credit='Wikidata (elevation above sea level, P2044)',
                       url='https://www.wikidata.org/wiki/Property:P2044',
                       notes='Summit elevation in metres, rounded to the nearest metre. Mountains with several conflicting elevations are excluded.',
                       items=items))
    return out


# ---------------------------------------------------------------- ANIMALS
def animals():
    data = S.anage()
    life, weight = [], []
    for e in C.ANIMALS:
        label, key, tier = parse(e)
        r = data.get(key)
        if not r:
            log(f'animals: AnAge has no entry for {key} ({label})')
            continue
        if r.get('Data quality', '').strip().lower() in ('low', 'questionable'):
            log(f'animals: {label} longevity data quality is "{r["Data quality"]}" — excluded')
        elif r.get('Maximum longevity (yrs)'):
            life.append(item(label, round(float(r['Maximum longevity (yrs)'])), tier, key,
                             'https://genomics.senescence.info/species/entry.php?species=' + key.replace(' ', '_')))
        if r.get('Adult weight (g)'):
            kg = float(r['Adult weight (g)']) / 1000
            if kg >= 1:
                weight.append(item(label, round(kg), tier, key,
                                   'https://genomics.senescence.info/species/entry.php?species=' + key.replace(' ', '_')))
    common = dict(category='animals', noun='animals', credit='AnAge: The Animal Ageing and Longevity Database (HAGR)',
                  url='https://genomics.senescence.info/species/', asOf='AnAge build (downloaded ' + SNAPSHOT_DATE + ')')
    return [
        dataset(id='animals-lifespan', title='Record lifespan', measure='record lifespan', unit='years', unitLong='years',
                step=5, notes='Maximum recorded longevity (often in captivity), rounded to whole years; entries AnAge rates low or questionable are excluded.',
                items=life, **common),
        dataset(id='animals-weight', title='Adult weight', measure='typical adult weight', unit='kg', unitLong='kilograms',
                sig=2, format='compact', notes='Typical adult body mass from AnAge, rounded to whole kilograms; animals under 1 kg are excluded.',
                items=weight, **common),
    ]


def main():
    datasets = []
    for builder in (world, america, movies, food, sports, celebs, money, history, landmarks, animals):
        datasets.extend(builder())
    kept = []
    for d in datasets:
        a = sum(1 for r in d['items'] if r[2] == 'A')
        if len(d['items']) < 12 or a < 8:
            log(f'DATASET DROPPED {d["id"]}: only {len(d["items"])} entries ({a} tier A)')
            continue
        kept.append(d)
    out = {'version': SNAPSHOT_DATE, 'categories': [{'id': i, 'name': n} for i, n in C.CATEGORIES], 'datasets': kept}
    (ROOT / 'src' / 'datasets.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    (ROOT / 'data' / 'build_log.txt').write_text('\n'.join(LOG) + '\n', encoding='utf-8')
    for d in kept:
        print(f'{d["id"]:24} {len(d["items"]):3} entries  A={sum(1 for r in d["items"] if r[2] == "A")}')
    print(f'{len(kept)} datasets, {sum(len(d["items"]) for d in kept)} entries; {len(LOG)} log lines')


if __name__ == '__main__':
    main()
