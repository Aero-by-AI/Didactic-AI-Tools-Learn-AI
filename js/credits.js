/* Who made it: the line under the title and the Credits box, the same on every page. */
(function () {
  const ME = ['Josué Iñaki Pico (Aero-by-AI)', 'https://github.com/Aero-by-AI'], REPO = 'https://github.com/Aero-by-AI/Didactic-AI-Tools-Learn-AI';
  const Q4 = ['Qwen4-35B-A3B, Qwen', 'https://huggingface.co/Qwen/Qwen4-35B-A3B'], GGUF = ['GGUF, ggml / llama.cpp', 'https://github.com/ggml-org/ggml/blob/master/docs/gguf.md'];
  const USED = {
    attention: { m: [Q4], r: [['Attention sink: Xiao et al., 2023', 'https://arxiv.org/abs/2309.17453']] },
    heads: { m: [Q4], r: [['Are Sixteen Heads Really Better than One? Michel et al., 2019', 'https://arxiv.org/abs/1905.10650']] },
    tower: { m: [['Qwen3-4B-Instruct-2507, Qwen', 'https://huggingface.co/Qwen/Qwen3-4B-Instruct-2507'], ['Q4_K_M: Unsloth', 'https://huggingface.co/unsloth']], r: [GGUF] },
    lens: { m: [Q4], r: [['Logit lens: nostalgebraist, 2020', 'https://www.lesswrong.com/posts/AcKRB8wDpdaN6v6ru/interpreting-gpt-the-logit-lens'], ['Tuned lens: Belrose et al., 2023', 'https://arxiv.org/abs/2303.08112'], ['MATH: Hendrycks et al.', 'https://github.com/hendrycks/math']] },
    words: { m: [['Qwen3-4B-Instruct-2507, Qwen', 'https://huggingface.co/Qwen/Qwen3-4B-Instruct-2507'], ['Q4_K_M: Unsloth', 'https://huggingface.co/unsloth']], r: [['king − man + woman: Mikolov et al., 2013', 'https://aclanthology.org/N13-1090/'], ['Nissim et al., 2020', 'https://aclanthology.org/2020.cl-2.7/'], ['t-SNE: van der Maaten & Hinton, 2008', 'https://jmlr.org/papers/v9/vandermaaten08a.html']] }
  }[document.body.dataset.page];
  const link = ([t, u]) => { const a = document.createElement('a'); a.href = u; a.textContent = t; a.target = '_blank'; a.rel = 'noopener'; a.dir = 'ltr'; return a; };
  const line = (tag, cls, name, links) => { const p = document.createElement(tag); if (cls) p.className = cls; p.append(name + ' '); links.forEach((x, i) => p.append(i ? ' · ' : '', link(x))); return p; };
  document.querySelector('.stage header > div').append(line('p', 'made', TXT`Made by`, [ME]));
  const s = document.createElement('section'), h = document.createElement('h3'); s.className = 'credits'; h.textContent = TXT`Credits`;
  s.append(h, line('p', 'me', TXT`Made by`, [ME]), line('p', 'note', TXT`Models:`, USED.m), line('p', 'note', TXT`References:`, USED.r), line('p', 'note', TXT`Code and license:`, [['GitHub', REPO], ['MIT', REPO + '/blob/main/LICENSE']]));
  document.querySelector('aside').append(s);
})();
