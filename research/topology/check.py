"""Validate topology research with the Python standard library only.

Run python -B check.py from any directory. --worlds points to the parent of
the 2.2 world directories. --refresh writes only the derived coverage report.
"""
import argparse
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path
from urllib.parse import urlsplit

sys.dont_write_bytecode = True
from audit import describe, inspect_repository, inspect_worlds
from scenarios import check_examples, require

BASE = Path(__file__).resolve().parent
TOPICS = 'ds bb sk qd dh dh2 prey dx thief'.split()
KEY = re.compile('[a-z][a-z0-9-]*')
SOURCES = {'guide','community-guide','publisher','interview','developer','analysis',
           'search-excerpt','map-index','area-index'}
LEGACY = {'ds':29, 'bb':16, 'sk':10, 'qd':15}
FAMILIES = set('network return fabric vertical descent traversal sight hidden works '
               'alteration timing social proof tasks worlds'.split())
RELATIONS = ['match','partial','related']
ROLES = set('first reveal revisit hub detour shortcut alternate lock reward switch threshold'.split())
VERTICAL = set('flat up down mixed stacked unknown'.split())
RETURNS = set('forward unknown both exit retrace loop return'.split())
STATUS = {'sampled', 'partial', 'index'}
READINGS = set('approaches methods state branches terminus segment index'.split())
MODES = {'lasting', 'episode', 'reversible', 'mixed', 'temporary', 'unresolved'}


def as_object(pairs):
    obj = {}
    for k, v in pairs:
        require(k not in obj, ('duplicate JSON key', k))
        obj[k] = v
    return obj


def read(name):
    source = (BASE / (name + '.json')).read_text(encoding='utf-8')
    return json.loads(source, object_pairs_hook=as_object)


def unique(rows, where, key='id'):
    require(isinstance(rows, list), where)
    out = {}
    for row in rows:
        uid = row[key]
        require(isinstance(uid, str) and uid.strip() == uid and uid, (where, key))
        require(uid not in out, (where, 'duplicate', uid))
        out[uid] = row
    return out


def strings(obj, fields, where):
    for field in fields.split():
        s = obj[field]
        require(isinstance(s, str) and s.strip() and '\ufffd' not in s, (where, field))


def bilingual(value, where):
    require(isinstance(value, dict) and set(value) == {'ru','en'}, where)
    strings(value, 'ru en', where)


def both(row, fields, where):
    for field in fields.split():
        bilingual(row[field], (where, field))


def links(items, valid, where, empty=False):
    require(isinstance(items, list) and (items or empty), where)
    group = set(items)
    require(len(group) == len(items), (where, 'duplicate reference'))
    diff = group.difference(valid)
    require(not diff, (where, 'unknown', sorted(diff)))
    return group


def freq(values):
    return dict(sorted(Counter(values).items()))


def by_id(values):
    return [a['id'] for a in values]


def source_key(url):
    # This is a stable label for a URL. A collision fails the uniqueness check.
    value = 2166136261
    for ch in url:
        value = ((value ^ ord(ch)) * 16777619) & 0xffffffff
    chars = ''
    while value:
        value, digit = divmod(value, 36)
        chars = '0123456789abcdefghijklmnopqrstuvwxyz'[digit] + chars
    return 'ref.' + (chars or '0')


def check_clause(ob, loc):
    clauses = ob['requiresAnyOf']
    require(isinstance(clauses, list), loc)
    sets = []
    for clause in clauses:
        require(isinstance(clause, list) and clause, (loc, 'empty OR branch'))
        group = set(clause)
        require(len(group) == len(clause) and all(KEY.fullmatch(x) for x in group), loc)
        require(all(not v.issubset(group) and not group.issubset(v) for v in sets),
                (loc, 'redundant alternative'))
        require(not group.intersection(ob['changes']), (loc,'requires own output'))
        sets.append(group)
    changes = ob['changes']
    require(isinstance(changes, list) and len(set(changes)) == len(changes) and
            all(KEY.fullmatch(x) for x in changes), loc)


