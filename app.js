(() => {
  const pitches = ["C3", "D3", "E3", "F3", "G3", "A3", "B3", "C4", "D4", "E4", "F4", "G4", "A4", "B4", "C5"];
  const defaults = ["C4", "D4", "E4", "G4", "E4", "D4", "C4", "G3"];
  const defaultLengths = [1, 1, 1, 2, 1, 1, 1, 2];
  const durations = [0.5, 1, 1.5, 2];
  const grid = document.getElementById("noteGrid");
  const staff = document.getElementById("scoreStaff");
  const tempo = document.getElementById("tempo");
  const tempoValue = document.getElementById("tempoValue");
  const noteData = defaults.map((pitch, i) => ({ pitch, length: defaultLengths[i] }));
  let audioContext;
  let activeNodes = [];
  let noticeTimer;

  const courseCases = {
    hongkong: { region: "Hong Kong", year: "1979", title: "《狮子山下》", artist: "罗文 · Roman Tam", style: "Cantopop · lyrical ballad", work: "Roman Tam, 《狮子山下》 (1979), 3:43.", route: "A Hong Kong television theme song associated with collective memory and mutual support. Treat that association as historical framing, not a single meaning shared by every listener.", time: "Full track 3:43. Confirm the release edition and select an exact listening excerpt.", listen: "Listen for the lyrical melody, steady four-beat pulse, gradually layered strings and backing vocals, and the way the arrangement supports the vocal line.", track: "strings", instrument: "keyboard, bass, light drums and strings", copy: "The supplied song guide describes a steady pop-ballad pulse and a gradual string and backing-vocal build. This prototype translates those cues into a multi-layer arrangement without reproducing the song.", prompt: "Warm sustained strings, restrained rising phrases and a steady 4/4 Cantopop ballad feel; accompaniment only, leave space for the supplied motif.", borrow: "Suggested reference features: lyrical ballad support, sustained strings and gradual textural build. This is a prompt for a new accompaniment, not a reproduction of the record.", art: "HONG KONG<br>CANTOPOP" },
    taiwan: { region: "Taiwan", year: "1990", title: "《向前走》", artist: "林强 · Lim Giong", style: "New Taiwanese-language pop · electronic rock", work: "Lim Giong, 《向前走》 (1990), 6:07.", route: "The supplied guide links the song to Taiwanese-language pop, electronic rock and urban movement. The category refers to this song’s scene and language context, not all Taiwanese music.", time: "Full track 6:07. Confirm the release edition and select an exact listening excerpt.", listen: "Listen for the repeated electronic rhythm, synth timbre and forward-moving pulse; compare how those layers frame the melody.", track: "synth", instrument: "electronic drums, bass, synth and rhythm guitar", copy: "The guide highlights electronic sound and a repeated figure associated with forward motion. The prototype translates those traits into a multi-layer synth-rock accompaniment.", prompt: "Bright analog synthesizer, insistent repeating figure, forward-moving pulse and electronic-rock energy; synth accompaniment only, no vocals or new lead melody.", borrow: "Suggested reference features: an electronic repeating figure and forward propulsion. These are selected arrangement cues, not a complete definition of Taiwanese music.", art: "TAIWAN<br>ELECTRONIC ROCK" },
    mainland: { region: "Mainland China", year: "1986", title: "《一无所有》", artist: "崔健 · Cui Jian", style: "Chinese rock · folk-rock / ‘Northwest Wind’ framing", work: "Cui Jian, 《一无所有》 (1986), 5:35.", route: "The supplied guide connects electric rock instrumentation with folk melodic materials and the ‘Northwest Wind’ label. That label is a historical frame to examine, not a sound shared by all mainland Chinese popular music.", time: "Full track 5:35. Confirm the release edition and select an exact listening excerpt.", listen: "Listen for the persistent drum-and-bass pulse, gritty vocal delivery, electric-guitar texture and folk-like melodic color described in the guide.", track: "guitar", instrument: "drums, bass and electric guitar", copy: "This case focuses on a specific 1980s Chinese rock recording and the way folk references were framed in rock instrumentation.", prompt: "Gritty amplified electric guitar, driving repeated rock pulse, raw live-band energy and subtle pentatonic folk-like melodic color; guitar accompaniment only, leave space for supplied motif.", borrow: "Suggested reference features: electric-guitar drive, persistent rock pulse and folk-like melodic color. The model should create a new multi-layer arrangement, not copy the song.", art: "MAINLAND CHINA<br>CHINESE ROCK" },
    japan: { region: "Japan", year: "1961", title: "《上を向いて歩こう》", artist: "坂本九 · Kyu Sakamoto", style: "Shōwa kayōkyoku · Japanese pop", work: "Kyu Sakamoto, 《上を向いて歩こう》 (1961), 3:10; arranger: Hachidai Nakamura, per the supplied guide.", route: "The song is an example of postwar Japanese popular song, commonly discussed under kayōkyoku. Its international circulation also raises questions about translation, naming and how a song is marketed abroad.", time: "Full track 3:10. Confirm the recording edition and select an exact listening excerpt.", listen: "Listen for the jazz-influenced swing and syncopation noted in the guide, along with the relationship between flexible vocal phrasing and accompaniment.", track: "keyboard", instrument: "brush-style drums, bass and swinging keyboard", copy: "This case uses the guide’s jazz-influenced swing and syncopation as cues for a multi-layer kayōkyoku-inspired accompaniment.", prompt: "Light jazz-influenced syncopation, warm piano and organ comping, buoyant pulse and elegant gentle swing inspired by Shōwa kayōkyoku; keyboard accompaniment only.", borrow: "Suggested reference features: gentle swing, syncopation and keyboard comping. This is a limited arrangement comparison, not a claim that all Japanese pop sounds alike.", art: "JAPAN<br>SHŌWA KAYŌKYOKU" },
    korea: { region: "South Korea", year: "1992", title: "《난 알아요》", artist: "서태지와 아이들 · Seo Taiji and Boys", style: "Early K-pop · dance-pop / New Jack Swing", work: "Seo Taiji and Boys, 《난 알아요》 (“I Know,” 1992), 3:48.", route: "The guide presents this as an early K-pop case combining rap-like delivery, electronic syncopation and dance-pop. It can open discussion of genre hybridity and changing youth-oriented pop production in early-1990s South Korea.", time: "Full track 3:48. Confirm the recording edition and select an exact listening excerpt.", listen: "Listen for the contrast between spoken/rap-like and sung sections, syncopated electronic rhythm and synth texture described in the guide.", track: "drums", instrument: "syncopated drums, synth bass, synth and keyboard", copy: "The guide emphasizes rhythmic syncopation and a mix of rap-like and sung sections. This prototype keeps the user’s motif in the foreground and builds a multi-layer dance groove around it.", prompt: "Tight electronic kick and snare, swung syncopated groove, crisp hi-hats and energetic early-1990s dance-pop feel inspired by New Jack Swing; drums only, no vocals.", borrow: "Suggested reference features: syncopated dance groove and an electronic drum palette. This new instrumental backing does not recreate the original song or its vocal performance.", art: "SOUTH KOREA<br>EARLY K-POP" }
  };

  function showNotice(message) {
    const notice = document.getElementById("siteNotice");
    notice.textContent = message;
    notice.classList.add("show");
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => notice.classList.remove("show"), 2800);
  }

  function goToPage(pageName) {
    document.querySelectorAll(".page-view").forEach((page) => page.classList.toggle("active", page.dataset.page === pageName));
    document.querySelectorAll(".nav-link").forEach((button) => button.classList.toggle("active", button.dataset.pageLink === pageName));
    document.getElementById("studio-main").classList.add("active");
    document.getElementById("case-view").classList.remove("active");
    window.scrollTo({ top: 0, behavior: "smooth" });
    history.replaceState(null, "", `#${pageName}`);
  }
  document.querySelectorAll("[data-page-link]").forEach((button) => button.addEventListener("click", (event) => {
    event.preventDefault();
    goToPage(button.dataset.pageLink);
  }));

  function pitchY(pitch) {
    const letter = pitch[0];
    const octave = Number(pitch.slice(1));
    const order = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };
    const diatonic = octave * 7 + order[letter];
    const bottomE4 = 4 * 7 + order.E;
    return 130 - (diatonic - bottomE4) * 10;
  }

  function renderStaff() {
    const lines = [50, 70, 90, 110, 130].map((y) => `<line class="staff-rule" x1="38" y1="${y}" x2="742" y2="${y}"/>`).join("");
    const notes = noteData.map((note, i) => {
      const x = 115 + i * 82;
      const y = pitchY(note.pitch);
      const half = note.length >= 2;
      const noteClass = half ? "notehead hollow" : "notehead";
      const ledger = [150, 170, 190, 210, 230].includes(y) ? `<line class="ledger" x1="${x - 13}" y1="${y}" x2="${x + 13}" y2="${y}"/>` : "";
      const stemTop = y - 42;
      const flag = note.length <= 0.5 ? `<path class="flag" d="M${x + 8} ${stemTop} q18 10 6 24"/>` : "";
      const dot = note.length === 1.5 ? `<circle class="duration-dot" cx="${x + 14}" cy="${y - 1}" r="2.7"/>` : "";
      return `<g class="score-note" data-note="${i}" style="--note-delay:${i * 55}ms"><title>Note ${i + 1}: ${note.pitch}, ${note.length} beat${note.length === 1 ? "" : "s"}</title>${ledger}<ellipse class="${noteClass}" cx="${x}" cy="${y}" rx="8" ry="5.5" transform="rotate(-18 ${x} ${y})"/><line class="note-stem" x1="${x + 7}" y1="${y - 1}" x2="${x + 7}" y2="${stemTop}"/>${flag}${dot}</g>`;
    }).join("");
    staff.innerHTML = `<svg viewBox="0 0 760 260" role="img" aria-label="Treble clef staff; editable eight-note melody">${lines}<text class="treble-clef" x="46" y="122">𝄞</text>${notes}<text class="score-label" x="38" y="248">TREBLE CLEF · C MAJOR · DEMO MOTIF</text></svg>`;
  }

  function renderControls() {
    grid.innerHTML = "";
    noteData.forEach((note, index) => {
      const cell = document.createElement("div");
      cell.className = "note-cell";
      const pitchSelect = document.createElement("select");
      pitchSelect.setAttribute("aria-label", `Note ${index + 1} pitch`);
      pitches.forEach((pitch) => {
        const option = document.createElement("option");
        option.value = pitch; option.textContent = pitch; option.selected = pitch === note.pitch;
        pitchSelect.appendChild(option);
      });
      pitchSelect.addEventListener("change", () => { noteData[index].pitch = pitchSelect.value; renderStaff(); });
      const lengthSelect = document.createElement("select");
      lengthSelect.setAttribute("aria-label", `Note ${index + 1} duration`);
      durations.forEach((length) => {
        const option = document.createElement("option");
        option.value = String(length); option.textContent = `${length} beat${length === 1 ? "" : "s"}`; option.selected = length === note.length;
        lengthSelect.appendChild(option);
      });
      lengthSelect.addEventListener("change", () => { noteData[index].length = Number(lengthSelect.value); renderStaff(); });
      cell.append(pitchSelect, lengthSelect);
      grid.appendChild(cell);
    });
  }

  function midiFrequency(pitch) {
    const match = pitch.match(/^([A-G])(#?)(\d)$/);
    const semitones = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
    const midi = (Number(match[3]) + 1) * 12 + semitones[match[1]] + (match[2] ? 1 : 0);
    return 440 * Math.pow(2, (midi - 69) / 12);
  }
  function audio() {
    if (!audioContext) audioContext = new (window.AudioContext || window.webkitAudioContext)();
    if (audioContext.state === "suspended") audioContext.resume();
    return audioContext;
  }
  function stopSound() { activeNodes.forEach((node) => { try { node.stop(); } catch (_) {} }); activeNodes = []; }
  function tone(freq, start, length, type, volume) {
    const ctx = audio(); const osc = ctx.createOscillator(); const gain = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start); gain.gain.exponentialRampToValueAtTime(volume, start + 0.025); gain.gain.exponentialRampToValueAtTime(0.0001, start + Math.max(0.08, length));
    osc.connect(gain).connect(ctx.destination); osc.start(start); osc.stop(start + Math.max(0.09, length + 0.03)); activeNodes.push(osc);
  }
  function play(kind) {
    stopSound(); const ctx = audio(); const beat = 60 / Number(tempo.value); let cursor = ctx.currentTime + 0.08;
    const arranged = kind === "arrangement";
    const phraseBeats = noteData.reduce((sum, note) => sum + note.length, 0);
    const targetSeconds = kind === "motifloop" && Number.isFinite(generatedPlayer.duration) ? generatedPlayer.duration : 20;
    const repetitions = kind === "motifloop" ? Math.max(1, Math.ceil(targetSeconds / (phraseBeats * beat))) : 1;
    for (let repetition = 0; repetition < repetitions; repetition += 1) {
      noteData.forEach((note, index) => {
        const duration = note.length * beat;
        tone(midiFrequency(note.pitch), cursor, duration * 0.88, arranged ? "triangle" : "sine", arranged ? 0.10 : 0.15);
        if (arranged) {
          // Generic accompaniment placeholder: transparent rules, not a regional-style engine.
          tone(midiFrequency(note.pitch) / 2, cursor, Math.min(duration * 0.8, beat * 1.4), "sine", 0.045);
          if (index % 2 === 0) tone(midiFrequency(note.pitch) * 1.5, cursor, Math.min(duration * 0.45, beat * 0.7), "triangle", 0.016);
        }
        cursor += duration;
      });
    }
  }
  document.getElementById("playMelody").addEventListener("click", () => play("motif"));
  document.getElementById("playArrangement").addEventListener("click", () => play("arrangement"));
  const generatedPlayer = document.getElementById("generatedAudio");
  generatedPlayer.addEventListener("play", () => play("motifloop"));
  generatedPlayer.addEventListener("pause", () => { if (!generatedPlayer.ended) stopSound(); });
  generatedPlayer.addEventListener("ended", stopSound);
  document.getElementById("resetMelody").addEventListener("click", () => {
    noteData.forEach((note, i) => { note.pitch = defaults[i]; note.length = defaultLengths[i]; });
    renderControls(); renderStaff(); showNotice("Motif reset to its original notes.");
  });
  tempo.addEventListener("input", () => { tempoValue.value = `${tempo.value} BPM`; });

  const tooltip = document.getElementById("mapTooltip");
  function showRegion(region, target) {
    const info = courseCases[region]; if (!info) return;
    document.getElementById("tooltipRegion").textContent = info.region;
    document.getElementById("tooltipStyle").textContent = `${info.year} · ${info.title} · ${info.style}`;
    document.getElementById("tooltipCopy").textContent = info.copy;
    document.querySelectorAll("[data-region]").forEach((el) => el.classList.toggle("region-active", el.dataset.region === region));
    document.querySelectorAll(".region-list-item").forEach((el) => el.classList.toggle("active", el.dataset.region === region));
    const map = document.getElementById("mapWrap").getBoundingClientRect();
    let left = map.width * 0.5; let top = map.height * 0.1;
    if (target && target.getBoundingClientRect) {
      const box = target.getBoundingClientRect();
      left = box.left + box.width / 2 - map.left;
      top = box.top - map.top;
    }
    const tipWidth = Math.min(260, map.width - 24);
    left = Math.max(tipWidth / 2 + 8, Math.min(map.width - tipWidth / 2 - 8, left));
    top = Math.max(8, Math.min(map.height - 132, top));
    tooltip.style.left = `${left}px`; tooltip.style.top = `${top}px`; tooltip.classList.add("visible");
  }
  function drawGeoMap() {
    const project = (point) => {
      const [lon, lat] = point.split(",").map(Number);
      return `${(lon - 73) * 9.6 + 10},${(55 - lat) * 10.2 + 16}`;
    };
    document.querySelectorAll(".region-shape[data-points]").forEach((path) => {
      const points = path.dataset.points.trim().split(/\s+/).map(project);
      path.setAttribute("d", `M${points.join(" L")} Z`);
    });
    const hkX = (114.17 - 73) * 9.6 + 10;
    const hkY = (55 - 22.3) * 10.2 + 16;
    const marker = document.querySelector(".map-city-dot[data-region='hongkong']");
    marker.setAttribute("cx", hkX); marker.setAttribute("cy", hkY);
    document.querySelector(".map-route").setAttribute("d", `M${hkX},${hkY} C${hkX + 12},${hkY - 18} ${hkX + 37},${hkY - 14} ${(121.1 - 73) * 9.6 + 10},${(55 - 23.2) * 10.2 + 16}`);
    const labels = { mainland: [107, 33, "CHINA"], korea: [128, 37, "KOREAN PENINSULA"], japan: [138, 37, "JAPAN"], taiwan: [121, 27, "TAIWAN"], hongkong: [111, 20.5, "HONG KONG"] };
    document.querySelectorAll(".map-label[data-label-region]").forEach((label) => {
      const [lon, lat] = labels[label.dataset.labelRegion];
      label.setAttribute("x", (lon - 73) * 9.6 + 10); label.setAttribute("y", (55 - lat) * 10.2 + 16);
    });
  }
  function selectRegion(region) {
    const item = courseCases[region];
    if (!item) return;
    stopSound();
    document.getElementById("studio-main").classList.remove("active");
    document.getElementById("case-view").classList.add("active");
    document.getElementById("caseEyebrow").textContent = `${item.region.toUpperCase()} · ${item.style.toUpperCase()} · ${item.year}`;
    document.getElementById("caseTitle").innerHTML = `${item.title}<br><em>${item.artist}</em>`;
    document.getElementById("caseDeck").textContent = item.copy;
    document.getElementById("caseArtLabel").innerHTML = item.art;
    document.getElementById("caseWork").textContent = item.work;
    document.getElementById("caseRoute").textContent = item.route;
    document.getElementById("caseTime").textContent = item.time;
    document.getElementById("caseListen").textContent = item.listen;
    document.getElementById("casePrompt").textContent = `ACE-Step will use the edited motif as context, generate ${item.instrument} in sequence, and mix the accompaniment layers. The website’s motif remains the lead melody. This is an AI arrangement experiment, not an authentic regional preset.`;
    document.getElementById("borrowText").textContent = item.borrow;
    document.getElementById("generationStatus").textContent = generationAvailability;
    const player = document.getElementById("generatedAudio");
    player.hidden = true; player.removeAttribute("src"); player.load();
    window.scrollTo({ top: 0, behavior: "smooth" });
    history.replaceState(null, "", `#studio/case-${region}`);
  }
  let tooltipTimer;
  tooltip.addEventListener("pointerenter", () => clearTimeout(tooltipTimer));
  tooltip.addEventListener("pointerleave", () => { tooltipTimer = setTimeout(() => tooltip.classList.remove("visible"), 220); });
  document.querySelectorAll(".region-shape, .region-list-item, .map-city-dot").forEach((element) => {
    const region = element.dataset.region;
    element.addEventListener("pointerenter", () => showRegion(region, element));
    element.addEventListener("focus", () => showRegion(region, element));
    element.addEventListener("pointerleave", () => { if (!document.querySelector(".region-shape:focus, .region-list-item:focus")) tooltipTimer = setTimeout(() => tooltip.classList.remove("visible"), 300); });
    element.addEventListener("blur", () => tooltip.classList.remove("visible"));
    element.addEventListener("click", () => selectRegion(region));
    element.addEventListener("keydown", (event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); selectRegion(region); } });
  });
  document.getElementById("backToMap").addEventListener("click", () => {
    document.getElementById("case-view").classList.remove("active"); document.getElementById("studio-main").classList.add("active");
    window.scrollTo({ top: 0, behavior: "smooth" }); history.replaceState(null, "", "#studio");
  });

  let generationAvailability = "ACE-Step status: checking local connection…";
  async function checkAce() {
    try {
      const response = await fetch("/api/health");
      const data = await response.json();
      if (!data.connected) generationAvailability = "ACE-Step is not connected. Start the ACE-Step API (port 8001) and TuneAtlas local server.";
      else if (!data.baseModelLoaded) generationAvailability = "ACE-Step API connected, but acestep-v15-base is not listed. Load the Base model for LEGO track generation.";
      else generationAvailability = "ACE-Step API and Base model are available. Generate to build a multi-track accompaniment.";
      document.getElementById("loadAceModel").hidden = !data.connected || data.baseModelLoaded;
    } catch (_) {
      generationAvailability = location.protocol === "file:" ? "Open through the TuneAtlas local server to connect to ACE-Step." : "ACE-Step is not connected. Start its local API and try again.";
    }
    document.getElementById("generationStatus").textContent = generationAvailability;
  }
  document.getElementById("loadAceModel").addEventListener("click", async (event) => {
    const button = event.currentTarget;
    button.disabled = true;
    document.getElementById("generationStatus").textContent = "Loading ACE-Step Base model. This can take a while on the first load…";
    try {
      const response = await fetch("/api/load-model", { method: "POST" });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || "Model loading failed.");
      generationAvailability = "ACE-Step Base model loaded. You can generate a multi-track accompaniment.";
      button.hidden = true;
      document.getElementById("generationStatus").textContent = generationAvailability;
    } catch (error) {
      document.getElementById("generationStatus").textContent = `Could not load Base model: ${error.message}`;
    } finally {
      button.disabled = false;
    }
  });
  async function generateAce() {
    const button = document.getElementById("generateAce");
    const status = document.getElementById("generationStatus");
    const region = location.hash.split("case-")[1] || "hongkong";
    if (!courseCases[region]) { status.textContent = "Choose a song case from the map first."; return; }
    button.disabled = true;
    const player = document.getElementById("generatedAudio");
    player.hidden = true; player.removeAttribute("src"); player.load();
    try {
      status.textContent = "Sending the edited motif to the local ACE-Step API…";
      const response = await fetch("/api/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ caseId: region, notes: noteData, tempo: Number(tempo.value) }) });
      const job = await response.json();
      if (!response.ok) throw new Error(job.error || "Could not start generation.");
      let result;
      for (let attempt = 0; attempt < 1800; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
        const poll = await fetch(`/api/jobs/${job.jobId}`);
        result = await poll.json();
        status.textContent = result.message || `Generation status: ${result.status}`;
        if (result.status === "succeeded") break;
        if (result.status === "failed") throw new Error(result.message || "Generation failed.");
      }
      if (!result || result.status !== "succeeded") throw new Error("Generation is taking longer than expected. Check the local API and try again.");
      player.src = `/api/audio/${job.jobId}`;
      player.hidden = false;
      player.load();
      status.textContent = `Multi-track accompaniment ready: ${courseCases[region].instrument}. Play it below with the website melody.`;
    } catch (error) {
      status.textContent = `Generation unavailable: ${error.message}`;
    } finally {
      button.disabled = false;
    }
  }
  document.getElementById("generateAce").addEventListener("click", generateAce);

  renderControls(); renderStaff(); drawGeoMap(); checkAce();
  const initialParts = location.hash.slice(1).split("/");
  const initialPage = initialParts[0];
  if (["home", "studio", "reflection", "credits"].includes(initialPage)) goToPage(initialPage);
  if (initialPage === "studio" && initialParts[1] && initialParts[1].startsWith("case-")) selectRegion(initialParts[1].slice(5));
})();
