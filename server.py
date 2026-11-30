"""Local TuneAtlas web server and ACE-Step REST API bridge.

Run this file after ACE-Step's API is running on localhost:8001.
No third-party Python packages are needed for the bridge itself.
"""

from __future__ import annotations

import json
import io
import math
import os
import struct
import sys
import threading
import time
import uuid
import wave
from array import array
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import quote, urlparse
from urllib.request import Request, urlopen


ROOT = Path(__file__).resolve().parent
API_BASE = os.environ.get("ACESTEP_URL", "http://127.0.0.1:8001").rstrip("/")
API_KEY = os.environ.get("ACESTEP_API_KEY", "")
PORT = int(os.environ.get("TUNEATLAS_PORT", "5173"))
SAMPLE_RATE = 22050
MAX_SECONDS = 20
JOBS: dict[str, dict] = {}
LOCK = threading.Lock()

CASES = {
    "mainland": {
        "layers": [
            {"track": "drums", "prompt": "Driving steady Chinese rock drum kit, firm kick and snare, persistent backbeat, raw live-band energy. Rhythm accompaniment only; no vocals or lead melody."},
            {"track": "bass", "prompt": "Electric bass guitar locking to a persistent rock pulse, simple grounded root movement, raw band texture. Bass accompaniment only; no vocals or lead melody."},
            {"track": "guitar", "prompt": "Gritty amplified electric rhythm guitar, driving repeated rock pulse, subtle pentatonic folk-like color without quoting a known tune. Rhythm accompaniment only; no vocals or lead melody."},
            {"track": "percussion", "prompt": "Raw supporting hand percussion and accented hits reinforcing a driving Chinese rock pulse without adding a lead melody. Percussion accompaniment only; no vocals."},
        ],
    },
    "hongkong": {
        "layers": [
            {"track": "keyboard", "prompt": "Gentle Cantopop ballad piano/keyboard chordal support in a steady 4/4 pulse, warm and restrained. Harmony accompaniment only; no vocals or lead melody."},
            {"track": "bass", "prompt": "Warm, steady electric bass supporting a lyrical Cantonese pop ballad, simple four-beat movement. Bass accompaniment only; no vocals or lead melody."},
            {"track": "drums", "prompt": "Soft restrained pop-ballad percussion, steady four-beat pulse, gentle cymbal texture, gradual dynamic lift. Rhythm accompaniment only; no vocals or lead melody."},
            {"track": "strings", "prompt": "Warm sustained string ensemble with restrained rising phrases and a gradual build, supporting a lyrical Cantopop ballad. String accompaniment only; no vocals or lead melody."},
        ],
    },
    "taiwan": {
        "layers": [
            {"track": "drums", "prompt": "Energetic electronic-rock dance beat with a firm kick, crisp snare and persistent forward motion. Drum accompaniment only; no vocals or lead melody."},
            {"track": "bass", "prompt": "Repetitive electric bass ostinato locked to an electronic dance-rock groove, urban and forward-driving. Bass accompaniment only; no vocals or lead melody."},
            {"track": "synth", "prompt": "Bright analog synthesizer repeating figure, electronic-rock texture and insistent forward-moving pulse. Synth accompaniment only; no vocals or lead melody."},
            {"track": "guitar", "prompt": "Tight electric rhythm guitar accents supporting a Taiwanese-language electronic-rock dance groove, repetitive and propulsive. Rhythm accompaniment only; no vocals or lead melody."},
        ],
    },
    "japan": {
        "layers": [
            {"track": "drums", "prompt": "Light brushed jazz-pop drum groove with gentle swing and subtle syncopation, soft cymbal and snare, buoyant but restrained. Drum accompaniment only; no vocals or lead melody."},
            {"track": "bass", "prompt": "Warm upright-style bass supporting a light swung kayokyoku pop arrangement, simple walking or gently pulsing notes. Bass accompaniment only; no vocals or lead melody."},
            {"track": "keyboard", "prompt": "Warm piano and organ comping with light jazz-influenced syncopation, elegant gentle swing and a buoyant pulse. Keyboard accompaniment only; no vocals or lead melody."},
            {"track": "strings", "prompt": "Light warm string ensemble sustaining gentle phrases behind a buoyant Showa kayokyoku arrangement. String accompaniment only; no vocals or lead melody."},
        ],
    },
    "korea": {
        "layers": [
            {"track": "drums", "prompt": "Early-1990s New Jack Swing inspired electronic drum groove, tight syncopated kick and snare, swung hi-hats, energetic dance-pop pulse. Drum accompaniment only; no vocals or lead melody."},
            {"track": "bass", "prompt": "Bouncy syncopated synth bass line locked to an early-1990s New Jack Swing dance-pop groove. Bass accompaniment only; no vocals or lead melody."},
            {"track": "synth", "prompt": "Bright early-1990s digital synth chords and short rhythmic stabs, syncopated dance-pop texture. Synth accompaniment only; no vocals or lead melody."},
            {"track": "keyboard", "prompt": "Rhythmic keyboard comping with syncopated accents supporting an early-1990s Korean dance-pop groove. Keyboard accompaniment only; no vocals or lead melody."},
        ],
    },
}


