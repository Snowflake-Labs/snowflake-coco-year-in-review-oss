# Copyright 2026 Snowflake Inc.
# SPDX-License-Identifier: Apache-2.0
#
# Licensed under the Apache License, Version 2.0 (the "License");
# you may not use this file except in compliance with the License.
# You may obtain a copy of the License at
#
#     http://www.apache.org/licenses/LICENSE-2.0
#
# Unless required by applicable law or agreed to in writing, software
# distributed under the License is distributed on an "AS IS" BASIS,
# WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
# See the License for the specific language governing permissions and
# limitations under the License.

"""Original chiptune-house soundtrack for Year in Review, synthesized from scratch (no samples, no licensing).
128 BPM, 1 bar = 1.875 s. Usage: python3 music.py out.wav --bars 32 --hits 0,4,7.5,...  (hits = bar positions for sparkle accents)"""
import argparse, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, lfilter

ap = argparse.ArgumentParser()
ap.add_argument('out'); ap.add_argument('--bars', type=float, default=32); ap.add_argument('--hits', default='')
ap.add_argument('--drop', default='22')  # bars with no drums (breakdown)
a = ap.parse_args()

SR = 44100; BAR = 1.875; BEAT = BAR / 4; STEP = BEAT / 4
DUR = a.bars * BAR + 2.5
N = int(DUR * SR)
L = np.zeros(N); R = np.zeros(N)
rng = np.random.default_rng(3)
drop_bars = {int(x) for x in a.drop.split(',') if x}

def put(t0, sig, gain=1.0, pan=0.0):
    i = int(t0 * SR)
    if i >= N: return
    m = min(len(sig), N - i)
    L[i:i+m] += sig[:m] * gain * (1 - max(0, pan)); R[i:i+m] += sig[:m] * gain * (1 + min(0, pan))

hz = lambda m: 440 * 2 ** ((m - 69) / 12)
tt = lambda d: np.arange(int(d * SR)) / SR
lp = lambda x, f: lfilter(*butter(2, f / (SR / 2)), x)
hp = lambda x, f: lfilter(*butter(2, f / (SR / 2), btype='high'), x)

def kick():
    t = tt(0.3); ph = 2 * np.pi * np.cumsum(48 + 130 * np.exp(-t * 30)) / SR
    return np.tanh(np.sin(ph) * np.exp(-t * 9) * 1.6)
def clap():
    t = tt(0.22); n = hp(rng.standard_normal(len(t)), 1200)
    env = np.exp(-t * 22) + 0.6 * np.exp(-((t - 0.012) % 0.011) * 300) * (t < 0.035)
    return n * env * 0.5
def hat(o=False):
    t = tt(0.18 if o else 0.05); return hp(rng.standard_normal(len(t)), 7000) * np.exp(-t * (14 if o else 60))
def pulse(m, d, duty=0.25, vib=0.0):
    t = tt(d); f = hz(m) * (1 + vib * np.sin(2 * np.pi * 5.5 * t) * np.minimum(1, t * 4))
    ph = np.cumsum(f) / SR % 1
    env = np.minimum(1, t / 0.005) * np.exp(-t * 2.2) * np.minimum(1, (d - t) / 0.02)
    return np.where(ph < duty, 1.0, -1.0) * env
def tri(m, d):
    t = tt(d); ph = (hz(m) * t) % 1
    return (4 * np.abs(ph - 0.5) - 1) * np.minimum(1, t / 0.004) * np.minimum(1, (d - t) / 0.02)
def pad(ms, d):
    t = tt(d); s = sum(np.sin(2 * np.pi * hz(m) * (1 + dt) * t) for m in ms for dt in (-0.004, 0, 0.004))
    env = np.minimum(1, t / 0.25) * np.minimum(1, (d - t) / 0.3)
    side = 0.45 + 0.55 * np.minimum(1, (t % BEAT) / BEAT / 0.5)
    return lp(s * env * side, 1800) * 0.05
def bell(m, d=1.4):
    t = tt(d); return (np.sin(2 * np.pi * hz(m) * t) + 0.4 * np.sin(2 * np.pi * hz(m) * 3.01 * t) * np.exp(-t * 6)) * np.exp(-t * 3.2)
