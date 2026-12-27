"""Takes from a real GGUF what the Words page shows: about a thousand rows of token_embd.weight, how close they are and two 3D maps of them.
usage: python tools/build_words.py MODEL.gguf GGUF_PY_FOLDER NAME  ->  data/words.js
GGUF_PY_FOLDER is the gguf-py folder of llama.cpp. For models with a gpt2 style vocabulary. Needs numpy.
The closeness (cosine) of every pair is kept with a step of 1/127. The first map is PCA; the second is t-SNE, made here with a fixed seed."""
import base64, importlib.util, json, struct, sys, types
from pathlib import Path
import numpy as np

HERE, SRC, G = Path(__file__).resolve().parent.parent, Path(sys.argv[1]), Path(sys.argv[2]) / 'gguf'
pk = types.ModuleType('gguf'); pk.__path__ = [str(G)]; sys.modules['gguf'] = pk
def mod(n):
    s = importlib.util.spec_from_file_location('gguf.' + n, G / (n + '.py')); m = importlib.util.module_from_spec(s); sys.modules['gguf.' + n] = m; s.loader.exec_module(m); return m
C = mod('constants'); mod('lazy'); Q = mod('quants')
SZ = {0: 1, 1: 1, 2: 2, 3: 2, 4: 4, 5: 4, 6: 4, 7: 1, 10: 8, 11: 8, 12: 8}
f = open(SRC, 'rb')
u32 = lambda: struct.unpack('<I', f.read(4))[0]
u64 = lambda: struct.unpack('<Q', f.read(8))[0]
text = lambda: f.read(u64()).decode('utf-8', 'replace')
def val(t):
    if t == 8: return text()
    if t == 9:
        it, n = u32(), u64()
        return f.seek(SZ[it] * n, 1) and None if it in SZ else [val(it) for _ in range(n)]
    return f.read(SZ[t])
