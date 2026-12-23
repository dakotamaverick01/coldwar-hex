/* ============================================================
   THE STORY ON THE BALTIC COAST: the scenes of chapter 2, battles ba to bd and the closing scene bend. Same form as tools/story.js, which shows them.
   Captain Holm, Danish army, grew up in Faxe. How it starts and ends fits the story of Hof: the tapes from the listening post, then Norway.
   Bornholm first, then Faxe Bay: both stood in the real Polish plans of the 1970s. The people and the war are invented.
   ============================================================ */
Object.assign(STORY, {
  ba: { lines: [['whitlow_calm', 'Captain Holm? Whitlow, at Hof. We have their orders on tape. Your beach is on the first page.'],
      ['holm_calm', 'They took Bornholm yesterday, so I believe you. My mother lives in Faxe. She will ask what time they are coming.'],
      ['holm_calm', 'Our boats are under the cliffs. Every ship they sink is one I never have to meet.']] },
  bb: { win: [['holm_calm', 'The navy did its part. I counted the masts this morning. There are fewer than they planned for.']],
    lose: [['holm_calm', 'Most of them got through. I can count them from my mother’s kitchen. She is making coffee.']],
    lines: [['holm_calm', 'I learned to swim off this beach. In October nobody goes in. Somebody should have told them.'],
      ['holm_calm', 'Hold the harbor, the beach houses and the station. The rest of Denmark is behind you.']] },
  bc: { win: [['holm_calm', 'They have a corner of the west beach, and that is all they have. My compliments to the tank crews.']],
    lose: [['holm_calm', 'They have the beach. We pushed them out of the harbor again, but only just.']],
    lines: [['holm_calm', 'Now they want the harbor. There is a ferry full of tanks out there, waiting for somebody to tie it up.'],
      ['holm_calm', 'My father loaded limestone on that quay for thirty years. I would blow it up myself before they get it.']] },
  bd: { win: [['holm_calm', 'We held it all day. In the night they came again, and we left. The quay did not survive us.']],
    lose: [['holm_calm', 'They have the harbor, and my mother’s house too. She left them a note on the kitchen table.']],
    lines: [['wendt_firm', 'They are waiting for a second fleet, Captain. I know the plan. You have today. Not more.'],
      ['holm_calm', 'The brigade is here, with tanks older than the boys who drive them. It is ten past nine. We go in.']] },
  bend: { win: [['holm_calm', 'The harbor is ours again, what is left of it. My mother is back. She has complained about the window.'],
      ['holm_calm', 'The second fleet turned around when it saw the smoke. Tell your colonel he knew the plan well.']],
    lose: [['holm_calm', 'Faxe is theirs. The road to Copenhagen is not. We are digging in at the next village.'],
      ['holm_calm', 'Their big ships are going past us now, out to the open sea. I stopped counting at twenty.']],
    lines: [['whitlow_tired', 'The tapes have a second page, Captain Holm. It is all about Norway.']] },
});
STORY_WHO.holm = ['Holm', 'Captain, Danish army'];
/* what the radio says on the result screen of the Danish battles */
const RADIO_DK = {
  sea_won: ['Boats are coming home. The fleet is smaller than it was.', 'Oil and wreckage all over the bay. Good shooting.'], sea_lost: ['They got through. We could not stop enough of them.', 'The bay is full of ships, and none of them are ours.'],
  battle_won: ['They are falling back to the water. Count your men and dig in.', 'Still here. Send ammunition, and coffee if there is any.', 'Quiet on the beach now. We are bringing in the wounded.'],
  battle_lost: ['We are out of the town. Meet at the farm on the Faxe road.', 'Too many of them. Pull back and keep the road open.', 'We have lost the beach road. Everybody back to the church.'],
};