def catalog(games):
    require(set(games) == set(TOPICS), 'programme manifest')
    areas, obs, sources, back = {}, {}, {}, defaultdict(list)
    editions, area_obs, raw = {}, defaultdict(list), {}
    for key in TOPICS:
        entry = games[key]
        strings(entry, 'title file', key)
        bilingual(entry['scope'], key)
        require(entry['file'] == key + '.json', key)
        doc = read(key)
        raw[key] = doc
        require(doc['game'] == key, key)
        editions[key] = unique(entry['editions'], key, 'code')
        require('base' in editions[key], key)
        for ed in entry['editions']:
            strings(ed, 'label kind', key)
        ss = unique(doc['sources'], key)
        require(not (ss.keys() & sources.keys()), (key,'repeated source id'))
        sources.update(ss)
        for sid, ref in ss.items():
            strings(ref, 'url title publication type checked', sid)
            u = urlsplit(ref['url'])
            require(u.scheme == 'https' and u.hostname and not u.username, (sid, u))
            require(source_key(ref['url']) == sid, (sid, ref['url']))
            require(ref['type'] in SOURCES and ref['checked'] == '2026-12-29', sid)
        used = links(doc['indexSources'], ss, key)
        require(doc['indexSources'] == entry['sources'], (key,'index sources'))
        for ext in entry.get('otherContent', []):
            require(ext['source'] in ss, key)
            bilingual(ext['note'], key)
        local = unique(doc['areas'], key)
        for aid, a in local.items():
            require(aid.startswith(key + '.') and aid.count('.') == 1 and
                    KEY.fullmatch(aid.split('.')[1]), aid)
            require(a['edition'] in editions[key] and a['coverage'] in STATUS, aid)
            bilingual(a['name'], aid)
            if a['coverage'] != 'sampled':
                require(' / ' in a.get('limit',''), (aid,'missing limitation'))
            used.update(links(a['sources'], ss, aid))
        areas.update(local)
        local_obs = unique(doc['observations'], key)
        for oid, ob in local_obs.items():
            a = local[ob['area']]
            require(oid.startswith(a['id'] + '.') and oid.count('.') == 2
                    and KEY.fullmatch(oid.split('.')[2]), oid)
            require(ob.get('edition', a['edition']) in editions[key], oid)
            require(ob['vertical'] in VERTICAL and ob['role'] in ROLES
                    and ob['returnPath'] in RETURNS, oid)
            both(ob, 'from to observed', oid)
            check_clause(ob, oid)
            used.update(links(ob['sources'], ss, oid))
            require(any(ss[s]['type'] != 'search-excerpt' for s in ob['sources']),
                    (oid, 'excerpt-only evidence'))
            require(ob['patterns'] and len(set(ob['patterns'])) == len(ob['patterns']), oid)
            area_obs[a['id']].append(oid)
            for pat in ob['patterns']:
                back[pat].append(oid)
        for aid, a in local.items():
            require(bool(area_obs[aid]) == (a['coverage'] != 'index'), aid)
        require(used == ss.keys(), (key,'orphan source',ss.keys()-used))
        obs.update(local_obs)
        if key in {'dh','dh2','thief'}:
            visits = entry['episodes']
            require(len(set((e['edition'],e['key']) for e in visits)) == len(visits), key)
            for v in visits:
                strings(v, 'key name', key)
                for oid in links(v['observations'], local_obs, v['name']):
                    item = local_obs[oid]
                    require(item.get('edition', local[item['area']]['edition']) == v['edition'], oid)
            require(Counter(x for e in visits for x in e['observations']) ==
                    Counter(local_obs.keys()), (key,'unassigned or repeated observation'))
    require(len({s['url'] for s in sources.values()}) == len(sources), 'duplicate URLs')
    require(freq(e['edition'] for e in games['dh']['episodes']) ==
            {'base':11,'trials':10,'knife':3,'brigmore':3}, 'check Dishonored visits')
    require(freq(e['edition'] for e in games['dh2']['episodes']) ==
            {'base':11,'outsider':5}, 'check Dishonored 2 visits')
    require(editions['dh2']['outsider']['kind'] == 'standalone', 'standalone title')
    return raw, areas, obs, sources, back, area_obs


