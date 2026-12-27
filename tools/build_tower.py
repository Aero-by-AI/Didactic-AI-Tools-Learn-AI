"""Takes from a real GGUF what the Tensors page shows as its example: shape and type of every tensor, and one block of weights per tensor.
usage: python tools/build_tower.py MODEL.gguf GGUF_PY_FOLDER NAME  ->  data/tower.js
GGUF_PY_FOLDER is the gguf-py folder of llama.cpp. A block is 24 x 24 weights (up to 256 in a row for 1-D tensors), always from the start,
stored as int16 scaled by its largest value. Single-file models whose head counts are single numbers."""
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
ts = []
for _ in range(nt): n = text(); d = [u64() for _ in range(u32())]; ts.append((n, d, C.GGMLQuantizationType(u32()), u64()))
al = struct.unpack('<I', meta['general.alignment'])[0] if 'general.alignment' in meta else 32
base = -(-f.tell() // al) * al; out = []
for n, d, t, off in ts:
    e, b = C.GGML_QUANT_SIZES[t]; w, rows = d[0], int(np.prod(d[1:])) if len(d) > 1 else 1
    R, K = (min(24, rows), min(24, w)) if rows > 1 else (1, min(256, w)); v = []
    for r in range(R):
        f.seek(base + off + r * w // e * b); raw = np.frombuffer(f.read(-(-K // e) * b), np.uint8)
        v.append(np.asarray(Q.dequantize(raw, t), np.float32).reshape(-1)[:K])
    v = np.concatenate(v); top = float(np.abs(v).max()) or 1.0
    out.append([n, int(np.prod(d)) // e * b, d, t.name, top, base64.b64encode(np.round(v / top * 32767).astype('<i2').tobytes()).decode()])
arch = meta['general.architecture']; one = lambda k: struct.unpack('<I', meta[arch + '.attention.' + k])[0]
o = {'name': sys.argv[3], 'file': SRC.name, 'heads': {'q': one('head_count'), 'kv': one('head_count_kv')}, 'tensors': sorted(out)}
(HERE / 'data/tower.js').write_text('window.TOWER = ' + json.dumps(o, separators=(',', ':')) + ';\n', encoding='utf-8')
print(len(out), 'tensors', (HERE / 'data/tower.js').stat().st_size // 1000, 'kB', sorted({x[3] for x in out}))
