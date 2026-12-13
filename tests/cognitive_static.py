"""Static source/build assertions (not a browser test)."""
from pathlib import Path
import re,json,xml.etree.ElementTree as ET,html
r=Path(__file__).resolve().parents[1]
meta=json.loads((r/'src/passages.json').read_text()); names=[m['name'] for m in meta]; assert len(names)==len(set(names)); assert len({m['pid'] for m in meta})==len(names)
source=(r/'src/js/70_cognitive.js').read_text(); figures=json.loads(re.search(r'var figures = (.*);\n',source).group(1)); assert set(figures)=={'becoming','map'}
for key,value in figures.items():
 node=ET.fromstring(value); assert node.tag=='{http://www.w3.org/2000/svg}svg'; assert node.get('viewBox'); assert node.get('role')=='img'
for name,key in [('Start','becoming'),('Mind_Codex','map')]:
 s=(r/'src/passages'/f'{name}.tw').read_text(); assert ('<<epistemicsynthesis>>' if name=='Mind_Codex' else f'<<cognitivefigure "{key}">>') in s
 for dest in re.findall(r'->([^\]]+)\]\]',s): assert dest in names,dest
 assert f'name="{name}"' in (r/'index.html').read_text()
assert 'Mind_Codex' in (r/'src/passages/Hub.tw').read_text()
assert 'tool_galileo_calibration' in (r/'src/js/00_core.js').read_text()
print('PASS: unique passages, XML/SVG, macro references, link destinations, build, tool reference')
