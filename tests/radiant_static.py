"""7d static verification, no browser rendering claims."""
from pathlib import Path
import json, re
r=Path(__file__).resolve().parents[1]
meta=json.loads((r/'src/passages.json').read_text()); names={m['name'] for m in meta}
for name in ['Case1_Calibrate','Case1_Modern','Case1_Mod_Naive','Case1_Mod_Cynic','Case1_End','Case1_Naive','Case1_Authority']:
    s=(r/'src/passages'/f'{name}.tw').read_text()
    assert 'ec-research-nav' in s
    for dest in ['Case1_Desk','Case1_Table','Case1_Library','Hub']:
        assert f'->{dest}]]' in s and dest in names
assert 'data-cx-panel="mind"' in (r/'src/passages/StoryCaption.tw').read_text()
assert "mind: ['Νοητικός Codex', function () { return setup.Motion.synthesis(); }]" in (r/'src/js/00_core.js').read_text()
css=(r/'src/story.css').read_text()
for c in ['#111b19','#1c2824','#344b40','#82917b','#b49a63','#d9bd87','#9abdb6','#fff0d2']:
    assert c in css
assert 'ec-reveal-caption 2s 13s both' in css and 'ec-skip-finish .01s 15s forwards' in css
assert 'prefers-reduced-motion:reduce' in css
assert 'nt-slot.ui-drop-hover' in css
assert 'ec-syn-node.is-lit .ec-node-halo{animation:ec-radiance-breath' in css
assert 'Νοητικός Codex' in (r/'index.html').read_text()
print('PASS: navigation, persistent overlay wiring, palette, 15s sequence, reduced-motion and drop cues (static)')