def api_headers(content_type: str | None = None) -> dict[str, str]:
    headers = {}
    if content_type:
        headers["Content-Type"] = content_type
    if API_KEY:
        headers["Authorization"] = f"Bearer {API_KEY}"
    return headers


def api_json(path: str, payload: dict | None = None, timeout: int = 30):
    url = API_BASE + path
    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    request = Request(url, data=data, headers=api_headers("application/json" if data else None), method="POST" if data else "GET")
    with urlopen(request, timeout=timeout) as response:
        return json.loads(response.read().decode("utf-8"))


def note_frequency(name: str) -> float:
    names = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}
    letter, octave = name[0], int(name[1:])
    midi = 12 * (octave + 1) + names[letter]
    return 440.0 * (2.0 ** ((midi - 69) / 12.0))


def make_motif_wav(notes: list, tempo: int, destination: Path) -> None:
    """Render the edited motif as a simple sine lead for LEGO audio context."""
    beat_seconds = 60.0 / max(40, min(220, int(tempo)))
    clean = []
    for item in notes[:16]:
        pitch = str(item.get("pitch", "C4"))
        if len(pitch) >= 2 and pitch[0] in "ABCDEFG" and pitch[1:].isdigit():
            length = max(0.25, min(4.0, float(item.get("length", 1))))
            clean.append((note_frequency(pitch), length * beat_seconds))
    if not clean:
        clean = [(note_frequency(p), beat_seconds) for p in ["C4", "D4", "E4", "G4", "E4", "D4", "C4", "G3"]]

    total_frames = SAMPLE_RATE * MAX_SECONDS
    samples = [0] * total_frames
    cursor = 0
    while cursor < total_frames:
        for frequency, duration in clean:
            frames = max(1, int(duration * SAMPLE_RATE))
            stop = min(total_frames, cursor + frames)
            note_frames = stop - cursor
            attack = max(1, int(SAMPLE_RATE * 0.018))
            release = max(1, int(SAMPLE_RATE * 0.045))
            for offset, frame in enumerate(range(cursor, stop)):
                envelope = min(1.0, offset / attack, max(0.0, (note_frames - offset) / release))
                value = int(9500 * envelope * math.sin(2 * math.pi * frequency * offset / SAMPLE_RATE))
                samples[frame] = max(-32767, min(32767, value))
            cursor = stop
            if cursor >= total_frames:
                break

    with wave.open(str(destination), "wb") as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(SAMPLE_RATE)
        wav.writeframes(b"".join(struct.pack("<h", sample) for sample in samples))


def make_multipart(fields: dict[str, str], file_name: str, file_bytes: bytes):
    boundary = "----TuneAtlas" + uuid.uuid4().hex
    chunks = []
    for key, value in fields.items():
        chunks.extend([
            f"--{boundary}\r\n".encode(),
            f'Content-Disposition: form-data; name="{key}"\r\n\r\n'.encode(),
            str(value).encode("utf-8"), b"\r\n",
        ])
    chunks.extend([
        f"--{boundary}\r\n".encode(),
        f'Content-Disposition: form-data; name="src_audio"; filename="{file_name}"\r\n'.encode(),
        b"Content-Type: audio/wav\r\n\r\n", file_bytes, b"\r\n",
        f"--{boundary}--\r\n".encode(),
    ])
    return b"".join(chunks), f"multipart/form-data; boundary={boundary}"


def unwrap_data(response):
    return response.get("data", response) if isinstance(response, dict) else response