assert f.read(4) == b'GGUF'; u32(); nt, nk = u64(), u64(); meta = {}
for _ in range(nk): k = text(); meta[k] = val(u32())
ts = {}
for _ in range(nt): n = text(); d = [u64() for _ in range(u32())]; ts[n] = (d, C.GGMLQuantizationType(u32()), u64())
al = struct.unpack('<I', meta['general.alignment'])[0] if 'general.alignment' in meta else 32
base = -(-f.tell() // al) * al
(w, rows), t, off = ts['token_embd.weight']; e, b = C.GGML_QUANT_SIZES[t]; f.seek(base + off)
raw = np.frombuffer(f.read(w * rows // e * b), np.uint8).reshape(rows, -1); N = np.empty((rows, w), np.float32)
for i in range(0, rows, 8192): N[i:i + 8192] = Q.dequantize(raw[i:i + 8192], t).reshape(-1, w)
N /= np.linalg.norm(N, axis=1, keepdims=True).clip(1e-9)

# the text of each token: gpt2 vocabularies write every byte as one visible letter
bs = [*range(33, 127), *range(161, 173), *range(174, 256)]; cs = bs[:]; n = 0
for x in range(256):
    if x not in bs: bs.append(x); cs.append(256 + n); n += 1
U = {chr(c): x for x, c in zip(bs, cs)}
def plain(s):
    try: return bytes(U[c] for c in s).decode('utf-8')
    except (KeyError, UnicodeDecodeError): return None
D = [plain(s) for s in meta['tokenizer.ggml.tokens']]; I = {}
for i, s in enumerate(D):
    if s is not None: I.setdefault(s, i)

WORDS = {
    'animals': 'dog cat horse cow pig sheep goat lion tiger bear wolf fox rabbit mouse elephant monkey bird eagle duck chicken fish shark whale snake spider bee dragon',
    'places': 'France Paris Germany Berlin Italy Rome Spain Madrid Japan Tokyo China Beijing Russia Moscow England London Brazil Portugal Lisbon Greece Athens Egypt Cairo India Delhi Ireland Dublin Austria Vienna Poland Warsaw Canada Mexico Turkey',
    'colors': 'red blue green yellow black white orange purple pink brown gray rouge rot',
    'numbers': 'one two three four five six seven eight nine ten hundred thousand million first second third',
    'people': 'king queen man woman boy girl father mother brother sister son daughter uncle aunt husband wife prince princess actor actress nephew niece doctor teacher soldier König rei',
    'feelings': 'happy sad angry afraid love hate fear joy hope pain anger lonely proud tired calm',
    'food': 'bread cheese milk water wine beer coffee tea sugar salt rice meat apple banana lemon potato egg soup chocolate agua água Wasser',
    'body': 'head hand foot eye ear nose mouth heart blood bone skin finger leg arm hair',
    'actions': 'walk walked play played run ran eat ate go went see saw write wrote speak spoke think thought big bigger small smaller fast faster good better bad worse',
    'time': 'Monday Tuesday Friday Sunday January March July December day night week month year hour morning',
    'code': 'python Python java JavaScript function return class import string integer array loop print if else while true false null',
    'home': 'house door window table chair bed kitchen car road bridge school hospital bank river mountain sea sun moon star rain snow fire casa maison Haus'}
seed, cat = [], {}
for k, v in enumerate(WORDS.values()):
    for x in v.split():
        i = I.get(' ' + x)
        if i is not None and i not in cat: seed.append(i); cat[i] = k
code = list(WORDS).index('code'); more = {}
for r, i in enumerate(seed):
    s = N @ N[i]; c = 0
    for j in np.argsort(-s)[1:60]:
        x = D[j]
        if x is None or '\ufffd' in x or len(x) > 14 or not x.strip() or any(ord(q) < 32 for q in x) or (cat[i] != code and x[0] in '_-.(/,="') or (x.strip().isascii() and len(x.strip()) < 3): continue
        c += 1
        if c > 4: break
        if j not in cat: more.setdefault(int(j), cat[i])
ids = seed + list(more); cat.update(more); n = len(ids); X = N[ids]

def tsne(X, per=25, steps=900, seed=3):
    d = 2 - 2 * (X @ X.T); np.fill_diagonal(d, 0); P = np.zeros_like(d, np.float64)
    for i in range(len(X)):
        lo, hi, q = 0, np.inf, 1.0; di = np.delete(d[i], i).astype(np.float64)
        for _ in range(60):
            p = np.exp(-(di - di.min()) * q); p /= p.sum(); h = -(p * np.log(p.clip(1e-300))).sum()
            if abs(h - np.log(per)) < 1e-4: break
            if h > np.log(per): lo = q; q = q * 2 if hi == np.inf else (q + hi) / 2
            else: hi = q; q = (q + lo) / 2
        P[i, np.arange(len(X)) != i] = p
    P = ((P + P.T) / (2 * len(X))).clip(1e-12); Y = np.random.default_rng(seed).normal(0, 1e-2, (len(X), 3)); V = np.zeros_like(Y); g = np.ones_like(Y)
    for it in range(steps):
        s = (Y ** 2).sum(1); q = 1 / (1 + s[:, None] + s[None] - 2 * Y @ Y.T); np.fill_diagonal(q, 0)
        L = (P * (8 if it < 200 else 1) - (q / q.sum()).clip(1e-12)) * q; dY = 4 * (np.diag(L.sum(1)) - L) @ Y
        g = np.where(np.sign(dY) != np.sign(V), g + .2, g * .8).clip(.01); V = (.5 if it < 200 else .8) * V - 60 * g * dY; Y = Y + V; Y -= Y.mean(0)
    return Y
Z = X - X.mean(0); u, s, _ = np.linalg.svd(Z.astype(np.float64), full_matrices=False); pca = u[:, :3] * s[:3]; ts3 = tsne(X)
G8 = np.round(X @ X.T * 127).clip(-127, 127).astype(np.int8)
pack = lambda Y: base64.b64encode(np.round(Y / np.abs(Y).max() * 32767).astype('<i2').tobytes()).decode()

# word sums, on the whole vocabulary
fam = 'king queen uncle aunt brother sister father mother son daughter husband wife prince princess actor actress nephew niece boy girl'.split()
cap = 'Italy Rome Germany Berlin Spain Madrid Japan Tokyo China Beijing Russia Moscow England London Portugal Lisbon Greece Athens Egypt Cairo Ireland Dublin Austria Vienna Poland Warsaw'.split()
SUMS = [(a, 'man', 'woman', q) for a, q in zip(fam[::2], fam[1::2])] + [('Paris', 'France', c, q) for c, q in zip(cap[::2], cap[1::2])]
SUMS += [x.split() for x in ('walked walk play played', 'ran run eat ate', 'went go see saw', 'wrote write speak spoke', 'bigger big small smaller', 'faster fast big bigger', 'better good bad worse')]
raw = hid = 0
for x in SUMS:
    a, b_, c, q = (I[' ' + y] for y in x); s = N @ (N[a] - N[b_] + N[c]); raw += int(s.argmax()) == q; s[[a, b_, c]] = -9; hid += int(s.argmax()) == q
rg = np.random.default_rng(0).integers(0, rows, (50000, 2)); rnd = float((N[rg[:, 0]] * N[rg[:, 1]]).sum(1).mean())
o = {'name': sys.argv[3], 'dim': w, 'vocab': rows, 'cats': list(WORDS), 'words': [D[i] for i in ids], 'ids': [int(i) for i in ids], 'cat': [cat[i] for i in ids], 'seeds': len(seed),
     'random': round(rnd, 3), 'sums': [len(SUMS), raw, hid]}
sv = np.linalg.svd(Z.astype(np.float64), compute_uv=False); o['kept'] = round(float((sv[:3] ** 2).sum() / (sv ** 2).sum()), 4)
o.update(pca=pack(pca), tsne=pack(ts3), cos=base64.b64encode(G8[np.tril_indices(n, -1)].tobytes()).decode())
(HERE / 'data').mkdir(exist_ok=True); (HERE / 'data/words.js').write_text('window.WORDS = ' + json.dumps(o, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
g = X @ X.T; np.fill_diagonal(g, -1)
for nm, Y in (('pca', pca), ('tsne', ts3)):
    d = ((Y[:, None] - Y[None]) ** 2).sum(-1); np.fill_diagonal(d, 9e9); m = d.argmin(1); top = np.argsort(-g, 1)[:, :8]
    print(nm, 'nearest on the map is one of the 8 real ones: %.2f' % np.mean([m[i] in top[i] for i in range(n)]), 'median cosine %.2f' % np.median(g[range(n), m]))
print(n, 'words', {k: v for k, v in o.items() if k in ('kept', 'random', 'sums', 'seeds')}, (HERE / 'data/words.js').stat().st_size // 1000, 'kB')
