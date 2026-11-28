"""Local TuneAtlas web server and ACE-Step REST API bridge.

Run this file after ACE-Step's API is running on localhost:8001.
No third-party Python packages are needed for the bridge itself.
"""

from __future__ import annotations

import json
import math
import os
import struct
import threading
import time
import uuid
import wave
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
        "track_name": "guitar",
        "prompt": "Instrumental Chinese rock backing guitar layer, gritty amplified electric guitar, driving repeated rock pulse, raw live-band energy, subtle pentatonic folk-like melodic color. Add guitar accompaniment only; no vocals and no new lead melody. Keep space for the supplied motif.",
        "instruction": "Generate the guitar track based on the audio context:",
    },
    "hongkong": {
        "track_name": "strings",
        "prompt": "Instrumental Cantopop ballad string accompaniment, warm sustained string ensemble, restrained rising phrases, lyrical and communal mood, smooth 4/4 pop-ballad support. Add strings only; no vocals and no new lead melody. Keep space for the supplied motif.",
        "instruction": "Generate the strings track based on the audio context:",
    },
    "taiwan": {
        "track_name": "synth",
        "prompt": "Instrumental Taiwanese-language electronic rock synth layer, bright analog synthesizer, insistent repeating figure, forward-moving pulse and urban energy. Add synth accompaniment only; no vocals and no new lead melody. Keep space for the supplied motif.",
        "instruction": "Generate the synth track based on the audio context:",
    },
    "japan": {
        "track_name": "keyboard",
        "prompt": "Instrumental Showa-era kayokyoku keyboard accompaniment, light jazz-influenced syncopation, warm piano and organ comping, buoyant bass-like keyboard pulse, elegant and gently swinging. Add keyboard accompaniment only; no vocals and no new lead melody. Keep space for the supplied motif.",
        "instruction": "Generate the keyboard track based on the audio context:",
    },
    "korea": {
        "track_name": "drums",
        "prompt": "Instrumental early-1990s Korean New Jack Swing drum layer, tight electronic kick and snare, swung syncopated groove, crisp hi-hats, energetic hip-hop dance-pop feel. Add drums only; no vocals and no new lead melody. Keep space for the supplied motif.",
        "instruction": "Generate the drums track based on the audio context:",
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


def run_generation(job_id: str, payload: dict) -> None:
    source_path = ROOT / ".cache" / f"motif-{job_id}.wav"
    try:
        profile = CASES.get(payload.get("caseId"))
        if not profile:
            raise ValueError("Unknown region case.")
        make_motif_wav(payload.get("notes", []), payload.get("tempo", 92), source_path)
        with source_path.open("rb") as stream:
            audio_bytes = stream.read()
        fields = {
            "task_type": "lego",
            "model": "acestep-v15-base",
            "track_name": profile["track_name"],
            "instruction": profile["instruction"],
            "prompt": profile["prompt"],
            "caption": profile["prompt"],
            "audio_duration": str(MAX_SECONDS),
            "bpm": str(max(40, min(220, int(payload.get("tempo", 92))))),
            "key_scale": "C Major",
            "time_signature": "4",
            "audio_format": "wav",
            "inference_steps": "32",
        }
        body, content_type = make_multipart(fields, "tuneatlas-motif.wav", audio_bytes)
        req = Request(API_BASE + "/release_task", data=body, headers=api_headers(content_type), method="POST")
        with urlopen(req, timeout=120) as response:
            created = json.loads(response.read().decode("utf-8"))
        created_data = unwrap_data(created)
        task_id = created_data.get("task_id") if isinstance(created_data, dict) else None
        if not task_id:
            raise RuntimeError(created.get("error") or "ACE-Step did not return a task ID.")
        with LOCK:
            JOBS[job_id].update(status="running", message="ACE-Step is generating the accompaniment layer…", aceTaskId=task_id)

        for _ in range(240):
            time.sleep(2)
            result = api_json("/query_result", {"task_id_list": [task_id]}, timeout=30)
            data = unwrap_data(result)
            rows = data if isinstance(data, list) else data.get("data", []) if isinstance(data, dict) else []
            row = next((item for item in rows if item.get("task_id") == task_id), rows[0] if rows else {})
            status = row.get("status")
            if status in (1, "1", "succeeded", "success"):
                audio_path = extract_audio_path(result, task_id)
                audio, mime = download_result(audio_path)
                with LOCK:
                    JOBS[job_id].update(status="succeeded", message="Accompaniment layer ready.", audio=audio, mime=mime)
                return
            if status in (2, "2", "failed", "error"):
                raise RuntimeError(row.get("error") or "ACE-Step reported a failed generation.")
        raise TimeoutError("ACE-Step is taking longer than expected. Check its local API window and try again.")
    except (HTTPError, URLError, TimeoutError, RuntimeError, ValueError, OSError, json.JSONDecodeError) as exc:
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
