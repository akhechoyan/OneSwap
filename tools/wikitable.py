"""Minimal Wikipedia table reader (standard library only).

Fetches rendered article HTML through the MediaWiki API and turns every
<table class="wikitable"> into a list of rows (lists of cell text), expanding
rowspan/colspan so columns stay aligned. Footnote markers like [12] are removed.
"""
import html.parser, re


class _TableParser(html.parser.HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.tables, self.stack = [], []   # stack of tables being parsed (nested tables)
        self.cell = None; self.skip = 0; self.spans = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'table':
            self.stack.append({'wiki': 'wikitable' in (a.get('class') or ''), 'rows': [], 'row': None})
        elif not self.stack:
            return
        elif tag == 'tr':
            self.stack[-1]['row'] = []
        elif tag in ('td', 'th') and self.stack[-1]['row'] is not None:
            self.cell = {'text': '', 'rowspan': int(re.sub(r'\D', '', a.get('rowspan') or '1') or 1),
                         'colspan': int(re.sub(r'\D', '', a.get('colspan') or '1') or 1), 'header': tag == 'th'}
        elif tag in ('sup', 'style'):
            self.skip += 1
        elif tag == 'span':
            hidden = 'display:none' in (a.get('style') or '').replace(' ', '') or 'sortkey' in (a.get('class') or '')
            self.spans.append(hidden)
            self.skip += hidden
        elif tag == 'br' and self.cell is not None:
            self.cell['text'] += ' '

    def handle_endtag(self, tag):
        if not self.stack:
            return
        t = self.stack[-1]
        if tag in ('sup', 'style') and self.skip:
            self.skip -= 1
        elif tag == 'span' and self.spans:
            self.skip -= self.spans.pop()
        elif tag in ('td', 'th') and self.cell is not None and t['row'] is not None:
            self.cell['text'] = re.sub(r'\s+', ' ', self.cell['text']).strip()
            t['row'].append(self.cell); self.cell = None
        elif tag == 'tr' and t['row'] is not None:
            t['rows'].append(t['row']); t['row'] = None
        elif tag == 'table':
            done = self.stack.pop()
            if done['wiki']:
                self.tables.append(_expand(done['rows']))

    def handle_data(self, data):
        if self.cell is not None and not self.skip:
            self.cell['text'] += data


def _expand(rows):
    """Apply rowspan/colspan so every row has its full set of columns."""
    grid, pending = [], {}
    for row in rows:
        out, col, cells = [], 0, list(row)
        while cells or col in pending:
            if col in pending:
                text, left, header = pending[col]
                out.append(text)
                if left > 1: pending[col] = (text, left - 1, header)
                else: del pending[col]
                col += 1; continue
            c = cells.pop(0)
            for _ in range(c['colspan']):
                out.append(c['text'])
                if c['rowspan'] > 1: pending[col] = (c['text'], c['rowspan'] - 1, c['header'])
                col += 1
        grid.append(out)
    return grid


def tables_from_html(text):
    p = _TableParser(); p.feed(text); return p.tables
