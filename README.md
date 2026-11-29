# TuneAtlas — an East Asian Pop Listening Experiment

This prototype lets a visitor edit an original eight-note motif, choose one of five song cases from the supplied song guide, and generate a short multi-track accompaniment inspired by selected arrangement features. The edited motif is rendered by the website as the lead melody; ACE-Step generates the backing layers.

## Five song cases

| Map case | Song / artist | Guide year | Generated accompaniment layers |
| --- | --- | ---: | --- |
| Hong Kong | 《狮子山下》 — Roman Tam | 1979 | Keyboard, bass, light drums, sustained strings |
| Taiwan | 《向前走》 — Lim Giong | 1990 | Electronic drums, bass, synth, rhythm guitar |
| Mainland China | 《一无所有》 — Cui Jian | 1986 | Rock drums, bass, electric rhythm guitar |
| Japan | 《上を向いて歩こう》 — Kyu Sakamoto | 1961 | Light swung drums, bass, piano/organ comping |
| South Korea | 《난 알아요》 — Seo Taiji and Boys | 1992 | Syncopated electronic drums, synth bass, synth, keyboard |

The supplied song guide is the initial source for these examples. Before presenting, verify dates, credits, musical descriptions and exact excerpts against the recordings and dependable sources. Each case is one recording, not a representative sound for an entire region. The prompts name arrangement traits for comparison; they do not ask the model to copy a commercial recording.

## Run the website

The website and its local bridge use only Python’s standard library.

1. Install ACE-Step 1.5 from its [official repository](https://github.com/ace-step/ACE-Step-1.5). From its project folder, start the REST API with `uv run acestep-api` (the repository also provides Windows API launch scripts). The default API address is `http://127.0.0.1:8001`.
2. In PowerShell, open this folder and run:

   ```powershell
   python server.py
   ```

3. Open `http://127.0.0.1:5173` in a browser. Do not double-click `index.html`; the browser needs the local bridge routes.
4. In the map, choose a case and select **Load ACE-Step Base model** if it is not already loaded. Then press **Generate with ACE-Step**.

The Base model is needed because ACE-Step’s LEGO mode adds an instrument layer to source audio and is documented as unavailable with the default Turbo model. Model downloads and loading time depend on the computer and network. The model is not bundled in this project. See the [official ACE-Step repository](https://github.com/ace-step/ACE-Step-1.5), [API guide](https://github.com/ace-step/ACE-Step-1.5/blob/main/docs/en/API.md), and [musician’s guide](https://github.com/ace-step/ACE-Step-1.5/blob/main/docs/en/ace_step_musicians_guide.md).

Optional settings:

- `ACESTEP_URL` changes the API address (default: `http://127.0.0.1:8001`).
- `ACESTEP_API_KEY` supplies an API key if enabled in ACE-Step.
- `TUNEATLAS_PORT` changes the website port (default: `5173`).

## What the audio does

The note editor renders the current eight-note motif as a simple sine-wave WAV and sends it to ACE-Step as source context. For each selected song case, the bridge asks ACE-Step LEGO to add the case's requested accompaniment tracks one at a time (for example, drums, bass, keyboard, and strings). The bridge mixes the returned stems into one accompaniment file, while the browser plays the current editable motif as the lead melody. This is a short, 20-second arrangement experiment, not a full-length song. The generated accompaniment is not guaranteed to follow the motif's pitches or rhythm exactly; compare what the model actually produces with the intended motif and reference traits. The browser demo button remains a separate, simple synthesized illustration.

Each preset is a small set of arrangement choices informed by one cited song, not an authentic or complete sound for its region. The model does not analyze the five commercial recordings directly, and the project does not upload those recordings. ACE-Step is asked to create new backing layers from the website's original motif and text descriptions.

The project does not include or upload recordings of the five commercial songs. If you want the audience to compare the original tracks, add only appropriately credited links or excerpts allowed by your course and venue requirements.

## Before the presentation

- Try the ACE-Step API and Base model on the exact computer and network you will use. Each case needs several sequential generation tasks, so allow enough time and prepare premixed audio backups.
- Prepare browser audio and screen-recording backups in case model generation takes too long.
- Confirm each track’s recording edition, release credits, exact timestamps, and course citation details.
- Listen critically to generated outputs. Explain which audible traits matched the prompt and which did not; do not label them as authentic regional styles.
- Complete the project’s AI-use declaration and tool log according to the assignment instructions.