def get_model_names(response) -> list[str]:
    data = unwrap_data(response)
    rows = data.get("models", []) if isinstance(data, dict) else data if isinstance(data, list) else []
    return [str(row.get("name", "")) if isinstance(row, dict) else str(row) for row in rows]


def extract_audio_path(query_response, task_id: str) -> str:
    data = unwrap_data(query_response)
    rows = data if isinstance(data, list) else data.get("data", []) if isinstance(data, dict) else []
    row = next((item for item in rows if item.get("task_id") == task_id), rows[0] if rows else {})
    result = row.get("result", [])
    if isinstance(result, str):
        try:
            result = json.loads(result)
        except json.JSONDecodeError:
            result = []
    if isinstance(result, dict):
        result = [result]
    if isinstance(result, list) and result:
        item = result[0]
        if isinstance(item, dict) and item.get("file"):
            return str(item["file"])
    raise RuntimeError(row.get("error") or "ACE-Step finished without returning an audio file.")


def download_result(file_value: str) -> tuple[bytes, str]:
    parsed = urlparse(file_value)
    if parsed.path.endswith("/v1/audio"):
        path = parsed.path + ("?" + parsed.query if parsed.query else "")
    elif parsed.scheme in ("http", "https") and parsed.query:
        path = parsed.path + "?" + parsed.query
    else:
        raw_path = parsed.path or file_value
        path = "/v1/audio?path=" + quote(raw_path, safe="")
    request = Request(API_BASE + path, headers=api_headers())
    with urlopen(request, timeout=90) as response:
        return response.read(), response.headers.get_content_type()


