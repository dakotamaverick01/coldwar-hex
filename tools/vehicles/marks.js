/* Painted markings: name -> place in the 1024 x 1024 picture drawn by tools/visual/living.js [x, y, width, height].
   US bumper codes: left the battalion or squadron, right company and vehicle. Real formats and real units of the order of battle; the vehicle numbers are ours.
   The V-shaped marks of 1991 are left out on purpose. Leopards carry the iron cross and a Y number plate (number invented). */
const LV_MARKS = {};
['2-2 ACR', 'H-11', '3-35 AR', 'B-21', 'F-16', '1-54 IN', 'A-23', 'E-14', 'F-61', 'HQ-5', 'V-12', 'SPT-2 ACR', 'T-31', 'Y-482 713'].forEach((n, i) => { LV_MARKS[n] = [4 + (i % 2) * 512, 4 + (i >> 1) * 128, 490, 118]; });
LV_MARKS.star = [4, 900, 120, 120]; LV_MARKS.cross = [132, 900, 120, 120];
LV_MARKS['16 EN'] = [262, 900, 370, 118]; LV_MARKS['B-16'] = [642, 900, 370, 118];      // 16th Engineer Battalion
