"""Records the story scenes of tools/story.js and tools/story_baltic.js: one Google request per line, then assets/snd/story/<name>.mp3.

  python3 tools/voice/make_story.py [name,name]     only what is missing or whose words or voice changed; names force those lines again
  python3 tools/voice/make_story.py check           a speech recognizer reads every recording back

Needs what make_voices.py needs (Google key, ffmpeg; faster-whisper for the check). VOICE_WORK holds the raw recordings and voice ids
(project files story-settings/voices/). Google allows 100 requests a day per model, shared with make_voices.py; the day starts 08:00 UTC."""
import json, os, re, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import make_voices as m
OUT = os.path.join(m.ROOT, "assets", "snd", "story"); SAID = os.path.join(m.WORK, "story_said.json")
VOICES = {
  "sorokin": "Soviet army general in his mid fifties speaking fluent English with a clear Russian accent, low calm educated voice, courteous, unhurried, faintly amused, never raises his voice",
  "whitlow": "American cavalry captain in his early thirties, dry tired baritone, Pennsylvania accent, understated, speaking quietly to the people in the room",
  "wendt": "East German army colonel in his early fifties speaking good English with a clear Saxon German accent, a man, heavy slow bass voice, grave, exhausted, plain spoken",
  "holm": "Danish army captain of thirty-eight speaking good English with a clear Danish accent, soft light baritone, slow and dry, friendly, a countryman who is never in a hurry",
  "katrin": "Young East German woman, a nurse of twenty-four, speaking good English with a light German accent, warm clear voice, tired, brave, close to the telephone",
}
HOW = {"calm": "dry, quiet, a hint of humor", "tired": "weary, low", "hard": "low, controlled anger, brisk", "sure": "polite, calm, certain", "doubt": "slower, quiet, troubled", "refuses": "quiet, decided",
       "firm": "grave, steady", "grief": "slow, holding back grief", "work": "busy, clear, determined", "afraid": "worried, controlled, speaking quickly in a low chest voice"}
RADIO = "highpass=f=350,lowpass=f=3200,acompressor=threshold=-20dB:ratio=5"      # Sorokin comes over the radio
ROOM = "highpass=f=90"


def lines():
    src = open(os.path.join(m.ROOT, "tools", "story.js"), encoding="utf-8").read(); src = src[src.index("const STORY ="):src.index("const STORY_WHO")]
    more = open(os.path.join(m.ROOT, "tools", "story_baltic.js"), encoding="utf-8").read(); src += more[more.index("Object.assign(STORY"):more.index("STORY_WHO.holm")]
    js = src + ";const o=[];for(const id in STORY)for(const k of ['win','lose','lines'])(STORY[id][k]||[]).forEach((l,i)=>o.push([`${id}_${k}${i+1}`,l[0],l[1]]));console.log(JSON.stringify(o))"
    return json.loads(subprocess.check_output(["node", "-e", js]))


def record(again):
    os.makedirs(OUT, exist_ok=True); os.makedirs(m.WORK, exist_ok=True)
    for v, how in VOICES.items(): m.VOICES[v] = {"how": how, "lang": "English"}
    ids = m.voice_ids(list(VOICES)); said = json.load(open(SAID)) if os.path.exists(SAID) else {}; bad = 0
    for name, pic, text in lines():
        v, mood = pic.split("_"); mp3 = os.path.join(OUT, name + ".mp3"); mark = [text, mood, ids[v]["id"], m.SPEAK]
        if name not in again and said.get(name) == mark and os.path.exists(mp3): continue
        try:
            r = m.call("interactions", {"model": m.SPEAK, "input": [{"type": "user_input", "content": [{"type": "text", "text": text, "annotations": [{"type": "speech_metadata", "style": HOW[mood]}]}]}],
                                        "response_format": {"type": "audio"}, "generation_config": {"speech_config": [{"voice": ids[v]["id"]}]}})
        except Exception as e: bad += 1; print("FAILED", name, str(e)[:160], flush=True); continue
        wav = os.path.join(m.WORK, name + ".wav"); open(wav, "wb").write(m.audio_of(r))
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", wav, "-af", (RADIO if v == "sorokin" else ROOM) + ",loudnorm=I=-17:TP=-2", "-ac", "1", "-b:a", "56k", mp3], check=True)
        said[name] = mark; json.dump(said, open(SAID, "w"), ensure_ascii=False); print(name, flush=True)
    print("failed", bad)


def check():
    import numpy as np
    from difflib import SequenceMatcher
    for name, _, text in lines():
        p = os.path.join(OUT, name + ".mp3")
        if not os.path.exists(p): print("MISSING", name); continue
        raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", p, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"])
        s, info = m.ears().transcribe(np.frombuffer(raw, np.float32), language="en", beam_size=2); got = " ".join(q.text for q in s).strip()
        like = SequenceMatcher(None, m.norm(text), m.norm(got)).ratio()
        print(f"{'ok ' if like > 0.85 and info.duration < 2.5 + len(text) / 9 else 'BAD'} {name} {like:.2f} {info.duration:.1f}s" + ("" if like > 0.95 else f" | {text} | {got}"))


if __name__ == "__main__":
    a = sys.argv[1] if len(sys.argv) > 1 else ""
    check() if a == "check" else record(set(a.split(",")))
