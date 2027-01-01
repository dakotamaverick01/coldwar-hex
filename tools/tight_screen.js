/* ============================================================
   THE SAME BATTLE SCREEN, TIGHTER (the owner, 1 Jan 2027: "Instead of dramatically changing the UI can we just tighten it up").
   Every box and button keeps its side of the screen; only the empty space goes. Loaded last, so these rules win. Buttons stay at least 44 px high.
   Top: Turn and Pause share one row, the goals are one panel instead of a stack, "Now" stands on the line it belongs to. Bottom: lower card, Next and End turn closer to the edge.
   ============================================================ */
document.head.appendChild(Object.assign(document.createElement('style'), { textContent: `
#gTurn { left:8px; top:calc(env(safe-area-inset-top,0px) + 6px); height:44px; box-sizing:border-box; padding:5px 9px; border-left-width:5px; white-space:nowrap; }
#gPause { top:calc(env(safe-area-inset-top,0px) + 6px); }
#gAir { left:8px; top:calc(env(safe-area-inset-top,0px) + 54px); padding:0 12px; }
#gQuay { left:8px; padding:0 12px; }
#gTutSkip { left:8px; top:calc(env(safe-area-inset-top,0px) + 54px); min-height:44px; }
#gObj { right:8px; top:calc(env(safe-area-inset-top,0px) + 6px); max-width:calc(100vw - 196px); flex-flow:row wrap; justify-content:flex-start; gap:0 9px; align-items:center; box-sizing:border-box; padding:3px 8px; background:var(--af-paper); border:1.5px solid var(--af-edge); border-radius:4px; box-shadow:0 2px 6px rgba(18,22,14,.28); }
#gObj:empty { display:none !important; }
#gObj div { background:none; border:0; box-shadow:none; padding:0; font-size:12px; line-height:17px; -webkit-backdrop-filter:none; backdrop-filter:none; }
#gObj .win { flex:0 0 100%; } #gObj i { margin-right:4px; }
#gNow { left:8px; right:8px; padding:6px 9px; font-size:15px; line-height:1.28; } #gNow small { display:inline; margin-right:3px; }
#gCard { left:8px; right:8px; bottom:calc(env(safe-area-inset-bottom,0px) + 56px); padding:0 7px; } #gCard .hd { min-height:42px; padding:3px 2px; } #gCard .cmds { padding-bottom:6px; } #gCard .l3 { padding:3px 2px 5px; } #gTeam { top:1px; }
#gEnd, #gNext, #gUndo, #gFast, #gCine, #gSnd { min-height:44px; bottom:calc(env(safe-area-inset-bottom,0px) + 6px); } #gEnd { right:8px; } #gNext, #gFast, #gCine { left:8px; }
#gRep { left:8px; right:8px; bottom:calc(env(safe-area-inset-bottom,0px) + 56px); } #gLes { left:8px; right:8px; padding:8px 10px; }
#gRep button small { font-size:12px; }` }));
/* Pause stands right beside the turn, however wide that is */
function tightHud() { const r = gTurn.getBoundingClientRect(); if (r.width) document.getElementById('gPause').style.left = Math.round(r.right + 5) + 'px'; }
