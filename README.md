<p align="center"><img src="docs/banner.svg" alt="Didactic AI Tools: learn AI by looking inside a real model" width="100%"></p>

<p align="center">
<img alt="no install" src="https://img.shields.io/badge/install-none-5fe08a">
<img alt="runs in the browser, no GPU needed" src="https://img.shields.io/badge/runs%20in-the%20browser-3a7bd5">
<a href="#languages"><img alt="10 languages" src="https://img.shields.io/badge/languages-10-f2a43a"></a>
<a href="https://aero-by-ai.github.io/Didactic-AI-Tools-Learn-AI/"><img alt="open it in the browser" src="https://img.shields.io/badge/open-online-5fe08a"></a>
<img alt="models: GGUF" src="https://img.shields.io/badge/models-GGUF-5fe08a">
<a href="https://www.paypal.com/donate?hosted_button_id=W2V4UD4SEXW6J"><img alt="donate with PayPal" src="https://img.shields.io/badge/donate-PayPal-0070ba?logo=paypal&logoColor=white"></a>
<a href="https://discord.gg/Xqzf6Md7jb"><img alt="chat on Discord" src="https://img.shields.io/badge/chat-Discord-5865f2?logo=discord&logoColor=white"></a>
</p>

Five interactive 3D pages for people who are starting to work with language models. They come loaded with data measured in real models, so you can explore right away, and two of them open a GGUF model from your own computer. Each page has short experiments: you look for something, find it, and read what it does and does not prove.

<p align="center"><img src="docs/lens.png" alt="The layer by layer reading page: bars show the probability of each candidate token at each of the 40 layers" width="100%"></p>
<p align="center"><sub>Which token would come out if the model stopped at each layer?</sub></p>

