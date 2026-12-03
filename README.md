# TuneAtlas

**An interactive listening atlas for East Asian popular music**

TuneAtlas is a course project about how musical regionality is formed. It turns our research into an interactive listening and comparison experience: visitors can edit a short motif, explore five song cases, listen to reference recordings and AI arrangement experiments, and consider the limits of regional labels.

> TuneAtlas uses individual recordings as case studies. It does not claim that one song, instrument, or arrangement represents an entire region.

## Project questions

- Why might a melody sound connected to a particular place?
- How do musical features and cultural context shape that association?
- What assumptions or limits do regional labels carry?

The project treats regionality as an association shaped by sound, language, era, circulation, music industries, and cultural memory—not as a fixed musical essence.

## What visitors can explore

- **Overview:** introduces the project and its guiding questions.
- **Studio:** edit an eight-note motif, choose one of five song cases, and listen to the reference recording and arrangement experiments.
- **Case pages:** explore recording and release information, historical and cultural context, musical analysis, and selected arrangement cues.
- **Critical Thinking:** consider three limits of regional labels: one style standing for a whole region, confusing later representation with origin, and overseas naming shaping listeners’ associations.
- **Sources:** credits recordings, research, course materials, images, map data, and generative tools.

## Five song cases

| Region | Song | Artist | Arrangement cues used in the prototype |
| --- | --- | --- | --- |
| Hong Kong | “Below the Lion Rock” | Roman Tam | Cantopop ballad, steady pulse, sustained strings, gradual build |
| Taiwan | “Marching Forward” | Lim Giong | Electronic rock, repeating synth figure, forward-moving pulse |
| Mainland China | “Nothing to My Name” | Cui Jian | Rock-band drive, electric guitar, folk-like melodic color |
| Japan | “Ue o Muite Arukō” (“Sukiyaki”) | Kyu Sakamoto | Kayōkyoku, gentle swing, syncopation, keyboard and strings |
| South Korea | “I Know” | Seo Taiji and Boys | Early dance-pop, syncopation, electronic rhythm and synth texture |

These are selected examples for comparison, not comprehensive regional categories. The **Sources** page gives further context and references for each case.

## Two AI arrangement experiments

### Suno: prompt-based sketches

The project team generated five short instrumental sketches with Suno using text prompts based on selected arrangement cues from the case studies. The sketches are included as local audio files and can be compared with the reference recordings. Suno does not receive the website’s edited motif as a condition for these sketches.

### ACE-Step: accompaniment around the edited motif

ACE-Step uses the website’s edited eight-note motif as audio context. The local Python bridge sends the motif and case-specific text instructions to the ACE-Step API. ACE-Step then generates three accompaniment layers sequentially. The browser plays the selected extracted drum stem locally in sync with the motif and generated accompaniment.

This gives the project two different comparisons:

1. **Suno:** compare a prompt-inspired sketch with its reference recording.
2. **ACE-Step:** keep the motif as a shared starting point and compare accompaniment experiments across song cases.

The original reference recordings and extracted drum stems are not sent to ACE-Step. The model does not analyse or reproduce the commercial recordings directly.

## Run locally on Windows

The website and its Python bridge use only the Python standard library. ACE-Step 1.5 must be installed separately and is not included in this repository.

### 1. Start the ACE-Step API