def check_patterns(areas, obs, sources, back):
    families = unique(read('families'), 'families')
    require(families.keys() == FAMILIES, 'families')
    for k, f in families.items():
        both(f, 'title decision reject', k)
        require(f['fixture'] == k, k)
        require(k not in links(f['combine'], families, k), k)
        contexts = unique(f['contexts'], k, 'setting')
        require(set(contexts) == {'preindustrial','technical'}, k)
        for scene in f['contexts']:
            bilingual(scene['why'], k)
    pats = unique(read('patterns'), 'patterns')
    require(pats.keys() == back.keys(), 'pattern backlinks')
    require(set(v['family'] for v in pats.values()) == FAMILIES, 'empty family')
    for lang in ('ru','en'):
        require(len({p['title'][lang] for p in pats.values()}) == len(pats), 'duplicate pattern title')
    for key, p in pats.items():
        require(p['family'] in families and p['status'] == 'research-only', key)
        draft = p['application']
        require(draft['setting'] in {'technical','layered','preindustrial'}, key)
        both(draft, 'site reason', key)
        require(key not in links(draft['combine'], pats, key), (key, 'cannot pair with itself'))
        require(KEY.fullmatch(key) and p['requires'] and
                all(KEY.fullmatch(t) for t in p['requires']), key)
        both(p, 'title apply avoid check', key)
        links(p['scale'], {'room','yard','district','building','region'}, key)
        require(links(p['observations'], obs, key) == set(back[key]), (key,'reverse links'))
        evidence = [obs[q] for q in p['observations']]
        source_ids = {s for ob in evidence for s in ob['sources']}
        hosts = {sources[s]['publication'] for s in source_ids}
        zones = {e['area'] for e in evidence}
        keys = list(dict.fromkeys(e['area'].split('.')[0] for e in evidence))
        spread = ('single' if len(evidence) == 1 else 'across-groups' if len(keys) > 1
                  else 'same-area' if len(zones) == 1 else 'within-group')
        require(p['support'] == {'areas':len(zones),'groups':keys,'publications':len(hosts),
                                 'urls':len(source_ids),'spread':spread}, (key,'evidence spread'))
    for lang in ('ru','en'):
        for field in ('site','reason'):
            require(len({p['application'][field][lang] for p in pats.values()}) == len(pats),
                    ('duplicate transfer example', field, lang))
    return families, pats


def check_research(games, areas, obs, sources, area_obs):
    decisions = unique(read('decisions'), 'decisions', 'area')
    require(areas.keys() == decisions.keys(), 'place decisions')
    for key, d in decisions.items():
        status = areas[key]['coverage'] == 'index'
        require(d['reading'] in READINGS and (d['reading'] == 'index') == status, key)
        links(d['basedOn'], area_obs[key], key, status)
        bilingual(d['note'], key)
    cases = unique(read('readings'), 'readings')
    intents = unique(read('designers'), 'designers')
    for subset in (cases, intents):
        require({k.split('.')[0] for k in subset} == games.keys(), 'group without comparison or voice')
        for key, row in subset.items():
            group = key.split('.')[0]
            strings(row, 'locator', key)
            if subset is intents:
                strings(row, 'speaker', key)
                both(row, 'account inference', key)
                src = [row['source']]
                require(sources[src[0]]['type'] in {'interview','developer','publisher'}, (key, 'voice type'))
                examples = row['examples']
            else:
                both(row, 'title comparison reading countercheck', key)
                require(row['agreement'] in {'supported','disputed','limited'}, key)
                src = row['sources']
                examples = row['observations']
                if row['agreement'] in {'supported', 'disputed'}:
                    require(len({sources[s]['publication'] for s in src}) > 1, (key, 'second publication'))
            links(src, sources, key)
            for oid in links(examples, obs, key):
                require(oid.startswith(group + '.'), key)
    mechs = unique(read('mechanisms'), 'mechanisms', 'observation')
    require({k for k,o in obs.items() if o['role'] == 'switch'} <= mechs.keys(), 'missing switch')
    for key, m in mechs.items():
        require(key in obs and m['mode'] in MODES, key)
        both(m, 'before effect control egress', key)
    return decisions, cases, intents, mechs


