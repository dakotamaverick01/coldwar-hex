"""The visual stage: light, sky, ground, crops, trees, camouflage, battle moments, weather per mission.
Called by tools/assemble_bridge_page.py as the last step; every edit fails loudly if its anchor has moved."""
import sys
S = ''
def rep(a, b, n=1):
    global S
    if S.count(a) < 1: sys.exit('NOT FOUND: ' + a[:90])
    S = S.replace(a, b, n)


def apply(page):
    """Runs tools/visual/edits.py (a plain list of rep(old, new) calls) over the assembled page."""
    global S
    S = page
    for f in ('tools/visual/edits.py', 'tools/visual/rich.py', 'tools/visual/film_edits.py'): exec(compile(open(f).read(), f, 'exec'), {'rep': rep})
    return S