def read_mono_samples(audio_bytes: bytes) -> array:
    """Decode PCM16 or IEEE-float32 WAV and resample to this bridge's mono format."""
    try:
        with wave.open(io.BytesIO(audio_bytes), "rb") as source:
            if source.getcomptype() != "NONE":
                raise ValueError("ACE-Step returned a compressed WAV format.")
            channels = source.getnchannels()
            rate = source.getframerate()
            sample_width = source.getsampwidth()
            frames = source.readframes(source.getnframes())
        if channels < 1:
            raise ValueError("ACE-Step returned a WAV with no audio channels.")
        if sample_width == 2:
            interleaved = array("h")
            interleaved.frombytes(frames)
            if sys.byteorder != "little":
                interleaved.byteswap()
            mono = array("h")
            for start in range(0, len(interleaved), channels):
                mono.append(sum(interleaved[start:start + channels]) // channels)
        else:
            raise ValueError("ACE-Step returned an unsupported PCM WAV sample width.")
    except wave.Error:
        # ACE-Step can return IEEE float WAV (format tag 3), which Python's
        # standard wave module cannot decode. Read its RIFF chunks directly.
        if len(audio_bytes) < 12 or audio_bytes[:4] != b"RIFF" or audio_bytes[8:12] != b"WAVE":
            raise ValueError("ACE-Step returned an invalid WAV file.")
        offset = 12
        fmt = None
        data = None
        while offset + 8 <= len(audio_bytes):
            chunk_id = audio_bytes[offset:offset + 4]
            chunk_size = struct.unpack_from("<I", audio_bytes, offset + 4)[0]
            chunk_start = offset + 8
            chunk_end = chunk_start + chunk_size
            if chunk_end > len(audio_bytes):
                raise ValueError("ACE-Step returned a truncated WAV file.")
            if chunk_id == b"fmt ":
                fmt = audio_bytes[chunk_start:chunk_end]
            elif chunk_id == b"data":
                data = audio_bytes[chunk_start:chunk_end]
            offset = chunk_end + (chunk_size & 1)
        if fmt is None or len(fmt) < 16 or data is None:
            raise ValueError("ACE-Step returned a WAV missing its format or audio data.")
        format_tag, channels, rate, _byte_rate, block_align, bits = struct.unpack_from("<HHIIHH", fmt)
        if format_tag != 3 or bits != 32 or channels < 1 or block_align != channels * 4:
            raise ValueError(f"ACE-Step returned an unsupported WAV encoding (format {format_tag}, {bits}-bit).")
        usable_bytes = len(data) - (len(data) % block_align)
        interleaved_float = array("f")
        interleaved_float.frombytes(data[:usable_bytes])
        if sys.byteorder != "little":
            interleaved_float.byteswap()
        mono = array("h")
        for start in range(0, len(interleaved_float), channels):
            frame = interleaved_float[start:start + channels]
            value = sum(frame) / channels
            if not math.isfinite(value):
                value = 0.0
            mono.append(max(-32768, min(32767, round(value * 32767))))
    if rate == SAMPLE_RATE:
        return mono
    converted = array("h")
    output_count = int(len(mono) * SAMPLE_RATE / rate)
    for index in range(output_count):
        source_index = min(len(mono) - 1, int(index * rate / SAMPLE_RATE))
        converted.append(mono[source_index])
    return converted


def mix_wav_tracks(audio_files: list[bytes], duration_seconds: int = MAX_SECONDS,
                   weights: list[float] | None = None) -> bytes:
    """Mix PCM WAV layers into a mono WAV at the project's fixed preview length."""
    if not audio_files:
        raise ValueError("No audio layers were generated.")
    tracks = [read_mono_samples(item) for item in audio_files]
    weights = weights or [1.0 / len(tracks)] * len(tracks)
    if len(weights) != len(tracks):
        raise ValueError("Each audio layer needs one mix weight.")
    frame_count = SAMPLE_RATE * duration_seconds
    # Accumulate in Python integers so summing loud stems cannot overflow
    # before the final mix is normalized.
    output = [0] * frame_count
    for samples, weight in zip(tracks, weights):
        limit = min(frame_count, len(samples))
        for i in range(limit):
            output[i] += int(samples[i] * weight)
    peak = max((abs(value) for value in output), default=0)
    if peak > 30000:
        gain = 30000 / peak
        for i in range(frame_count):
            output[i] = int(output[i] * gain)
    pcm = array("h", (max(-32768, min(32767, value)) for value in output))
    if sys.byteorder != "little":
        pcm.byteswap()
    raw = pcm.tobytes()
    with io.BytesIO() as buffer:
        with wave.open(buffer, "wb") as wav:
            wav.setnchannels(1)
            wav.setsampwidth(2)
            wav.setframerate(SAMPLE_RATE)
            wav.writeframes(raw)
        return buffer.getvalue()


def run_generation(job_id: str, payload: dict) -> None:
    source_path = ROOT / ".cache" / f"motif-{job_id}.wav"
    try:
        profile = CASES.get(payload.get("caseId"))
        if not profile:
            raise ValueError("Unknown region case.")
        make_motif_wav(payload.get("notes", []), payload.get("tempo", 92), source_path)
        with source_path.open("rb") as stream:
            motif_audio = stream.read()
        generated_layers = []
        layers = profile["layers"]
        tempo = str(max(40, min(220, int(payload.get("tempo", 92)))))

        for index, layer in enumerate(layers, start=1):
            message = f"Generating accompaniment layer {index}/{len(layers)}: {layer['track']}…"
            with LOCK:
                JOBS[job_id].update(status="running", message=message, currentLayer=index, totalLayers=len(layers))
            context_audio = mix_wav_tracks(
                [motif_audio] + generated_layers,
                weights=[0.68] + ([0.32 / len(generated_layers)] * len(generated_layers)) if generated_layers else [1.0],
            )
            fields = {
                "task_type": "lego",
                "model": "acestep-v15-base",
                "track_name": layer["track"],
                "instruction": f"Generate the {layer['track'].upper()} track based on the audio context:",
                "prompt": layer["prompt"],
                "caption": layer["prompt"],
                "audio_duration": str(MAX_SECONDS),
                "bpm": tempo,
                "key_scale": "C Major",
                "time_signature": "4",
                "audio_format": "wav",
                "inference_steps": "32",
            }
            body, content_type = make_multipart(fields, f"tuneatlas-context-{index}.wav", context_audio)
            req = Request(API_BASE + "/release_task", data=body, headers=api_headers(content_type), method="POST")
            with urlopen(req, timeout=120) as response:
                created = json.loads(response.read().decode("utf-8"))
            created_data = unwrap_data(created)
            task_id = created_data.get("task_id") if isinstance(created_data, dict) else None
            if not task_id:
                raise RuntimeError(created.get("error") or f"ACE-Step did not start the {layer['track']} layer.")
            with LOCK:
                JOBS[job_id].update(message=f"ACE-Step is generating layer {index}/{len(layers)}: {layer['track']}…", aceTaskId=task_id)

            for _ in range(240):
                time.sleep(2)
                result = api_json("/query_result", {"task_id_list": [task_id]}, timeout=30)
                data = unwrap_data(result)
                rows = data if isinstance(data, list) else data.get("data", []) if isinstance(data, dict) else []
                row = next((item for item in rows if item.get("task_id") == task_id), rows[0] if rows else {})
                status = row.get("status")
                if status in (1, "1", "succeeded", "success"):
                    audio_path = extract_audio_path(result, task_id)
                    layer_audio, _ = download_result(audio_path)
                    # Decode now so unsupported output formats fail with a clear message.
                    read_mono_samples(layer_audio)
                    generated_layers.append(layer_audio)
                    break
                if status in (2, "2", "failed", "error"):
                    raise RuntimeError(row.get("error") or f"ACE-Step failed on the {layer['track']} layer.")
            else:
                raise TimeoutError(f"Timed out while generating the {layer['track']} layer. Check ACE-Step and try again.")

        accompaniment = mix_wav_tracks(generated_layers)
        with LOCK:
            JOBS[job_id].update(status="succeeded", message=f"Full accompaniment ready: {len(generated_layers)} layers mixed.", audio=accompaniment, mime="audio/wav")
    except (HTTPError, URLError, TimeoutError, RuntimeError, ValueError, OSError, wave.Error, json.JSONDecodeError) as exc:
        message = str(exc)
        if isinstance(exc, URLError):
            message = f"Could not reach ACE-Step at {API_BASE}. Start its API server first. ({exc.reason})"
        with LOCK:
            JOBS[job_id].update(status="failed", message=message)
    finally:
        try:
            source_path.unlink(missing_ok=True)
        except OSError:
            pass


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def log_message(self, format, *args):
        print("[TuneAtlas] " + format % args)

    def _json(self, code: int, body: dict):
        raw = json.dumps(body, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self):
        if self.path == "/api/health":
            try:
                health = api_json("/health", timeout=4)
                models = api_json("/v1/models", timeout=4)
                names = get_model_names(models)
                self._json(200, {"connected": True, "baseModelLoaded": "acestep-v15-base" in names, "models": names, "health": health})
            except Exception as exc:
                self._json(200, {"connected": False, "baseModelLoaded": False, "message": f"ACE-Step is not connected at {API_BASE}: {exc}"})
            return
        if self.path.startswith("/api/jobs/"):
            job_id = self.path.rsplit("/", 1)[-1]
            with LOCK:
                job = JOBS.get(job_id)
                if not job:
                    self._json(404, {"error": "Generation job not found."})
                    return
                public = {key: value for key, value in job.items() if key not in ("audio", "mime")}
            self._json(200, public)
            return
        if self.path.startswith("/api/audio/"):
            job_id = self.path.rsplit("/", 1)[-1]
            with LOCK:
                job = JOBS.get(job_id)
                audio = job.get("audio") if job else None
                mime = job.get("mime", "audio/wav") if job else "audio/wav"
            if not audio:
                self._json(404, {"error": "Generated audio is not ready."})
                return
            self.send_response(200)
            self.send_header("Content-Type", mime)
            self.send_header("Content-Length", str(len(audio)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(audio)
            return
        super().do_GET()

    def do_POST(self):
        if self.path == "/api/load-model":
            try:
                loaded = api_json("/v1/init", {"model": "acestep-v15-base"}, timeout=900)
                self._json(200, {"ok": True, "result": loaded})
            except Exception as exc:
                self._json(502, {"ok": False, "error": f"Could not load acestep-v15-base: {exc}"})
            return
        if self.path != "/api/generate":
            self._json(404, {"error": "Unknown API route."})
            return
        try:
            size = int(self.headers.get("Content-Length", "0"))
            payload = json.loads(self.rfile.read(size).decode("utf-8"))
            job_id = uuid.uuid4().hex
            with LOCK:
                JOBS[job_id] = {"status": "queued", "message": "Queued for local generation.", "createdAt": time.time()}
            threading.Thread(target=run_generation, args=(job_id, payload), daemon=True).start()
            self._json(202, {"jobId": job_id, "status": "queued"})
        except Exception as exc:
            self._json(400, {"error": str(exc)})


if __name__ == "__main__":
    ROOT.joinpath(".cache").mkdir(exist_ok=True)
    print(f"TuneAtlas: http://127.0.0.1:{PORT}")
    print(f"ACE-Step API: {API_BASE}")
    ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