def check_crosswalk(pats, areas, area_obs):
    base = read('baseline')
    rows = unique(base['areas'], 'archive', 'row')
    require(freq(x.split('.')[0] for x in rows) == LEGACY, 'missing legacy places')
    require(freq(a['oldScope'] for a in rows.values()) ==
            {'selected route/state':41, 'area description':10, 'index only':19}, 'legacy scopes')
    for k, item in rows.items():
        aid = item['area']
        require(aid in areas and aid.startswith(k.split('.')[0] + '.'), k)
        links(item['observations'], area_obs[aid], k)
    for aid in {r['area'] for r in rows.values()}:
        cited = [s for row in rows.values() if row['area'] == aid for s in row['observations']]
        require(set(cited) == set(area_obs[aid]) and len(set(cited)) == len(cited),
                (aid, 'legacy visit overlap or omissions'))
    x = read('crosswalk')
    require('v'+x['baseline'] == base['baseline'], 'baseline')
    grouped = defaultdict(lambda: defaultdict(set))
    for lib in ('wayfinding','legacy'):
        old = base['wayfinding'] if lib == 'wayfinding' else by_id(base['legacyRules'])
        matches = [t for t in x['rules'] if t['library'] == lib]
        require(set(unique(matches, lib, 'rule')) == set(old), lib)
        for row in matches:
            rule = row['rule']
            bilingual(row['test'], rule)
            links([v['pattern'] for v in row['links']], pats, rule, True)
            for e in row['links']:
                require(e['relation'] in RELATIONS, rule)
                grouped[lib][e['pattern']].add(e['relation'])
        for k, pat in pats.items():
            best = next((r for r in RELATIONS if r in grouped[lib][k]), 'none')
            require(best == pat[lib], (lib, k))
    require(len(x['rules']) == len(base['wayfinding']) + len(base['legacyRules']), 'extra comparisons')
    ctx = unique(x['context'],'context','rule')
    require(set(ctx) == set(base['context']), 'other rules')
    for rule, item in ctx.items():
        links(item['related'], pats, rule, True)
        bilingual(item['scope'], rule)
    return base


def check_markers(areas, sources):
    doc = read('markers')
    both(doc, 'scope towerNote', 'markers')
    links(doc['references'], sources, 'map sources')
    for other in doc['independentCounts']:
        require(other['source'] in doc['references'], 'comparison')
        bilingual(other['grouping'], 'comparison')
    regions = unique(doc['regions'], 'regional statistics', 'area')
    require(len(regions) == 12, 'map index')
    unique(doc['regions'], 'regional sources', 'source')
    categories = doc['categories']
    require(set(categories) == set('secrets hints chests eggs skulls monuments teleports'.split()),
            'map categories')
    totals = {c: dict(reports=0, markers=0, sheets=0) for c in categories}
    pairs = unique(doc['intersections'], 'pairs', 'pair')
    sums = {pair: dict(pair=pair, eligible=0, first=0, second=0, both=0) for pair in pairs}
    n = 0
    for key, r in regions.items():
        require(key.startswith('qd.') and r['source'] in areas[key]['sources'], key)
        size = r['sheets']
        require(size >= 1 and r['table'] == ('whole' if size == 1 else 'split'), key)
        n += size
        indices = {}
        for cat, total in totals.items():
            row = r[cat]
            if row is None:
                continue
            positions = row['sheets']
            require(positions == sorted(set(positions)) and
                    all(type(i) is int and 0 <= i < size for i in positions), (key, cat))
            require(len(positions) == row['markedSheets'] <= row['total'] and
                    bool(positions) == bool(row['total']), (key, cat))
            indices[cat] = set(positions)
            total['reports'] += 1
            total['markers'] += row['total']
            total['sheets'] += len(positions)
        require(r['intersections'].keys() == pairs.keys(), key)
        for pair, total in sums.items():
            a, b = pair.split('+')
            require(a in categories and b in categories and a != b, pair)
            count = None
            if a in indices and b in indices:
                count = len(indices[a] & indices[b])
                total['eligible'] += size
                total['first'] += len(indices[a])
                total['second'] += len(indices[b])
                total['both'] += count
            require(r['intersections'][pair] == count, (key, pair))
    require(sums == pairs and {'sheets':n, **totals} == doc['summary'], 'map statistics')
    return doc['summary']


def check_release(base, folder=None):
    data = read('audit')
    require((data['release'], data['revision']) == (base['baseline'], base['revision']), 'revision')
    unique(data['worlds'], 'worlds')
    require(data['summary'] == describe(data['worlds']), 'world rollup')
    root = BASE.parents[1]
    repo = (root / base['paths']['wayfinding']).is_file()
    if repo:
        require(inspect_repository(root, base) == data['repository'], '2.2 catalogue changed')
    if folder is not None:
        require(inspect_worlds(folder, base) == data['worlds'], 'published snapshots changed')
    return repo


def check_fixtures(families, pats):
    fixtures = read('fixtures')
    require(unique(fixtures, 'fixtures').keys() == families.keys(), 'fixture families')
    for ex in fixtures:
        links(ex['patterns'], pats, ex['id'])
        for item in ex['checks']:
            for f in ('without','given'):
                require(len(set(item[f])) == len(item[f]), item['id'])
    return fixtures, check_examples(fixtures, pats, bilingual, unique)


