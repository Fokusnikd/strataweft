"""Embed the reviewed JSON in the standalone, read-only research index.

The two tags around the data delimit its only generated region. The document
and UI live in index.html. Running without --write checks for stale data.
"""
import argparse
import json
import sys

sys.dont_write_bytecode = True
from check import BASE, TOPICS, read, require, validate

OPEN = '<script type="application/json" id="library">\n'
END = '\n</script><!-- data-end -->'


def payload():
    report, results, _ = validate()
    require(report == read('coverage'), 'validate and refresh coverage first')
    documents = ('games patterns families decisions designers mechanisms readings fixtures '
                 'crosswalk probes vocabulary markers coverage').split()
    data = {name:read(name) for name in documents}
    data['records'] = [read(key) for key in TOPICS]
    data['results'] = results
    data['release'] = read('audit')['summary']
    # No input string can become a tag. External references are inert until clicked.
    return json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')


def update(path, write):
    original = path.read_text(encoding='utf-8')
    require(original.count(OPEN) == original.count(END) == 1, 'missing or duplicate data tags')
    header, content = original.split(OPEN)
    _, footer = content.split(END)
    expected = header + OPEN + payload() + END + footer
    if write and expected != original:
        path.write_bytes(expected.encode('utf-8'))
    require(path.read_text(encoding='utf-8') == expected, 'stale index, review changes before --write')
    print('OK index.html', len(expected.encode('utf-8')), 'UTF-8 bytes')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    use = parser.add_mutually_exclusive_group()
    use.add_argument('--write', action='store_true', help='replace only the embedded data in index.html')
    use.add_argument('--check', action='store_true', help='verify index.html, the default')
    update(BASE / 'index.html', parser.parse_args().write)
