"""Small GGUF files for the "Q versus K" experiment: head counts and types that do not match the bytes.
usage: python tests/make_heads.py  ->  tests/data/heads_*.gguf"""
import struct
from pathlib import Path
OUT = Path(__file__).parent / 'data'
s = lambda t: struct.pack('<Q', len(t.encode())) + t.encode()
u = lambda k, v: s(k) + (struct.pack('<II', 4, v) if isinstance(v, int) else struct.pack('<IIQ', 9, 4, len(v)) + struct.pack('<%dI' % len(v), *v))
def make(name, q, kv, tq, tk, rows):                       # type 0 = F32, 1 = F16
    meta = [s('general.architecture') + struct.pack('<I', 8) + s('toy'), s('general.name') + struct.pack('<I', 8) + s(name)]
    if q is not None: meta.append(u('toy.attention.head_count', q))
    if kv is not None: meta.append(u('toy.attention.head_count_kv', kv))
    ts = [('token_embd.weight', [32, 64], 0)]
    for l in range(3): ts += [(f'blk.{l}.attn_q.weight', [32, 32], tq), (f'blk.{l}.attn_k.weight', [32, rows], tk), (f'blk.{l}.ffn_up.weight', [32, 64], 0)]
    h, data = b'GGUF' + struct.pack('<IQQ', 3, len(ts), len(meta)) + b''.join(meta), b''
    for n, d, t in ts:
        h += s(n) + struct.pack('<IQQIQ', 2, *d, t, len(data)); data += bytes(d[0] * d[1] * (4, 2)[t]); data += bytes(-len(data) % 32)
    (OUT / f'heads_{name}.gguf').write_bytes(h + bytes(-len(h) % 32) + data)
make('equal_other_type', 8, 8, 0, 1, 32)            # twice the bytes, nothing shared
make('gqa_same_bytes', 8, 4, 1, 0, 16)                   # same bytes, GQA of 2
make('no_count', 8, None, 0, 1, 32)
make('per_layer', 8, [8, 2, 0], 0, 0, 32)                 # the chosen layer decides
print('ok 4 files')