def describe_coverage(games, areas, obs, sources, families, pats, decisions, cases,
                      intents, mechs, base, markers, fixtures, results):
    def pubs(ob):
        return {sources[uid]['publication'] for uid in ob['sources']}

    def counts(aa, oo):
        return {'places': len(aa), 'coverage': freq(a['coverage'] for a in aa),
                'observations': len(oo), 'distinctPatterns': len({k for a in oo for k in a['patterns']}),
                'multiplePublications': sum(len(pubs(o)) > 1 for o in oo),
                'returnUnknown': sum(o['returnPath'] == 'unknown' for o in oo),
                'mechanisms': sum(o['id'] in mechs for o in oo)}

    def group(code):
        aa = [a for k,a in areas.items() if k.startswith(code + '.')]
        oo = [a for k,a in obs.items() if k.startswith(code + '.')]
        data = counts(aa, oo)
        data['decisions'] = freq(decisions[a['id']]['reading'] for a in aa)
        data['editions'] = {}
        for ed in games[code]['editions']:
            key = ed['code']
            local = [o for o in oo if o.get('edition',areas[o['area']]['edition']) == key]
            parents = {o['area'] for o in local}
            owned = [a for a in aa if a['edition'] == key]
            data['editions'][key] = {**counts(owned, local),
                                     'visitsToOtherEditionPlaces': sorted(parents - set(by_id(owned)))}
        return data

    checks = [c for x in fixtures for c in x['checks']]
    old = base['areas']
    multiple = {a['id'] for a in areas.values()
                if any(len(pubs(o)) > 1 for o in obs.values() if o['area'] == a['id'])}
    return {
        'releaseCompared': base['baseline'], 'status': 'research-only',
        'totals': {**counts(list(areas.values()), list(obs.values())),
                   'groups':len(games), 'editions':sum(len(g['editions']) for g in games.values()),
                   'placesWithAnyMultiPublicationObservation':len(multiple),
                   'families':len(families), 'patternLinks':sum(len(a['patterns']) for a in obs.values()),
                   'sourceURLs':len(sources), 'publications':len({s['publication'] for s in sources.values()}),
                   'comparisons':len(cases), 'developerAccounts':len(intents), 'decisions':len(decisions),
                   'fixtures':len(fixtures), 'checks':len(results)},
        'groups': {key:group(key) for key in games},
        'sourceTypes': freq(s['type'] for s in sources.values()),
        'sourceCountPerObservation': freq(str(len(o['sources'])) for o in obs.values()),
        'comparisonStatus':freq(a['agreement'] for a in cases.values()),
        'placeReadings':freq(d['reading'] for d in decisions.values()),
        'observationRoles':freq(o['role'] for o in obs.values()),
        'vertical':freq(o['vertical'] for o in obs.values()),
        'returnPath':freq(o['returnPath'] for o in obs.values()),
        'mechanismModes':freq(m['mode'] for m in mechs.values()),
        'checksByMeasure':freq(c['measure'] for c in checks),
        'expectedUnreachable':sum(c['expect'] is None for c in checks),
        'designExamples':freq(p['application']['setting'] for p in pats.values()),
        'designPairings':sum(len(p['application']['combine']) for p in pats.values()),
        'patternsByFamily':freq(p['family'] for p in pats.values()),
        'spread':freq(p['support']['spread'] for p in pats.values()),
        'singleObservation':sorted(k for k,p in pats.items() if len(p['observations']) == 1),
        'onePublication':sorted(k for k,p in pats.items() if p['support']['publications'] == 1),
        'alignment':{lib:freq(p[lib] for p in pats.values()) for lib in ('wayfinding','legacy')},
        'noDirectComparison':sum(p['wayfinding'] == p['legacy'] == 'none' for p in pats.values()),
        'archive':{'rows':len(old), 'scope':freq(a['oldScope'] for a in old),
                   'distinctPlaces':len({a['area'] for a in old}),
                   'observations':sum(len(a['observations']) for a in old),
                   'ruleModes':freq(a['mode'] for a in base['legacyRules'])},
        'markers':markers
    }


