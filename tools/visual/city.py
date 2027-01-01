# ================= THE GROUND BETWEEN HOF'S HOUSES (1 Jan 2027): lawns and gardens in patches, darker streets (cLawn and cW in ground.glsl). City maps only =================
rep("      ${GLSL_GROUND_DETAIL}`);", "      ${GLSL_GROUND_DETAIL.replace('CITYMAP', CITY ? '1.0' : '0.0')}`);")
rep("  if (WINTER) for (const n of ['bale_round'", "  if (CITY) for (const n of ['bale_round', 'bale_stack', 'trough', 'raised_hide']) if (spots[n]) spots[n] = spots[n].filter((s) => cityAt(s[0], s[1]) < 0.15);      // no farm things between the houses of a city\n  if (WINTER) for (const n of ['bale_round'")
