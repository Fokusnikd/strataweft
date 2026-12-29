"""Maintainer import only. Standalone generator reads the checked-in result."""
from pathlib import Path
import json
import re

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'research/survey'
OUT = ROOT / 'skill/strataweft-2/assets'
CHAPTERS = ('technology', 'layers', 'settlements', 'architecture', 'complexes',
            'modern', 'society', 'mythology', 'beliefs', 'material')
# Game design choices in H. They are neither surveyed lengths nor a fixed historical calendar.
# silhouette, scale, street width, urban line, primary support, wall, cover, light, service, aperture,
# roof pitch, joint spacing, lining, emblem, storeys, threshold, patron, typological periods.
ROWS = """stone|Composite tools|knapping joint hearth|camp .78 1.6 foot pole clay thatch fire shared slit .91 2 fibre knot 1 apron band early
stores|Reserves & settlement|storage husbandry coiling platform|mound .83 1.9 shared post earth clay court shared slot .32 2.2 clay tally 1 sill household early,traditional
copper|Copper working|extraction account|kiln .88 2.1 contour pier clay thatch hearth separate slot .59 2.4 brick tool 1 step miners early,ancient
bronze|Alloys & exchange|alloy_trade casting cart|terrace .94 2.6 yard post brick tile court screened lintel .48 2.7 plaster seal 2 porch patrons ancient,regional
iron|Iron tools & repair|smelting rim|ridge 1 2.8 spine frame timber slate court side lintel .85 2.8 timber rim 2 gate guild ancient,traditional
works|Regional engineering|road_network concrete qanat|vault 1.14 3.7 axial pier stone tile clerestory separate arch .46 3.6 stone arch 2 portico works ancient,regional
craft|Craft & drives|frame vault mortise lime|steeple 1 2.5 contour brace stone slate lancet side arch 1.06 2.9 timber rosette 2 porch patrons medieval,traditional,regional
print|Reproduction & measure|movable_type instrument prototype|dome 1.12 3.1 court column plaster tile gallery arcade round .62 3.2 plaster dial 2 arcade college earlymodern,regional
industry|Machine power|factory steam coke|chimney 1.23 4.2 freight iron brick zinc clerestory yard arch .52 3.8 iron cog 2 loading works industrial
power|Electricity & standards|remote_power interchange steel_tower|stack 1.3 4.7 grid girder concrete zinc strip bay square .29 4.1 steel flash 3 loading utility industrial,interwar
automatic|Programmable operations|numerical robot programmable|shed 1.32 5.2 freight steel concrete steel monitor bay band .21 4.5 metal index 2 dock factory postwar,interwar
network|Computation & networks|data_centre distributed web|plant 1.43 5.8 grid truss alloy steel atrium ring screen .12 4.8 ceramic circuit 3 airlock operator contemporary,postwar
orbit|Orbital services|telemetry navigation orbital_print|module 1.25 4.6 ring shell ceramic alloy lamp paired porthole .23 3.4 metal orbit 2 airlock mission demonstrator,contemporary
autonomy|Self-maintaining systems|robot water_loop|nested 1.52 4.4 ring rib alloy ceramic well paired iris .39 4.2 ceramic node 3 lock steward demonstrator,contemporary
miracle|Beyond comprehension|distributed supply|needle 1.65 3.5 radial shell basalt alloy slit remote iris .78 4.8 glass eclipse 3 lock unknown demonstrator"""
PROPERTIES = ('silhouette scale streetWidth alignment support wall roof light service opening pitch '
              'bay lining emblem levels threshold patron periods').split()
RECEIVERS = dict(technology='skills', layers='fabric', settlements='land', society='authority',
                 mythology='account', beliefs='practice', material='object')
ROLES = dict(technology='capability', layers='transformation', settlements='constraint',
             society='institution', mythology='narrative', beliefs='analogy', material='trace')
LIMITS = {
    'technology': 'Единичная находка не доказывает массовое производство.',
    'layers': 'Для смены слоя требуется событие и предшественник.',
    'settlements': 'Уточнить рельеф, прежнюю границу и заказчика.',
    'society': 'Нужны участники, права и причина сохранения именно здесь.',
    'mythology': 'Сюжет даёт гипотезу для рассказа. Подтвердить факт отдельно.',
    'beliefs': 'У общины может отсутствовать культ. Сверить носителей и ограничения.',
    'material': 'Без общего заказа сходные вещи не обязаны иметь общий образец.'
}

def write(name, data):
    OUT.mkdir(exist_ok=True, parents=True)
    (OUT / (name+'.json')).write_bytes((json.dumps(data, ensure_ascii=False,
        separators=(',', ':') if name=='evidence' else None, indent=None if name=='evidence' else 2)+'\n').encode())

def table(file):
    lines=(SOURCE/file).read_text(encoding='utf-8-sig').splitlines()
    return [[v.strip() for v in l.strip().strip('|').split('|')] for l in lines if l.startswith('| ')]

def export():
    sources, cards={}, {}
    for chapter in CHAPTERS:
        def read(name):
            return json.loads((SOURCE/chapter/(name+'.json')).read_bytes())
        sources[chapter]=read('sources')
        for row in read('records'):
            key=row['id']
            assert key not in cards and all(k in sources[chapter] for k in row['sources'])
            effect=next((row[k] for k in ['form_ru','trace_ru','unlock_ru','carries_ru'] if k in row), row['fact_ru'])
            ruled=dict(role=ROLES.get(chapter,'typology'), receiver=RECEIVERS.get(chapter,row.get('scope')),
                limit=row.get('limit_ru') or row.get('requires_ru') or LIMITS.get(chapter),
                effect=effect, application='analogy' if 'scope' not in row else 'family')
            if row.get('evidence')=='demonstrator' or row['group']=='uncertain':
                ruled.update(role='hypothesis', limit='Проверить функцию и масштаб в конкретном рассказе. '+ruled['limit'])
            if chapter in LIMITS:
                ruled['boundary']=LIMITS[chapter]
            cards[key]=dict(chapter=chapter, use=ruled, **row)
    assert len(cards)==769 and sum(map(len,sources.values()))==647
    write('evidence',dict(cards=cards, sources=sources))
    profiles=[]
    for i, (spec,line) in enumerate(zip(ROWS.splitlines(), table('technology/README.md')[1:16],strict=True)):
        ident,en,refs,traits=spec.split('|')
        values=dict(zip(PROPERTIES,traits.split(),strict=True))
        for k in ('scale','streetWidth','pitch','bay','levels'):values[k]=float(values[k])
        values['periods']=values['periods'].split(',')
        profiles.append(dict(id=ident,ru=line[0],en=en,fiction=i>=13,
            requires=line[1], effect=line[2], limit=re.sub(r'\[([^]]+)\]\([^)]*\)',r'\1',line[3]),
            evidence=['tech.'+k for k in refs.split()], properties=values))
    for row in profiles:assert all(k in cards for k in row['evidence'])
    write('horizons',profiles)
    lenses=[]
    for row in table('dimensions.md'):
        if re.match(r'\d+\.',row[0]):
            n,name=row[0].split('. ',1)
            refs=re.findall(r'\[`([^`]+)`\]',row[3])
            assert all(k in cards for k in refs)
            lenses.append(dict(id=int(n),title=name,prompt=row[1],effect=row[2],evidence=refs))
    assert len(lenses)==84 and all(x['evidence'] for x in lenses)
    write('lenses',lenses)
    print(len(cards),'observations,',len(profiles),'horizons,',len(lenses),'lenses')

if __name__=='__main__':
    export()
