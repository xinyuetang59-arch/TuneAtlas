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
    hongkong: { region: "Hong Kong", year: "1979", title: "《狮子山下》", artist: "罗文 · Roman Tam", style: "Cantopop · lyrical ballad", work: "Roman Tam, 《狮子山下》 (1979), 3:43.", route: "A Hong Kong television theme song associated with collective memory and mutual support. Treat that association as historical framing, not a single meaning shared by every listener.", time: "Full track 3:43. Confirm the release edition and select an exact listening excerpt.", listen: "Listen for the lyrical melody, steady four-beat pulse, gradually layered strings and backing vocals, and the way the arrangement supports the vocal line.", track: "strings", instrument: "keyboard, bass, light drums and strings", copy: "The supplied song guide describes a steady pop-ballad pulse and a gradual string and backing-vocal build. This prototype translates those cues into a multi-layer arrangement without reproducing the song.", prompt: "Warm sustained strings, restrained rising phrases and a steady 4/4 Cantopop ballad feel; accompaniment only, leave space for the supplied motif.", borrow: "Suggested reference features: lyrical ballad support, sustained strings and gradual textural build. This is a prompt for a new accompaniment, not a reproduction of the record.", art: "HONG KONG<br>CANTOPOP" },
    taiwan: { region: "Taiwan", year: "1990", title: "《向前走》", artist: "林强 · Lim Giong", style: "New Taiwanese-language pop · electronic rock", work: "Lim Giong, 《向前走》 (1990), 6:07.", route: "The supplied guide links the song to Taiwanese-language pop, electronic rock and urban movement. The category refers to this song’s scene and language context, not all Taiwanese music.", time: "Full track 6:07. Confirm the release edition and select an exact listening excerpt.", listen: "Listen for the repeated electronic rhythm, synth timbre and forward-moving pulse; compare how those layers frame the melody.", track: "synth", instrument: "electronic drums, bass, synth and rhythm guitar", copy: "The guide highlights electronic sound and a repeated figure associated with forward motion. The prototype translates those traits into a multi-layer synth-rock accompaniment.", prompt: "Bright analog synthesizer, insistent repeating figure, forward-moving pulse and electronic-rock energy; synth accompaniment only, no vocals or new lead melody.", borrow: "Suggested reference features: an electronic repeating figure and forward propulsion. These are selected arrangement cues, not a complete definition of Taiwanese music.", art: "TAIWAN<br>ELECTRONIC ROCK" },
    mainland: { region: "Mainland China", year: "1986", title: "《一无所有》", artist: "崔健 · Cui Jian", style: "Chinese rock · folk-rock / ‘Northwest Wind’ framing", work: "Cui Jian, 《一无所有》 (1986), 5:35.", route: "The supplied guide connects electric rock instrumentation with folk melodic materials and the ‘Northwest Wind’ label. That label is a historical frame to examine, not a sound shared by all mainland Chinese popular music.", time: "Full track 5:35. Confirm the release edition and select an exact listening excerpt.", listen: "Listen for the persistent drum-and-bass pulse, gritty vocal delivery, electric-guitar texture and folk-like melodic color described in the guide.", track: "guitar", instrument: "drums, bass and electric guitar", copy: "This case focuses on a specific 1980s Chinese rock recording and the way folk references were framed in rock instrumentation.", prompt: "Gritty amplified electric guitar, driving repeated rock pulse, raw live-band energy and subtle pentatonic folk-like melodic color; guitar accompaniment only, leave space for supplied motif.", borrow: "Suggested reference features: electric-guitar drive, persistent rock pulse and folk-like melodic color. The model should create a new multi-layer arrangement, not copy the song.", art: "MAINLAND CHINA<br>CHINESE ROCK" },
    japan: { region: "Japan", year: "1961", title: "《上を向いて歩こう》", artist: "坂本九 · Kyu Sakamoto", style: "Shōwa kayōkyoku · Japanese pop", work: "Kyu Sakamoto, 《上を向いて歩こう》 (1961), 3:10; arranger: Hachidai Nakamura, per the supplied guide.", route: "The song is an example of postwar Japanese popular song, commonly discussed under kayōkyoku. Its international circulation also raises questions about translation, naming and how a song is marketed abroad.", time: "Full track 3:10. Confirm the recording edition and select an exact listening excerpt.", listen: "Listen for the jazz-influenced swing and syncopation noted in the guide, along with the relationship between flexible vocal phrasing and accompaniment.", track: "keyboard", instrument: "brush-style drums, bass and swinging keyboard", copy: "This case uses the guide’s jazz-influenced swing and syncopation as cues for a multi-layer kayōkyoku-inspired accompaniment.", prompt: "Light jazz-influenced syncopation, warm piano and organ comping, buoyant pulse and elegant gentle swing inspired by Shōwa kayōkyoku; keyboard accompaniment only.", borrow: "Suggested reference features: gentle swing, syncopation and keyboard comping. This is a limited arrangement comparison, not a claim that all Japanese pop sounds alike.", art: "JAPAN<br>SHŌWA KAYŌKYOKU" },
    korea: { region: "South Korea", year: "1992", title: "《난 알아요》", artist: "서태지와 아이들 · Seo Taiji and Boys", style: "Early K-pop · dance-pop / New Jack Swing", work: "Seo Taiji and Boys, 《난 알아요》 (“I Know,” 1992), 3:48.", route: "The guide presents this as an early K-pop case combining rap-like delivery, electronic syncopation and dance-pop. It can open discussion of genre hybridity and changing youth-oriented pop production in early-1990s South Korea.", time: "Full track 3:48. Confirm the recording edition and select an exact listening excerpt.", listen: "Listen for the contrast between spoken/rap-like and sung sections, syncopated electronic rhythm and synth texture described in the guide.", track: "drums", instrument: "syncopated drums, synth bass, synth and keyboard", copy: "The guide emphasizes rhythmic syncopation and a mix of rap-like and sung sections. This prototype keeps the user’s motif in the foreground and builds a multi-layer dance groove around it.", prompt: "Tight electronic kick and snare, swung syncopated groove, crisp hi-hats and energetic early-1990s dance-pop feel inspired by New Jack Swing; drums only, no vocals.", borrow: "Suggested reference features: syncopated dance groove and an electronic drum palette. This new instrumental backing does not recreate the original song or its vocal performance.", art: "SOUTH KOREA<br>EARLY K-POP" }
  };

  Object.assign(courseCases.hongkong, { layers: ["键盘", "贝斯", "鼓组", "弦乐"], cover: "assets/covers/hongkong.jpg", coverAlt: "罗文 1979 年专辑《好歌献给您》封面", coverCaption: "《狮子山下》 · 1979", audio: "assets/audio/hongkong.mp3" });
  Object.assign(courseCases.taiwan, { layers: ["鼓组", "贝斯", "合成器", "吉他"], cover: "assets/covers/taiwan.jpg", coverAlt: "林强 1990 年专辑《向前走》封面", coverCaption: "《向前走》 · 1990", audio: "assets/audio/taiwan.mp3" });
  Object.assign(courseCases.mainland, { instrument: "drums, bass, electric guitar and percussion", layers: ["鼓组", "贝斯", "吉他", "打击乐"], cover: "assets/covers/mainland.jpg", coverAlt: "崔健专辑《新长征路上的摇滚》封面，其中收录《一无所有》", coverCaption: "《一无所有》 · 1986", audio: "assets/audio/mainland.mp3" });
  Object.assign(courseCases.japan, { instrument: "brush-style drums, bass, swinging keyboard and strings", layers: ["鼓组", "贝斯", "键盘", "弦乐"], cover: "assets/covers/japan.jpg", coverAlt: "坂本九《上を向いて歩こう》1961 年原版单曲封面", coverCaption: "《上を向いて歩こう》 · 1961 年单曲", audio: "assets/audio/japan.mp3" });
  Object.assign(courseCases.korea, { layers: ["鼓组", "贝斯", "合成器", "键盘"], cover: "assets/covers/korea.jpg", coverAlt: "徐太志和孩子们 1992 年首张同名专辑封面", coverCaption: "《난 알아요》 · 1992", audio: "assets/audio/korea.mp3" });

  const caseContent = {
    hongkong: {
      version: [["歌曲年份", "1979 年"], ["表演者", "罗文"], ["语言", "粤语"], ["专辑或影视来源", "香港电台同名电视剧《狮子山下》主题曲"], ["录音版本", "2023 年合辑《怀顾：一个顾嘉煇的时代》收录的 1979 年录音"]],
      history: [["从社区故事到城市共同记忆", "1972 年起制作的《狮子山下》，早期讲述九龙徙置区一家三代的生活。剧集让观众先认识住房条件有限、仍然彼此照应的街坊生活，歌曲则成为这些故事的主题表达。"], ["从电视剧主题曲到公共演说", "2002 年，香港财政司司长在预算案演辞中引用歌曲副歌，向全港市民传递勉励。歌曲由原本面向电视剧观众的社区故事，逐渐进入更广泛的公共表达场合。"]],
      analysis: [["旋律", "歌曲以主歌和副歌的交替构成清楚的段落感。主歌旋律较为舒展，副歌的音域和力度有所展开，形成从个人叙述走向集体表达的效果。歌曲主歌与副歌在旋律和节奏上有所变化，间奏也重新呈现了前段的旋律材料。"], ["节奏", "歌曲以稳定的四拍子脉动为基础，整体速度平稳。副歌中鼓组对第二、第四拍的强调，让拍感更鲜明；部分乐句加入切分和较短的音符，增加推进感。结尾的速度放缓，使歌曲收束得更从容。"], ["和声", "主歌与副歌之间出现调性对比，让副歌听起来更开阔。这里的重点不是复杂的和弦变化，而是和声配合段落转换，帮助歌曲从叙述走向较有力量的副歌。"], ["乐器", "钢琴提供前奏和和声基础；弦乐、木管和铜管在歌声间补充旋律线条，也让副歌的音响更饱满。鼓组在副歌中更突出，配器层次随段落逐渐扩展。"]]
    },
    taiwan: {
      version: [["歌曲年份", "1990 年"], ["表演者", "林强"], ["语言", "台语（台湾闽南语）"], ["专辑或影视来源", "同名专辑《向前走》"], ["录音版本", "滚石唱片发行的《向前走》录音及官方 MV"]],
      history: [["北上谋生的青年经历", "林强退伍后从台湾中部来到台北寻找工作，做过唱片行店员和传播公司助理。这段经历成为歌曲的叙事基础，描绘青年离开故乡、前往城市谋生的过程。"], ["解严后的母语意识与创作选择", "1987 年台湾解严后，过去受到限制的书籍逐渐重新流通。林强在访谈中提到，阅读台语文著作影响了他对母语的认识，并促使他选择用台语创作。"], ["台北作为迁移目的地", "歌曲将台北描绘为青年前往寻找机会的目的地。MV 在当时新建的台北车站拍摄，使歌曲中的迁移故事与真实的城市空间产生联系。"]],
      analysis: [["旋律", "歌曲的主要听觉记忆来自反复出现的核心句和具有号召感的演唱。反复的句子让听众容易抓住歌曲的方向感，也突出标题“向前走”所表达的行动意象。"], ["节奏", "歌曲采用较有推动力的四拍摇滚节奏，鼓和贝斯维持持续脉动，吉他的和弦伴奏强化前进感。与较慢、铺陈型的抒情歌相比，这种稳定推进的节奏让歌曲显得更有行动性。"], ["和声", "和声主要为旋律和节奏提供稳定支撑。和声没有抢走注意力，节奏和反复的主旋律更突出。"], ["乐器", "合成器音型在开头建立音响背景，之后吉他、鼓和贝斯加入，增强乐队感。后段增加类似弦乐的合成器音色与和声人声，使声音层次变厚，也令情绪进一步展开。"]]
    },
    mainland: {
      version: [["歌曲年份", "1986 年（首次受到广泛关注的演出）"], ["表演者", "崔健"], ["语言", "普通话"], ["专辑或影视来源", "1989 年专辑《新长征路上的摇滚》"], ["录音版本", "1989 年专辑录音版"]],
      history: [["从个人情感出发的创作起点", "崔健曾将《一无所有》描述为一首简单的情歌。歌曲最初通过一个「我」向「你」发问，表达一个自觉一无所有的人能否得到对方的爱。"], ["北京演出使歌曲进入公众视野", "1986 年，北京举办纪念国际和平年的大型演唱会。崔健受邀登台演唱《一无所有》，歌曲由此获得更广泛的关注。"], ["从个人表达转变为集体表达", "1980 年代末，北京大学学生宿舍经常通过卡式录音机播放这首歌。1989 年，学生又在运动中唱起它。原本属于个人的第一人称「我」，在集体演唱中获得了共同处境的表达意义。"]],
      analysis: [["旋律", "主唱以强烈、接近呼喊的方式呈现旋律，歌词中的追问和核心句反复出现，使歌曲带有持续施压的感觉。不仅旋律靠流畅、装饰性的歌唱吸引了听众，而且演唱的力度和语气也成为了表达的一部分。"], ["节奏", "鼓、贝斯和电吉他构成稳定而有冲击力的摇滚脉动。节奏为主唱的强烈表达提供支撑，也让歌曲具有适合现场合唱的能量。"], ["和声", "和声以摇滚乐队的整体音响托住主旋律。和声与节奏形成稳定底层，让人声和器乐的张力更突出。"], ["乐器", "电吉他和节奏组建立摇滚音响，间奏中有明显的唢呐音色，在人声的部分可以听到类似笛子的回应旋律。唢呐与电吉他并置，产生传统音色和现代摇滚音响之间的对照。访谈中，崔健回忆自己创作时是抱着吉他组合旋律和节拍，后来填入歌词才意识到它成为一首“中国歌”。他并没有把“民族乐器加摇滚”当成固定公式，可以帮助我们把作品理解为一种创作和组合的结果，"]]
    },
    japan: {
      version: [["歌曲年份", "1961 年"], ["表演者", "坂本九"], ["语言", "日语"], ["专辑或影视来源", "日本单曲发行；1963 年以 Sukiyaki 为名在美国发行"], ["录音版本", "坂本九日语原录音（单声道版本）"]],
      history: [["NHK 电视节目与歌曲传播", "歌曲最初由中村八大为自己的音乐会创作，永六辅填词，坂本九于 1961 年东京音乐会上演唱，随后又通过 NHK 电视节目传播。"], ["美军广播与美国流行音乐的影响", "驻日美军电台播放美国流行音乐，年轻的坂本九通过广播接触并学习美国流行歌曲，也曾在服务美军的场所表演。"], ["反安保运动与歌词的时代解读", "词作者永六辅曾参与反对修订《日美安全保障条约》的运动。PBS 将歌词中独自走路、抬头忍住眼泪的形象与抗议受挫联系起来。不过，歌词并未直接提及条约，因此这一政治含义属于一种历史解读。"], ["国际发行中的日本形象", "1963 年，歌曲以 Sukiyaki 为名在美国发行，保留了日语原录音，但唱片标题改用了日本菜名。这一命名影响了海外听众对歌曲及日本的联想。"]],
      analysis: [["旋律", "歌曲以容易记忆的主旋律为中心，旋律线条由演唱者清楚呈现，器乐间奏则延续歌曲的旋律记忆。录音中有口哨般的旋律段落。"], ["节奏", "录音的速度较慢，听起来有稳定、规律的拍感。节奏没有突出强烈的舞曲推进，而是为人声旋律留出空间。原曲伴奏带有管弦乐色彩，而且演唱中的音节处理与摇滚乐、摇滚abilly风格有关。"], ["和声", "旋律和伴奏形成较清楚、易跟随的流行歌曲框架。旋律带有大调五声音阶特征，有助于解释其旋律为什么容易被记住。"], ["乐器", "录音中开头可听到类似木琴或马林巴的明亮音色，低音区有较暗的管乐色彩，之后由人声承担主要旋律。"]]
    },
    korea: {
      version: [["歌曲年份", "1992 年"], ["表演者", "徐太志和孩子们（Seo Taiji and Boys）"], ["语言", "韩语"], ["专辑或影视来源", "1992 年首张同名专辑"], ["录音版本", "组合官方修复版 MV 对应录音"]],
      history: [["美国流行音乐与新的创作工具", "徐太志离开重金属乐队 Sinawe 后，开始尝试使用采样器和电子乐器制作伴奏，并向舞者梁铉锡学习舞蹈。他希望将自己接触到的美国流行音乐元素融入创作。"], ["梨泰院俱乐部与美国黑人舞曲传播", "首尔梨泰院靠近龙山美军基地，部分原先主要服务美军的俱乐部逐渐向韩国顾客开放，成为当地舞者接触美国黑人流行音乐和舞步的渠道。这一环境为 New Jack Swing 等舞曲元素在韩国的传播提供了条件。"], ["电视演出与韩国年轻听众的接受", "1992 年 4 月 11 日，组合登上 MBC 节目。一位评委认为歌曲旋律偏弱，但节目播出后却获得公众热烈支持。这反映出韩国年轻听众对新型流行音乐表达方式的接受。"]],
      analysis: [["旋律", "歌曲在人声表达上结合了说唱段落与旋律性较强的副歌。两种唱法形成对比：说唱强调节奏和语言推进，副歌则提供更容易记忆和跟唱的旋律中心。这样的结构使人声本身成为编曲的重要组成部分。"], ["节奏", "歌曲以鲜明的舞曲节拍为基础，鼓组和贝斯提供持续推进的律动。短促、重复的高音合成器音型从开头延续到主歌，形成稳定的节奏性标记；节拍上的铃声般重音则增加了层次。"], ["和声", "和声为说唱与副歌提供流行歌曲框架。现阶段可以强调段落之间的听感对比：主歌更突出节奏和说唱，副歌则让旋律性与人声层次变得更明显。"], ["乐器", "电子鼓、贝斯和合成器构成明显的电子舞曲质感。歌曲同时把说唱、流行演唱和摇滚元素放在同一首歌中。学术研究将 Seo Taiji and Boys 的音乐描述为结合说唱、灵魂乐、摇滚和电子舞曲等多种元素的流行音乐实践。"]]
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
  document.getElementById("playArrangement").addEventListener("click", () => play("motif"));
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
  function showRegion(region) {
    const info = courseCases[region]; if (!info) return;
    document.getElementById("tooltipRegion").textContent = info.region;
    document.getElementById("tooltipStyle").textContent = `${info.year} · ${info.title} · ${info.style}`;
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
    const labels = { mainland: [107, 33, "CHINA"], korea: [128, 37, "KOREAN PENINSULA"], japan: [138, 37, "JAPAN"], taiwan: [121, 27, "TAIWAN"], hongkong: [111, 20.5, "HONG KONG"] };
    document.querySelectorAll(".map-label[data-label-region]").forEach((label) => {
      const [lon, lat] = labels[label.dataset.labelRegion];
      label.setAttribute("x", (lon - 73) * 9.6 + 10); label.setAttribute("y", (55 - lat) * 10.2 + 16);
    });
  }
  function renderGenerationFlow(layers) {
    document.querySelectorAll(".flow-step").forEach((step, index) => {
      step.classList.remove("is-active", "is-complete", "is-failed");
      step.querySelector("b").textContent = layers[index] || `Layer ${index + 1}`;
      step.querySelector("small").textContent = "等待中";
    });
    const flow = document.getElementById("generationFlow");
    flow.setAttribute("aria-valuenow", "0");
    flow.setAttribute("aria-valuetext", "四个音轨等待生成");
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
    originalToggle.setAttribute("aria-label", playing ? "暂停原曲" : "播放原曲");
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
      showNotice("原曲已载入，但当前本地服务可能限制进度跳转。");
    }
  }
  originalToggle.addEventListener("click", async () => {
    if (originalAudio.paused || originalAudio.ended) {
      try { await originalAudio.play(); }
      catch (_) { showNotice("暂时无法播放原曲，请确认音频文件可用。"); }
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
    const activeIndex = Math.max(0, Math.min(steps.length - 1, Number(currentLayer || 1) - 1));
    steps.forEach((step, index) => {
      step.classList.remove("is-active", "is-complete", "is-failed");
      const label = step.querySelector("small");
      if (state === "succeeded" || index < activeIndex) {
        step.classList.add("is-complete"); label.textContent = "已完成";
      } else if (state === "failed" && index === activeIndex) {
        step.classList.add("is-failed"); label.textContent = "失败";
      } else if ((state === "running" || state === "queued") && index === activeIndex) {
        step.classList.add("is-active"); label.textContent = state === "queued" ? "排队中" : "生成中";
      } else {
        label.textContent = "等待中";
      }
    });
    const completed = state === "succeeded" ? steps.length : Math.max(0, activeIndex);
    const flow = document.getElementById("generationFlow");
    flow.setAttribute("aria-valuenow", String(completed));
    flow.setAttribute("aria-valuetext", state === "succeeded" ? "四个音轨已全部完成" : `正在生成第 ${activeIndex + 1} 个音轨，共四个`);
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
      "旋律": '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M11 31c7-8 13-13 25-16"/><path d="M35 15v17"/><ellipse cx="29" cy="34" rx="6" ry="4"/><path d="M17 25v12"/><ellipse cx="11" cy="39" rx="6" ry="4"/></svg>',
      "节奏": '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M18 8h12l8 33H10z"/><path d="M24 13v18"/><path d="m24 18 9-5"/><circle cx="24" cy="34" r="3"/></svg>',
      "和声": '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M16 12v23"/><path d="M30 8v23"/><path d="M16 12 30 8"/><ellipse cx="10" cy="37" rx="6" ry="4"/><ellipse cx="24" cy="33" rx="6" ry="4"/><path d="M36 17c4 3 4 11 0 14"/></svg>',
      "乐器": '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M30 8 18 25"/><path d="m33 6 9 6-5 7-9-6z"/><path d="M18 24c-4-1-9 1-11 6-3 6 3 12 9 10 3-1 5-4 5-7 3 1 7-1 8-4 2-5-4-8-11-5z"/><circle cx="15" cy="33" r="3"/><path d="m22 23 9-13"/></svg>'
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
    stopSound();
    document.getElementById("studio-main").classList.remove("active");
    const caseView = document.getElementById("case-view");
    caseView.classList.add("active");
    caseView.dataset.region = region;
    document.getElementById("caseTitle").textContent = item.title;
    const cover = document.getElementById("caseCover");
    cover.src = item.cover; cover.alt = item.coverAlt;
    document.getElementById("caseCoverCaption").textContent = item.coverCaption;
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

  let generationAvailability = "正在检查 ACE-Step 本地连接……";
  let aceConnected = false;
  let baseModelLoaded = false;
  let aceHealthChecked = false;
  async function checkAce() {
    try {
      const response = await fetch("/api/health");
      const data = await response.json();
      aceConnected = Boolean(data.connected);
      baseModelLoaded = Boolean(data.baseModelLoaded);
      if (!aceConnected) generationAvailability = "尚未连接 ACE-Step。请启动 ACE-Step API（端口 8001）和 TuneAtlas 本地服务器。";
      else if (!baseModelLoaded) generationAvailability = "ACE-Step 已连接。点击生成后会先加载 Base 模型，再依次生成四个音轨。";
      else generationAvailability = "ACE-Step API 与 Base 模型已就绪，可以开始生成四轨伴奏。";
    } catch (_) {
      aceConnected = false; baseModelLoaded = false;
      generationAvailability = location.protocol === "file:" ? "请通过 TuneAtlas 本地服务器打开网站，才能连接 ACE-Step。" : "尚未连接 ACE-Step，请启动本地 API 后重试。";
    } finally {
      aceHealthChecked = true;
    }
    document.getElementById("generationStatus").textContent = generationAvailability;
  }
  async function ensureBaseModel(status) {
    if (!aceConnected) throw new Error("尚未连接 ACE-Step，请启动本地 API 后重试。");
    if (!baseModelLoaded) {
      status.textContent = "正在准备 ACE-Step：生成第一轨前先加载 Base 模型……";
      const response = await fetch("/api/load-model", { method: "POST" });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || "模型加载失败。");
      baseModelLoaded = true;
      generationAvailability = "ACE-Step API 与 Base 模型已就绪，可以开始生成四轨伴奏。";
    }
  }
  async function generateAce() {
    const button = document.getElementById("generateAce");
    const status = document.getElementById("generationStatus");
    const region = location.hash.split("case-")[1] || "hongkong";
    if (!courseCases[region]) { status.textContent = "请先从地图中选择一首歌曲。"; return; }
    button.disabled = true;
    button.setAttribute("aria-busy", "true");
    const player = document.getElementById("generatedAudio");
    player.hidden = true; player.removeAttribute("src"); player.load();
    let currentLayer = 1;
    try {
      if (!aceHealthChecked) await checkAce();
      await ensureBaseModel(status);
      updateGenerationFlow(1, "queued");
      status.textContent = "正在把编辑后的动机发送到本地 ACE-Step API……";
      const response = await fetch("/api/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ caseId: region, notes: noteData, tempo: Number(tempo.value) }) });
      const job = await response.json();
      if (!response.ok) throw new Error(job.error || "无法开始生成。");
      let result;
      for (let attempt = 0; attempt < 1800; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
        const poll = await fetch(`/api/jobs/${job.jobId}`);
        result = await poll.json();
        currentLayer = Number(result.currentLayer || currentLayer);
        updateGenerationFlow(currentLayer, result.status);
        status.textContent = result.status === "succeeded" ? "四个音轨已经全部生成。" : `正在生成第 ${currentLayer} 个音轨，共四个……`;
        if (result.status === "succeeded") break;
        if (result.status === "failed") throw new Error(result.message || "生成失败。");
      }
      if (!result || result.status !== "succeeded") throw new Error("生成时间超出预期，请检查本地 API 后重试。");
      updateGenerationFlow(4, "succeeded");
      player.src = `/api/audio/${job.jobId}`;
      player.hidden = false;
      player.load();
      status.textContent = `四轨伴奏已完成：${courseCases[region].layers.join("、")}。可在下方与网站旋律一起试听。`;
    } catch (error) {
      updateGenerationFlow(currentLayer, "failed");
      status.textContent = `暂时无法生成：${error.message}`;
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
