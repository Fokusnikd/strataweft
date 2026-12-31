"""Read the existing 2.2 release as evidence, without invoking the generator."""
import json
from collections import Counter
from pathlib import Path
import re

from scenarios import require


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def identifiers(items):
    return [row['id'] for row in items]


def inspect_repository(root, baseline):
    root = Path(root)
    paths = baseline['paths']
    old = read(root / paths['legacy'])
    nav = read(root / paths['wayfinding'])
    other = read(root / paths['context'])
    names = {'ds': 'Dark Souls Remastered', 'bb': 'Bloodborne',
             'sk': 'Sekiro', 'qd': 'Queen’s Domain'}
    by_row = {row['row']: row for row in baseline['areas']}
    total = 0
    for code, label in names.items():
        for i, item in enumerate(old['area'][label], 1):
            key = f'{code}.{i:02d}'
            r = by_row[key]
            for k, name in [('name', 'oldName'), ('scope', 'oldScope'),
                            ('edition', 'oldEdition'), ('source', 'oldSource')]:
                require(r[name] == item.get(k), (key, k, r[name], item.get(k)))
            total += 1
    require(total == len(by_row), 'legacy rows changed')
    for row in baseline['legacyRules']:
        source = old['rules'][row['id']]
        require((row['mode'], row['effect']) == (source['mode'], source['effect']), row['id'])
    require(identifiers(nav['rules']) == baseline['wayfinding'], 'wayfinding list changed')
    require(identifiers(other) == baseline['context'], 'context list changed')
    assets = (root / paths['wayfinding']).parent
    script = (assets.parent / 'scripts/library.js').read_text(encoding='utf-8')
    patterns = re.search(r"const patterns='([^']+)'[.]split", script)
    require(patterns, 'review library.js pattern definitions')
    return {'legacyRules': len(old['rules']), 'rulesFromGames': len(baseline['legacyRules']),
            'archiveAreas': total, 'wayfindingSources': len(nav['sources']),
            'wayfinding': len(nav['rules']), 'context': len(other),
            'cardsAllTopics': len(read(assets / 'evidence.json')['cards']),
            'movementExamples': len(read(assets / 'traversal.json')),
            'buildingPatterns': sorted(patterns[1].split())}


def snapshot_summary(s, rules):
    height = {node: v['at'][2] for node, v in s['nodes'].items()}
    steep = [e for e in s['edges'] if abs(height[e['a']] - height[e['b']]) >= 1]
    return {
        'phase': s['phase'],
        'sites': len(s['sites']), 'links': len(s['links']),
        'rules': sorted({d['rule'] for d in s['decisions'] if d['rule'] in rules}),
        'actions': sorted({d['kind'] for d in s['actions'].values()}),
        'jumpDash': [s['player']['jumps'], s['player']['dashes']],
        'riseAtLeastOne': len(steep),
        'localRiseAtLeastOne': sum(not e.get('link') for e in steep),
        'buildingPatterns': sorted({t['programme']['pattern'] for t in s['sites']})
    }


def inspect_worlds(folder, baseline):
    result = []
    for path in sorted(Path(folder).glob('*/world.json')):
        w = read(path)
        require(w['version'] == '2.2.0', (path.parent.name, w['version']))
        result.append({'id': path.parent.name, 'title': w['title'],
                       'snapshots': [snapshot_summary(s, baseline['wayfinding']) for s in w['snapshots']],
                       'walks': [{k: t.get(k) for k in ('goal','touched','closed','actions')}
                                 for t in w['walks']]})
    require(result, 'expected world folders under dist/worlds-2.2 or the specified folder')
    return result


def describe(worlds):
    latest = [w['snapshots'][-1] for w in worlds]
    history = [s for w in worlds for s in w['snapshots']]
    def with_nav(all_periods):
        found = {}
        for w in worlds:
            periods = w['snapshots'] if all_periods else w['snapshots'][-1:]
            for r in sorted({key for s in periods for key in s['rules']}):
                found.setdefault(r, []).append(w['id'])
        return {'count': len(set().union(*map(set, found.values()))), 'worldsByRule': found}
    def two_routes(w):
        return any(a['closed'] and b['closed'] and a['goal'] == b['goal']
                   and a['closed'] in b['touched'] and b['closed'] in a['touched']
                   and a['closed'] not in a['touched'] and b['closed'] not in b['touched']
                   for a in w['walks'] for b in w['walks'] if a is not b)
    def common(w):
        return sorted(set.intersection(*(set(p['actions']) - {p['goal']} for p in w['walks'])))
    return {
        'worlds': len(latest), 'snapshots': len(history),
        'currentNavigation': with_nav(False), 'historicalNavigation': with_nav(True),
        'currentSites': sum(s['sites'] for s in latest),
        'currentSingleSite': sum(s['sites'] == 1 for s in latest),
        'currentLinks': sum(s['links'] for s in latest),
        'currentPatterns': sorted({k for s in latest for k in s['buildingPatterns']}),
        'currentWithRise': sum(s['riseAtLeastOne'] > 0 for s in latest),
        'currentWithLocalRise': sum(s['localRiseAtLeastOne'] > 0 for s in latest),
        'currentActionWorlds': dict(sorted(Counter(k for s in latest for k in s['actions']).items())),
        'profilesAllSnapshots': sorted([list(p) for p in {tuple(s['jumpDash']) for s in history}]),
        'withWalks': sum(bool(w['walks']) for w in worlds),
        'pairedClosuresAndSharedActions': {w['id']: common(w) for w in worlds if two_routes(w)}
    }


def recompute(root, folder, baseline):
    worlds = inspect_worlds(folder, baseline)
    return {'release': baseline['baseline'], 'revision': baseline['revision'],
            'repository': inspect_repository(root, baseline), 'summary': describe(worlds),
            'worlds': worlds}
