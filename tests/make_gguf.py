"""A small GGUF file with random weights, and the right answer for each format according to the official gguf-py.
usage: python tests/make_gguf.py GGUF_PY_FOLDER  ->  tests/data/toy.gguf, tests/data/decode.js"""
import json, struct, sys, types, importlib.util
from pathlib import Path
import numpy as np
G, OUT = Path(sys.argv[1]) / 'gguf', Path(__file__).parent / 'data'; OUT.mkdir(exist_ok=True)
pk = types.ModuleType('gguf'); pk.__path__ = [str(G)]; sys.modules['gguf'] = pk   # without __init__, which needs more packages
def mod(n):
    s = importlib.util.spec_from_file_location('gguf.' + n, G / (n + '.py')); m = importlib.util.module_from_spec(s); sys.modules['gguf.' + n] = m; s.loader.exec_module(m); return m
for n in ('constants', 'lazy'): mod(n)
Q = mod('quants'); K = sys.modules['gguf.constants'].GGMLQuantizationType
rng = np.random.default_rng(7); cases = []
for name in ('F16', 'Q8_0', 'Q4_0', 'Q4_K', 'Q5_K', 'Q6_K'):
    e, b = {'F16': (1, 2), 'Q8_0': (32, 34), 'Q4_0': (32, 18), 'Q4_K': (256, 144), 'Q5_K': (256, 176), 'Q6_K': (256, 210)}[name]
    raw = rng.integers(0, 256, (3 * 256 // e, b), dtype=np.uint8)
    for o in {'F16': [0], 'Q8_0': [0], 'Q4_0': [0], 'Q4_K': [0, 2], 'Q5_K': [0, 2], 'Q6_K': [208]}[name]:   # finite scales
        raw[:, o:o + 2] = rng.uniform(-2, 2, len(raw)).astype('<f2').view(np.uint8).reshape(-1, 2)
    want = (raw.view('<f2') if name == 'F16' else Q.dequantize(raw, K[name])).astype(np.float32).reshape(-1)
    cases.append(dict(type=name, bytes=raw.reshape(-1).tolist(), want=[float(x) for x in want]))
(OUT / 'decode.js').write_text('window.CASES = ' + json.dumps(cases) + ';', encoding='utf-8')
s = lambda t: struct.pack('<Q', len(t.encode())) + t.encode()
ts = [('token_embd.weight', [32, 60]), ('output_norm.weight', [32])]
for l in range(3): ts += [(f'blk.{l}.{n}.weight', d) for n, d in (('attn_q', [32, 32]), ('attn_k', [32, 16]), ('attn_v', [32, 16]), ('attn_output', [32, 32]), ('attn_norm', [32]), ('ffn_gate', [32, 64]), ('ffn_up', [32, 64]), ('ffn_down', [64, 32]))]
h = b'GGUF' + struct.pack('<IQQ', 3, len(ts), 3) + s('general.name') + struct.pack('<I', 8) + s('Test model') + s('x.block_count') + struct.pack('<II', 4, 3) + s('tokenizer.ggml.tokens') + struct.pack('<IIQ', 9, 8, 60) + b''.join(s('word%d' % i) for i in range(60))
off = 0; data = b''
for n, d in ts:
    x = rng.normal(0, .1, int(np.prod(d))).astype('<f4').tobytes(); h += s(n) + struct.pack('<I', len(d)) + struct.pack('<%dQ' % len(d), *d) + struct.pack('<IQ', 0, off); x += b'\0' * (-len(x) % 32); data += x; off += len(x)
(OUT / 'toy.gguf').write_bytes(h + b'\0' * (-len(h) % 32) + data); print('ok', len(cases), 'formats')
