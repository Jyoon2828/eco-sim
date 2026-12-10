// 우리 마을 10년 계획 – 결과 보고서(그림 파일) 만들기
(() => {
  "use strict";
  const S = window.SIM;
  const INK = "#1f2a37", MUTED = "#5b6878", GREEN = "#2f7d5b";
  const COLORS = { eco: "#e0a100", life: "#ef7d22", nature: "#2e9d63" };
  const F = (px) => `${px}px Jua, "Noto Sans KR", sans-serif`;

  function rr(c, x, y, w, h, r, fill, stroke, lw = 3) {
    c.beginPath(); c.roundRect(x, y, w, h, r);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
  }
  function text(c, s, x, y, px, col = INK, align = "left") { c.font = F(px); c.fillStyle = col; c.textAlign = align; c.textBaseline = "alphabetic"; c.fillText(s, x, y); }
  function wrap(c, s, x, y, maxW, px, lh, col = INK) {
    c.font = F(px); c.fillStyle = col; c.textAlign = "left";
    let line = "";
    for (const ch of [...s]) {
      if (c.measureText(line + ch).width > maxW && line) { c.fillText(line, x, y); y += lh; line = ch.trim() ? ch : ""; }
      else line += ch;
    }
    if (line) { c.fillText(line, x, y); y += lh; }
    return y;
  }
  function splitLines(c, s, maxW, px) {
    c.font = F(px); const out = [];
    for (const para of s.split(/\n+/)) {
      let line = "";
      for (const ch of [...para]) {
        if (c.measureText(line + ch).width > maxW && line) {
          // 낱말 중간에서 끊기지 않게 마지막 띄어쓰기에서 나누기
          const sp = line.lastIndexOf(" ");
          if (sp > line.length * 0.5) { out.push(line.slice(0, sp)); line = line.slice(sp + 1) + ch; }
          else { out.push(line); line = ch.trim() ? ch : ""; }
        } else line += ch;
      }
      if (line.trim()) out.push(line);
    }
    return out.slice(0, 8);
  }
  function today() { const d = new Date(); return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`; }

  async function make(st, opts) {
    try { await document.fonts.load(F(40)); } catch {}
    const W = 1240, M = 60, H = 3300;
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const c = cv.getContext("2d");
    c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H);

    // 머리
    c.fillStyle = GREEN; c.fillRect(0, 0, W, 170);
    c.fillStyle = "#1f5c41"; c.fillRect(0, 164, W, 6);
    text(c, "우리 마을 10년 계획 보고서", M, 84, 56, "#ffffff");
    text(c, "4학년 사회 · 환경의 이용과 개발에 따른 영향", M, 132, 26, "#d6f0e0");
    text(c, `군수: ${opts.name || "________"}`, W - M, 84, 32, "#ffffff", "right");
    text(c, today(), W - M, 132, 24, "#d6f0e0", "right");

    // 완성된 마을
    let y = 200;
    const img = window.World.snapshot(4);
    const iw = W - M * 2, ih = Math.round(iw * img.height / img.width);
    rr(c, M - 6, y - 6, iw + 12, ih + 12, 18, "#2b2230");
    c.save(); c.beginPath(); c.roundRect(M, y, iw, ih, 12); c.clip();
    c.imageSmoothingEnabled = false; c.drawImage(img, M, y, iw, ih); c.restore();
    y += ih + 44;
    text(c, "▲ 10년 뒤 완성된 우리 마을", M, y, 24, MUTED);

    // 종합 결과
    y += 40;
    const sc = window.SimCore.score(st);
    rr(c, M, y, W - M * 2, 150, 20, "#f3faf5", "#a8dbb7");
    c.font = F(64); c.textAlign = "left";
    for (let i = 0; i < 3; i++) { c.globalAlpha = i < sc.stars ? 1 : 0.2; c.fillText("⭐", M + 28 + i * 74, y + 98); }
    c.globalAlpha = 1;
    text(c, sc.title, M + 270, y + 62, 38, GREEN);
    wrap(c, sc.msg, M + 270, y + 106, W - M * 2 - 300, 24, 32, INK);
    y += 180;

    // 점수 상자
    const bw = (W - M * 2 - 40) / 3;
    S.GAUGES.forEach((g, i) => {
      const x = M + i * (bw + 20), a = st.hist[0][g.key], b = st.v[g.key], d = b - a;
      rr(c, x, y, bw, 150, 18, "#f6f8fa", "#dfe5ea");
      text(c, `${g.emoji} ${g.name}`, x + 22, y + 44, 28);
      text(c, `${a} → `, x + 22, y + 104, 34, MUTED);
      c.font = F(34); const aw = c.measureText(`${a} → `).width;
      text(c, `${b}`, x + 22 + aw, y + 104, 50, b >= S.GOAL ? "#22a55a" : b < 45 ? "#e5484d" : "#c98f00");
      text(c, `${d >= 0 ? "+" : "−"}${Math.abs(d)}`, x + bw - 22, y + 104, 30, d >= 0 ? "#22a55a" : "#e5484d", "right");
      rr(c, x + 22, y + 120, bw - 44, 12, 6, "#e6ebf0");
      rr(c, x + 22, y + 120, (bw - 44) * b / 100, 12, 6, COLORS[g.key]);
      c.fillStyle = INK; c.globalAlpha = 0.4; c.fillRect(x + 22 + (bw - 44) * S.GOAL / 100 - 1, y + 116, 3, 20); c.globalAlpha = 1;
    });
    y += 190;

    // 10년 그래프
    text(c, "📈 10년 동안 점수 변화", M, y, 30);
    y += 24;
    const gx = M + 60, gy = y + 10, gw = W - M * 2 - 80, gh = 300, n = st.hist.length - 1;
    c.strokeStyle = "#e6ebf0"; c.lineWidth = 2; c.font = F(20); c.fillStyle = MUTED; c.textAlign = "right";
    for (let v = 0; v <= 100; v += 20) { const yy = gy + gh - gh * v / 100; c.beginPath(); c.moveTo(gx, yy); c.lineTo(gx + gw, yy); c.stroke(); c.fillText(v, gx - 12, yy + 7); }
    c.setLineDash([10, 8]); c.strokeStyle = "#1f2a37"; c.globalAlpha = 0.45;
    { const yy = gy + gh - gh * S.GOAL / 100; c.beginPath(); c.moveTo(gx, yy); c.lineTo(gx + gw, yy); c.stroke(); }
    c.setLineDash([]); c.globalAlpha = 1;
    text(c, `목표 ${S.GOAL}`, gx + gw, gy + gh - gh * S.GOAL / 100 - 10, 20, MUTED, "right");
    c.textAlign = "center"; c.fillStyle = MUTED; c.font = F(20);
    for (let i = 0; i <= n; i++) c.fillText(i === 0 ? "처음" : `${i}년`, gx + gw * i / Math.max(1, n), gy + gh + 32);
    for (const g of S.GAUGES) {
      c.strokeStyle = COLORS[g.key]; c.lineWidth = 6; c.lineJoin = "round"; c.beginPath();
      st.hist.forEach((h, i) => { const px = gx + gw * i / Math.max(1, n), py = gy + gh - gh * h[g.key] / 100; i ? c.lineTo(px, py) : c.moveTo(px, py); });
      c.stroke();
      st.hist.forEach((h, i) => { const px = gx + gw * i / Math.max(1, n), py = gy + gh - gh * h[g.key] / 100; c.fillStyle = "#fff"; c.beginPath(); c.arc(px, py, 7, 0, 7); c.fill(); c.strokeStyle = COLORS[g.key]; c.lineWidth = 4; c.stroke(); });
    }
    // 범례
    let lx = gx;
    for (const g of S.GAUGES) { rr(c, lx, gy + gh + 52, 30, 10, 5, COLORS[g.key]); text(c, `${g.emoji} ${g.name}`, lx + 40, gy + gh + 64, 22); c.font = F(22); lx += 60 + c.measureText(`${g.emoji} ${g.name}`).width + 30; }
    y = gy + gh + 110;

    // 해마다 결정
    text(c, "📜 해마다 내린 결정과 마을 소식", M, y, 30);
    y += 20;
    const cols = [M, M + 100, M + 470, M + 770];
    rr(c, M, y, W - M * 2, 46, 10, "#2f7d5b");
    ["년", "내가 한 결정", "점수 변화", "그해 마을 소식"].forEach((h, i) => text(c, h, cols[i] + 14, y + 32, 22, "#ffffff"));
    y += 46;
    st.log.forEach((l, i) => {
      const a = window.SimCore.A[l.id], before = st.hist[i], after = st.hist[i + 1] || st.v, ev = st.events[i];
      const rh = 52;
      c.fillStyle = i % 2 ? "#ffffff" : "#f6f8fa"; c.fillRect(M, y, W - M * 2, rh);
      text(c, `${l.year}년째`, cols[0] + 14, y + 34, 22, MUTED);
      text(c, `${a.emoji} ${a.name}`, cols[1] + 14, y + 34, 23);
      rr(c, cols[2] - 92, y + 14, 80, 26, 13, a.kind === "dev" ? "#ef7d22" : "#2e9d63");
      text(c, a.kind === "dev" ? "개발" : "환경 지킴", cols[2] - 52, y + 34, 17, "#fff", "center");
      let cx = cols[2] + 14;
      for (const g of S.GAUGES) {
        const d = after[g.key] - before[g.key];
        if (!d) continue;
        const s = `${g.emoji}${d > 0 ? "+" : "−"}${Math.abs(d)}`;
        text(c, s, cx, y + 34, 21, d > 0 ? "#1a6b3a" : "#b8323a"); c.font = F(21); cx += c.measureText(s).width + 14;
      }
      if (ev) {
        c.font = F(20); let s = `${ev.emoji} ${ev.head}`;
        while (c.measureText(s).width > W - M - cols[3] - 24 && s.length > 4) s = s.slice(0, -2) + "…";
        text(c, s, cols[3] + 14, y + 34, 20, ev.tone === "bad" ? "#b8323a" : ev.tone === "good" ? "#1a6b3a" : INK);
      }
      y += rh;
    });
    c.strokeStyle = "#dfe5ea"; c.lineWidth = 2; c.strokeRect(M, y - 52 * st.log.length - 46, W - M * 2, 52 * st.log.length + 46);
    y += 40;

    // 마무리 문제·기억할 점
    if (opts.quiz) { text(c, `✏️ 마무리 문제: ${opts.quiz.total}문제 중 ${opts.quiz.right}문제 맞힘`, M, y, 26); y += 46; }
    rr(c, M, y, W - M * 2, 130, 18, "#fff7d9", "#e8c45a");
    text(c, "📌 꼭 기억해요", M + 24, y + 42, 26);
    wrap(c, "환경을 이용하고 개발하면 좋은 영향과 나쁜 영향이 함께 생겨요. 생태 통로, 생태 하천, 자연 휴식년제처럼 인간과 환경이 조화를 이루려는 노력이 필요해요.", M + 24, y + 82, W - M * 2 - 48, 22, 32);
    y += 196;
    text(c, "💭 나의 생각: 내가 군수라면 다음에는 어떻게 할까요?", M, y, 26);
    // 학생이 앱에서 쓴 생각이 있으면 줄 위에 써 넣고, 없으면 손으로 쓰도록 빈 줄
    const lines = splitLines(c, opts.thought || "", W - M * 2 - 16, 24);
    const nLines = Math.max(3, lines.length);
    c.strokeStyle = "#b9c3cc"; c.lineWidth = 2; c.setLineDash([6, 8]);
    for (let i = 1; i <= nLines; i++) { c.beginPath(); c.moveTo(M, y + i * 50); c.lineTo(W - M, y + i * 50); c.stroke(); }
    c.setLineDash([]);
    lines.forEach((ln, i) => text(c, ln, M + 8, y + (i + 1) * 50 - 12, 24, "#1d3f8f"));
    y += nLines * 50 + 40;

    // 남는 아래쪽 잘라내기
    const out = document.createElement("canvas"); out.width = W; out.height = Math.min(H, y);
    out.getContext("2d").drawImage(cv, 0, 0);
    return out;
  }

  window.Report = { make };
})();
