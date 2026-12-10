// 우리 마을 10년 계획 – 화면, 마을 그림(픽셀아트), 진행
(() => {
  "use strict";
  const S = window.SIM, C = window.SimCore, A = C.A;
  const $ = (id) => document.getElementById(id);

  // ───────── 소리 ─────────
  let audioCtx = null, muted = localStorage.getItem("ecosim-muted") === "1";
  function tone(freq, start = 0, dur = 0.12, type = "sine", vol = 0.12) {
    if (muted) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const t = audioCtx.currentTime + start;
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(audioCtx.destination); o.start(t); o.stop(t + dur + 0.05);
    } catch {}
  }
  const sfx = {
    tap: () => tone(660, 0, 0.05, "triangle", 0.08),
    build: () => { [0, 0.09, 0.18].forEach((s, i) => tone(180 + i * 40, s, 0.09, "square", 0.05)); tone(784, 0.3, 0.15, "triangle", 0.1); },
    care: () => { tone(523, 0, 0.1, "triangle"); tone(659, 0.1, 0.1, "triangle"); tone(880, 0.2, 0.2, "triangle"); },
    good: () => { tone(659, 0, 0.1); tone(988, 0.1, 0.18); },
    bad: () => { tone(330, 0, 0.18, "sawtooth", 0.06); tone(247, 0.16, 0.26, "sawtooth", 0.06); },
    ok: () => { tone(784, 0, 0.1); tone(1047, 0.1, 0.2); },
    no: () => { tone(262, 0, 0.25, "square", 0.05); },
    win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.25, "triangle", 0.12)),
  };
  function syncSound() { for (const b of [$("btn-sound"), $("btn-sound2"), $("btn-sound3")]) b.textContent = muted ? "🔇" : "🔊"; }
  for (const b of [$("btn-sound"), $("btn-sound2"), $("btn-sound3")]) b.addEventListener("click", () => { muted = !muted; localStorage.setItem("ecosim-muted", muted ? "1" : "0"); syncSound(); sfx.tap(); });
  syncSound();
  function toggleFull() {
    const d = document;
    if (!d.fullscreenElement) (d.documentElement.requestFullscreen || d.documentElement.webkitRequestFullscreen)?.call(d.documentElement);
    else (d.exitFullscreen || d.webkitExitFullscreen)?.call(d);
  }
  $("btn-full").addEventListener("click", toggleFull);
  $("btn-full2").addEventListener("click", toggleFull);

  // ───────── 상태 ─────────
  let st = C.newState();
  let region = "mountain";
  let pending = null;   // 결정 창에 띄운 선택지
  let busy = false;

  // ───────── 게이지 ─────────
  const gaugeEls = {};
  for (const g of S.GAUGES) {
    const el = document.createElement("div");
    el.className = "gauge " + g.key;
    el.title = g.tip;
    el.innerHTML = `<div class="g-top"><span>${g.emoji}</span><span class="g-name">${g.name}</span><span class="g-val">0</span></div>
      <div class="g-bar"><div class="g-fill"></div><div class="g-goal" style="left:${S.GOAL}%"></div></div>`;
    $("gauges").appendChild(el);
    gaugeEls[g.key] = el;
    const chip = document.createElement("div");
    chip.className = "goal-chip";
    chip.innerHTML = `${g.emoji} ${g.name}<small>${g.tip}</small>`;
    $("goal-row").appendChild(chip);
  }
  function renderGauges(diff) {
    for (const g of S.GAUGES) {
      const el = gaugeEls[g.key], v = st.v[g.key];
      el.querySelector(".g-val").textContent = v;
      el.querySelector(".g-fill").style.width = v + "%";
      el.classList.toggle("low", v < 40);
      const d = diff && diff[g.key];
      if (d) {
        const f = document.createElement("div");
        f.className = "float " + (d > 0 ? "up" : "down");
        f.textContent = `${g.emoji} ${d > 0 ? "+" : "−"}${Math.abs(d)}`;
        el.appendChild(f);
        setTimeout(() => f.remove(), 1900);
      }
    }
    $("year-num").textContent = Math.min(st.year, S.YEARS);
  }

  // ───────── 탭·카드 ─────────
  const tabEls = {};
  for (const r of S.REGIONS) {
    const b = document.createElement("button");
    b.className = "tab";
    b.setAttribute("role", "tab");
    b.innerHTML = `<span>${r.emoji}</span><span>${r.name.replace(" 지역", "")}</span><span class="cnt"></span>`;
    b.addEventListener("click", () => { sfx.tap(); setRegion(r.key); });
    $("tabs").appendChild(b);
    tabEls[r.key] = b;
  }
  function setRegion(k) { region = k; World.setRegion(k); renderCards(); }
  function renderCards() {
    for (const r of S.REGIONS) {
      tabEls[r.key].setAttribute("aria-selected", r.key === region);
      const list = S.ACTIONS.filter((a) => a.region === r.key);
      const done = list.filter((a) => C.has(st, a.id)).length;
      tabEls[r.key].querySelector(".cnt").textContent = `${done}/${list.length}`;
    }
    const box = $("cards");
    box.innerHTML = "";
    for (const a of S.ACTIONS.filter((x) => x.region === region)) {
      const av = C.available(st, a.id);
      const b = document.createElement("button");
      const built = av.reason === "built";
      b.className = `card ${a.kind}${built ? " built" : ""}`;
      b.disabled = !av.ok;
      const lock = built ? `✔ ${st.built[a.id]}년째에 했어요` : !av.ok ? `🔒 ${av.reason}` : "";
      b.innerHTML = `<span class="c-kind">${a.kind === "dev" ? "개발" : "환경 지키기"}</span><span class="c-emoji">${a.emoji}</span>
        <span class="c-text"><span class="c-name">${a.name}</span>${lock ? `<span class="c-lock">${lock}</span>` : ""}</span>`;
      b.addEventListener("click", () => openDecide(a.id));
      box.appendChild(b);
    }
  }

  // ───────── 결정 ─────────
  function openDecide(id) {
    if (busy) return;
    sfx.tap();
    const a = A[id];
    pending = id;
    $("decide-emoji").textContent = a.emoji;
    const r = S.REGIONS.find((x) => x.key === a.region);
    $("decide-tag").textContent = `${r.emoji} ${r.name} · ${a.kind === "dev" ? "개발하기" : "환경 지키기"}`;
    $("decide-name").textContent = a.name;
    $("decide-pro").textContent = a.pro;
    $("decide-con").textContent = a.con;
    $("decide").hidden = false;
  }
  $("btn-cancel").addEventListener("click", () => { sfx.tap(); $("decide").hidden = true; pending = null; });
  $("decide").addEventListener("click", (e) => { if (e.target.id === "decide") $("btn-cancel").click(); });
  $("btn-confirm").addEventListener("click", () => {
    if (!pending || busy) return;
    const id = pending; pending = null;
    $("decide").hidden = true;
    busy = true;
    const a = A[id];
    const diff = C.choose(st, id);
    World.built(id);
    a.kind === "dev" ? sfx.build() : sfx.care();
    renderGauges(diff);
    renderCards();
    const yearNow = st.year;
    setTimeout(() => {
      const end = C.yearEnd(st);
      showNews(id, diff, end, yearNow);
    }, 1500);
  });

  // ───────── 마을 신문 ─────────
  function chipsHtml(diff) {
    return S.GAUGES.filter((g) => diff[g.key]).map((g) => {
      const d = diff[g.key];
      return `<span class="chip ${d > 0 ? "up" : "down"}">${g.emoji} ${g.name} ${d > 0 ? "+" : "−"}${Math.abs(d)}</span>`;
    }).join("");
  }
  function showNews(id, diff, end, yearNow) {
    const a = A[id];
    $("news-year").textContent = `${yearNow}년째`;
    $("news-emoji").textContent = a.emoji;
    $("news-done").textContent = a.done;
    $("news-fx").innerHTML = chipsHtml(diff);
    const ev = end.event, box = $("news-event");
    if (ev) {
      box.hidden = false;
      box.className = "news-event " + ev.tone;
      $("ev-head").textContent = `${ev.emoji} ${ev.head}`;
      $("ev-text").textContent = ev.text;
      $("ev-why").textContent = ev.why;
      $("ev-fx").innerHTML = chipsHtml(ev.fx);
      setTimeout(() => (ev.tone === "bad" ? sfx.bad() : ev.tone === "good" ? sfx.good() : sfx.tap()), 300);
    } else {
      box.hidden = false;
      box.className = "news-event";
      $("ev-head").textContent = "🍃 조용한 한 해가 지나갔어요";
      $("ev-text").textContent = "큰 사건 없이 마을 사람들이 평소처럼 지냈어요.";
      $("ev-why").textContent = "";
      $("ev-fx").innerHTML = "";
    }
    const ul = $("news-ongoing");
    ul.innerHTML = end.ongoing.filter((o) => Object.values(o.fx).some(Boolean))
      .map((o) => `<li>${o.text} ${Object.entries(o.fx).filter(([, v]) => v).map(([k, v]) => `${S.GAUGES.find((g) => g.key === k).emoji}${v > 0 ? "+" : "−"}${Math.abs(v)}`).join(" ")}</li>`).join("");
    ul.hidden = !ul.innerHTML;
    $("btn-next").textContent = yearNow >= S.YEARS ? "10년 결과 보기 ▶" : "다음 해로 ▶";
    $("news").hidden = false;
    const tot = {};
    for (const o of [ev ? ev.fx : {}, ...end.ongoing.map((o) => o.fx)]) for (const k in o) tot[k] = (tot[k] || 0) + o[k];
    renderGauges(tot);
  }
  $("btn-next").addEventListener("click", () => {
    sfx.tap();
    $("news").hidden = true;
    const over = C.nextYear(st);
    busy = false;
    renderGauges();
    renderCards();
    if (over) showResult();
    else toast(`📅 ${st.year}년째가 시작되었어요`);
  });

  function toast(text) {
    const t = $("toast");
    t.hidden = true; void t.offsetWidth;
    t.textContent = text; t.hidden = false;
    clearTimeout(toast._t); toast._t = setTimeout(() => (t.hidden = true), 2300);
  }

  // ───────── 결과 ─────────
  let playerName = "";
  function showResult() {
    const sc = C.score(st);
    $("result-name").textContent = `${playerName || "우리"} 군수님의 마을`;
    $("result-stars").innerHTML = [1, 2, 3].map((i) => `<span class="${i <= sc.stars ? "" : "off"}">⭐</span>`).join("");
    $("result-msg").innerHTML = `<b>${sc.title}</b><br>${sc.msg}`;
    $("result-gauges").innerHTML = S.GAUGES.map((g) => {
      const v = st.v[g.key];
      return `<div class="rg ${v >= S.GOAL ? "ok" : v < 45 ? "low" : "mid"}">${g.emoji} ${g.name}<b>${v}</b></div>`;
    }).join("");
    $("result-log").innerHTML = st.log.map((l) => {
      const a = A[l.id];
      return `<div class="log-row"><span class="y">${l.year}년째</span><span>${a.emoji} ${a.name}</span><span class="k ${a.kind}">${a.kind === "dev" ? "개발" : "환경 지키기"}</span></div>`;
    }).join("");
    $("result").hidden = false;
    if (sc.stars === 3) { sfx.win(); confetti(); } else sfx.good();
    const best = +(localStorage.getItem("ecosim-best") || 0);
    if (sc.stars > best) localStorage.setItem("ecosim-best", sc.stars);
  }
  $("btn-view").addEventListener("click", () => {
    sfx.tap();
    $("result").hidden = true;
    const b = document.createElement("button");
    b.className = "big-btn primary back-btn";
    b.textContent = "📋 결과로 돌아가기";
    b.addEventListener("click", () => { b.remove(); $("result").hidden = false; });
    document.body.appendChild(b);
  });

  // ───────── 보고서 ─────────
  let reportBlob = null, reportUrl = null, quizDone = null;
  async function openReport() {
    sfx.tap();
    $("report").hidden = false;
    $("report-msg").textContent = "만드는 중…";
    $("btn-save").disabled = true;
    $("report-img").removeAttribute("src");
    await new Promise((r) => setTimeout(r, 50));
    const cv = await Report.make(st, { name: playerName, quiz: quizDone, thought });
    reportBlob = await new Promise((r) => cv.toBlob(r, "image/png"));
    if (reportUrl) URL.revokeObjectURL(reportUrl);
    reportUrl = URL.createObjectURL(reportBlob);
    $("report-img").src = reportUrl;
    $("report-msg").textContent = "아래 버튼으로 저장하세요";
    $("btn-save").disabled = false;
  }
  function reportName() {
    const d = new Date(), p = (n) => String(n).padStart(2, "0");
    return `my-village-report-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.png`; // 한글 파일 이름은 일부 브라우저에서 깨져서 영문으로
  }
  // 나의 생각 쓰기 → 보고서
  let thought = "";
  function openThink() {
    sfx.tap();
    $("think-text").value = thought;
    updateThinkCount();
    $("think").hidden = false;
  }
  function updateThinkCount() { $("think-count").textContent = `${$("think-text").value.length} / 200`; }
  $("think-text").addEventListener("input", updateThinkCount);
  $("think-chips").addEventListener("click", (e) => {
    const b = e.target.closest(".chip-btn"); if (!b) return;
    const ta = $("think-text"), add = b.textContent;
    const v = ta.value, sep = v && !/\s$/.test(v) ? " " : "";
    ta.value = (v + sep + add).slice(0, 200);
    updateThinkCount(); ta.focus();
    ta.setSelectionRange(ta.value.length, ta.value.length);
  });
  $("btn-think-close").addEventListener("click", () => { sfx.tap(); thought = $("think-text").value.trim(); $("think").hidden = true; });
  $("btn-think-done").addEventListener("click", () => {
    thought = $("think-text").value.trim();
    $("think-text").blur();
    $("think").hidden = true;
    openReport();
  });
  $("btn-report").addEventListener("click", openThink);
  $("btn-report2").addEventListener("click", openThink);
  $("btn-report-close").addEventListener("click", () => { sfx.tap(); $("report").hidden = true; });
  $("btn-save").addEventListener("click", async () => {
    if (!reportBlob) return;
    sfx.tap();
    const name = reportName();
    // 1) 바로 내려받기(크롬·삼성 인터넷)
    try {
      const a = document.createElement("a");
      a.href = reportUrl; a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      $("report-msg").textContent = "✅ 저장했어요 (다운로드 폴더)";
    } catch {
      $("report-msg").textContent = "그림을 길게 눌러 저장하세요";
    }
  });

  // ───────── 마무리 문제 ─────────
  let qs = [], qi = 0, qRight = 0;
  $("btn-quiz").addEventListener("click", () => {
    sfx.tap();
    $("result").hidden = true;
    qs = [...S.QUIZ].sort(() => Math.random() - 0.5).slice(0, 4);
    qi = 0; qRight = 0;
    showQ();
    $("quiz").hidden = false;
  });
  function showQ() {
    const q = qs[qi];
    $("quiz-count").textContent = `${qi + 1} / ${qs.length}`;
    $("quiz-text").textContent = q.q;
    $("quiz-fb").hidden = true;
    document.querySelectorAll(".ox-btn").forEach((b) => { b.disabled = false; b.classList.remove("right", "wrong"); });
  }
  document.querySelectorAll(".ox-btn").forEach((b) => b.addEventListener("click", () => {
    const q = qs[qi], pick = b.dataset.v === "1", ok = pick === q.a;
    if (ok) qRight++;
    ok ? sfx.ok() : sfx.no();
    document.querySelectorAll(".ox-btn").forEach((x) => {
      x.disabled = true;
      if ((x.dataset.v === "1") === q.a) x.classList.add("right");
      else if (x === b) x.classList.add("wrong");
    });
    const h = $("quiz-fb-head");
    h.textContent = ok ? "⭕ 정답이에요!" : `❌ 아쉬워요! 정답은 ${q.a ? "⭕" : "❌"}`;
    h.className = "fb-head " + (ok ? "ok" : "no");
    $("quiz-fb-why").textContent = q.why;
    $("btn-quiz-next").textContent = qi + 1 < qs.length ? "다음 ▶" : "마무리 ▶";
    $("quiz-fb").hidden = false;
  }));
  $("btn-quiz-next").addEventListener("click", () => {
    sfx.tap();
    qi++;
    if (qi < qs.length) return showQ();
    $("quiz").hidden = true;
    $("finish-title").textContent = `✏️ ${qs.length}문제 중 ${qRight}문제 맞혔어요!`;
    quizDone = { right: qRight, total: qs.length };
    $("finish").hidden = false;
    if (qRight === qs.length) sfx.win();
  });
  $("btn-retry").addEventListener("click", () => { sfx.tap(); $("finish").hidden = true; startGame(); });
  $("btn-home").addEventListener("click", () => { sfx.tap(); $("finish").hidden = true; goTitle(); });

  // ───────── 시작/처음으로 ─────────
  function startGame() {
    st = C.newState();
    quizDone = null;
    thought = "";
    World.reset();
    busy = false;
    for (const id of ["result", "quiz", "finish", "decide", "news", "screen-home", "report", "think"]) $(id).hidden = true;
    document.querySelector(".back-btn")?.remove();
    setRegion("mountain");
    renderGauges();
    toast("📅 1년째! 아래 카드에서 할 일을 골라요");
  }
  // 첫 화면
  function goTitle() {
    for (const id of ["result", "quiz", "finish", "decide", "news", "report", "screen-home", "guide", "think"]) $(id).hidden = true;
    document.querySelector(".back-btn")?.remove();
    $("screen-title").hidden = false;
  }
  function enter() { sfx.good(); $("guide").hidden = true; $("screen-title").hidden = true; goHome(); }
  $("btn-enter").addEventListener("click", enter);
  $("btn-enter2").addEventListener("click", enter);
  $("btn-guide").addEventListener("click", () => { sfx.tap(); $("guide").hidden = false; });
  $("btn-guide-close").addEventListener("click", () => { sfx.tap(); $("guide").hidden = true; });
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const demo = C.newState();
    for (const id of ["ski", "cable", "rail", "road", "town", "ecocity", "corridor", "river", "rest"]) demo.built[id] = 1;
    demo.v = { eco: 80, life: 80, nature: 90 };
    const big = World.snapshot(4, { state: demo, bubbles: false });
    big.toBlob((b) => { if (b) $("title-bg").src = URL.createObjectURL(b); });
  }));

  function goHome() {
    for (const id of ["result", "quiz", "finish", "decide", "news", "think"]) $(id).hidden = true;
    document.querySelector(".back-btn")?.remove();
    const best = +(localStorage.getItem("ecosim-best") || 0);
    $("best-score").textContent = best ? `최고 기록 ${"⭐".repeat(best)}` : "";
    $("screen-home").hidden = false;
  }
  $("btn-back-title").addEventListener("click", () => { sfx.tap(); goTitle(); });
  $("btn-start").addEventListener("click", () => {
    playerName = $("player-name").value.trim();
    localStorage.setItem("ecosim-name", playerName);
    sfx.good();
    startGame();
  });
  $("player-name").value = localStorage.getItem("ecosim-name") || "";
  $("player-name").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.target.blur(); } });
  let quitArm = 0;
  $("btn-quit").addEventListener("click", () => {
    const now = Date.now();
    if (now - quitArm < 2500) { sfx.tap(); goTitle(); quitArm = 0; }
    else { quitArm = now; toast("🏠 한 번 더 누르면 처음으로 가요"); }
  });

  // ───────── 색종이 ─────────
  function confetti() {
    const c = $("confetti"), x = c.getContext("2d");
    c.width = innerWidth; c.height = innerHeight;
    const cols = ["#f7c948", "#2e9d63", "#1e7fd8", "#ef7d22", "#e5484d"];
    const ps = Array.from({ length: 120 }, () => ({ x: Math.random() * c.width, y: -20 - Math.random() * c.height * 0.5, v: 2 + Math.random() * 4, s: 6 + Math.random() * 8, c: cols[(Math.random() * 5) | 0], r: Math.random() * 6 }));
    let t = 0;
    (function f() {
      x.clearRect(0, 0, c.width, c.height);
      for (const p of ps) { p.y += p.v; p.r += 0.1; x.fillStyle = p.c; x.fillRect(p.x + Math.sin(p.r) * 10, p.y, p.s, p.s * 0.6); }
      if (++t < 260) requestAnimationFrame(f); else x.clearRect(0, 0, c.width, c.height);
    })();
  }

  // ═════════ 마을 그림 ═════════
  World.init({
    canvas: $("world"), labelBox: $("region-labels"), core: C, getState: () => st,
    onRegionTap: (k) => { if (!busy && k !== region) { sfx.tap(); setRegion(k); } },
  });

  // 시작
  renderGauges();
  renderCards();
  goTitle();

  if ("serviceWorker" in navigator && location.protocol.startsWith("http") && !location.hostname.includes("claudeusercontent")) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
  // 테스트용
  window.__ecosim = { get st() { return st; }, startGame, showResult };
})();
