/* ============================================================
   THE STORY IN ARCTIC NORWAY: the scenes of chapter 3, battles na to nd and the closing scene nend. Same form as tools/story.js, which shows them.
   Major Aamodt, Norwegian army, 49. True: in the autumn of 1944 the Germans burned Finnmark and northern Troms down to the Lyngen fjord and drove the people south,
   and Bardufoss has been an airfield since 1938. The people and the war are invented. Text only for now: mute = there are no recordings yet.
   ============================================================ */
Object.assign(STORY, {
  na: { mute: true, lines: [['whitlow_tired', 'Major Aamodt? Whitlow, at Hof. The second page of their orders is all yours.'],
      ['aamodt_calm', 'We noticed, Captain. They dropped on Evenes in the night. The runway is the first thing we need back.'],
      ['aamodt_calm', 'The Marines are in the air with nowhere to land. We go in from the south at first light.']] },
  nb: { mute: true, win: [['aamodt_calm', 'The Marines are here. They asked if it is always this cold. I said it is still autumn.']],
    lose: [['aamodt_hard', 'The runway is theirs. A few Marines came in by sea instead. It will have to do.']],
    lines: [['aamodt_calm', 'I was eight the last time an army came down this road. It burned every house behind it.'],
      ['aamodt_hard', 'They put us on a boat and sent us south. I came back the next summer. I am not leaving twice.']] },
  nc: { mute: true, win: [['aamodt_calm', 'We stopped them at Skibotn. So they sent a second division, and we made room.']],
    lose: [['aamodt_hard', 'Skibotn is gone. I could see the smoke from the road. I have seen it before.']],
    lines: [['aamodt_calm', 'At Oteren the road runs between the fjord and the mountain. We have been digging here for years.'],
      ['aamodt_hard', 'The bunkers are not finished. The mountain is. Let them drive in, then close the door.']] },
  nd: { mute: true, win: [['aamodt_calm', 'Their tanks are burning along the fjord. What is left of the column has reached the valley.']],
    lose: [['aamodt_hard', 'We hurt them, but the valley is theirs. They will be at the airfield before dark. So will we.']],
    lines: [['whitlow_calm', 'The tapes stop at Bardufoss, Major. There is no third page.'],
      ['aamodt_hard', 'It was ours in 1938, then it was German, then it was ours again. It stays that way.']] },
  nend: { mute: true, win: [['aamodt_calm', 'They have stopped at the fjord. The houses are dark, but every one of them is still there.'],
      ['aamodt_calm', 'I walked down the road this morning. Nobody was running.']],
    lose: [['aamodt_hard', 'The airfield is theirs. We are in the hills now, and they do not like the hills.'],
      ['aamodt_calm', 'But the people got out in time, all of them. We know how to come back. We have done it before.']],
    lines: [['whitlow_tired', 'The road to Plauen is open, Major. Colonel Wendt has already left.']] },
});
STORY_WHO.aamodt = ['Aamodt', 'Major, Norwegian army'];
/* what the radio says on the result screen of the Norwegian battles */
const RADIO_NO = {
  battle_won: ['They are going back up the road. Get the wounded inside, it is getting colder.', 'Quiet now. You can hear the snow.', 'Still here. Send ammunition and dry socks.'],
  battle_lost: ['We are off the road and into the birches. Meet at the next bridge.', 'Too many of them. Leave the wagons, take the skis.', 'They have the road. Everybody up the valley.'],
};
