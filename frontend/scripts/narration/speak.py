"""Speak the lab narration clips with Kokoro. Run by make-narration.mjs.

    python speak.py <job.json>

The job names the voice, the speed and a list of {key, text, wav}. Each text is
spoken once and written as a 24 kHz mono WAV; the result file (job["result"])
gets, per key, the clip's length in ms and the phonemes the voice used, which
is how a mispronounced word is found without listening to every clip.

Needs a Python environment with `kokoro`, `torch` and `numpy`, and the
Kokoro-82M weights in the Hugging Face cache. Nothing is sent anywhere.
"""

import json
import sys
import warnings
import wave

import numpy as np

warnings.filterwarnings("ignore")

RATE = 24000
# Air after the last word, so the step does not end on a clipped syllable.
TAIL_SECONDS = 0.25


def main():
    job = json.load(open(sys.argv[1], encoding="utf-8"))
    import torch
    from kokoro import KPipeline

    device = "cuda" if torch.cuda.is_available() else "cpu"
    print(f"loading Kokoro on {device}, voice {job['voice']}", flush=True)
    pipeline = KPipeline(lang_code=job["voice"][0], repo_id="hexgrad/Kokoro-82M", device=device)

    result = {}
    for n, item in enumerate(job["items"], 1):
        audio, phonemes = [], []
        for piece in pipeline(item["text"], voice=job["voice"], speed=job["speed"], split_pattern=None):
            audio.append(piece.audio.detach().cpu().numpy())
            phonemes.append(piece.phonemes)
        x = np.concatenate(audio).astype(np.float64)
        # One level for every clip, so no step is louder than the last.
        peak = np.abs(x).max()
        if peak > 0:
            x = x * (0.85 / peak)
        x = np.concatenate([x, np.zeros(int(RATE * TAIL_SECONDS))])
        with wave.open(item["wav"], "wb") as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(RATE)
            w.writeframes((np.clip(x, -1, 1) * 32767).astype("<i2").tobytes())
        result[item["key"]] = {"ms": round(len(x) / RATE * 1000), "phonemes": " ".join(phonemes)}
        print(f"  {n}/{len(job['items'])} {item['key']} {result[item['key']]['ms']} ms", flush=True)

    json.dump(result, open(job["result"], "w", encoding="utf-8"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
