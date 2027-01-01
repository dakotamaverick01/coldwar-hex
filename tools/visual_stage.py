"""The visual stage: light, sky, ground, crops, trees, camouflage, battle moments, weather per mission.
Called by tools/assemble_bridge_page.py as the last step; every edit fails loudly if its anchor has moved."""
import re, sys
S = ''
def rep(a, b, n=1):
    global S
    if S.count(a) < 1: sys.exit('NOT FOUND: ' + a[:90])
    S = S.replace(a, b, n)


def sub(a, b):
    """Same, for a whole block found by a pattern."""
    global S
    S, n = re.subn(a, lambda m: b, S, count=1, flags=re.S)
    if n != 1: sys.exit('NOT FOUND: ' + a[:90])


def apply(page):
    """Runs tools/visual/edits.py (a plain list of rep(old, new) calls) over the assembled page."""
    global S
    S = page
    for f in ('tools/visual/edits.py', 'tools/visual/rich.py', 'tools/visual/aaa.py', 'tools/visual/winter.py', 'tools/visual/arid.py', 'tools/visual/heath.py', 'tools/visual/living.py', 'tools/visual/drive.py', 'tools/visual/boot.py', 'tools/visual/pyro.py', 'tools/visual/react.py', 'tools/visual/men.py', 'tools/visual/films.py', 'tools/visual/surfaces.py', 'tools/visual/dusk.py', 'tools/visual/guns.py', 'tools/visual/show.py', 'tools/visual/thrift.py'): exec(compile(open(f).read(), f, 'exec'), {'rep': rep, 'sub': sub})
    return S
