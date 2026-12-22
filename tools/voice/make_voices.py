"""Records every line in lines.py with Google's Gemini voices, checks the words, adds the radio sound and packs one file per voice.

  python3 tools/voice/make_voices.py record [voice,voice]   raw recordings into WORK (only what is missing or whose words changed)
  python3 tools/voice/make_voices.py check                  a speech recognizer reads every recording back and lists the ones that sound wrong
  python3 tools/voice/make_voices.py pack                   assets/snd/voices/*.mp3 and data/voices.json (what the game loads)

Needs: numpy, scipy, soundfile, ffmpeg; faster-whisper for the check. Google key: in the header x-goog-api-key, added by the
cloud workspace (network secret for generativelanguage.googleapis.com), or in the environment variable GEMINI_API_KEY.
Each voice is designed once from its description ("how" in lines.py); its Google id is kept in WORK/voices.json, never in the repo."""
import base64, concurrent.futures as cf, hashlib, json, os, re, subprocess, sys, time, urllib.error, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lines import VOICES, jobs
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
WORK = os.environ.get("VOICE_WORK", "/tmp/voice-work")
API, MODEL = "https://generativelanguage.googleapis.com/v1beta/", "gemini-3.8-flash-tts"
CODE = {"English": "en-US", "German": "de-DE", "Russian": "ru-RU"}
QUIET = {"six", "bn", "bde", "arty", "scout1", "tow1", "guns1", "pilot1", "hog", "lp", "ctrl", "ru_air", "log1"}      # voices that never shout
HOT = {"contact", "contactTank", "lost", "fallback", "miss", "air", "spot", "dry"}
FIRE = {"fire", "fireTank", "missile", "kill", "killTank", "foot"}


def style(v, key):
    if key in HOT: return "tense and urgent, fast" if v in QUIET else "shouting, urgent, in danger"
    if key in FIRE: return "focused, clipped" if v in QUIET else "loud, excited, fast"
    if key is None: return "clear and brisk radio message"
    return "short radio reply"


def call(path, body):
    h = {"Content-Type": "application/json"}
    if os.environ.get("GEMINI_API_KEY"): h["x-goog-api-key"] = os.environ["GEMINI_API_KEY"]
    for n in range(7):
        try:
            return json.load(urllib.request.urlopen(urllib.request.Request(API + path, json.dumps(body).encode(), h), timeout=120))
        except urllib.error.HTTPError as e:
            msg = e.read().decode()[:600]
            if e.code in (429, 500, 502, 503) and n < 6 and "PerDay" not in msg: time.sleep(min(60, 4 * 2 ** n)); continue
            raise RuntimeError(f"{e.code} {msg}")
        except (TimeoutError, urllib.error.URLError):
            if n == 6: raise
            time.sleep(5)


def voice_ids(only):
    p = os.path.join(WORK, "voices.json"); ids = json.load(open(p)) if os.path.exists(p) else {}
    for v in only:
        d = VOICES[v]; tag = hashlib.md5(d["how"].encode()).hexdigest()[:8]
        if ids.get(v, {}).get("tag") == tag: continue
        woman = "woman" in d["how"]
        r = call("voices", {"store": True, "voice": {"model": MODEL, "type": "prompted", "display_name": v, "gender": "female" if woman else "male", "language_code": CODE[d["lang"]], "prompted": {"input": d["how"] + "."}}})
        ids[v] = {"id": r.get("id") or r["voice"]["id"], "tag": tag}; json.dump(ids, open(p, "w")); print("voice", v, flush=True)
    return ids


def audio_of(r):
    for s in r.get("steps", []):
        for c in s.get("content", []):
            if c.get("data"): return base64.b64decode(c["data"])
    raise RuntimeError("no audio: " + json.dumps(r)[:300])


def raw(name): return os.path.join(WORK, "raw", name + ".wav")


def record(only, again=()):
    os.makedirs(os.path.join(WORK, "raw"), exist_ok=True); ids = voice_ids(only); p = os.path.join(WORK, "said.json")
    said = json.load(open(p)) if os.path.exists(p) else {}
    todo = [j for j in jobs() if j[1] in only and (j[0] in again or not os.path.exists(raw(j[0])) or said.get(j[0]) != [j[2], ids[j[1]]["id"]])]
    def one(j):
        n, v, text, key, _ = j
        r = call("interactions", {"model": MODEL, "input": [{"type": "user_input", "content": [{"type": "text", "text": text, "annotations": [{"type": "speech_metadata", "style": style(v, key)}]}]}],
                                  "response_format": {"type": "audio"}, "generation_config": {"speech_config": [{"voice": ids[v]["id"]}]}})
        open(raw(n), "wb").write(audio_of(r)); said[n] = [text, ids[v]["id"]]
    bad = 0
    with cf.ThreadPoolExecutor(4) as ex:
        for i, f in enumerate(cf.as_completed({ex.submit(one, j): j for j in todo})):
            if f.exception(): bad += 1; print("FAILED", str(f.exception())[:200], flush=True)
            if i % 40 == 39: print(i + 1, "of", len(todo), flush=True); json.dump(said, open(p, "w"))
    json.dump(said, open(p, "w")); print("recorded", len(todo) - bad, "failed", bad)