**[Open it in the browser](https://aero-by-ai.github.io/Didactic-AI-Tools-Learn-AI/)**, nothing to download.

[Why](#why) · [Quick start](#quick-start) · [The five pages](#the-five-pages) · [Open your own model](#open-your-own-model) · [How it works](#how-it-works) · [Limits](#limits) · [Credits](#credits)

<a id="about-the-method"></a>

## About the method: exploratory experimentation

The studies and tests in this repository are done by *exploratory experimentation*: they start from an initial concept, not from ready-made theory, and follow what the experiments show. You cannot reach a completely new place with a manual that already tells you what the road is like and how it works.

So you will find fanciful names and analogies inside scientific parts, sometimes for things that already have a technical name. The name shows how the idea was explored. What supports each result is the measurements, controls and limits written next to it.

## Why

- **Real data, not drawings.** The word vectors, the attention weights, the tensors and the layer readings come from Qwen4-35B-A3B and Qwen3-4B.
- **The real terms.** Head, query, key, GQA, residual stream, logit lens, with the formula and the tensor name in view. What you learn here is what you will find in papers and code.
- **What a measurement does not prove.** An attention weight is not an effect, and a probe that is right at layer 0 says little about the model. The experiments show both.

## Quick start

Open **[the online version](https://aero-by-ai.github.io/Didactic-AI-Tools-Learn-AI/)**. To have it on your computer:

1. Download the project: **Code → Download ZIP**, then unzip it. Or `git clone https://github.com/Aero-by-AI/Didactic-AI-Tools-Learn-AI`.
2. Open `index.html` in your browser.

That is all: no install, no server, no internet. You need a browser with WebGL2.

## Languages

[English](https://aero-by-ai.github.io/Didactic-AI-Tools-Learn-AI/?lang=en) · [中文](https://aero-by-ai.github.io/Didactic-AI-Tools-Learn-AI/?lang=zh) · [हिन्दी](https://aero-by-ai.github.io/Didactic-AI-Tools-Learn-AI/?lang=hi) · [Español](https://aero-by-ai.github.io/Didactic-AI-Tools-Learn-AI/?lang=es) · [العربية](https://aero-by-ai.github.io/Didactic-AI-Tools-Learn-AI/?lang=ar) · [Português](https://aero-by-ai.github.io/Didactic-AI-Tools-Learn-AI/?lang=pt) · [Deutsch](https://aero-by-ai.github.io/Didactic-AI-Tools-Learn-AI/?lang=de) · [Italiano](https://aero-by-ai.github.io/Didactic-AI-Tools-Learn-AI/?lang=it) · [Български](https://aero-by-ai.github.io/Didactic-AI-Tools-Learn-AI/?lang=bg) · [Hrvatski](https://aero-by-ai.github.io/Didactic-AI-Tools-Learn-AI/?lang=hr)

The list at the top of every page changes the language. The example sentences and the model's tokens stay as they were measured. No native speaker has reviewed the translations yet: if something sounds wrong, open an issue or fix the text in `js/lang/`.

## The five pages

### Words

<img src="docs/words.png" alt="The words page: about a thousand tokens as a 3D cloud, colored by group" width="100%">

1,160 tokens of Qwen3-4B as vectors, straight from the embedding table. Click one to see which tokens are really close to it, compare two 3D maps (t-SNE and PCA), and do sums such as king − man + woman. Experiments: one word with several tokens, across languages, the map is not the space, and what the famous sum really gives: over 30 sums the right word came first 0 times, and 15 times with the three words of the sum hidden.

### Attention

<img src="docs/attention.png" alt="The attention page: lines between the tokens of a sentence, and a map of layers and heads" width="100%">

The 160 attention heads of Qwen4-35B-A3B on one sentence. Click a token to see what it reads, and choose a head on the map. Experiments: causal mask, pronoun and antecedent, repeated token, relation between words, attention sink.

### Switch off a head

<img src="docs/heads.png" alt="The switch off a head page: the sentence, the 16 heads of one layer and the chance of each token of the answer, with one head off" width="100%">

The answer of Qwen4-35B-A3B to one sentence, with and without each of the 16 heads of its last attention layer. Click a head to switch it off and compare the chance of every token of the answer. Experiments: same text with other numbers, the largest change, one head less and more certainty, same reading with opposite effect.

### Tensors

<img src="docs/tensors.png" alt="The tensors page: the 36 layers of Qwen3-4B as a tower, with blocks sized by bytes" width="100%">

The 398 tensors of Qwen3-4B, with every block sized by its bytes. Open a layer, pick a tensor, read its shape and type, and see its weights as a relief. Experiments: where the bytes are, from id to vector, Q versus K, repeated structure.

### Layer by layer reading

The token that would come out if Qwen4-35B-A3B stopped at each of its 40 layers, on 32 passages, read in two ways: with the output of the model itself (logit lens) and with a linear map trained per layer (a relative of the tuned lens). Experiments: when the answer appears, two readings that disagree, a hit that means nothing, above the control.

## Open your own model

On the Words and Tensors pages, use **Choose file** and pick a `.gguf` from your computer. For a model split into parts, select all of them. Nothing is uploaded: the page reads the header and the parts it shows, straight from your disk, so a large file opens without being loaded into memory.

The weights are shown for F32, F16, BF16, Q8_0, Q4_0, Q4_K, Q5_K and Q6_K. For other types the Tensors page still shows shape, type and size. The Words page looks for the same words in the vocabulary of your model and makes the maps in the browser, in about 10 to 20 seconds.

## How it works

Plain HTML and JavaScript, with no library and no build step.

| File | What it is |
| --- | --- |
| `js/g3d.js` | A small WebGL2 engine: boxes, balls, shadow, orbit and picking |
| `js/gguf.js` | The GGUF reader and the decoder of the quantized formats |
| `js/quest.js` | The list of experiments |
| `js/lang.js`, `js/lang/` | The language list and one file of texts per language |
| `js/credits.js` | Who made it, on every page |
| `data/` | The measured data |
| `tools/build_tower.py` | Makes `data/tower.js` from a GGUF. Needs numpy and the `gguf-py` folder of [llama.cpp](https://github.com/ggml-org/llama.cpp) |
| `tools/build_words.py` | Makes `data/words.js` from a GGUF, with the same needs |
| `tests/index.html` | Open it in a browser to test the decoder |

**Where the data comes from:**

- **Words:** rows of `token_embd.weight` of the Q4_K_M file of Qwen3-4B-Instruct-2507. The closeness is the cosine in all 2,560 dimensions, kept for every pair in steps of 1/127. The sums in the last experiment were checked against the whole vocabulary of 151,936 tokens.
- **Attention:** the queries and keys of the 10 attention layers were captured in the running model, and the weights were recomputed from them.
- **Switch off a head:** each of the 16 heads of layer 39 was switched off in the running model, one at a time, and the answer was generated again, always taking the most likely token. No weight was changed, and a second run with nothing off gave the same numbers.
- **Tensors:** shape and type of every tensor of the Q4_K_M file of Qwen3-4B-Instruct-2507, plus one block of up to 24 × 24 weights per tensor.
- **Layer by layer reading:** the state after each layer was saved for 2,700 passages. The linear maps were trained on 2,071 and tested on 629, with no document in common. The control is the same training on shuffled pairs.

**Checked:** the decoder gives the same numbers as the official gguf-py in F16, Q8_0, Q4_0, Q4_K, Q5_K and Q6_K. In the 2.5 GB file, 52,192 weights over all 398 tensors matched, with a largest relative error of 0.0015%, which comes from the 16-bit storage of the comparison.

## Limits

- Words shows only the input table, where each token has one vector in any sentence. The words are mostly English, chosen by us, together with their close neighbors. The PCA map keeps 4.2% of the variation.
- The Attention, Switch off a head and Layer by layer pages show fixed examples. Typing a new sentence would mean running the model, and these pages do not do that.
- Switch off a head shows one sentence and one layer, with one head off at a time.
- Attention shows one sentence, in Portuguese. One sentence is not enough to say what a head does in general.
- The scripts that captured the attention and the layer states are not in this repository: they depend on the engine that ran the model.
- The IQ, Q2_K and Q3_K types are not decoded.
- **Not tested:** a BF16 file, a model split into parts on the Tensors page, Safari and Firefox.

## Credits

### Made by Josué Iñaki Pico (Aero-by-AI)

Created and maintained by [Josué Iñaki Pico (Aero-by-AI)](https://github.com/Aero-by-AI).

### From others

| Here | From |
| --- | --- |
| The models | [Qwen4-35B-A3B](https://huggingface.co/Qwen/Qwen4-35B-A3B) and [Qwen3-4B-Instruct-2507](https://huggingface.co/Qwen/Qwen3-4B-Instruct-2507) by Qwen; the Q4_K_M file is by [Unsloth](https://huggingface.co/unsloth) |
| The file format and the quantized types | [GGUF](https://github.com/ggml-org/ggml/blob/master/docs/gguf.md), from ggml and llama.cpp |
| Word sums | [Mikolov et al., 2013](https://aclanthology.org/N13-1090/); on hiding the input words, [Nissim et al., 2020](https://aclanthology.org/2020.cl-2.7/) |
| t-SNE | [van der Maaten and Hinton, 2008](https://jmlr.org/papers/v9/vandermaaten08a.html) |
| Logit lens | [nostalgebraist, 2020](https://www.lesswrong.com/posts/AcKRB8wDpdaN6v6ru/interpreting-gpt-the-logit-lens) |
| Tuned lens | [Belrose et al., 2023](https://arxiv.org/abs/2303.08112) |
| Switching heads off | [Michel et al., 2019](https://arxiv.org/abs/1905.10650) |
| Attention sink | [Xiao et al., 2023](https://arxiv.org/abs/2309.17453) |
| Math passages | [MATH](https://github.com/hendrycks/math), Hendrycks et al. |
| Code passages | Short excerpts of setuptools, Twisted, cloud-init, Pillow and PyYAML. See [NOTICE](NOTICE) |

## Other tools by Josué Iñaki Pico (Aero-by-AI)

- [live-weights](https://github.com/Aero-by-AI/live-weights): edit the weights of a model while it is running.
- [weight-shapes](https://github.com/Aero-by-AI/weight-shapes): see the weights of a model as shapes.
- [model-inspection](https://github.com/Aero-by-AI/model-inspection): read everything a GGUF file says about a model, and compare two files.
- [moe-scanner](https://github.com/Aero-by-AI/moe-scanner): look inside every expert of a GGUF model without loading it.
- [weight-edits](https://github.com/Aero-by-AI/weight-edits): the editing methods as a small numpy library.
- [model-debugger](https://github.com/Aero-by-AI/model-debugger): breakpoints for a language model that is already running.
- [partial-load](https://github.com/Aero-by-AI/partial-load): decide how much of a model is really loaded, while it runs.
- [eval-mutation](https://github.com/Aero-by-AI/eval-mutation): test your tests by damaging the model on purpose.
- [gguf-diff](https://github.com/Aero-by-AI/gguf-diff): what changed between two GGUF files, tensor by tensor.
- [layer-twins](https://github.com/Aero-by-AI/layer-twins): which experts of one layer match the experts of another, from the model file alone.
- [trail-map](https://github.com/Aero-by-AI/trail-map): how long each SSM head of a model tends to remember, from the model file alone.
- [part-cards](https://github.com/Aero-by-AI/part-cards): what each type of tensor reads, writes and computes, with the line of engine code that shows it.
- [weight-editor](https://github.com/Aero-by-AI/weight-editor): read and edit the weights of a language model while it runs.
- [agent-sandbox](https://github.com/Aero-by-AI/agent-sandbox): let the model work on its own weights inside a closed box, and undo everything at the end.

## Updates

- **27 Dec 2026:** New look on every page: a top bar to move between the pages and a clearer side column.
- **27 Dec 2026:** New page, Switch off a head: the answer with and without each head of one layer.
- **27 Dec 2026:** New page, Words: the embedding table as a 3D cloud.
- **27 Dec 2026:** 10 languages, an online version and the credits on every page.
- **27 Dec 2026:** First public version.

## Community

Questions, results and ideas are welcome on the [Live weights Discord](https://discord.gg/Xqzf6Md7jb).

## Support this project

Help me improve my lab, my experiments and these tools. Every donation goes to equipment, RAM and the electricity bill.

[![Donate with PayPal](https://img.shields.io/badge/Donate-PayPal-0070ba?style=for-the-badge&logo=paypal&logoColor=white)](https://www.paypal.com/donate?hosted_button_id=W2V4UD4SEXW6J)

**Bitcoin (BTC), Bitcoin network only:**

```
16RsnRRLSuAVhqcXRdu5DExvowZJoKYmBg
```

Send more than 0.000005 BTC: smaller amounts may not be credited.

**USDT, BNB Smart Chain (BEP20) only:**

```
0x4b8c1866b75fa5ce2c740e8a3137169c208a47a1
```

Send more than 0.01 USDT: smaller amounts may not be credited.

**USDT, Tron (TRC20) only:**

```
TPh1GhLk9bC9vWNHUDiBszjtZwGUcE8ZvG
```

Send more than 0.01 USDT: smaller amounts may not be credited.

## License

[MIT](LICENSE). Copyright (C) 2026 Josué Iñaki Pico (Aero-by-AI). The example data has excerpts of works by others, listed in [NOTICE](NOTICE).