def check_vocabulary(pats, obs, fixtures):
    vocab = read('vocabulary')
    expected = {
        'context': {f for p in pats.values() for f in p['requires']},
        'local': {f for o in obs.values() for group in o['requiresAnyOf'] + [o['changes']] for f in group},
        'example': {f for x in fixtures for f in x['flags']}
    }
    require(vocab.keys() == expected.keys(), 'glossary groups')
    for group, terms in expected.items():
        require(vocab[group].keys() == terms, (group, 'vocabulary', sorted(vocab[group].keys() ^ terms)))
        for key, label in vocab[group].items():
            bilingual(label, (group, key))
    return {k:len(v) for k,v in expected.items()}


def check_probes(obs):
    """Evaluate recorded clauses only. This deliberately cannot infer geometry."""
    probes = unique(read('probes'), 'probes')
    require({k.split('.')[0] for k in probes} == set(TOPICS), 'missing group probe')
    count = 0
    for key, example in probes.items():
        both(example, 'title reading', key)
        ids = example['observations']
        links(ids, obs, key)
        seq = [obs[oid] for oid in ids]
        area = seq[0]['area']
        require(key.startswith(area + '.test.') and all(o['area'] == area for o in seq), key)
        needed = {f for o in seq for group in o['requiresAnyOf'] for f in group}
        produced = {f for o in seq for f in o['changes']}
        seen = set()
        matched = [set() for o in seq]
        for test in example['tests']:
            count += 1
            given = test['given']
            flags = links(given, needed - produced, key, True)
            require(frozenset(flags) not in seen, (key, 'duplicate input'))
            seen.add(frozenset(flags))
            actual = []
            for index, item in enumerate(seq):
                clauses = item['requiresAnyOf']
                require(clauses, (key, 'unknown conditions', item['id']))
                hits = sum(set(clause) <= flags for clause in clauses)
                matched[index].add(bool(hits))
                actual.append(hits)
                if hits:
                    flags.update(item['changes'])
            require(all(type(t) is int for t in test['matches']) and actual == test['matches'],
                    (key, given, 'expected', test['matches'], 'got', actual))
        require(all(m == {False, True} for m in matched), (key, 'missing pass or fail'))
    return {'cases':len(probes), 'tests':count}


def validate(worlds=None):
    games = unique(read('games'), 'games')
    raw, areas, obs, sources, back, area_obs = catalog(games)
    families, pats = check_patterns(areas, obs, sources, back)
    decisions, cases, intents, mechs = check_research(games, areas, obs, sources, area_obs)
    base = check_crosswalk(pats, areas, area_obs)
    markers = check_markers(areas, sources)
    fixtures, results = check_fixtures(families, pats)
    repo = check_release(base, worlds)
    report = describe_coverage(games, areas, obs, sources, families, pats, decisions, cases,
                               intents, mechs, base, markers, fixtures, results)
    report['conditionChecks'] = check_probes(obs)
    report['vocabulary'] = check_vocabulary(pats, obs, fixtures)
    return report, results, repo


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--refresh', action='store_true', help='update coverage.json after validating inputs')
    parser.add_argument('--worlds', type=Path, help='optional directory with the original world.json files')
    parser.add_argument('--explain', metavar='FAMILY', help='show inputs and witnesses for one fixture or all')
    parser.add_argument('--lang', choices=['en', 'ru'], default='en')
    args = parser.parse_args()
    if args.explain and args.explain not in FAMILIES | {'all'}:
        parser.error('expected all or ' + ', '.join(sorted(FAMILIES)))
    report, results, repo = validate(args.worlds)
    if args.refresh:
        (BASE / 'coverage.json').write_bytes((json.dumps(report, ensure_ascii=False, indent=2)
                                               + '\n').encode('utf-8'))
    require(read('coverage') == report, 'stale coverage.json, inspect changes before --refresh')
    print('OK', json.dumps(report['totals'], ensure_ascii=False))
    print('Observation conditions', report['conditionChecks'])
    print('2.2 project files', 'checked' if repo else 'unavailable, used stored audit only',
          '| 2.2 worlds', 'checked' if args.worlds else 'stored counts only, pass --worlds to re-read')
    if args.explain:
        for f in read('fixtures'):
            if args.explain not in ('all', f['id']):
                continue
            print(f['title'][args.lang])
            for c in f['checks']:
                print(c['id'], c['label'][args.lang])
                print(' ', json.dumps({k:c[k] for k in ('start','given','without','steps','target','measure')}),
                      '=>', json.dumps(results[c['id']]))


if __name__ == '__main__':
    main()
