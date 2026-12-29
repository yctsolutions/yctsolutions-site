"""Mix: looped instrumental intro under the narration, then chorus, then the song's own ending. python audio.py <voice> <out.wav>"""
import subprocess, sys, numpy as np
from pathlib import Path
here = Path(__file__).resolve().parent; SR = 48000; DUR = 62.6; b = 60 / 105
def load(f, ch):
    return np.frombuffer(subprocess.run(["ffmpeg","-v","error","-i",str(f),"-ac",str(ch),"-ar",str(SR),"-f","f32le","-"],capture_output=True,check=True).stdout,np.float32).reshape(-1,ch)
song = load(here / "../../audio/yct-theme.m4a", 2)
B = lambda k: .706 + k * b               # film time of beat k (same grid as index.html)
src = lambda n: 133.238 + n * b          # song time of beat n
mix = np.zeros((int(DUR * SR), 2)); X = .05
def place(t0, t1, s0, gain):             # song from s0 onto film t0..t1, short crossfade at each edge
    a = max(0, t0 - X); s = s0 - (t0 - a); n = int((min(DUR, t1) - a) * SR)
    seg = song[int(s * SR):int(s * SR) + n].astype(float).copy(); f = int(X * SR)
    if t0 > 0: seg[:f] *= np.linspace(0, 1, f)[:, None]
    seg[-f:] *= np.linspace(1, 0, f)[:, None]
    i = int(a * SR); mix[i:i + len(seg)] += seg * gain
LOW, HIGH = .55, .92
place(0, B(16), src(-228) - B(0), LOW); place(B(16), B(32), src(-228), LOW); place(B(32), B(43), src(-228), LOW)
place(B(43), B(76), src(-165), HIGH); place(B(76), DUR, src(33), HIGH)
n = int(.8 * SR); mix[-n:] *= np.linspace(1, 0, n)[:, None]
vo = np.zeros(len(mix))
for i, t in enumerate([.5, B(7) + .15, B(23) + .15, B(35) + .15]):
    w = load(here / f"build/nar/{sys.argv[1]}_{i}.wav", 1)[:, 0]; vo[int(t * SR):int(t * SR) + len(w)] += w
on = np.abs(vo) > .02; vo *= 10 ** (-17 / 20) / np.sqrt((vo[on] ** 2).mean())
q = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()))
m = mix.mean(1); print("music under voice dB rel. to voice: %.1f" % (q(m[on]) - q(vo[on])), "| chorus dB: %.1f" % q(m[int(30*SR):int(50*SR)]))
out = mix + vo[:, None]
subprocess.run(["ffmpeg","-v","error","-y","-f","f32le","-ar",str(SR),"-ac","2","-i","-","-af","alimiter=limit=0.84:level=false","-c:a","pcm_s16le",sys.argv[2]],input=out.astype(np.float32).tobytes(),check=True)