def riser(d):
    t = tt(d); n = rng.standard_normal(len(t))
    out = np.zeros_like(n)
    for k in range(8):  # stepped sweep
        sl = slice(k * len(t) // 8, (k + 1) * len(t) // 8); out[sl] = hp(n[sl], 800 + 1100 * k)
    return out * (t / d) ** 2 * 0.35

# C – G – Am – F, each one bar
CH = [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]]
BASS = [36, 43, 45, 41]
LEAD = [  # (step in bar 0-15, semitone, len steps), one 4-bar phrase
    [(0, 72, 2), (2, 76, 2), (4, 79, 3), (8, 76, 2), (10, 79, 2), (12, 84, 4)],
    [(0, 83, 3), (4, 79, 2), (6, 74, 2), (8, 79, 4), (12, 74, 2), (14, 76, 2)],
    [(0, 76, 2), (2, 72, 2), (4, 76, 3), (8, 81, 3), (12, 79, 2), (14, 76, 2)],
    [(0, 77, 3), (4, 81, 2), (6, 84, 2), (8, 81, 3), (12, 79, 4)],
]
bars = int(a.bars)
for b in range(bars):
    t0 = b * BAR; c = b % 4
    intro = b < 4; outro = b >= bars - 2; brk = b in drop_bars
    put(t0, pad([m + 12 for m in CH[c]], BAR), 1.0 if not intro else 1.3)
    if not intro and not outro and not brk:
        for q in range(4):
            put(t0 + q * BEAT, kick(), 0.55)
            put(t0 + q * BEAT + BEAT / 2, hat(o=(q % 2 == 1)), 0.08, 0.3)
            put(t0 + q * BEAT + BEAT / 4, hat(), 0.04, -0.3)
            put(t0 + q * BEAT + 3 * BEAT / 4, hat(), 0.04, -0.3)
        put(t0 + BEAT, clap(), 0.35); put(t0 + 3 * BEAT, clap(), 0.35)
        for s in range(0, 16, 2):  # bouncy octave bass
            put(t0 + s * STEP + STEP, lp(pulse(BASS[c] + (12 if s % 4 == 2 else 0), STEP * 1.6, 0.5), 900), 0.22)
        if b >= 6:  # lead enters
            for st, m, ln in LEAD[(b - 6) % 4] if b % 8 < 8 else []:
                put(t0 + st * STEP, pulse(m, ln * STEP, 0.25, 0.006), 0.06, 0.15)
                put(t0 + st * STEP + 3 * STEP, pulse(m, ln * STEP, 0.25), 0.02, -0.4)  # echo
    if intro or brk or outro:  # sparkly arp
        for s in range(0, 16, 2):
            put(t0 + s * STEP, tri(CH[c][(s // 2) % 3] + 24, STEP * 1.8), 0.05, 0.5 if s % 4 else -0.5)
    else:
        for s in range(0, 16, 1):
            if s % 3 == 0: put(t0 + s * STEP, tri(CH[c][(s // 3) % 3] + 24, STEP * 0.9), 0.025, 0.4)
    if b == 3 or (b + 1) in drop_bars or b + 1 in drop_bars: pass
put(3 * BAR, riser(BAR), 1.0)
for d in drop_bars: put(d * BAR, riser(BAR), 1.0)
for h in [float(x) for x in a.hits.split(',') if x]:
    put(h * BAR, bell(84), 0.08, -0.2); put(h * BAR + 0.06, bell(91), 0.05, 0.2)
# final ring
put(bars * BAR, pad([60, 64, 67, 72], 2.4), 2.0); put(bars * BAR, bell(84, 2.4), 0.12)

mix = np.stack([L, R], 1)
mix = np.tanh(mix * 1.6) / np.tanh(1.6)
mix /= np.max(np.abs(mix)) + 1e-9
mix *= 0.89
fade = int(1.2 * SR); mix[-fade:] *= np.linspace(1, 0, fade)[:, None]
wavfile.write(a.out, SR, (mix * 32767).astype(np.int16))
print('wrote', a.out, round(DUR, 2), 's')