def trimmed(name):
    import numpy as np, soundfile as sf
    x, sr = sf.read(raw(name), dtype="float32"); x = x if x.ndim == 1 else x.mean(1)
    w = sr // 50; e = np.sqrt(np.convolve(x * x, np.ones(w) / w, "same")); on = np.where(e > max(e.max() * 0.04, 1e-4))[0]
    return (x[max(0, on[0] - sr // 25):on[-1] + sr // 12] if len(on) else x), sr


def check():
    """-> names whose recording does not say the words, or is far too long"""
    from difflib import SequenceMatcher; from faster_whisper import WhisperModel; from scipy.signal import resample_poly
    m = WhisperModel("small", device="cpu", compute_type="int8", cpu_threads=4); bad = []
    norm = lambda s: re.sub(r"[^\w]", "", s.lower().replace("ё", "е"))
    for n, v, text, key, _ in jobs():
        if not os.path.exists(raw(n)): bad.append(n); print("MISSING", n); continue
        x, sr = trimmed(n); s, _i = m.transcribe(resample_poly(x, 16000, sr).astype("float32"), language=CODE[VOICES[v]["lang"]][:2], beam_size=2)
        got = " ".join(q.text for q in s).strip(); like = SequenceMatcher(None, norm(text), norm(got)).ratio(); sec = len(x) / sr
        if like < 0.7 or sec > 1.5 + len(text) / 9: bad.append(n); print(f"{n} {like:.2f} {sec:.1f}s | {text} | {got}", flush=True)
    json.dump(bad, open(os.path.join(WORK, "bad.json"), "w")); print(len(bad), "to look at")


def radio(x, sr, side, seed):
    """a voice over an old FM set: narrow, squashed, a little dirty, with a click of the key at both ends"""
    import numpy as np; from scipy.signal import butter, sosfilt
    r = np.random.default_rng(seed); lo, hi, dirt = (380, 2700, 0.030) if side == "SU" else (300, 3300, 0.014)
    band = butter(4, [lo, hi], "bandpass", fs=sr, output="sos"); x = sosfilt(band, x); x /= np.abs(x).max() + 1e-9
    w = int(sr * 0.03); e = np.sqrt(np.convolve(x * x, np.ones(w) / w, "same")) + 0.05; x = x / e ** 0.6; x = np.tanh(1.7 * x / np.abs(x).max())
    pre, post = int(sr * 0.09), int(sr * 0.13); y = np.concatenate([np.zeros(pre), x, np.zeros(post)]); hiss = sosfilt(band, r.normal(size=len(y))); hiss /= hiss.std(); y = sosfilt(band, y) + hiss * dirt
    tail = np.arange(int(sr * 0.05)); y[-len(tail):] += hiss[-len(tail):] * 0.13 * np.exp(-tail / (sr * 0.014)); y[:len(tail)] += hiss[:len(tail)] * 0.08 * np.exp(-tail / (sr * 0.006))
    f = int(sr * 0.004); y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f)
    return y / np.abs(y).max() * 0.8


def pack():
    out = os.path.join(ROOT, "assets", "snd", "voices"); os.makedirs(out, exist_ok=True); book = {"voices": {}, "say": {}}; blobs = {v: b"" for v in VOICES}
    for v, d in VOICES.items(): book["voices"][v] = {"side": d["side"], "types": d.get("types", []), "lines": {}}
    def mp3(j):
        x, sr = trimmed(j[0]); y = radio(x, sr, VOICES[j[1]]["side"], int(hashlib.md5(j[0].encode()).hexdigest()[:8], 16))
        return subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(sr), "-ac", "1", "-i", "-", "-ar", "24000", "-b:a", "32k", "-map_metadata", "-1", "-write_xing", "0", "-id3v2_version", "0", "-f", "mp3", "-"], input=y.astype("float32").tobytes(), capture_output=True, check=True).stdout
    J = [j for j in jobs() if os.path.exists(raw(j[0]))]
    with cf.ThreadPoolExecutor(4) as ex:
        for (n, v, text, key, screen), b in zip(J, ex.map(mp3, J)):
            at = [len(blobs[v]), len(b), n]; blobs[v] += b
            if key: book["voices"][v]["lines"].setdefault(key, []).append(at)
            else: book["say"][screen] = [v, at]
    for f in os.listdir(out): os.remove(os.path.join(out, f))
    for v, b in blobs.items():
        if not b: del book["voices"][v]; continue
        f = book["voices"][v]["file"] = f"{v}-{hashlib.md5(b).hexdigest()[:6]}.mp3"; open(os.path.join(out, f), "wb").write(b)      # the name changes with the content, so phones never play an old file
    json.dump(book, open(os.path.join(ROOT, "data", "voices.json"), "w"), ensure_ascii=False, separators=(",", ":"))
    print(len(J), "lines", sum(map(len, blobs.values())) // 1024, "KB", len(book["voices"]), "voices")


if __name__ == "__main__":
    os.makedirs(WORK, exist_ok=True); cmd = sys.argv[1]; only = sys.argv[2].split(",") if len(sys.argv) > 2 else list(VOICES)
    if cmd == "record": record(only)
    elif cmd == "again": record(list(VOICES), set(json.load(open(os.path.join(WORK, "bad.json")))))
    elif cmd == "check": check()
    elif cmd == "pack": pack()
