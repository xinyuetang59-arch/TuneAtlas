(() => {
  const pitches = ["C3", "D3", "E3", "F3", "G3", "A3", "B3", "C4", "D4", "E4", "F4", "G4", "A4", "B4", "C5"];
  const defaults = ["C4", "D4", "E4", "G4", "E4", "D4", "C4", "G3"];
  const defaultLengths = [1, 1, 1, 2, 1, 1, 1, 2];
  const durations = [0.5, 1, 1.5, 2];
  const grid = document.getElementById("noteGrid");
  const staff = document.getElementById("scoreStaff");
  let currentTempo = 78;
  const noteData = defaults.map((pitch, i) => ({ pitch, length: defaultLengths[i] }));
  let audioContext;
  let activeNodes = [];
  let noticeTimer;
  const originalAudio = document.getElementById("originalAudio");
  const originalToggle = document.getElementById("originalToggle");
  const originalToggleIcon = document.getElementById("originalToggleIcon");
  const originalSeek = document.getElementById("originalSeek");
  const originalCurrent = document.getElementById("originalCurrent");
  const originalDuration = document.getElementById("originalDuration");
  const caseVinyl = document.getElementById("caseVinyl");
  let originalSeeking = false;
  let originalObjectUrl = "";
  let originalLoadToken = 0;

  const courseCases = {
    hongkong: { region: "Hong Kong", year: "1979", bpm: 78, title: "Below the Lion Rock", artist: "Roman Tam", style: "Cantopop · lyrical ballad", work: "Roman Tam, “Below the Lion Rock” (1979), 3:43.", route: "A Hong Kong television theme song associated with collective memory and mutual support. Treat that association as historical framing, not a single meaning shared by every listener.", time: "Full track 3:43. Confirm the release edition and select an exact listening excerpt.", listen: "Listen for the lyrical melody, steady four-beat pulse, gradually layered strings and backing vocals, and the way the arrangement supports the vocal line.", track: "strings", instrument: "keyboard, bass, light drums and strings", copy: "The supplied song guide describes a steady pop-ballad pulse and a gradual string and backing-vocal build. This prototype translates those cues into a multi-layer arrangement without reproducing the song.", prompt: "Warm sustained strings, restrained rising phrases and a steady 4/4 Cantopop ballad feel; accompaniment only, leave space for the supplied motif.", borrow: "Suggested reference features: lyrical ballad support, sustained strings and gradual textural build. This is a prompt for a new accompaniment, not a reproduction of the record.", art: "HONG KONG<br>CANTOPOP" },
    taiwan: { region: "Taiwan", year: "1990", bpm: 125, title: "Marching Forward", artist: "Lim Giong", style: "New Taiwanese-language pop · electronic rock", work: "Lim Giong, “Marching Forward” (1990), 6:07.", route: "The supplied guide links the song to Taiwanese-language pop, electronic rock and urban movement. The category refers to this song’s scene and language context, not all Taiwanese music.", time: "Full track 6:07. Confirm the release edition and select an exact listening excerpt.", listen: "Listen for the repeated electronic rhythm, synth timbre and forward-moving pulse; compare how those layers frame the melody.", track: "synth", instrument: "electronic drums, bass, synth and rhythm guitar", copy: "The guide highlights electronic sound and a repeated figure associated with forward motion. The prototype translates those traits into a multi-layer synth-rock accompaniment.", prompt: "Bright analog synthesizer, insistent repeating figure, forward-moving pulse and electronic-rock energy; synth accompaniment only, no vocals or new lead melody.", borrow: "Suggested reference features: an electronic repeating figure and forward propulsion. These are selected arrangement cues, not a complete definition of Taiwanese music.", art: "TAIWAN<br>ELECTRONIC ROCK" },
    mainland: { region: "Mainland China", year: "1986", bpm: 125, title: "Nothing to My Name", artist: "Cui Jian", style: "Chinese rock · folk-rock / ‘Northwest Wind’ framing", work: "Cui Jian, “Nothing to My Name” (1986), 5:35.", route: "The supplied guide connects electric rock instrumentation with folk melodic materials and the ‘Northwest Wind’ label. That label is a historical frame to examine, not a sound shared by all mainland Chinese popular music.", time: "Full track 5:35. Confirm the release edition and select an exact listening excerpt.", listen: "Listen for the persistent drum-and-bass pulse, gritty vocal delivery, electric-guitar texture and folk-like melodic color described in the guide.", track: "guitar", instrument: "drums, bass and electric guitar", copy: "This case focuses on a specific 1980s Chinese rock recording and the way folk references were framed in rock instrumentation.", prompt: "Gritty amplified electric guitar, driving repeated rock pulse, raw live-band energy and subtle pentatonic folk-like melodic color; guitar accompaniment only, leave space for supplied motif.", borrow: "Suggested reference features: electric-guitar drive, persistent rock pulse and folk-like melodic color. The model should create a new multi-layer arrangement, not copy the song.", art: "MAINLAND CHINA<br>CHINESE ROCK" },
    japan: { region: "Japan", year: "1961", bpm: 73, title: "Ue o Muite Arukō (Sukiyaki)", artist: "Kyu Sakamoto", style: "Shōwa kayōkyoku · Japanese pop", work: "Kyu Sakamoto, “Ue o Muite Arukō” (1961), 3:10; arranger: Hachidai Nakamura, per the supplied guide.", route: "The song is an example of postwar Japanese popular song, commonly discussed under kayōkyoku. Its international circulation also raises questions about translation, naming and how a song is marketed abroad.", time: "Full track 3:10. Confirm the recording edition and select an exact listening excerpt.", listen: "Listen for the jazz-influenced swing and syncopation noted in the guide, along with the relationship between flexible vocal phrasing and accompaniment.", track: "keyboard", instrument: "brush-style drums, bass and swinging keyboard", copy: "This case uses the guide’s jazz-influenced swing and syncopation as cues for a multi-layer kayōkyoku-inspired accompaniment.", prompt: "Light jazz-influenced syncopation, warm piano and organ comping, buoyant pulse and elegant gentle swing inspired by Shōwa kayōkyoku; keyboard accompaniment only.", borrow: "Suggested reference features: gentle swing, syncopation and keyboard comping. This is a limited arrangement comparison, not a claim that all Japanese pop sounds alike.", art: "JAPAN<br>SHŌWA KAYŌKYOKU" },
    korea: { region: "South Korea", year: "1992", bpm: 113, title: "I Know", artist: "Seo Taiji and Boys", style: "Early K-pop · dance-pop / New Jack Swing", work: "Seo Taiji and Boys, “I Know” (1992), 3:48.", route: "The guide presents this as an early K-pop case combining rap-like delivery, electronic syncopation and dance-pop. It can open discussion of genre hybridity and changing youth-oriented pop production in early-1990s South Korea.", time: "Full track 3:48. Confirm the recording edition and select an exact listening excerpt.", listen: "Listen for the contrast between spoken/rap-like and sung sections, syncopated electronic rhythm and synth texture described in the guide.", track: "drums", instrument: "syncopated drums, synth bass, synth and keyboard", copy: "The guide emphasizes rhythmic syncopation and a mix of rap-like and sung sections. This prototype keeps the user’s motif in the foreground and builds a multi-layer dance groove around it.", prompt: "Tight electronic kick and snare, swung syncopated groove, crisp hi-hats and energetic early-1990s dance-pop feel inspired by New Jack Swing; drums only, no vocals.", borrow: "Suggested reference features: syncopated dance groove and an electronic drum palette. This new instrumental backing does not recreate the original song or its vocal performance.", art: "SOUTH KOREA<br>EARLY K-POP" }
  };

  Object.assign(courseCases.hongkong, { layers: ["Original drum stem (M4A)", "Keyboard", "Bass", "Strings"], drumAudio: "assets/audio/Drum-hongkong.m4a", cover: "assets/covers/hongkong.jpg", coverAlt: "Cover of Roman Tam’s 1979 album Songs for You", coverCaption: "Below the Lion Rock · 1979", audio: "assets/audio/hongkong.mp3" });
  Object.assign(courseCases.taiwan, { layers: ["Original drum stem (M4A)", "Bass", "Synth", "Guitar"], drumAudio: "assets/audio/Drum-taiwan.m4a", cover: "assets/covers/taiwan.jpg", coverAlt: "Cover of Lim Giong’s 1990 album Marching Forward", coverCaption: "Marching Forward · 1990", audio: "assets/audio/taiwan.mp3" });
  Object.assign(courseCases.mainland, { instrument: "drums, bass, electric guitar and percussion", layers: ["Original drum stem (M4A)", "Bass", "Guitar", "Percussion"], drumAudio: "assets/audio/Drum-mainland.m4a", cover: "assets/covers/mainland.jpg", coverAlt: "Cover of Cui Jian’s album Rock ’n’ Roll on the New Long March, which includes Nothing to My Name", coverCaption: "Nothing to My Name · 1986", audio: "assets/audio/mainland.mp3" });
  Object.assign(courseCases.japan, { instrument: "brush-style drums, bass, swinging keyboard and strings", layers: ["Original drum stem (M4A)", "Bass", "Keyboard", "Strings"], drumAudio: "assets/audio/Drum-japan.m4a", cover: "assets/covers/japan.jpg", coverAlt: "Cover of Kyu Sakamoto’s original 1961 single Ue o Muite Arukō", coverCaption: "Ue o Muite Arukō · 1961 single", audio: "assets/audio/japan.mp3" });
  Object.assign(courseCases.korea, { layers: ["Original drum stem (M4A)", "Bass", "Synth", "Keyboard"], drumAudio: "assets/audio/Drum-korea.m4a", cover: "assets/covers/korea.jpg", coverAlt: "Cover of Seo Taiji and Boys’ 1992 self-titled debut album", coverCaption: "I Know · 1992", audio: "assets/audio/korea.mp3" });

  const sunoSketches = {
    hongkong: ["assets/audio/suno-hongkong.wav", "Hong Kong · arrangement sketch", "78 BPM · C major · 1970s television-theme ballad cues.", `Create a short, loopable instrumental backing bed in 4/4 at exactly 78 BPM, in C major. Warm 1970s Hong Kong television-theme ballad atmosphere. Use a clear piano introduction, a steady restrained drum-kit pulse, warm bass, and sustained orchestral strings. Let the piano play brief answering phrases in the gaps, while the strings gradually rise in register and intensity toward a fuller climax. Add gentle wind-like counterlines that support, but do not copy, the lead. Keep the arrangement lyrical, spacious, and emotionally uplifting. Accompaniment only: no vocals, lyrics, choir, speech, solo, or new lead melody. Leave the foreground clear for a separate eight-note melody. Do not use electronic dance production.`],
    taiwan: ["assets/audio/suno-taiwan.wav", "Taiwan · arrangement sketch", "125 BPM · C major · early-1990s electronic-rock cues.", `Create a short, loopable instrumental backing bed in 4/4 at exactly 125 BPM, in C major. Energetic early-1990s Taiwanese electronic rock with a forward-moving urban feel. Begin with a bright repeating synthesizer figure, then bring in a firm drum-kit beat, prominent bass, and steady rhythm-guitar chords. Add a warm string-like synthesizer pad that gradually thickens the texture. Keep the groove direct and driving, with the repeating synth figure acting as a background hook rather than a lead melody. Accompaniment only: no vocals, lyrics, backing vocals, speech, guitar solo, or new lead melody. Leave the foreground clear for a separate eight-note melody. Avoid a glossy modern EDM sound.`],
    mainland: ["assets/audio/suno-mainland.wav", "Mainland China · arrangement sketch", "125 BPM · C minor · raw rock-band cues with brief wind-instrument responses.", `Create a short, loopable instrumental backing bed in 4/4 at exactly 125 BPM, in C minor. Raw, forceful Chinese rock-band arrangement with a steady drum-and-bass pulse. Begin with a sustained, warm synthesizer texture and repeating electric-guitar chords; build into a stronger drum kit and prominent bass. Add brief, bright suona- or flute-like responses only in the gaps between phrases, as instrumental color rather than a continuous lead. Let the bass and percussion gain weight at transitions. Keep the sound tense, direct, and live-band oriented. Accompaniment only: no vocals, lyrics, speech, long instrumental solo, or new lead melody. Keep all fills harmonically compatible with C minor and leave the foreground clear for a separate eight-note melody.`],
    japan: ["assets/audio/suno-japan.wav", "Japan · arrangement sketch", "73 BPM · C major · early-1960s orchestral-pop cues.", `Create a short, loopable instrumental backing bed in 4/4 at exactly 73 BPM, in C major. Gentle early-1960s Japanese orchestral pop atmosphere with a steady, unhurried pulse. Use a bright marimba- or xylophone-like timbre for a brief introductory figure, warm sustained strings for harmonic support, soft drums, and a clear bass line. Add a mellow low-register, bassoon-like wind color as a short counterline between phrases. Keep the accompaniment light, melodic, and spacious, with a subtle swing in the phrasing. Accompaniment only: no vocals, lyrics, whistling lead, speech, solo, or new lead melody. Leave the foreground clear for a separate eight-note melody.`],
    korea: ["assets/audio/suno-korea.wav", "South Korea · arrangement sketch", "113 BPM · C minor · early-1990s dance-pop / New Jack Swing cues.", `Create a short, loopable instrumental backing bed in 4/4 at exactly 113 BPM, in C minor. Early-1990s Korean dance-pop with a tight, syncopated New Jack Swing feel. Use a punchy drum kit with a strong kick, clear snare, and busy hi-hats; keep the bass loud, defined, and rhythmically active. Add short rhythm-guitar chord accents, a warm string-like synthesizer pad, bright bell-like accents at the starts of selected bars, and a short repeated high synthesizer figure in the background. Make the groove dense, energetic, and danceable while keeping the lead space open. Accompaniment only: no vocals, rap, lyrics, choir, speech, synth solo, or new lead melody. Leave the foreground clear for a separate eight-note melody.`]
  };

  const caseContent = {
    hongkong: {
      version: [["Song year", "1979"], ["Performer", "Roman Tam"], ["Language", "Cantonese"], ["Album or screen source", "Theme song for the RTHK television series Below the Lion Rock"], ["Recording used", "The 1979 recording included on the 2023 compilation A Time to Remember: Joseph Koo"]],
      history: [["From a neighborhood story to shared city memory", "Produced from 1972 onward, the early episodes of Below the Lion Rock followed three generations of a family in a Kowloon resettlement area. The series showed neighbors facing limited housing while supporting one another; the song became a musical expression of those stories."], ["From television theme to public speech", "In 2002, Hong Kong’s Financial Secretary quoted the song’s chorus in the budget speech to encourage the public. A song first heard by television audiences in the context of neighborhood stories entered a wider sphere of public expression."]],
      analysis: [["Melody", "The alternation of verse and chorus gives the song a clear sectional shape. The verse melody is relatively spacious, while the chorus expands in range and intensity, creating a movement from personal narration toward collective expression. The interlude also recalls material heard earlier."], ["Rhythm", "A steady four-beat pulse underpins the song. The drums emphasize beats two and four more clearly in the chorus, while some phrases use syncopation and shorter notes to add forward motion. The tempo relaxes at the ending, giving the song a measured close."], ["Harmony", "A tonal contrast between verse and chorus helps the chorus sound more expansive. Rather than relying on complex chord changes, the harmony supports the section shift and helps the song move from narration into a more forceful chorus."], ["Instruments", "The piano establishes the introduction and harmonic base. Strings, woodwinds and brass add melodic lines between vocal phrases and make the chorus fuller. The drums become more prominent in the chorus, while the arrangement gradually builds in layers."]]
    },
    taiwan: {
      version: [["Song year", "1990"], ["Performer", "Lim Giong"], ["Language", "Taiwanese Hokkien"], ["Album or screen source", "The album Marching Forward"], ["Recording used", "The Rock Records recording and official music video"]],
      history: [["A young person’s experience of leaving home for work", "After completing military service, Lim Giong moved from central Taiwan to Taipei to look for work. He worked in a record shop and as an assistant at a media company. This experience informed the song’s story of a young person leaving home to make a living in the city."], ["Mother-tongue awareness after the end of martial law", "After martial law ended in Taiwan in 1987, books that had previously been restricted gradually circulated again. In an interview, Lim said that reading works written in Taiwanese influenced his awareness of his mother tongue and encouraged him to write in Taiwanese Hokkien."], ["Taipei as a destination for migration", "The song presents Taipei as a destination for young people seeking opportunity. The music video was filmed at the newly built Taipei Main Station, connecting the migration story to a real urban space."]],
      analysis: [["Melody", "The song’s main melodic hook returns repeatedly and is delivered with an anthemic quality. Repetition gives listeners a clear sense of direction and reinforces the forward movement suggested by the title, Marching Forward."], ["Rhythm", "The song uses a propulsive four-beat rock groove. Drums and bass maintain a steady pulse, while guitar chords strengthen the sense of motion. Compared with a slower, more expansive ballad, this steady drive gives the song a more active character."], ["Harmony", "The harmony mainly supports the melody and rhythm. It stays in the background, allowing the pulse and recurring melodic line to remain prominent."], ["Instruments", "A synth figure establishes the sound at the opening; guitar, drums and bass then join to strengthen the band texture. Later, string-like synthesizer sounds and backing vocals thicken the arrangement and extend its emotional arc."]]
    },
    mainland: {
      version: [["Song year", "1986 (performance that first drew wide attention)"], ["Performer", "Cui Jian"], ["Language", "Mandarin"], ["Album or screen source", "The 1989 album Rock ’n’ Roll on the New Long March"], ["Recording used", "The 1989 album recording"]],
      history: [["A personal starting point", "Cui Jian described Nothing to My Name as a simple love song. It begins with an “I” asking a “you” whether someone who feels they have nothing can still be loved."], ["A Beijing performance brings the song public attention", "In 1986, Beijing hosted a major concert marking the International Year of Peace. Cui Jian was invited to perform Nothing to My Name, and the song gained wider attention."], ["From personal expression to collective expression", "In the late 1980s, students at Peking University often played the song on cassette players in their dormitories. Students also sang it during the 1989 movement. In collective performance, the personal first-person “I” could express a shared sense of circumstance."]],
      analysis: [["Melody", "The singer delivers the melody forcefully, almost as a shout. Repeated questions and a recurring central phrase create a sense of pressure. The song’s expression comes not only from its melodic shape but also from the intensity and attitude of the vocal delivery."], ["Rhythm", "Drums, bass and electric guitar create a steady, forceful rock pulse. The rhythm supports the singer’s intense delivery and gives the song energy that lends itself to live group singing."], ["Harmony", "The rock-band texture supports the lead melody. A stable harmonic and rhythmic foundation makes the tension between voice and instruments more prominent."], ["Instruments", "Electric guitar and the rhythm section establish the rock sound. A suona is prominent in the instrumental break, and a flute-like response can be heard around the vocal passages. Placing suona beside electric guitar creates a contrast between timbres associated with different musical traditions. Cui recalled in an interview that he worked out the melody and rhythm with a guitar, and only after adding the lyrics realized it had become a “Chinese song.” He did not treat “traditional instrument plus rock” as a fixed formula; the recording is better understood as the result of a particular act of composition and combination."]]
    },
    japan: {
      version: [["Song year", "1961"], ["Performer", "Kyu Sakamoto"], ["Language", "Japanese"], ["Album or screen source", "Released as a Japanese single; issued in the United States in 1963 under the title Sukiyaki"], ["Recording used", "Sakamoto’s original Japanese recording (mono)" ]],
      history: [["NHK television and the song’s circulation", "Hachidai Nakamura wrote the song for his own concert, with lyrics by Rokusuke Ei. Kyu Sakamoto performed it at a Tokyo concert in 1961, and it later circulated through NHK television."], ["U.S. military radio and American pop influence", "U.S. military radio stations in Japan broadcast American popular music. As a young musician, Sakamoto encountered and learned American pop through radio, and he also performed at venues serving U.S. military personnel."], ["The Anpo protests and historical readings of the lyrics", "Lyricist Rokusuke Ei took part in protests against revision of the U.S.–Japan Security Treaty. PBS connects the image of walking alone and holding back tears with the defeat of the protests. The lyrics do not mention the treaty directly, however, so this political meaning is a historical interpretation."], ["Japan’s image in international release", "In 1963, the song was released in the United States as Sukiyaki. The original Japanese recording was retained, but the title was changed to the name of a Japanese dish. That naming shaped some overseas listeners’ associations with the song and Japan."]],
      analysis: [["Melody", "The song centers on a memorable lead melody, clearly presented by the singer. The instrumental interlude extends the melodic memory, and the recording includes a whistled-sounding passage."], ["Rhythm", "The recording has a relatively slow tempo and a steady, regular pulse. Rather than emphasizing a strong dance drive, the rhythm leaves space for the vocal melody. The arrangement has an orchestral color, while the syllabic vocal phrasing is associated with rock and rockabilly styles."], ["Harmony", "The melody and accompaniment form a clear, accessible popular-song framework. The melody’s major-pentatonic character helps explain why it is easy to remember."], ["Instruments", "The opening features a bright xylophone- or marimba-like timbre, followed by a darker low-register wind color. The voice then carries the main melody."]]
    },
    korea: {
      version: [["Song year", "1992"], ["Performer", "Seo Taiji and Boys"], ["Language", "Korean"], ["Album or screen source", "The group’s self-titled debut album (1992)"], ["Recording used", "The recording accompanying the group’s restored official music video"]],
      history: [["American pop and new production tools", "After leaving the heavy-metal band Sinawe, Seo Taiji began experimenting with samplers and electronic instruments for accompaniment. He also learned dance from Yang Hyun-suk and wanted to incorporate elements of American popular music into his work."], ["Itaewon clubs and the circulation of Black American dance music", "Itaewon in Seoul is near the Yongsan U.S. military base. Some clubs that had mainly served U.S. personnel gradually opened to Korean customers, giving local dancers opportunities to encounter Black American popular music and dance. This setting helped create conditions for the circulation of dance styles such as New Jack Swing in South Korea."], ["Television performance and young Korean listeners", "The group appeared on an MBC program on April 11, 1992. One judge criticized the song’s melody as weak, but it received strong public support after the broadcast. This response reflected young Korean listeners’ openness to new forms of popular-music expression."]],
      analysis: [["Melody", "The vocal arrangement combines rap sections with a more melodic chorus. The contrast lets the rap emphasize rhythm and verbal flow, while the chorus provides a memorable melodic center for listeners to sing along with. The voice itself is therefore an important part of the arrangement."], ["Rhythm", "A clear dance beat anchors the song, with drums and bass creating continuous momentum. A short, repeated high synth figure carries from the opening into the verse, acting as a rhythmic marker; bell-like accents add another layer."], ["Harmony", "The harmony provides a popular-song framework for both rap and chorus. The contrast between sections is especially audible: the verse foregrounds rhythm and rap, while the chorus brings melody and layered vocals to the front."], ["Instruments", "Electronic drums, bass and synthesizers create a distinctly electronic dance texture. The song combines rap, pop singing and rock elements. Scholarship has described Seo Taiji and Boys’ music as a popular-music practice combining rap, soul, rock and electronic dance music."]]
    }
  };

  function showNotice(message) {
    const notice = document.getElementById("siteNotice");
    notice.textContent = message;
    notice.classList.add("show");
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => notice.classList.remove("show"), 2800);
  }

  function goToPage(pageName) {
    if (originalAudio && pageName !== "studio") originalAudio.pause();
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
      const x = 121.1 + i * 85.93;
      const y = pitchY(note.pitch);
      const half = note.length >= 2;
      const noteClass = half ? "notehead hollow" : "notehead";
      const ledger = [150, 170, 190, 210, 230].includes(y) ? `<line class="ledger" x1="${x - 13}" y1="${y}" x2="${x + 13}" y2="${y}"/>` : "";
      const stemTop = y - 42;
      const flag = note.length <= 0.5 ? `<path class="flag" d="M${x + 8} ${stemTop} q18 10 6 24"/>` : "";
      const dot = note.length === 1.5 ? `<circle class="duration-dot" cx="${x + 14}" cy="${y - 1}" r="2.7"/>` : "";
      return `<g class="score-note" data-note="${i}" style="--note-delay:${i * 55}ms"><title>Note ${i + 1}: ${note.pitch}, ${note.length} beat${note.length === 1 ? "" : "s"}</title>${ledger}<ellipse class="${noteClass}" cx="${x}" cy="${y}" rx="8" ry="5.5" transform="rotate(-18 ${x} ${y})"/><line class="note-stem" x1="${x + 7}" y1="${y - 1}" x2="${x + 7}" y2="${stemTop}"/>${flag}${dot}</g>`;
    }).join("");
    staff.innerHTML = `<svg viewBox="0 0 760 238" role="img" aria-label="Treble clef staff; editable eight-note melody">${lines}<text class="treble-clef" x="46" y="122">𝄞</text>${notes}</svg>`;
  }

  function renderControls() {
    grid.innerHTML = "";

    const pitchLabel = document.createElement("span");
    pitchLabel.className = "note-row-label";
    pitchLabel.textContent = "Pitch";
    grid.appendChild(pitchLabel);

    noteData.forEach((note, index) => {
      const pitchSelect = document.createElement("select");
      pitchSelect.className = "note-control pitch-control";
      pitchSelect.setAttribute("aria-label", `Note ${index + 1} pitch`);
      pitches.forEach((pitch) => {
        const option = document.createElement("option");
        option.value = pitch; option.textContent = pitch; option.selected = pitch === note.pitch;
        pitchSelect.appendChild(option);
      });
      pitchSelect.addEventListener("change", () => { noteData[index].pitch = pitchSelect.value; renderStaff(); });
      grid.appendChild(pitchSelect);
    });

    const durationLabel = document.createElement("span");
    durationLabel.className = "note-row-label";
    durationLabel.textContent = "Duration";
    grid.appendChild(durationLabel);

    noteData.forEach((note, index) => {
      const lengthSelect = document.createElement("select");
      lengthSelect.className = "note-control duration-control";
      lengthSelect.setAttribute("aria-label", `Note ${index + 1} duration`);
      durations.forEach((length) => {
        const option = document.createElement("option");
        option.value = String(length); option.textContent = `${length} beat${length === 1 ? "" : "s"}`; option.selected = length === note.length;
        lengthSelect.appendChild(option);
      });
      lengthSelect.addEventListener("change", () => { noteData[index].length = Number(lengthSelect.value); renderStaff(); });
      grid.appendChild(lengthSelect);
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
    stopSound(); const ctx = audio(); const beat = 60 / currentTempo; let cursor = ctx.currentTime + 0.08;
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
  document.getElementById("playArrangement").addEventListener("click", () => play("motif"));
  const generatedPlayer = document.getElementById("generatedAudio");
  const drumPlayer = document.getElementById("drumReferenceAudio");
  let drumGainReady = false;
  function prepareDrumGain() {
    if (drumGainReady) return;
    const ctx = audio();
    const source = ctx.createMediaElementSource(drumPlayer);
    const gain = ctx.createGain();
    gain.gain.value = 1.45;
    source.connect(gain).connect(ctx.destination);
    drumGainReady = true;
  }
  function syncDrumToArrangement(force = false) {
    if (!drumPlayer.src || !generatedPlayer.src || !Number.isFinite(drumPlayer.duration)) return;
    const target = Math.min(generatedPlayer.currentTime, Math.max(0, drumPlayer.duration - 0.05));
    if (force || Math.abs(drumPlayer.currentTime - target) > 0.18) drumPlayer.currentTime = target;
  }
  generatedPlayer.addEventListener("play", () => {
    play("motifloop");
    syncDrumToArrangement(true);
    try { prepareDrumGain(); } catch (_) { /* Preserve normal playback if browser audio routing is unavailable. */ }
    drumPlayer.play().catch(() => {
      document.getElementById("generationStatus").textContent = "The arrangement is ready, but this browser cannot play the M4A drum stem. Check browser audio support and the file.";
    });
  });
  generatedPlayer.addEventListener("pause", () => {
    if (!generatedPlayer.ended) stopSound();
    drumPlayer.pause();
  });
  generatedPlayer.addEventListener("seeking", () => syncDrumToArrangement(true));
  generatedPlayer.addEventListener("timeupdate", () => syncDrumToArrangement());
  generatedPlayer.addEventListener("ended", () => { stopSound(); drumPlayer.pause(); });
  drumPlayer.addEventListener("loadedmetadata", () => {
    if (!generatedPlayer.paused) syncDrumToArrangement(true);
  });
  document.getElementById("resetMelody").addEventListener("click", () => {
    noteData.forEach((note, i) => { note.pitch = defaults[i]; note.length = defaultLengths[i]; });
    renderControls(); renderStaff(); showNotice("Motif reset to its original notes.");
  });
  const tooltip = document.getElementById("mapTooltip");
  const mapContext = {
    hongkong: "Pearl River Delta · Hong Kong is marked as a city case, not a separate country outline.",
    taiwan: "Taiwan island case · the project focuses on Lim Giong’s Taiwanese-language pop.",
    mainland: "Mainland China · Hainan is drawn separately; South China Sea island groups are enlarged schematically.",
    japan: "Japanese archipelago · the main islands and Hokkaido are shown.",
    korea: "Korean Peninsula · South Korea is the selected case; North Korea remains outlined for geographic context."
  };
  function showRegion(region) {
    const info = courseCases[region]; if (!info) return;
    document.getElementById("tooltipRegion").textContent = info.region;
    document.getElementById("tooltipStyle").textContent = `${info.year} · ${info.title} · ${info.style}`;
    document.getElementById("tooltipCopy").textContent = mapContext[region];
    document.querySelectorAll("[data-region]").forEach((el) => el.classList.toggle("region-active", el.dataset.region === region));
    document.querySelectorAll(".region-list-item").forEach((el) => el.classList.toggle("active", el.dataset.region === region));
    tooltip.classList.add("visible");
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
    const labels = {
      mainland: [105, 35, "start"], korea: [125, 34.5, "end"], japan: [151, 34, "end"],
      taiwan: [124.5, 25, "start"], hongkong: [117.9, 23.8, "start"], hainan: [112.1, 18.8, "start"],
      dongsha: [120.2, 20.1, "start"], xisha: [118.3, 16.7, "start"],
      zhongsha: [119, 15.4, "start"], nansha: [118, 10.4, "start"]
    };
    document.querySelectorAll(".map-label[data-label-region]").forEach((label) => {
      const [lon, lat, anchor] = labels[label.dataset.labelRegion];
      label.setAttribute("x", (lon - 73) * 9.6 + 10); label.setAttribute("y", (55 - lat) * 10.2 + 16);
      label.setAttribute("text-anchor", anchor);
    });
  }
  function renderGenerationFlow(layers) {
    document.querySelectorAll(".flow-step").forEach((step, index) => {
      step.classList.remove("is-active", "is-complete", "is-failed");
      step.querySelector("b").textContent = layers[index] || `Layer ${index + 1}`;
      step.querySelector("small").textContent = index === 0 ? "Ready" : "Waiting";
      if (index === 0) step.classList.add("is-complete");
    });
    const flow = document.getElementById("generationFlow");
    flow.setAttribute("aria-valuenow", "1");
    flow.setAttribute("aria-valuetext", "Drum stem ready; waiting to generate three accompaniment layers");
  }
  function formatAudioTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
    const minutes = Math.floor(seconds / 60);
    const remainder = Math.floor(seconds % 60);
    return `${minutes}:${String(remainder).padStart(2, "0")}`;
  }
  function paintOriginalProgress(time) {
    const duration = Number(originalAudio.duration || 0);
    const current = Number(time || 0);
    originalSeek.max = String(duration || 100);
    originalSeek.value = String(duration ? Math.min(current, duration) : 0);
    const percent = duration ? (current / duration) * 100 : 0;
    originalSeek.style.setProperty("--seek-progress", `${percent}%`);
    originalCurrent.textContent = formatAudioTime(current);
    originalDuration.textContent = formatAudioTime(duration);
  }
  function updateOriginalProgress() {
    if (originalSeeking) return;
    paintOriginalProgress(originalAudio.currentTime);
  }
  function syncOriginalPlayer() {
    const playing = !originalAudio.paused && !originalAudio.ended;
    originalToggleIcon.textContent = playing ? "■" : "▶";
    originalToggle.setAttribute("aria-label", playing ? "Pause original recording" : "Play original recording");
    originalToggle.setAttribute("aria-pressed", String(playing));
    caseVinyl.classList.toggle("is-playing", playing);
  }
  async function loadOriginalRecording(item) {
    const loadToken = ++originalLoadToken;
    originalAudio.pause();
    originalAudio.removeAttribute("src");
    originalAudio.load();
    if (originalObjectUrl) {
      URL.revokeObjectURL(originalObjectUrl);
      originalObjectUrl = "";
    }
    originalSeek.value = "0";
    originalSeek.style.setProperty("--seek-progress", "0%");
    originalCurrent.textContent = "0:00";
    originalDuration.textContent = "0:00";
    syncOriginalPlayer();
    try {
      const response = await fetch(item.audio);
      if (!response.ok) throw new Error(`Audio request failed: ${response.status}`);
      const audioBlob = await response.blob();
      if (loadToken !== originalLoadToken) return;
      originalObjectUrl = URL.createObjectURL(audioBlob);
      originalAudio.src = originalObjectUrl;
      originalAudio.load();
    } catch (_) {
      if (loadToken !== originalLoadToken) return;
      originalAudio.src = item.audio;
      originalAudio.load();
      showNotice("The original recording loaded, but this local server may limit seeking.");
    }
  }
  originalToggle.addEventListener("click", async () => {
    if (originalAudio.paused || originalAudio.ended) {
      try { await originalAudio.play(); }
      catch (_) { showNotice("The original recording cannot be played. Check that the audio file is available."); }
    } else {
      originalAudio.pause();
    }
  });
  function seekOriginalRecording() {
    const duration = Number(originalAudio.duration || 0);
    if (!duration) return;
    const target = Math.max(0, Math.min(Number(originalSeek.value), duration));
    originalAudio.currentTime = target;
    paintOriginalProgress(target);
  }
  function seekOriginalFromPointer(event) {
    const duration = Number(originalAudio.duration || 0);
    if (!duration) return;
    const bounds = originalSeek.getBoundingClientRect();
    const ratio = Math.max(0, Math.min((event.clientX - bounds.left) / bounds.width, 1));
    originalSeek.value = String(ratio * duration);
    seekOriginalRecording();
  }
  originalSeek.addEventListener("pointerdown", (event) => {
    originalSeeking = true;
    originalSeek.setPointerCapture?.(event.pointerId);
    seekOriginalFromPointer(event);
  });
  originalSeek.addEventListener("pointermove", (event) => {
    if (originalSeeking) seekOriginalFromPointer(event);
  });
  originalSeek.addEventListener("input", seekOriginalRecording);
  const finishOriginalSeek = () => {
    seekOriginalRecording();
    originalSeeking = false;
    updateOriginalProgress();
  };
  originalSeek.addEventListener("change", finishOriginalSeek);
  originalSeek.addEventListener("pointerup", finishOriginalSeek);
  originalSeek.addEventListener("pointercancel", finishOriginalSeek);
  originalAudio.addEventListener("loadedmetadata", updateOriginalProgress);
  originalAudio.addEventListener("durationchange", updateOriginalProgress);
  originalAudio.addEventListener("timeupdate", updateOriginalProgress);
  originalAudio.addEventListener("play", syncOriginalPlayer);
  originalAudio.addEventListener("pause", syncOriginalPlayer);
  originalAudio.addEventListener("ended", () => { updateOriginalProgress(); syncOriginalPlayer(); });
  function updateGenerationFlow(currentLayer, state = "running") {
    const steps = [...document.querySelectorAll(".flow-step")];
    const activeIndex = Math.max(1, Math.min(steps.length - 1, Number(currentLayer || 1)));
    steps.forEach((step, index) => {
      step.classList.remove("is-active", "is-complete", "is-failed");
      const label = step.querySelector("small");
      if (index === 0) {
        step.classList.add("is-complete"); label.textContent = "Ready";
      } else if (state === "succeeded" || index < activeIndex) {
        step.classList.add("is-complete"); label.textContent = "Done";
      } else if (state === "failed" && index === activeIndex) {
        step.classList.add("is-failed"); label.textContent = "Failed";
      } else if ((state === "running" || state === "queued") && index === activeIndex) {
        step.classList.add("is-active"); label.textContent = state === "queued" ? "Queued" : "Generating";
      } else {
        label.textContent = "Waiting";
      }
    });
    const completed = state === "succeeded" ? steps.length : Math.max(1, activeIndex - 1);
    const flow = document.getElementById("generationFlow");
    flow.setAttribute("aria-valuenow", String(completed));
    flow.setAttribute("aria-valuetext", state === "succeeded" ? "Drum stem and three AI accompaniment layers are ready" : `Drum stem ready; generating accompaniment layer ${activeIndex} of three`);
  }
  function renderCaseContent(region) {
    const content = caseContent[region];
    if (!content) return;
    const versionList = document.getElementById("versionList");
    versionList.replaceChildren();
    content.version.forEach(([label, value]) => {
      const item = document.createElement("li");
      const heading = document.createElement("strong");
      const copy = document.createElement("span");
      heading.textContent = label;
      copy.textContent = value;
      item.append(heading, copy);
      versionList.append(item);
    });
    const topics = document.getElementById("historyTopics");
    const detailTitle = document.getElementById("historyDetailTitle");
    const detailText = document.getElementById("historyDetailText");
    topics.replaceChildren();
    const showHistory = (index) => {
      const [title, text] = content.history[index];
      detailTitle.textContent = title;
      detailText.textContent = text;
      topics.querySelectorAll("button").forEach((button, buttonIndex) => {
        const selected = buttonIndex === index;
        button.classList.toggle("active", selected);
        button.setAttribute("aria-selected", String(selected));
      });
    };
    content.history.forEach(([title], index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "history-topic-button";
      button.setAttribute("role", "tab");
      button.textContent = title;
      button.addEventListener("click", () => showHistory(index));
      topics.append(button);
    });
    showHistory(0);

    const analysisTopics = document.getElementById("analysisTopics");
    const analysisDetailTitle = document.getElementById("analysisDetailTitle");
    const analysisDetailText = document.getElementById("analysisDetailText");
    const analysisIcons = {
      "Melody": '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M11 31c7-8 13-13 25-16"/><path d="M35 15v17"/><ellipse cx="29" cy="34" rx="6" ry="4"/><path d="M17 25v12"/><ellipse cx="11" cy="39" rx="6" ry="4"/></svg>',
      "Rhythm": '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M18 8h12l8 33H10z"/><path d="M24 13v18"/><path d="m24 18 9-5"/><circle cx="24" cy="34" r="3"/></svg>',
      "Harmony": '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M16 12v23"/><path d="M30 8v23"/><path d="M16 12 30 8"/><ellipse cx="10" cy="37" rx="6" ry="4"/><ellipse cx="24" cy="33" rx="6" ry="4"/><path d="M36 17c4 3 4 11 0 14"/></svg>',
      "Instruments": '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M30 8 18 25"/><path d="m33 6 9 6-5 7-9-6z"/><path d="M18 24c-4-1-9 1-11 6-3 6 3 12 9 10 3-1 5-4 5-7 3 1 7-1 8-4 2-5-4-8-11-5z"/><circle cx="15" cy="33" r="3"/><path d="m22 23 9-13"/></svg>'
    };
    analysisTopics.replaceChildren();
    const showAnalysis = (index) => {
      const [title, text] = content.analysis[index];
      analysisDetailTitle.textContent = title;
      analysisDetailText.textContent = text;
      analysisTopics.querySelectorAll("button").forEach((button, buttonIndex) => {
        const selected = buttonIndex === index;
        button.classList.toggle("active", selected);
        button.setAttribute("aria-selected", String(selected));
      });
    };
    content.analysis.forEach(([title], index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "analysis-topic-button";
      button.setAttribute("role", "tab");
      button.innerHTML = `<span class="analysis-topic-icon">${analysisIcons[title] || ""}</span><span class="analysis-topic-label">${title}</span>`;
      button.addEventListener("click", () => showAnalysis(index));
      analysisTopics.append(button);
    });
    showAnalysis(0);
  }
  function selectRegion(region) {
    const item = courseCases[region];
    if (!item) return;
    currentTempo = item.bpm;
    stopSound();
    generatedPlayer.pause();
    drumPlayer.pause();
    drumPlayer.src = item.drumAudio;
    drumPlayer.load();
    document.getElementById("studio-main").classList.remove("active");
    const caseView = document.getElementById("case-view");
    caseView.classList.add("active");
    caseView.dataset.region = region;
    document.getElementById("caseTitle").textContent = item.title;
    const cover = document.getElementById("caseCover");
    cover.src = item.cover; cover.alt = item.coverAlt;
    document.getElementById("caseCoverCaption").textContent = item.coverCaption;
    const [sunoPath, sunoTitle, sunoDescription] = sunoSketches[region];
    const sunoPrompt = sunoSketches[region][3];
    const sunoPlayer = document.getElementById("sunoAudio");
    sunoPlayer.pause(); sunoPlayer.src = sunoPath; sunoPlayer.load();
    document.getElementById("sunoCaption").textContent = sunoTitle;
    document.getElementById("sunoDescription").textContent = sunoDescription;
    document.getElementById("sunoPromptText").textContent = sunoPrompt;
    loadOriginalRecording(item);
    document.getElementById("generationStatus").textContent = generationAvailability;
    renderGenerationFlow(item.layers);
    renderCaseContent(region);
    const player = document.getElementById("generatedAudio");
    player.hidden = true; player.removeAttribute("src"); player.load();
    window.scrollTo({ top: 0, behavior: "smooth" });
    history.replaceState(null, "", `#studio/case-${region}`);
  }
  document.querySelectorAll(".region-shape, .region-list-item, .map-city-dot").forEach((element) => {
    const region = element.dataset.region;
    element.addEventListener("pointerenter", () => showRegion(region));
    element.addEventListener("focus", () => showRegion(region));
    element.addEventListener("click", () => selectRegion(region));
    element.addEventListener("keydown", (event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); selectRegion(region); } });
  });
  document.getElementById("backToMap").addEventListener("click", () => {
    originalAudio.pause();
    document.getElementById("case-view").classList.remove("active"); document.getElementById("studio-main").classList.add("active");
    window.scrollTo({ top: 0, behavior: "smooth" }); history.replaceState(null, "", "#studio");
  });

  let generationAvailability = "Checking the local ACE-Step connection…";
  let aceConnected = false;
  let baseModelLoaded = false;
  let aceHealthChecked = false;
  async function checkAce() {
    try {
      const response = await fetch("/api/health");
      const data = await response.json();
      aceConnected = Boolean(data.connected);
      baseModelLoaded = Boolean(data.baseModelLoaded);
      if (!aceConnected) generationAvailability = "ACE-Step is not connected. Start the ACE-Step API (port 8001) and the TuneAtlas local server.";
      else if (!baseModelLoaded) generationAvailability = "ACE-Step is connected. Click Generate to load the Base model, then create three non-drum layers; the extracted drum stem plays locally in the browser.";
      else generationAvailability = "ACE-Step API and Base model are ready. Three non-drum layers will be generated and synced with the extracted drum stem.";
    } catch (_) {
      aceConnected = false; baseModelLoaded = false;
      generationAvailability = location.protocol === "file:" ? "Open the site through the TuneAtlas local server to connect to ACE-Step." : "ACE-Step is not connected. Start the local API and try again.";
    } finally {
      aceHealthChecked = true;
    }
    document.getElementById("generationStatus").textContent = generationAvailability;
  }
  async function ensureBaseModel(status) {
    if (!aceConnected) throw new Error("ACE-Step is not connected. Start the local API and try again.");
    if (!baseModelLoaded) {
      status.textContent = "Preparing ACE-Step: loading the Base model before generating the first layer…";
      const response = await fetch("/api/load-model", { method: "POST" });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || "The model could not be loaded.");
      baseModelLoaded = true;
      generationAvailability = "ACE-Step API and Base model are ready. Three non-drum layers will be generated and synced with the extracted drum stem.";
    }
  }
  async function generateAce() {
    const button = document.getElementById("generateAce");
    const status = document.getElementById("generationStatus");
    const region = location.hash.split("case-")[1] || "hongkong";
    if (!courseCases[region]) { status.textContent = "Select a song from the map first."; return; }
    button.disabled = true;
    button.setAttribute("aria-busy", "true");
    const player = document.getElementById("generatedAudio");
    player.hidden = true; player.removeAttribute("src"); player.load();
    let currentLayer = 1;
    try {
      if (!aceHealthChecked) await checkAce();
      await ensureBaseModel(status);
      updateGenerationFlow(1, "queued");
      status.textContent = "Sending the edited motif to the local ACE-Step API…";
      const response = await fetch("/api/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ caseId: region, notes: noteData, tempo: currentTempo }) });
      const job = await response.json();
      if (!response.ok) throw new Error(job.error || "Generation could not be started.");
      let result;
      for (let attempt = 0; attempt < 1800; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
        const poll = await fetch(`/api/jobs/${job.jobId}`);
        result = await poll.json();
        currentLayer = Number(result.currentLayer || currentLayer);
        updateGenerationFlow(currentLayer, result.status);
        status.textContent = result.status === "succeeded" ? "Three AI accompaniment layers are ready; the extracted drum stem is prepared." : `Generating accompaniment layer ${currentLayer} of three…`;
        if (result.status === "succeeded") break;
        if (result.status === "failed") throw new Error(result.message || "Generation failed.");
      }
      if (!result || result.status !== "succeeded") throw new Error("Generation took longer than expected. Check the local API and try again.");
      updateGenerationFlow(4, "succeeded");
      player.src = `/api/audio/${job.jobId}`;
      player.hidden = false;
      player.load();
      status.textContent = `Three AI accompaniment layers are ready to preview with the extracted drum stem and website motif: ${courseCases[region].layers.join(", " )}.`;
    } catch (error) {
      updateGenerationFlow(currentLayer, "failed");
      status.textContent = `Generation unavailable: ${error.message}`;
    } finally {
      button.disabled = false;
      button.removeAttribute("aria-busy");
    }
  }
  document.getElementById("generateAce").addEventListener("click", generateAce);

  renderControls(); renderStaff(); drawGeoMap(); showRegion("hongkong"); renderGenerationFlow(courseCases.hongkong.layers); checkAce();
  const initialParts = location.hash.slice(1).split("/");
  const initialPage = initialParts[0];
  if (["home", "studio", "reflection", "credits"].includes(initialPage)) goToPage(initialPage);
  if (initialPage === "studio" && initialParts[1] && initialParts[1].startsWith("case-")) selectRegion(initialParts[1].slice(5));
})();
