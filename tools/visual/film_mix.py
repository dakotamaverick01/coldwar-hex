"""Joins filmed pieces (film_shoot.cjs) into one MP4 with the game's own sounds.
python3 tools/visual/film_mix.py out.mp4 piece_dir [piece_dir ...]      (needs ffmpeg and numpy; run from the repo root)"""
import json, subprocess, sys
import numpy as np
SR = 44100
out, dirs = sys.argv[1], sys.argv[2:]
cache = {}
def snd(name):
    if name not in cache:
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'assets/snd/{name}.mp3', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], stdout=subprocess.PIPE, check=True).stdout
        cache[name] = np.frombuffer(raw, np.float32)
    return cache[name]
def muffle(x, hz):                      # far sounds lose their highs
    if hz > 15000: return x
    F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(F / np.sqrt(1 + (f / hz) ** 4), len(x))
parts = [json.load(open(d + '/sound.json')) for d in dirs]
fps = parts[0]['fps']; total = sum(p['n'] for p in parts); N = int(total / fps * SR) + SR
mix = np.zeros((N, 2)); start = 0; voice = -9
for p in parts:
    t0 = start / fps
    for s in p['snd']:
        if s['n'].startswith('r_'):
            if t0 + s['t'] < voice: continue
            voice = t0 + s['t'] + len(snd(s['n'])) / SR + 1.2
        x = snd(s['n']); x = np.interp(np.arange(0, len(x), s['r']), np.arange(len(x)), x); x = muffle(x, s['f']) * s['v']
        i = int((t0 + s['t']) * SR); x = x[:max(0, N - i)]
        mix[i:i + len(x), 0] += x * np.cos((s['p'] + 1) * np.pi / 4) * 1.2; mix[i:i + len(x), 1] += x * np.sin((s['p'] + 1) * np.pi / 4) * 1.2
    start += p['n']
loops = [l or {} for p in parts for l in p['loops']]
for k in ('drive', 'engine', 'rain', 'birds', 'rotor'):
    v = np.array([l.get(k, 0) for l in loops], float)
    if not v.any(): continue
    v = np.convolve(np.pad(v, 6, 'edge'), np.ones(13) / 13, 'valid'); x = snd(k)[2200:-2600]
    g = np.interp(np.arange(N) / SR * fps, np.arange(len(v)), v); mix += (np.resize(x, N) * g)[:, None]
mix *= 0.9; mix = np.tanh(mix * 1.1) * 0.85; f = np.ones(N); e = int(total / fps * SR); f[e - SR:e] = np.linspace(1, 0, SR); f[e:] = 0; mix *= f[:, None]
lst = out + '.txt'
with open(lst, 'w') as h:
    for d, p in zip(dirs, parts):
        for i in range(p['n']): h.write(f"file '{d}/f{i:05d}.jpg'\nduration {1 / fps:.6f}\n")
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst, '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2', '-r', str(fps), '-c:v', 'libx264', '-crf', '20', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-t', f'{total / fps:.3f}', '-movflags', '+faststart', out], input=mix.astype(np.float32).tobytes(), check=True)
print(out, round(total / fps, 1), 'seconds, loudest', round(float(np.abs(mix).max()), 2))
