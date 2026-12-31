"""Finite research examples only. A step is a declared edge or an action.
No level data, engine, physics, NPCs or editor state are loaded.
"""
from collections import defaultdict, deque


def require(condition, detail):
    if not condition:
        raise ValueError(detail)


def step(state, arc):
    point, flags = state
    if point != arc['from'] or flags.intersection(arc['forbid']):
        return None
    if not flags.issuperset(arc['need']):
        return None
    return arc['to'], flags.difference(arc['clear']).union(arc['set'])


def examine(arcs, check):
    """Evaluate from the player's position after a mandatory prefix.

    Failures apply from the very first step. Views never become movement edges.
    A reverse search uses actual predecessors rather than reversing one-way doors.
    """
    enabled = {a['id']: a for a in arcs if a['id'] not in check['without']}
    start = (check['start'], frozenset(check['given']))
    for name in check['steps']:
        require(name in enabled, (check['id'], 'disabled step', name))
        start = step(start, enabled[name])
        require(start is not None, (check['id'], 'illegal step', name))

    target = check['target']
    mode = check['measure']
    graph = defaultdict(list)
    for arc in enabled.values():
        graph[arc['from']].append(arc)
    if mode == 'immediate':
        names = [a['id'] for a in graph[start[0]]
                 if a['to'] == target and a['from'] != target and step(start, a) is not None]
        return len(names), names

    queue = deque([start])
    paths = {start: []}
    reverse = defaultdict(set)
    while queue:
        here = queue.popleft()
        if mode == 'shortest' and here[0] == target:
            return len(paths[here]), paths[here]
        for arc in graph[here[0]]:
            dest = step(here, arc)
            if dest is None:
                continue
            reverse[dest].add(here)
            if dest not in paths:
                paths[dest] = paths[here] + [arc['id']]
                queue.append(dest)
    if mode == 'shortest':
        return None, []
    require(mode in ('all-can-return', 'trap-exists'), ('unknown test', mode))
    safe = {p for p in paths if p[0] == target}
    queue = deque(safe)
    while queue:
        for predecessor in reverse[queue.popleft()]:
            if predecessor not in safe:
                safe.add(predecessor)
                queue.append(predecessor)
    trap = next((s for s in paths if s not in safe), None)
    witness = paths[trap] if trap else []
    return (trap is not None if mode == 'trap-exists' else trap is None), witness


def check_examples(examples, patterns, bilingual, unique):
    """Sanity check each graph and compare each result with a hand-written expectation."""
    results = {}
    for example in examples:
        key = example['id']
        bilingual(example['title'], key)
        bilingual(example['reason'], key)
        require(any(patterns[p]['family'] == key for p in example['patterns']), key)
        require(set(example['patterns']) <= patterns.keys(), key)
        nodes = set(example['nodes'])
        require(len(nodes) == len(example['nodes']) and nodes, key)
        flags = example['flags']
        require(set(flags.values()) <= {'input', 'permanent', 'switch', 'consumable'}, key)
        for view in example['views']:
            require({view['from'], view['to']} <= nodes, (key, view))
            bilingual(view['cue'], key)
        arcs = unique(example['arcs'], key)
        used = set()
        points = set()
        for name, a in arcs.items():
            loc = (key, name)
            points.update([a['from'], a['to']])
            needed, forbidden, sets, clears = [set(a[k]) for k in ('need','forbid','set','clear')]
            for field in ('need', 'forbid', 'set', 'clear'):
                require(len(a[field]) == len(set(a[field])), loc)
            used.update(needed | forbidden | sets | clears)
            require(used <= flags.keys(), loc)
            require(not (needed & forbidden or sets & clears), loc)
            require(not any(flags[f] == 'input' for f in sets | clears), loc)
            require(not any(flags[f] == 'permanent' for f in clears), loc)
            require(not any(flags[f] == 'consumable' for f in sets), loc)
            require(a['from'] != a['to'] or sets or clears, loc)
            require(clears <= needed and sets <= forbidden, (loc, 'unguarded update'))
        require(points == nodes and used == flags.keys(), (key, 'nodes or flags'))
        checks = unique(example['checks'], key)
        require(checks, (key, 'no checks'))
        for test_id, test in checks.items():
            require(test_id.startswith(key + '.') and test_id not in results, test_id)
            bilingual(test['label'], test_id)
            require({test['start'], test['target']} <= nodes, test_id)
            require(set(test['given']) <= flags.keys() and
                    all(flags[k] in ('input', 'consumable') for k in test['given']), test_id)
            require(set(test['without'] + test['steps']) <= arcs.keys(), test_id)
            actual, witness = examine(example['arcs'], test)
            expected = test['expect']
            require(type(actual) is type(expected) and actual == expected,
                    (test_id, 'expected', expected, 'got', actual, 'witness', witness))
            results[test_id] = {'result': actual, 'steps': witness}
    return results