Install ACE-Step 1.5 by following the [official repository instructions](https://github.com/ace-step/ACE-Step-1.5). During the initial setup, install its dependencies once from the ACE-Step folder:

```powershell
uv sync
```

After setup is complete, open a PowerShell window and start the API:

```powershell
Set-Location "C:\path\to\ACE-Step-1.5"
uv run --no-sync acestep-api
```

Replace the example path with your ACE-Step folder. `--no-sync` skips automatic dependency syncing; use it after the environment has been installed. The default API address is `http://127.0.0.1:8001`. Keep this PowerShell window open.

### 2. Start TuneAtlas

Open a second PowerShell window in this project folder and run:

```powershell
Set-Location "path\to\TuneAtlas"
python server.py
```

The server prints the local website address, normally `http://127.0.0.1:5173`. Keep this window open too.

### 3. Open the website and generate an arrangement

Open [http://127.0.0.1:5173](http://127.0.0.1:5173) in a browser. Do not open `index.html` directly; the website needs the local Python bridge to reach ACE-Step.

1. Open **Studio** and select a region on the map.
2. Edit the motif if desired, then open the song case.
3. Click **Generate with ACE-Step**. If the Base model is not loaded, the website requests it automatically before generation begins.
4. Wait for the three accompaniment layers to finish. The resulting preview combines them with the motif and the selected local drum stem.

The first model load can take time and may require model downloads. Generation is sequential, so allow time for all three layers. Use a computer and network where ACE-Step has already been installed and confirmed to run.

## Current implementation details and limits

- The website is served locally on port **5173**. The Python bridge connects it to the ACE-Step REST API on port **8001**.
- The browser creates a short audio context from the edited motif. ACE-Step receives that context and text instructions for each layer.
- ACE-Step currently generates three layers per case:

  | Case | Generated layers |
  | --- | --- |
  | Hong Kong | Keyboard, bass, strings |
  | Taiwan | Bass, synth, rhythm guitar |
  | Mainland China | Bass, guitar, percussion |
  | Japan | Bass, keyboard, strings |
  | South Korea | Bass, synth, keyboard |

- The extracted drum stems are local browser audio, not ACE-Step outputs. They are synchronised from the beginning of the audio preview.
- The current ACE-Step request uses the selected case’s BPM, a 4/4 time signature, C major, and a 20-second generation duration. These are generation settings, not guarantees that the model will follow the requested groove, harmony, or instrumentation exactly.
- The model can produce layers that sound generic, overly electronic, rhythmically misaligned, or weakly connected to the motif. The results are arrangement experiments, not authentic regional presets or reconstructions.
- The project presets are interpretations of selected cues from individual songs. They should not be used as evidence that a sound belongs exclusively to a region.

## Project files

```text
new version/
├── index.html              Website pages and content
├── styles.css              Layout, typography, and visual design
├── app.js                  Motif editor, map interaction, audio players, API requests
├── server.py               Local web server and ACE-Step API bridge
├── Five-song-analysis-and-website-copy.md
└── assets/
    ├── audio/               Reference audio, extracted drum stems, and Suno sketches
    └── covers/              Song-case cover images
```

## Configuration

Optional environment variables for `server.py`:

- `ACESTEP_URL` — ACE-Step API base URL (default: `http://127.0.0.1:8001`).
- `ACESTEP_API_KEY` — API key, if authentication is enabled in ACE-Step.
- `TUNEATLAS_PORT` — local website port (default: `5173`).

## Sources, AI use, and audio rights

The website’s **Sources** page lists the project’s research and media credits. Suno sketches were generated from prompts written by the project team. ACE-Step generates accompaniment layers from the website motif and text prompts. The team selected the song cases, prepared the listening analysis and arrangement cues, and is responsible for checking the final claims and audio.

This is a classroom project. Before making a public GitHub repository, confirm that you have permission to redistribute any commercial recordings, extracted stems, cover artwork, or other third-party assets included in `assets/`. Keep files private or replace them with properly licensed materials if redistribution is not permitted. All rights to the original music and artwork remain with their respective creators and rights holders.

## References

- [ACE-Step 1.5 repository](https://github.com/ace-step/ACE-Step-1.5)
- [ACE-Step API guide](https://github.com/ace-step/ACE-Step-1.5/blob/main/docs/en/API.md)
- [ACE-Step musician’s guide](https://github.com/ace-step/ACE-Step-1.5/blob/main/docs/en/ace_step_musicians_guide.md)
