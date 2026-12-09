// 우리 마을 10년 계획 – 마을 그림 (위에서 비스듬히 내려다본 픽셀아트)
// 모든 그림은 코드로 직접 그립니다. 바뀌지 않는 땅·건물·나무는 한 번 그려 두고(정지 레이어),
// 자동차·사람·기차·배·새 같은 움직이는 것만 매 프레임 그립니다(태블릿에서도 가볍게).
(() => {
  "use strict";
  const BW = 640, BH = 320;
  const OUT = "#2b2230";
  const CENTER = { mountain: 110, plain: 330, sea: 560 };
  const ANCHOR = {
    ski: [146, 120], cable: [64, 128], golf: [70, 272], rest: [56, 160],
    road: [330, 222], rail: [330, 204], town: [320, 130], corridor: [312, 214], river: [320, 272],
    ecocity: [320, 236], reclaim: [500, 240], factory: [492, 172], housing: [505, 252], clean: [534, 176],
  };

  // ───────── 기본 도구 ─────────
  function rng(seed) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }
  const lerp = (a, b, k) => a + (b - a) * k;
  function rect(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function ellipse(c, cx, cy, rx, ry, col) {
    c.fillStyle = col;
    for (let dy = -ry; dy <= ry; dy++) {
      const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy / ry) ** 2)));
      if (half > 0) c.fillRect(Math.round(cx - half), Math.round(cy + dy), half * 2, 1);
    }
  }
  const inEll = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1;

  // 스프라이트: 작은 격자에 그린 뒤 자동으로 진한 외곽선을 둘러 캔버스로 만듦
  class Grid {
    constructor(w, h) { this.w = w; this.h = h; this.p = new Array(w * h).fill(null); }
    px(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.p[y * this.w + x] = c; }
    rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c); }
    circ(cx, cy, r, c) { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6) this.px(cx + x, cy + y, c); }
    rows(rows, pal, ox = 0, oy = 0) { rows.forEach((row, y) => [...row].forEach((ch, x) => { if (pal[ch]) this.px(ox + x, oy + y, pal[ch]); })); }
    canvas(outline = OUT) {
      const c = document.createElement("canvas");
      c.width = this.w + 2; c.height = this.h + 2;
      const x = c.getContext("2d");
      const at = (i, j) => (i >= 0 && j >= 0 && i < this.w && j < this.h) ? this.p[j * this.w + i] : null;
      if (outline) {
        x.fillStyle = outline;
        for (let j = -1; j <= this.h; j++) for (let i = -1; i <= this.w; i++) {
          if (at(i, j)) continue;
          if (at(i - 1, j) || at(i + 1, j) || at(i, j - 1) || at(i, j + 1)) x.fillRect(i + 1, j + 1, 1, 1);
        }
      }
      for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) { const v = at(i, j); if (v) { x.fillStyle = v; x.fillRect(i + 1, j + 1, 1, 1); } }
      return c;
    }
  }
  // 바닥 가운데 기준으로 놓는 스프라이트
  function sprite(w, h, draw, outline) { const g = new Grid(w, h); draw(g); return { c: g.canvas(outline), ax: Math.floor(w / 2) + 1, ay: h + 1 }; }
  function put(c, s, x, y, flip) {
    if (!flip) return c.drawImage(s.c, Math.round(x - s.ax), Math.round(y - s.ay));
    c.save(); c.translate(Math.round(x), 0); c.scale(-1, 1); c.drawImage(s.c, -s.ax, Math.round(y - s.ay)); c.restore();
  }

  // ───────── 스프라이트 모음 ─────────
  const SP = {};
  function buildSprites() {
    // 침엽수
    SP.pine = [0, 1, 2].map((v) => sprite(13, 20, (g) => {
      const L = ["#4fae4a", "#45a046", "#5cb84f"][v], M = ["#2f8a3a", "#2a7f37", "#36913d"][v], D = "#1f6630";
      g.rect(5, 16, 3, 4, "#7a4b2a"); g.rect(7, 16, 1, 4, "#5b3720");
      for (const [top, hh, wmax] of [[0, 7, 7], [4, 7, 11], [9, 8, 13]]) {
        for (let r = 0; r < hh; r++) {
          const w = Math.max(1, Math.round((r + 1) / hh * wmax));
          const x0 = 6 - Math.floor(w / 2);
          for (let i = 0; i < w; i++) g.px(x0 + i, top + r, i < w * 0.35 ? L : i > w * 0.7 ? D : M);
        }
      }
      g.px(5, 3, "#8fdc78"); g.px(4, 8, "#8fdc78"); g.px(3, 13, "#8fdc78");
    }));
    // 활엽수
    SP.oak = [0, 1].map((v) => sprite(16, 19, (g) => {
      const L = v ? "#7dcc4f" : "#6cc04a", M = v ? "#4ea53c" : "#3f9a3a", D = v ? "#2f7d30" : "#2a6e2e";
      g.rect(6, 12, 4, 7, "#8a5530"); g.rect(9, 12, 1, 7, "#5b3720"); g.px(5, 18, "#8a5530"); g.px(10, 18, "#5b3720");
      g.circ(8, 7, 7, M); g.circ(5, 9, 4, M); g.circ(11, 9, 4, D);
      g.circ(6, 5, 4, L); g.circ(10, 10, 3, D);
      g.px(4, 3, "#b8ec8c"); g.px(5, 3, "#b8ec8c"); g.px(4, 4, "#b8ec8c"); g.px(8, 2, "#9be07a");
    }));
    SP.sapling = sprite(5, 6, (g) => { g.rect(2, 3, 1, 3, "#7a4b2a"); g.circ(2, 2, 2, "#7ad36b"); g.px(1, 1, "#b8ec8c"); });
    SP.bush = sprite(10, 6, (g) => { g.circ(3, 3, 3, "#3f9a3a"); g.circ(7, 3, 3, "#2f8a3a"); g.px(2, 1, "#7ad36b"); g.px(3, 1, "#7ad36b"); });
    SP.rock = sprite(8, 5, (g) => { g.rect(1, 1, 6, 4, "#8c8c96"); g.rect(0, 2, 8, 3, "#8c8c96"); g.rect(1, 1, 3, 1, "#b9b9c2"); g.rect(5, 3, 3, 2, "#6c6c76"); });
    SP.hay = sprite(8, 7, (g) => { g.rect(0, 1, 8, 6, "#e8c15a"); g.rect(1, 0, 6, 1, "#e8c15a"); g.rect(0, 3, 8, 1, "#c99a33"); g.rect(5, 1, 3, 6, "#d8ad44"); });
    SP.scarecrow = sprite(9, 12, (g) => { g.rect(4, 4, 1, 8, "#7a4b2a"); g.rect(0, 5, 9, 1, "#7a4b2a"); g.rect(3, 1, 3, 3, "#f2d39b"); g.rect(2, 0, 5, 1, "#c0392b"); g.rect(3, 5, 3, 4, "#3a78c2"); });
    SP.sign = sprite(16, 12, (g) => { g.rect(2, 6, 2, 6, "#7a4b2a"); g.rect(12, 6, 2, 6, "#7a4b2a"); g.rect(0, 0, 16, 8, "#c98b4f"); g.rect(1, 1, 14, 1, "#e0a868"); g.rect(3, 3, 10, 1, "#2e9d63"); g.rect(3, 5, 7, 1, "#2e9d63"); });
    SP.flag = sprite(7, 14, (g) => { g.rect(1, 0, 1, 13, "#f4f4f4"); g.rect(2, 0, 5, 4, "#e5484d"); g.rect(2, 3, 4, 1, "#b8323a"); g.rect(0, 13, 3, 1, "#2b2230"); });
    SP.cart = sprite(12, 8, (g) => { g.rect(1, 0, 10, 2, "#2e9d63"); g.rect(1, 2, 1, 3, "#ccc"); g.rect(10, 2, 1, 3, "#ccc"); g.rect(0, 4, 12, 3, "#f4f4f4"); g.rect(0, 6, 12, 1, "#cfd6dc"); g.rect(2, 7, 2, 1, "#333"); g.rect(8, 7, 2, 1, "#333"); });
    SP.bike = [0, 1, 2].map((v) => [0, 1].map((f) => sprite(12, 12, (g) => {
      const shirt = ["#1e7fd8", "#ef7d22", "#9b59b6"][v];
      g.rows([
        "....hh......", "...hssh.....", "....ss......", "...ccc......", "..cccc......", "...cc.p.....", "...pppp.....",
        f ? ".kk...kk...." : "kkk...kkk...", f ? "k..k.k..k..." : "k.k...k.k...", f ? ".kk...kk...." : "kkk...kkk...",
      ], { h: "#3b2a20", s: "#f6cfa5", c: shirt, p: "#2b3a55", k: "#2b2230" });
      g.rect(2, 7, 6, 1, "#e5484d");
    })));
    SP.bench = sprite(12, 6, (g) => { g.rect(0, 0, 12, 2, "#b0703c"); g.rect(0, 2, 12, 1, "#8a5530"); g.rect(1, 3, 1, 3, "#555"); g.rect(10, 3, 1, 3, "#555"); });
    SP.lamp = sprite(4, 14, (g) => { g.rect(1, 3, 2, 11, "#4a5058"); g.rect(0, 0, 4, 3, "#ffe58a"); });
    SP.tank = sprite(18, 14, (g) => {
      g.rect(0, 4, 18, 8, "#a7b4bf"); g.rect(12, 4, 6, 8, "#8b98a3"); g.rect(1, 4, 3, 8, "#c8d2da");
      for (let x = 0; x < 18; x++) g.px(x, 12 + (x > 2 && x < 15 ? 1 : 0), "#8b98a3");
      for (let y = 0; y < 5; y++) { const w = Math.round(9 * Math.sqrt(1 - ((y - 2) / 2.6) ** 2)); g.rect(9 - w, y + 1, w * 2, 1, y < 2 ? "#7fd3ee" : "#5ec2e8"); }
      g.px(6, 2, "#e8fbff"); g.px(7, 2, "#e8fbff");
    });
    SP.lighthouse = sprite(12, 30, (g) => {
      for (let y = 6; y < 28; y++) { const w = 4 + Math.floor((y - 6) / 7); const band = Math.floor((y - 6) / 4) % 2; g.rect(6 - w, y, w * 2, 1, band ? "#e5484d" : "#f7f7f7"); g.px(6 + w - 1, y, band ? "#b8323a" : "#d6dbe0"); }
      g.rect(3, 2, 6, 4, "#ffe58a"); g.rect(2, 1, 8, 1, "#2b2230"); g.rect(4, 0, 4, 1, "#e5484d"); g.rect(1, 28, 10, 2, "#8c8c96");
    });
    // 사람(머리색, 옷, 바지)
    SP.people = [
      ["#3b2a20", "#e5484d", "#3a4a6b"], ["#1f1a17", "#1e7fd8", "#4a3a2a"], ["#7a4a24", "#f2c94c", "#3a4a6b"],
      ["#1f1a17", "#2e9d63", "#5b4a3a"], ["#c98b4f", "#9b59b6", "#2b3a55"], ["#3b2a20", "#ef7d22", "#2b3a55"],
      ["#1f1a17", "#ffffff", "#2b2b2b"], ["#5b3a20", "#ff8fb1", "#3a4a6b"],
    ].map(([h, s, p]) => [0, 1].map((f) => sprite(8, 12, (g) => {
      const S = "#f6cfa5", E = "#2b2230";
      g.rows([
        "..hhhh..", ".hhhhhh.", ".hssssh.", ".sesses.", "..ssss..",
        ".cccccc.", "scccccCs", ".cccccC.", "..pppp..",
        f ? ".pp..pp." : "..p..p..", f ? ".k....k." : "..k..k..", f ? "kk....kk" : ".kk..kk.",
      ], { h, s: S, e: E, c: s, C: shade(s), p, k: "#2b2230" });
    })));
    SP.hat = SP.people.map(() => null);
    SP.deer = sprite(13, 10, (g) => g.rows([
      "..........bb.", ".........bbbb", "b........bebn", "bbbbbbbbbbb..", ".bbbbbbbbbb..", ".bwwwwwwwbb..", ".b.b....b.b..", ".b.b....b.b..", ".d.d....d.d..",
    ], { b: "#b07a46", w: "#e6c9a2", e: "#2b2230", n: "#2b2230", d: "#5b3720" }));
    SP.squirrel = sprite(7, 6, (g) => g.rows(["bb..b..", "bbb.bb.", ".bbbbbe", ".bbbbb.", "..b.b.."], { b: "#c27030", e: "#2b2230" }));
    SP.crab = sprite(7, 4, (g) => g.rows(["r.....r", ".rrrrr.", "rrRrRrr", ".r.r.r."], { r: "#e0533f", R: "#2b2230" }));
    SP.clam = sprite(4, 3, (g) => g.rows([".ww.", "wWWw", "wwww"], { w: "#f0e2c8", W: "#c9b38f" }));
    SP.bucket = sprite(5, 5, (g) => g.rows([".h.h.", "bbbbb", "bBBBb", ".bbb.", ".bbb."], { h: "#777", b: "#e5484d", B: "#f2c94c" }));
    SP.gull = [0, 1].map((f) => sprite(9, 4, (g) => g.rows(f ? ["w.......w", ".ww...ww.", "...wwwo..", "........."] : [".........", "www...www", "...wwwo..", "...g....."], { w: "#ffffff", o: "#f2a33a", g: "#c9d6e0" })));
    SP.fish = sprite(6, 3, (g) => g.rows([".ooo.o", "ooeooo", ".ooo.o"], { o: "#ff9b42", e: "#2b2230" }));
    SP.heron = sprite(6, 10, (g) => g.rows(["..ww..", ".wwwo.", "..w...", "..ww..", ".www..", "wwww..", ".www..", "..g...", "..g...", "..g..."], { w: "#f4f4f4", o: "#f2a33a", g: "#c9a24a" }));
    SP.skier = sprite(8, 9, (g) => g.rows(["..hh....", "..ss....", ".cccc...", "ccccc...", ".pp.....", ".p.p....", "kkkkkkk.", "........"], { h: "#1e7fd8", s: "#f6cfa5", c: "#e5484d", p: "#2b3a55", k: "#2b2230" }));
    SP.gondola = sprite(9, 9, (g) => { g.rect(4, 0, 1, 2, "#555"); g.rect(0, 2, 9, 7, "#e5484d"); g.rect(1, 3, 7, 3, "#bfe4ff"); g.rect(1, 3, 2, 1, "#ffffff"); g.rect(0, 8, 9, 1, "#b8323a"); });
    SP.boat = sprite(26, 14, (g) => {
      g.rect(12, 0, 1, 8, "#7a4b2a"); g.rect(13, 1, 6, 5, "#f4f4f4"); g.rect(13, 5, 6, 1, "#d6dbe0");
      g.rect(5, 5, 8, 4, "#ffffff"); g.rect(6, 6, 2, 2, "#5ec2e8"); g.rect(9, 6, 2, 2, "#5ec2e8");
      for (let y = 9; y < 14; y++) { const ins = y - 9; g.rect(ins, y, 26 - ins * 2, 1, y < 11 ? "#e5484d" : "#ffffff"); }
    });
    // 자동차(앞뒤 방향 두 개)
    SP.cars = ["#e5484d", "#1e7fd8", "#f2c94c", "#f4f4f4", "#2e9d63", "#9b59b6", "#ef7d22"].map((col) => sprite(14, 8, (g) => g.rows([
      "...cccccc.....", "..cwwcwwwc....", ".ccwwcwwwcc...", "ccccccccccccc.", "cCCCCCCCCCCCcy", ".kkk.....kkk..", "..k.......k...",
    ], { c: col, C: shade(col), w: "#bfe4ff", k: "#2b2230", y: "#ffe58a" })));
    SP.truck = sprite(18, 10, (g) => g.rows([
      "bbbbbbbbbbb.......", "bBBBBBBBBBb.ccc...", "bBBBBBBBBBb.cwwc..", "bBBBBBBBBBb.cwwcc.", "bbbbbbbbbbbbccccc.", "bbbbbbbbbbbbcccccy", ".kkk.....kkk..kk..", "..k.......k....k..",
    ], { b: "#d9dde2", B: "#c7ccd3", c: "#1e7fd8", w: "#bfe4ff", k: "#2b2230", y: "#ffe58a" }));
    SP.carUp = ["#e5484d", "#1e7fd8", "#f2c94c", "#f4f4f4", "#2e9d63", "#9b59b6", "#ef7d22"].map((col) => sprite(8, 12, (g) => g.rows([
      ".yccccy.", "cccccccc", "cwwwwwwc", "cwwwwwwc", "cCCCCCCc", "cCCCCCCc", "cCCCCCCc", "cwwwwwwc", "cccccccc", ".rccccr.",
    ], { c: col, C: shade(col, 0.9), w: "#bfe4ff", y: "#ffe58a", r: "#e5484d" })));
    SP.carDown = SP.carUp.map((s) => { const c = document.createElement("canvas"); c.width = s.c.width; c.height = s.c.height; const x = c.getContext("2d"); x.translate(0, c.height); x.scale(1, -1); x.drawImage(s.c, 0, 0); return { c, ax: s.ax, ay: s.ay }; });
    SP.trainV = sprite(10, 42, (g) => { g.rect(0, 0, 10, 42, "#f4f7fb"); g.rect(4, 0, 2, 42, "#1e7fd8"); g.rect(1, 1, 8, 1, "#d6dee8"); for (let y = 4; y < 40; y += 6) { g.rect(0, y, 1, 3, "#2c3e50"); g.rect(9, y, 1, 3, "#2c3e50"); } });
    SP.trainVHead = sprite(10, 42, (g) => { for (let y = 0; y < 42; y++) { const ins = y < 8 ? Math.round((8 - y) * 0.5) : 0; g.rect(ins, y, 10 - ins * 2, 1, "#f4f7fb"); } g.rect(4, 6, 2, 36, "#1e7fd8"); g.rect(2, 4, 6, 4, "#2c3e50"); for (let y = 12; y < 40; y += 6) { g.rect(0, y, 1, 3, "#2c3e50"); g.rect(9, y, 1, 3, "#2c3e50"); } });
    SP.trainHead = sprite(46, 14, (g) => {
      for (let y = 0; y < 12; y++) { const nose = Math.max(0, 8 - y) ; g.rect(0, y, 46 - Math.round(nose * 1.4), 1, "#f4f7fb"); }
      g.rect(0, 7, 44, 2, "#1e7fd8"); g.rect(0, 10, 44, 2, "#d6dee8");
      for (let x = 3; x < 32; x += 6) g.rect(x, 3, 4, 3, "#2c3e50");
      g.rect(34, 2, 6, 4, "#2c3e50"); g.rect(2, 12, 40, 2, "#555");
    });
    SP.trainCar = sprite(44, 14, (g) => {
      g.rect(0, 0, 44, 12, "#f4f7fb"); g.rect(0, 7, 44, 2, "#1e7fd8"); g.rect(0, 10, 44, 2, "#d6dee8");
      for (let x = 3; x < 42; x += 6) g.rect(x, 3, 4, 3, "#2c3e50");
      g.rect(2, 12, 40, 2, "#555");
    });
  }
  function shade(hex, k = 0.78) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.round(((n >> 16) & 255) * k), g = Math.round(((n >> 8) & 255) * k), b = Math.round((n & 255) * k);
    return "#" + ((r << 16) | (g << 8) | b).toString(16).padStart(6, "0");
  }
  function light(hex) { return shade(hex, 1.15).replace(/#(..)(..)(..)/, (m, a, b, c) => "#" + [a, b, c].map((v) => Math.min(255, parseInt(v, 16) + 18).toString(16).padStart(2, "0")).join("")); }

  // ───────── 건물 그리기(정면 + 지붕 윗면 + 외곽선) ─────────
  function building(c, x, base, w, h, o) {
    const top = base - h, roofD = o.roofD ?? 8;
    rect(c, x - 1, top - roofD - 1, w + 2, h + roofD + 2, OUT);
    // 지붕 윗면
    rect(c, x, top - roofD, w, roofD, o.roof);
    rect(c, x, top - roofD, w, 1, light(o.roof));
    if (o.roofDetail) o.roofDetail(c, x, top - roofD, w, roofD);
    rect(c, x, top, w, 1, OUT);
    // 정면
    rect(c, x, top + 1, w, h - 1, o.wall);
    rect(c, x + w - 3, top + 1, 3, h - 1, shade(o.wall, 0.86));
    if (o.windows) {
      const [ww, wh, gx, gy, padTop, padBot] = o.windows;
      for (let wy = top + padTop; wy + wh <= base - padBot; wy += gy)
        for (let wx = x + 3; wx + ww <= x + w - 3; wx += gx) {
          rect(c, wx, wy, ww, wh, o.glass || "#7fb8e0");
          rect(c, wx, wy, 1, 1, "#d8f0ff");
          if ((wx * 7 + wy * 3) % 11 === 0) rect(c, wx, wy, ww, wh, "#ffd96a");
        }
    }
    if (o.door) { rect(c, x + w / 2 - 3, base - 8, 6, 8, o.door); rect(c, x + w / 2 - 3, base - 8, 6, 1, OUT); }
    rect(c, x, base - 1, w, 1, shade(o.wall, 0.7));
  }
  function house(c, x, base, w, o) {
    const h = o.h || 12, roofH = o.roofH || 9;
    rect(c, x - 1, base - h - 1, w + 2, h + 2, OUT);
    rect(c, x, base - h, w, h, o.wall);
    rect(c, x + w - 3, base - h, 3, h, shade(o.wall, 0.86));
    rect(c, x + 3, base - h + 3, 4, 4, "#7fb8e0"); rect(c, x + 3, base - h + 3, 1, 1, "#d8f0ff");
    rect(c, x + w - 9, base - h + 3, 4, 4, "#7fb8e0");
    rect(c, x + w / 2 - 2, base - 7, 5, 7, "#7a4a24"); rect(c, x + w / 2 + 1, base - 4, 1, 1, "#f2c94c");
    // 지붕(앞으로 튀어나온 기와 지붕)
    for (let r = 0; r < roofH; r++) {
      const ins = Math.round((roofH - r) * 0.9);
      rect(c, x - 3 + ins - 1, base - h - roofH + r, w + 6 - ins * 2 + 2, 1, OUT);
    }
    for (let r = 0; r < roofH; r++) {
      const ins = Math.round((roofH - r) * 0.9);
      rect(c, x - 3 + ins, base - h - roofH + r, w + 6 - ins * 2, 1, r % 3 === 2 ? shade(o.roof, 0.8) : (r < 2 ? light(o.roof) : o.roof));
    }
    rect(c, x - 3, base - h, w + 6, 1, OUT);
    if (o.chimney) { rect(c, x + w - 8, base - h - roofH - 3, 4, 6, OUT); rect(c, x + w - 7, base - h - roofH - 2, 2, 5, "#9a6a4a"); }
  }

  // ───────── 지형 ─────────
  const MX = 112, MY = 108;
  // 산: 봉우리 여러 개(뒤→앞 순서). 왼쪽 면은 햇빛, 오른쪽 면은 그늘, 위는 눈, 가운데는 바위, 아래는 숲
  // [꼭대기 x, 꼭대기 y, 바닥 y, 반폭, 눈 비율]
  const PEAKS = [[-190, 40, 176, 84, 0.22], [-84, 18, 178, 96, 0.25], [36, 44, 168, 70, 0.2], [184, 62, 178, 56, 0], [112, 6, 198, 108, 0.24]];
  const MZ = { x0: -300, y0: -10, w: 530, h: 212 };
  let ZONE = null, MTN = null;
  const E = (x, y) => y;
  function level(x, y) {
    const i = Math.round(x) - MZ.x0, j = Math.round(y) - MZ.y0;
    if (!ZONE || i < 0 || j < 0 || i >= MZ.w || j >= MZ.h) return -1;
    const z = ZONE[j * MZ.w + i];
    return z === 0 ? -1 : z === 1 ? 0 : z === 2 ? 3 : 4;
  }
  function buildMountain() {
    const { x0, y0, w, h } = MZ;
    const cnv = document.createElement("canvas"); cnv.width = w; cnv.height = h;
    const cx = cnv.getContext("2d");
    ZONE = new Uint8Array(w * h);
    const r = rng(41);
    const jag = Array.from({ length: 256 }, () => r());
    const COL = {
      3: ["#ffffff", "#c9d9e6", "#e3edf5"], 2: ["#b8b0a0", "#847c6e", "#9e9686"], 1: ["#5fb24a", "#3f8a37", "#4c9c3e"],
    };
    for (const [ax, ay, by, hw, snow] of PEAKS) {
      const H = by - ay;
      for (let y = ay; y <= by; y++) {
        const k = (y - ay) / H;
        const half = Math.round(hw * Math.pow(k, 0.92) + (k > 0.05 ? (jag[(y * 3) & 255] - 0.5) * 3 : 0));
        if (half < 1) { cx.fillStyle = OUT; cx.fillRect(ax - x0 - 1, y - y0, 3, 1); continue; }
        const ridge = ax + Math.round(Math.sin(y * 0.23) * 1.5 + k * hw * 0.14);
        const fade = by - y < 14;
        for (let x = ax - half; x <= ax + half; x++) {
          const left = x < ridge;
          const sn = ay + H * snow + Math.sin(x * 0.55) * 3 + jag[(x * 7) & 255] * 3;
          const rk = ay + H * 0.5 + Math.sin(x * 0.3 + 1) * 4 + jag[(x * 5) & 255] * 4;
          const z = y < sn ? 3 : y < rk ? 2 : 1;
          let col = COL[z][left ? 0 : 1];
          // 골짜기 줄무늬
          const gl = left ? ((ridge - x) * 0.9 + (y - ay) * 0.55) : ((x - ridge) * 0.9 + (y - ay) * 0.55);
          if (Math.round(gl) % 14 === 0 && k > 0.12) col = left ? COL[z][2] : shade(COL[z][1], 0.88);
          if (x === ridge && z !== 1) col = z === 3 ? "#ffffff" : "#cfc8ba";
          if (fade && z === 1) { const f = (by - y) / 14; if (jag[(x * 13 + y * 7) & 255] > f) col = left ? "#6cbf4a" : "#5aac3f"; }
          cx.fillStyle = col; cx.fillRect(x - x0, y - y0, 1, 1);
          const i = x - x0, j = y - y0;
          if (i >= 0 && j >= 0 && i < w && j < h) ZONE[j * w + i] = z;
        }
        if (!fade) { cx.fillStyle = OUT; cx.fillRect(ax - half - 1 - x0, y - y0, 1, 1); cx.fillRect(ax + half + 1 - x0, y - y0, 1, 1); }
      }
      cx.fillStyle = OUT; cx.fillRect(ax - x0, ay - y0 - 1, 1, 1);
    }
    MTN = { c: cnv, x0, y0 };
  }
  buildMountain();
  const SKI0 = [124, 34], SKI1 = [180, 196];
  const skiX = (y) => lerp(SKI0[0], SKI1[0], (y - SKI0[1]) / (SKI1[1] - SKI0[1]));
  const SLIDE0 = [70, 112], SLIDE1 = [58, 196];
  const slideX = (y) => lerp(SLIDE0[0], SLIDE1[0], (y - SLIDE0[1]) / (SLIDE1[1] - SLIDE0[1]));
  const CAB0 = [30, 196], CAB1 = [92, 70];
  const RAIL_Y = 200, ROAD_Y = 214, ROAD_H = 18;
  const shoreX = (y) => 492 + Math.round(Math.sin(y * 0.045) * 5);
  const FLAT_W = 62, WALL_W = 8;
  // 철도·고속 국도: 왼쪽에서 와서 시내 옆에서 위(다른 도시)로 꺾임. 두 길은 같은 중심의 곡선
  const BEND = [408, 170];
  const RAILP = { y: 204, x: 442, w: 9 }, ROADP = { y: 223, x: 461, w: 18 };
  function pathLen(P, xl, yt) { const R = P.y - BEND[1]; return (BEND[0] - xl) + Math.PI * R / 2 + (BEND[1] - yt + 40); }
  function pathPt(P, s, xl) {
    const R = P.y - BEND[1], L1 = BEND[0] - xl, A = Math.PI * R / 2;
    if (s < L1) return [xl + s, P.y, 0];
    if (s < L1 + A) { const th = (s - L1) / R; return [BEND[0] + R * Math.sin(th), BEND[1] + R * Math.cos(th), th]; }
    return [P.x, BEND[1] - (s - L1 - A), Math.PI / 2];
  }
  const riverY = (x) => x < 150 ? 999 : 266 + Math.round(Math.sin(x * 0.035) * 6 + (x < 190 ? (190 - x) * 0.6 : 0));

  // 나무 자리(한 번만 정함)
  const TREES = [];
  (function placeTrees() {
    const r = rng(11), pts = [];
    const ok = (x, y, d) => pts.every((p) => (p[0] - x) ** 2 + (p[1] - y) ** 2 > d * d);
    for (let i = 0; i < 4000 && pts.length < 120; i++) {
      const x = -10 + r() * 215, y = 0 + r() * 194;
      const lv = level(x, y);
      if (lv !== 0 || level(x, y - 14) > 0 || y > 194) continue;
      if (!ok(x, y, 9)) continue;
      pts.push([x, y]);
      TREES.push({
        x, y, kind: y < 160 || r() < 0.5 ? "pine" : "oak", v: (r() * 3) | 0,
        ski: Math.abs(x - skiX(y)) < 13 && y > SKI0[1] - 4 && y < 198,
        slide: Math.abs(x - slideX(y)) < 10 && y > SLIDE0[1] - 4 && y < 198,
        cable: [CAB0, CAB1, [lerp(CAB0[0], CAB1[0], 0.33), lerp(CAB0[1], CAB1[1], 0.33)], [lerp(CAB0[0], CAB1[0], 0.66), lerp(CAB0[1], CAB1[1], 0.66)]]
          .some(([cx, cy]) => (cx - x) ** 2 + (cy - y) ** 2 < 120),
        lodge: x > 176 && y > 170,
      });
    }
    // 바깥 숲(왼쪽, 위쪽, 왼쪽 아래)
    for (let i = 0; i < 1400; i++) {
      const x = -420 + r() * 440, y = -200 + r() * 520;
      if (level(x, y) > 0 || level(x, y - 14) > 0) continue;
      if (y > 194 && y < 240) continue;
      if (!ok(x, y, 10)) continue;
      pts.push([x, y]);
      TREES.push({ x, y, kind: r() < 0.6 ? "pine" : "oak", v: (r() * 3) | 0, out: true });
    }
    // 왼쪽 아래(골프장 자리) 숲
    for (let i = 0; i < 800; i++) {
      const x = 4 + r() * 138, y = 244 + r() * 74;
      if (!ok(x, y, 10)) continue;
      pts.push([x, y]);
      TREES.push({ x, y, kind: r() < 0.5 ? "pine" : "oak", v: (r() * 3) | 0, golf: true });
    }
    // 들 위쪽 숲 띠
    for (let i = 0; i < 600; i++) {
      const x = 200 + r() * 260, y = -200 + r() * 236;
      if (!ok(x, y, 11)) continue;
      if (x > 322 && x < 338) continue; // 길
      if (x > 428) continue; // 철도·도로
      pts.push([x, y]);
      TREES.push({ x, y, kind: r() < 0.5 ? "oak" : "pine", v: (r() * 3) | 0, north: true });
    }
  })();

  // 잔디 무늬 점(고정)
  const SPECKS = [];
  (function () {
    const r = rng(5);
    for (let i = 0; i < 9000; i++) SPECKS.push([-500 + r() * 1700, -320 + r() * 650, r()]);
  })();

  // ───────── 상태 ─────────
  let cv, ctx, getSt, C, onTap;
  let W = BW, H = BH, OX = 0, OY = 0, scale = 1, narrow = false, region = "mountain";
  let stat = null, statKey = "", XL = 0, YT = 0;
  const fx = { dust: [], flash: [] };
  let labelBox, bubbleEls = [], bubbleKey = "";

  const has = (id) => C.has(getSt(), id);

  // ───────── 정지 레이어 ─────────
  function buildStatic() {
    const st = getSt();
    const ext = Math.max(0, W - BW) + 40;
    XL = -ext; YT = -Math.max(0, H - BH) - 6;
    const sw = BW + ext * 2, sh = BH - YT;
    if (!stat) stat = document.createElement("canvas");
    stat.width = sw; stat.height = sh;
    const c = stat.getContext("2d");
    c.imageSmoothingEnabled = false;
    c.save(); c.translate(-XL, -YT);
    const XR = BW + ext;
    const town = has("town"), golf = has("golf"), rec = has("reclaim"), rest = has("rest");
    const scar = st.flags.slide && !rest;

    // 잔디
    rect(c, XL, YT, XR - XL, BH - YT, "#6cbf4a");
    for (const [x, y, v] of SPECKS) {
      if (x < XL || x > XR || y < YT || y > BH) continue;
      if (v < 0.45) rect(c, x, y, 2, 1, "#5aac3f");
      else if (v < 0.85) rect(c, x, y, 1, 1, "#86d462");
      else if (v < 0.9) rect(c, x, y, 1, 1, "#ffffff");
      else if (v < 0.95) rect(c, x, y, 1, 1, "#ffd84a");
      else rect(c, x, y, 1, 1, "#ff8fb1");
    }
    // 흙길(들 위쪽에서 큰길까지)
    for (let y = YT; y < RAIL_Y; y++) { const x = 330 + Math.round(Math.sin(y * 0.05) * 3); rect(c, x - 5, y, 10, 1, "#e3c48f"); rect(c, x - 5, y, 1, 1, "#c9a56b"); rect(c, x + 4, y, 1, 1, "#c9a56b"); }

    // 산(높이 지도 + 명암)
    c.drawImage(MTN.c, MTN.x0, MTN.y0);
    // 산사태 흔적
    if (scar) {
      for (let y = SLIDE0[1]; y < SLIDE1[1]; y++) {
        const k = (y - SLIDE0[1]) / (SLIDE1[1] - SLIDE0[1]), w = 6 + k * 14;
        for (let dx = -w / 2 - 1; dx <= w / 2 + 1; dx++) {
          const x = slideX(y) + dx, sy = E(x, y);
          rect(c, x, sy, 1, 2, Math.abs(dx) > w / 2 ? "#6b4a2b" : y % 4 ? "#a27b4f" : "#8a6440");
        }
      }
    }
    // 스키 슬로프
    if (has("ski")) {
      for (let y = SKI0[1]; y < SKI1[1]; y++) {
        const x = skiX(y);
        for (let dx = -10; dx <= 10; dx++) {
          const sy = E(x + dx, y);
          rect(c, x + dx, sy, 1, 2, Math.abs(dx) === 10 ? "#9fb3c2" : (y >> 3) % 2 ? "#f4fbff" : "#e8f2f9");
        }
        if (y % 9 === 0) rect(c, x - 4 + (y % 5), E(x, y), 4, 1, "#cfe0ec");
      }
    }

    // 논밭 또는 시가지
    if (!town) {
      for (let py = 112; py < 186; py += 24) for (let px = 238; px < 424; px += 36) {
        if (px > 316 && px < 344) continue;
        rect(c, px - 1, py - 1, 32, 20, "#8a6a3a");
        rect(c, px, py, 30, 18, "#9fd45a");
        for (let ry = py + 2; ry < py + 18; ry += 3) for (let rx = px + 2; rx < px + 29; rx += 3) rect(c, rx, ry, 1, 2, (rx + ry) % 2 ? "#5fa83a" : "#4f9a32");
        rect(c, px, py, 30, 1, "#c4ec8a");
      }
    } else {
      rect(c, 232, 52, 200, 146, "#bdb6a8");
      for (let y = 52; y < 198; y += 8) rect(c, 232, y, 200, 1, "#aaa395");
      for (let x = 232; x < 432; x += 12) rect(c, x, 52, 1, 146, "#aaa395");
      rect(c, 232, 52, 200, 1, OUT);
    }

    // 철도
    if (has("rail")) {
      const L = pathLen(RAILP, XL, YT);
      for (let k = 0; k < L; k += 0.5) { const [x, y] = pathPt(RAILP, k, XL); rect(c, x - 5, y - 5, 10, 10, "#8a7f72"); }
      for (let k = 0; k < L; k += 4) {
        const [x, y, th] = pathPt(RAILP, k, XL), px = Math.sin(th), py = Math.cos(th);
        for (let q = -3.5; q <= 3.5; q += 0.5) rect(c, x + px * q - 0.5, y + py * q - 0.5, 2, 2, "#6b4f35");
      }
      for (let k = 0; k < L; k += 0.5) {
        const [x, y, th] = pathPt(RAILP, k, XL), px = Math.sin(th), py = Math.cos(th);
        for (const q of [-2.5, 2.5]) rect(c, x + px * q, y + py * q, 1, 1, "#d6dbe0");
      }
    }
    // 도로
    if (has("road")) {
      const L = pathLen(ROADP, XL, YT);
      for (let k = 0; k < L; k += 0.5) { const [x, y] = pathPt(ROADP, k, XL); rect(c, x - 11, y - 11, 22, 22, "#d6d0c4"); }
      for (let k = 0; k < L; k += 0.5) { const [x, y] = pathPt(ROADP, k, XL); rect(c, x - 9, y - 9, 18, 18, "#5f656c"); }
      for (let k = 0; k < L; k += 0.5) if (k % 12 < 6) { const [x, y] = pathPt(ROADP, k, XL); rect(c, x, y, 1, 1, "#ffd54a"); }
      if (has("ecocity")) { // 자전거 전용 도로
        rect(c, XL, 234, 404 - XL, 9, "#c8553d");
        rect(c, XL, 234, 404 - XL, 1, "#ffffff"); rect(c, XL, 242, 404 - XL, 1, "#ffffff");
        for (let x = XL; x < 404; x += 10) rect(c, x, 238, 5, 1, "#f2c7b8");
        for (let x = 130; x < 400; x += 46) { rect(c, x, 236, 3, 3, "#ffffff"); rect(c, x + 6, 236, 3, 3, "#ffffff"); rect(c, x + 2, 236, 5, 1, "#ffffff"); rect(c, x + 1, 237, 1, 1, "#c8553d"); rect(c, x + 7, 237, 1, 1, "#c8553d"); }
      }
      if (rec) { // 간척지 공장으로 가는 길
        rect(c, ROADP.x + 9, 196, shoreX(200) + 40 - ROADP.x, 14, "#d6d0c4"); rect(c, ROADP.x + 9, 198, shoreX(200) + 40 - ROADP.x, 10, "#5f656c");
      }
    }

    // 바다·갯벌·간척지
    for (let y = YT; y < BH; y++) {
      const sx = shoreX(y);
      rect(c, sx - 10, y, 12, 1, "#f0dca0");                     // 모래
      if (rec) {
        rect(c, sx, y, FLAT_W + 6, 1, "#d8c48c");
        rect(c, sx + FLAT_W + 6, y, WALL_W, 1, (y >> 1) % 3 ? "#9a9aa4" : "#7c7c86");
        rect(c, sx + FLAT_W + 6 + WALL_W, y, XR, 1, "#3a9be6");
      } else {
        rect(c, sx + 2, y, FLAT_W, 1, "#8d7a5c");                    // 갯벌
        rect(c, sx + 2 + FLAT_W, y, XR, 1, "#3a9be6");
      }
    }
    if (rec) { // 간척지 풀밭
      const r = rng(9);
      for (let i = 0; i < 500; i++) { const y = YT + r() * (BH - YT), x = shoreX(y) + r() * (FLAT_W + 4); rect(c, x, y, 2, 1, r() < 0.5 ? "#c4b07a" : "#a8cf6a"); }
    } else {
      const r = rng(8);
      for (let i = 0; i < 700; i++) {
        const y = YT + r() * (BH - YT), x = shoreX(y) + 2 + r() * FLAT_W, v = r();
        rect(c, x, y, v < 0.4 ? 2 : 1, 1, v < 0.4 ? "#7a6a4f" : v < 0.8 ? "#a8977a" : "#5b4a37");
      }
      // 물길(갯골)
      for (let y = 40; y < 320; y++) { const x = shoreX(y) + 30 + Math.sin(y * 0.08) * 10; rect(c, x, y, 3, 1, "#6f8fa0"); }
    }
    // 바다 깊이·물결
    {
      const r = rng(4), x0 = rec ? FLAT_W + 6 + WALL_W : FLAT_W + 2;
      for (let y = YT; y < BH; y++) { const sx = shoreX(y) + x0; rect(c, sx, y, 6, 1, "#6cc4f5"); rect(c, sx + 40, y, XR, 1, "#2f8fe0"); rect(c, sx + 110, y, XR, 1, "#2a82d4"); }
      for (let i = 0; i < 400; i++) { const y = YT + r() * (BH - YT), x = shoreX(y) + x0 + 6 + r() * 400; rect(c, x, y, 3 + ((r() * 4) | 0), 1, r() < 0.6 ? "#5fb6f2" : "#2577c4"); }
    }
    // 등대 섬
    ellipse(c, 600, 52, 26, 12, "#6c6c76"); ellipse(c, 600, 48, 24, 11, "#9a9aa4"); ellipse(c, 598, 45, 16, 7, "#6cbf4a");

    // 하천
    for (let x = 150; x < shoreX(276) + (rec ? FLAT_W + 14 : 4); x++) {
      const y = riverY(x), eco = has("river");
      if (eco) {
        rect(c, x, y - 7, 1, 2, "#4f9a32"); rect(c, x, y + 9, 1, 2, "#4f9a32");
        rect(c, x, y - 5, 1, 14, "#4fb3e8"); rect(c, x, y - 5, 1, 1, "#8fd3f4");
      } else {
        rect(c, x, y - 7, 1, 2, "#9aa3ab"); rect(c, x, y + 9, 1, 2, "#9aa3ab");
        rect(c, x, y - 5, 1, 14, "#5b8fb8"); rect(c, x, y - 5, 1, 1, "#7aa8c8");
      }
      if (x % 7 === 0) rect(c, x, y + 1 + (x % 3), 3, 1, has("river") ? "#bfe8fb" : "#86a9c0");
    }

    // ───────── 물체(아래로 갈수록 앞) ─────────
    const objs = [];
    const add = (y, f) => objs.push([y, f]);
    for (const t of TREES) {
      if (t.ski && has("ski")) continue;
      if (t.slide && scar) continue;
      if (t.cable && has("cable")) continue;
      if (t.golf && golf) continue;
      if (t.lodge && has("ski")) continue;
      if (t.north && town && t.y > 40 && t.x > 226 && t.x < 438) continue;
      if (t.x < XL - 10 || t.x > XR + 10 || t.y < YT || t.y > BH + 20) continue;
      add(t.y, () => put(c, t.kind === "pine" ? SP.pine[t.v] : SP.oak[t.v % 2], t.x, E(t.x, t.y)));
    }
    // 바위
    [[150, 188], [16, 178], [96, 186]].forEach(([x, y]) => add(y, () => put(c, SP.rock, x, E(x, y))));
    if (scar) [[72, 198], [64, 196], [80, 197]].forEach(([x, y]) => add(y, () => put(c, SP.rock, x, y)));

    // 휴식년제: 울타리, 안내판, 어린나무
    if (rest) {
      for (let x = 4; x < 110; x += 5) {
        const y = 186 + Math.round(Math.sin(x * 0.08) * 2);
        add(y, () => { rect(c, x - 1, y - 8, 3, 9, OUT); rect(c, x, y - 7, 1, 7, "#9a6a3a"); if (x < 106) { rect(c, x, y - 6, 5, 1, "#9a6a3a"); } });
      }
      add(176, () => put(c, SP.sign, 40, 176));
      const r = rng(21);
      for (let i = 0; i < 40; i++) { const x = 20 + r() * 90, y = 120 + r() * 70; if (level(x, y) === 0) add(y, () => put(c, SP.sapling, x, E(x, y))); }
    }
    // 스키장: 리프트 탑, 리조트
    if (has("ski")) {
      for (let k = 0.1; k < 1; k += 0.22) { const y0 = lerp(SKI0[1], SKI1[1], k), x = skiX(y0) + 16, y = E(x, y0); add(y0, () => { rect(c, x - 1, y - 14, 3, 15, OUT); rect(c, x, y - 13, 1, 13, "#777"); rect(c, x - 3, y - 14, 7, 2, "#555"); }); }
      add(196, () => building(c, 180, 196, 34, 16, { wall: "#f1dfc0", roof: "#c0392b", roofD: 9, windows: [4, 4, 7, 7, 4, 4], door: "#7a4a24" }));
    }
    // 케이블카 정류장
    if (has("cable")) {
      add(CAB0[1], () => building(c, CAB0[0] - 9, CAB0[1], 18, 10, { wall: "#e6e9ec", roof: "#e5484d", roofD: 5 }));
      add(CAB1[1], () => building(c, CAB1[0] - 8, E(CAB1[0], CAB1[1]), 16, 9, { wall: "#e6e9ec", roof: "#e5484d", roofD: 5 }));
      [0.33, 0.66].forEach((k) => { const x = lerp(CAB0[0], CAB1[0], k), y0 = lerp(CAB0[1], CAB1[1], k), y = E(x, y0); add(y0, () => { rect(c, x - 1, y - 18, 3, 19, OUT); rect(c, x, y - 17, 1, 17, "#777"); rect(c, x - 3, y - 18, 7, 2, "#555"); }); });
    }
    // 골프장
    if (golf) {
      add(240, () => {
        rect(c, 4, 238, 142, 80, "#4f9a32");
        for (let y = 240; y < 318; y++) for (let x = 6; x < 144; x += 1) if (((x + y) >> 3) % 2) rect(c, x, y, 1, 1, "#8fdc5e"); else rect(c, x, y, 1, 1, "#7fd052");
        ellipse(c, 112, 262, 20, 10, "#a6ec74"); ellipse(c, 44, 290, 12, 6, "#f1df9b"); ellipse(c, 86, 300, 9, 4, "#f1df9b");
        ellipse(c, 28, 256, 12, 6, "#3a9be6"); ellipse(c, 27, 255, 8, 3, "#6cc4f5");
        for (let x = 10; x < 140; x += 2) rect(c, x, 312 - Math.round(Math.sin(x * 0.05) * 4), 2, 2, "#e8e2d4");
      });
      add(262, () => put(c, SP.flag, 114, 262));
      add(300, () => put(c, SP.cart, 60, 312));
      add(248, () => building(c, 120, 248, 24, 10, { wall: "#ffffff", roof: "#2e9d63", roofD: 6, windows: [3, 3, 6, 5, 3, 3] }));
    }
    // 들: 농가 또는 아파트
    if (!town) {
      add(98, () => house(c, 252, 98, 26, { wall: "#f4e7cc", roof: "#c0392b", chimney: true }));
      add(92, () => house(c, 384, 92, 24, { wall: "#f4e7cc", roof: "#2f6db0" }));
      add(104, () => put(c, SP.hay, 290, 104)); add(102, () => put(c, SP.hay, 300, 100));
      add(150, () => put(c, SP.scarecrow, 330, 150));
      add(196, () => put(c, SP.bush, 250, 196)); add(196, () => put(c, SP.bush, 410, 196));
    } else {
      add(118, () => building(c, 240, 118, 30, 58, { wall: "#f2ede3", roof: "#9aa3ab", roofD: 8, windows: [4, 4, 7, 7, 4, 4], door: "#5b6878", roofDetail: (c2, x, y) => { rect(c2, x + 4, y + 2, 6, 4, "#7c858d"); } }));
      add(112, () => building(c, 278, 112, 32, 74, { wall: "#e7e1d6", roof: "#8f989f", roofD: 8, windows: [4, 4, 7, 7, 4, 4], door: "#5b6878", roofDetail: (c2, x, y) => { rect(c2, x + 20, y + 2, 7, 4, "#7c858d"); } }));
      add(124, () => building(c, 350, 124, 30, 52, { wall: "#f6f0e2", roof: "#a2aab0", roofD: 8, windows: [4, 4, 7, 7, 4, 4], door: "#5b6878" }));
      add(186, () => {
        building(c, 360, 186, 62, 34, { wall: "#fbf6ec", roof: "#c7ccd3", roofD: 8, windows: [6, 5, 10, 8, 12, 12], glass: "#9fd2f0" });
        for (let x = 361; x < 421; x += 6) { rect(c, x, 160, 3, 4, "#e5484d"); rect(c, x + 3, 160, 3, 4, "#ffffff"); }
        rect(c, 361, 164, 60, 1, OUT);
        rect(c, 376, 147, 30, 8, "#e5484d"); rect(c, 378, 149, 26, 1, "#ffffff"); rect(c, 378, 152, 18, 1, "#ffffff");
        rect(c, 383, 174, 16, 12, "#7fb8e0"); rect(c, 390, 174, 1, 12, OUT);
      });
      for (const x of [246, 290, 336]) add(194, () => put(c, SP.oak[1], x, 194));
      if (has("ecocity")) {
        const solar = (x, y, w, h) => { rect(c, x - 1, y - 1, w + 2, h + 2, OUT); rect(c, x, y, w, h, "#2c4f9e"); for (let i = x + 3; i < x + w; i += 4) rect(c, i, y, 1, h, "#5b84d6"); rect(c, x, y + Math.floor(h / 2), w, 1, "#5b84d6"); rect(c, x, y, w, 1, "#9fc0ff"); };
        add(118.5, () => solar(243, 53, 24, 6)); add(112.5, () => solar(281, 31, 26, 6)); add(124.5, () => solar(353, 65, 24, 6));
        add(186.5, () => { solar(363, 145, 11, 6); solar(409, 145, 11, 6); });
      }
      for (const x of [264, 314]) add(190, () => put(c, SP.lamp, x, 190));
      add(192, () => put(c, SP.bench, 300, 192));
      add(150, () => { ellipse(c, 330, 150, 13, 7, OUT); ellipse(c, 330, 149, 12, 6, "#c9ced4"); ellipse(c, 330, 148, 9, 4, "#5ec2e8"); rect(c, 329, 141, 3, 7, "#e8f6ff"); });
      for (const [x, y] of [[236, 136], [236, 170], [424, 112], [312, 128], [348, 172]]) add(y, () => { rect(c, x - 6, y - 3, 12, 4, "#8a5530"); put(c, SP.bush, x, y - 2); });
    }
    // 하천 주변
    if (has("river")) {
      add(254, () => put(c, SP.bench, 250, 252)); add(252, () => put(c, SP.bench, 394, 250));
      [[200, 258], [280, 286], [360, 258], [430, 286]].forEach(([x, y]) => add(y, () => put(c, SP.bush, x, y)));
      add(285, () => put(c, SP.sign, 320, 292));
    } else {
      [[230, 300], [300, 304], [380, 300], [420, 248]].forEach(([x, y]) => add(y, () => put(c, SP.bush, x, y)));
    }
    // 아래쪽 들판 꽃·울타리
    for (let x = 160; x < 440; x += 6) add(316, () => { rect(c, x, 309, 1, 8, OUT); rect(c, x - 3, 311, 7, 1, "#9a6a3a"); });

    // 바다 쪽
    add(56, () => put(c, SP.lighthouse, 604, 52));
    if (!rec) {
      const r = rng(13);
      for (let i = 0; i < 14; i++) { const y = 60 + r() * 250, x = shoreX(y) + 8 + r() * (FLAT_W - 16); add(y, () => put(c, SP.clam, x, y)); }
    }
    if (rec && has("factory")) {
      add(196, () => {
        const x0 = shoreX(190) + 2;
        building(c, x0, 196, 44, 20, { wall: "#c7ccd3", roof: "#7d8a99", roofD: 10, windows: [5, 3, 8, 6, 5, 6], glass: "#6c7a88",
          roofDetail: (c2, x, y, w, d) => { for (let i = 0; i < w; i += 8) { rect(c2, x + i, y, 4, d, "#9aa7b4"); } } });
        building(c, x0 + 46, 196, 18, 28, { wall: "#d9dde2", roof: "#9aa1aa", roofD: 6, windows: [3, 3, 6, 6, 4, 5] });
        for (const cx of [x0 + 8, x0 + 20]) { rect(c, cx - 1, 140, 7, 48, OUT); for (let y = 141; y < 188; y++) rect(c, cx, y, 5, 1, ((y - 141) >> 3) % 2 ? "#ffffff" : "#c0392b"); }
        // 폐수관
        rect(c, x0 + 64, 190, shoreX(190) + FLAT_W + 16 - (x0 + 64), 4, OUT); rect(c, x0 + 64, 191, shoreX(190) + FLAT_W + 16 - (x0 + 64), 2, "#6b6b6b");
      });
    }
    if (rec && has("clean")) {
      const x0 = shoreX(176) + 50;
      add(178, () => { put(c, SP.tank, x0, 178); put(c, SP.tank, x0 + 18, 170); });
    }
    if (rec && has("housing")) {
      const x0 = shoreX(250) + 4;
      add(250, () => house(c, x0, 250, 20, { wall: "#fff3d6", roof: "#2f7d5b" }));
      add(256, () => house(c, x0 + 26, 256, 20, { wall: "#e8f4ff", roof: "#1e7fd8" }));
      add(286, () => house(c, x0 + 8, 286, 22, { wall: "#ffe3e3", roof: "#c0392b", chimney: true }));
      add(290, () => put(c, SP.oak[0], x0 + 46, 290));
    }

    objs.sort((a, b) => a[0] - b[0]).forEach(([, f]) => f());
    c.restore();
    statKey = keyOf();
  }
  function keyOf() {
    const st = getSt();
    return Object.keys(st.built).sort().join(",") + "|" + (st.flags.slide ? 1 : 0) + "|" + W + "x" + H;
  }

  // ───────── 움직이는 것 ─────────
  const pp = (i) => SP.people[i % SP.people.length];
  function walker(c, t, i, x1, y1, x2, y2, speed = 0.15, ph = 0) {
    const k = (Math.sin(t * speed + ph) + 1) / 2;
    const dir = Math.cos(t * speed + ph) > 0;
    put(c, pp(i)[((t * 6) | 0) % 2], lerp(x1, x2, k), lerp(y1, y2, k), !dir);
  }
  function drawDynamic(c, t, now) {
    const st = getSt();
    const nat = st.v.nature, jam = C.jam(st), polluted = has("factory") && !has("clean");
    const rec = has("reclaim");

    // 물 반짝임
    for (let i = 0; i < 40; i++) {
      const y = ((i * 53) % (BH - YT)) + YT, x0 = shoreX(y) + (rec ? FLAT_W + 20 : FLAT_W + 10);
      const x = x0 + ((i * 97 + t * 8) % 300);
      const a = (Math.sin(t * 2 + i) + 1) / 2;
      rect(c, x, y, 4, 1, `rgba(255,255,255,${0.25 + a * 0.45})`);
    }
    // 오염된 물
    if (polluted) {
      const ox = shoreX(190) + FLAT_W + 16;
      for (let i = 0; i < 14; i++) rect(c, ox + (i % 5) * 9 + Math.sin(t + i) * 2, 184 + Math.floor(i / 5) * 8 + Math.cos(t * 0.7 + i) * 2, 12, 5, "rgba(122,104,40,.55)");
      rect(c, ox, 191, 2, 3 + ((t * 4) | 0) % 3, "#7a6a28");
    }
    // 갯벌 생물과 주민(간척 전)
    if (!rec) {
      const crabs = nat >= 60 ? 6 : nat >= 40 ? 3 : 1;
      for (let i = 0; i < crabs; i++) put(c, SP.crab, shoreX(100 + i * 36) + 14 + i * 7 + Math.sin(t * 1.4 + i) * 3, 100 + i * 36);
      const f1 = Math.sin(t * 3) > 0 ? 1 : 0;
      put(c, pp(2)[f1], shoreX(160) + 26, 160); put(c, SP.bucket, shoreX(160) + 34, 160);
      put(c, pp(7)[1 - f1], shoreX(236) + 40, 236); put(c, SP.bucket, shoreX(236) + 30, 236);
    }
    // 배
    const bx = 612 + Math.sin(t * 0.18) * 22 + Math.max(0, W - BW) * 0.25, by = 128 + Math.cos(t * 0.18) * 8;
    put(c, SP.boat, bx, by + Math.sin(t * 2) * 1, Math.cos(t * 0.18) > 0);
    // 물고기
    if (nat >= 50 && !polluted) for (let i = 0; i < 2; i++) {
      const ph = (t * 0.8 + i * 1.6) % 3.2;
      if (ph < 1) put(c, SP.fish, 600 + i * 30 + ph * 10, 230 + i * 40 - Math.sin(ph * Math.PI) * 10);
    }
    // 하천 물고기·왜가리·아이들
    if (has("river")) {
      for (let i = 0; i < 3; i++) { const ph = (t * 0.7 + i * 0.9) % 3; if (ph < 1) { const x = 220 + i * 70 + ph * 8; put(c, SP.fish, x, riverY(x) + 2 - Math.sin(ph * Math.PI) * 7); } }
      put(c, SP.heron, 300, riverY(300) + 4);
      walker(c, t, 4, 236, 250, 276, 252, 0.4); walker(c, t, 1, 380, 296, 420, 298, 0.35, 2);
    }
    // 들 사람
    if (!has("town")) { walker(c, t, 5, 250, 176, 310, 176, 0.12); walker(c, t, 3, 350, 108, 400, 108, 0.1, 1); }
    else for (let i = 0; i < 6; i++) walker(c, t, i, 240 + i * 30, 190 + (i % 2) * 3, 270 + i * 26, 190 + (i % 2) * 3, 0.2 + i * 0.03, i);
    walker(c, t, 6, 330, 20, 330, 90, 0.08);
    // 산 사람·동물
    if (has("ski")) {
      const p = (t * 0.1) % 1, y = lerp(SKI0[1] + 6, SKI1[1] - 6, p);
      { const sx = skiX(y) + Math.sin(t * 4) * 5; put(c, SP.skier, sx, E(sx, y), Math.cos(t * 4) < 0); }
      walker(c, t, 0, 186, 200, 206, 200, 0.3); walker(c, t, 4, 210, 202, 194, 202, 0.25, 1);
    } else walker(c, t, 3, 150, 186, 176, 190, 0.12);
    if (has("golf")) { walker(c, t, 1, 96, 268, 108, 270, 0.2); walker(c, t, 6, 40, 280, 70, 300, 0.1, 1); }
    if (nat >= 50 && !has("golf")) put(c, SP.deer, 96 + Math.sin(t * 0.25) * 16, 274, Math.cos(t * 0.25) < 0);
    if (nat >= 45) { const dx = 20 + Math.sin(t * 0.2 + 1) * 10; put(c, SP.deer, dx, E(dx, 176), Math.cos(t * 0.2 + 1) < 0); }
    if (has("rest")) put(c, SP.squirrel, 58 + Math.sin(t * 0.9) * 14, 168, Math.cos(t * 0.9) < 0);
    // 케이블카
    if (has("cable")) {
      c.strokeStyle = "#3a3a44"; c.lineWidth = 1;
      const cy1 = E(CAB1[0], CAB1[1]);
      c.beginPath(); c.moveTo(CAB0[0] + 0.5, CAB0[1] - 15.5); c.lineTo(CAB1[0] + 0.5, cy1 - 14.5); c.stroke();
      for (const ph of [0, Math.PI]) {
        const k = (Math.sin(t * 0.35 + ph) + 1) / 2;
        put(c, SP.gondola, lerp(CAB0[0], CAB1[0], k), lerp(CAB0[1] - 15, cy1 - 14, k) + 10);
      }
    }
    if (has("ski")) { // 리프트 줄
      c.strokeStyle = "#3a3a44"; c.lineWidth = 1;
      const y0 = lerp(SKI0[1], SKI1[1], 0.1), y1 = lerp(SKI0[1], SKI1[1], 0.98);
      c.beginPath(); c.moveTo(skiX(y0) + 16.5, E(skiX(y0) + 16, y0) - 13.5); c.lineTo(skiX(y1) + 16.5, E(skiX(y1) + 16, y1) - 13.5); c.stroke();
    }
    // 기차(옆모습 → 꺾이면 위에서 본 모습)
    if (has("rail")) {
      const L = pathLen(RAILP, XL, YT), span = L + 160, head = ((t * 55) % span) - 20;
      for (let i = 0; i < 3; i++) {
        const sPos = head - i * 46; if (sPos < 0 || sPos > L) continue;
        const [x, y, th] = pathPt(RAILP, sPos, XL);
        if (th < Math.PI / 4) put(c, i === 0 ? SP.trainHead : SP.trainCar, x - 22, y + 6);
        else put(c, i === 0 ? SP.trainVHead : SP.trainV, x, y + 22);
      }
    }
    // 자동차(차선 두 개: 바깥쪽은 나가는 차, 안쪽은 들어오는 차)
    if (has("road")) {
      const L = pathLen(ROADP, XL, YT);
      const n = 4 + (has("town") ? (has("ecocity") ? 2 : 5) : 0) + (has("housing") ? 2 : 0) + (has("factory") ? 2 : 0) + (has("ski") || has("golf") ? 2 : 0);
      const sp = jam ? 7 : 26;
      for (let i = 0; i < n; i++) {
        const out = i % 2 === 0;
        const p = ((t * sp + i * (L / n) * 1.7) % L + L) % L;
        const sPos = out ? p : L - p;
        const [x0, y0, th] = pathPt(ROADP, sPos, XL);
        const off = out ? 4.5 : -4.5, x = x0 + Math.sin(th) * off, y = y0 + Math.cos(th) * off;
        const col = i % SP.cars.length;
        if (th < Math.PI / 4) {
          const s2 = (i % 6 === 5 && has("factory")) ? SP.truck : SP.cars[col];
          put(c, s2, x, y + 4, !out);
          if (jam) rect(c, x + (out ? -9 : 9), y - 2 - ((t * 3 + i) % 3), 3, 2, "rgba(80,80,80,.5)");
        } else put(c, out ? SP.carUp[col] : SP.carDown[col], x, y + 6);
      }
    }
    if (has("ecocity")) for (let i = 0; i < 4; i++) {
      const span = 404 - XL, east = i % 2 === 0, p = ((t * 16 + i * span / 4) % span + span) % span;
      put(c, SP.bike[i % 3][((t * 5) | 0) % 2], east ? XL + p : 404 - p, 241, !east);
    }
    // 생태 통로(도로·철도 위 덮개)
    if (has("corridor")) {
      rect(c, 295, 190, 36, 48, OUT);
      rect(c, 296, 191, 34, 44, "#6cbf4a");
      for (let y = 192; y < 234; y += 3) rect(c, 298 + (y % 7), y, 2, 1, "#86d462");
      rect(c, 296, 234, 34, 3, "#3f7a30");
      put(c, SP.pine[1], 300, 202); put(c, SP.oak[0], 326, 232); put(c, SP.bush, 303, 232);
      put(c, SP.deer, 314 + Math.sin(t * 0.3) * 3, 206 + (Math.sin(t * 0.5) + 1) * 12, Math.cos(t * 0.3) < 0);
    }
    // 공장 연기
    if (has("factory")) {
      const x0 = shoreX(190) + 2;
      for (const cx of [x0 + 10, x0 + 22]) for (let i = 0; i < 4; i++) {
        const k = (t * 0.4 + i * 0.25) % 1;
        const col = has("clean") ? `rgba(245,245,245,${0.7 - k * 0.7})` : `rgba(96,96,100,${0.8 - k * 0.8})`;
        const sx = cx + k * 12 - 2, sy = 136 - k * 26, sz = 5 + k * 6;
        rect(c, sx + 1, sy, sz - 2, sz, col); rect(c, sx, sy + 1, sz, sz - 2, col);
      }
      walker(c, t, 1, x0 + 4, 204, x0 + 40, 204, 0.2);
    }
    if (has("housing")) walker(c, t, 7, shoreX(270) + 6, 270, shoreX(270) + 50, 270, 0.25);
    if (has("clean")) { const x0 = shoreX(176) + 50; rect(c, x0 - 6 + Math.sin(t * 2) * 2, 166, 2, 1, "#e8fbff"); }
    // 새
    const birds = polluted ? 0 : nat >= 70 ? 6 : nat >= 45 ? 3 : 1;
    for (let i = 0; i < birds; i++) put(c, SP.gull[((t * 4 + i) | 0) % 2], 500 + i * 24 + Math.sin(t * 0.5 + i) * 24, 70 + (i % 3) * 22 + Math.sin(t + i) * 4);
    // 스모그·자연이 아프면 흐린 하늘 느낌
    if (jam) for (let i = 0; i < 8; i++) rect(c, 220 + i * 30 + Math.sin(t * 0.4 + i) * 8, 150 + (i % 3) * 20, 38, 14, "rgba(110,110,104,.18)");
    // 먼지·반짝임
    for (const d of fx.dust) { d.x += d.vx; d.y += d.vy; d.vy += 0.015; d.l--; rect(c, d.x, d.y, d.s, d.s, `rgba(222,204,160,${Math.max(0, d.l / 60)})`); }
    fx.dust = fx.dust.filter((d) => d.l > 0);
    for (const f of fx.flash) {
      const k = (now - f.t) / 900;
      if (k > 1) continue;
      const r = 6 + k * 40;
      c.strokeStyle = `rgba(255,255,255,${1 - k})`; c.lineWidth = 2;
      c.beginPath(); c.ellipse(f.x, f.y, r, r * 0.6, 0, 0, Math.PI * 2); c.stroke();
    }
    fx.flash = fx.flash.filter((f) => now - f.t < 900);
  }

  // ───────── 말풍선 ─────────
  function bubbleList() {
    const st = getSt(), out = [];
    const polluted = has("factory") && !has("clean");
    const a = (cond, x, y, text, tone) => { if (cond) out.push({ x, y: E(x, y), text, tone }); };
    a(st.flags.slide && !has("rest"), 76, 176, "산사태가 났어요! 😱", "bad");
    a(polluted, shoreX(150) + 30, 150, "물고기가 사라졌어요… 🐟", "bad");
    a(C.jam(st), 250, 214, "차가 꽉 막혀요 😣", "bad");
    a(st.seen.roadkill && !has("corridor"), 300, 190, "고라니가 길을 못 건너요", "bad");
    a(has("reclaim") && !has("factory"), shoreX(220) + 34, 222, "조개 캐던 갯벌이 사라졌어요", "bad");
    a(has("ecocity"), 200, 232, "자전거로 출근해요! 🚲", "good");
    a(has("ecocity"), 256, 74, "햇빛으로 전기를 만들어요 ☀️", "good");
    a(has("clean"), 560, 70, "새들이 돌아왔어요! 🕊️", "good");
    a(has("rest"), 48, 164, "숲이 쉬는 중이에요 🌱", "good");
    a(has("corridor"), 314, 192, "안전하게 건너요 🦌", "good");
    a(has("river"), 252, 244, "물고기 구경해요! 🐟", "good");
    a(has("ski"), 196, 172, "스키 타러 왔어요! ⛷️", "good");
    a(has("golf"), 102, 252, "나이스 샷! ⛳", "good");
    a(has("town"), 392, 140, "백화점에 가요! 🛍️", "good");
    a(has("rail"), 440, 120, "도시까지 금방! 🚄", "good");
    a(has("factory"), shoreX(200) + 26, 204, "일자리가 생겼어요!", "good");
    a(has("cable"), 60, 110, "경치가 멋져요!", "good");
    a(has("housing"), shoreX(270) + 28, 266, "새 집이 생겼어요!", "good");
    a(!has("town"), 280, 172, "벼가 잘 자라요 🌾", "good");
    a(!has("reclaim"), shoreX(160) + 26, 150, "조개가 많아요! 🦪", "good");
    a(!has("ski"), 162, 180, "숲길이 좋아요 🌲", "good");
    // 지역마다 최대 2개, 나쁜 소식 먼저
    const pick = [], cnt = { m: 0, p: 0, s: 0 };
    for (const b of out.sort((x, y) => (x.tone === "bad" ? 0 : 1) - (y.tone === "bad" ? 0 : 1))) {
      const k = b.x < 220 ? "m" : b.x < 476 ? "p" : "s";
      if (cnt[k] >= 2) continue;
      if (pick.some((p) => Math.abs(p.x - b.x) < 70 && Math.abs(p.y - b.y) < 40)) continue;
      cnt[k]++; pick.push(b);
    }
    return pick;
  }
  function refreshBubbles(force) {
    const list = bubbleList();
    const key = list.map((b) => b.text).join("|");
    if (key !== bubbleKey || force) {
      bubbleKey = key;
      bubbleEls.forEach((e) => e.remove());
      bubbleEls = list.map((b, i) => {
        const el = document.createElement("div");
        el.className = "bubble " + b.tone;
        el.textContent = b.text;
        el.style.animationDelay = (i * 0.12) + "s";
        el._w = b;
        labelBox.appendChild(el);
        return el;
      });
    }
    placeOverlay();
  }
  function placeOverlay() {
    for (const el of labelBox.querySelectorAll(".rl")) el.style.left = ((CENTER[el.dataset.k] + OX) * scale) + "px";
    for (const el of bubbleEls) { el.style.left = ((el._w.x + OX) * scale) + "px"; el.style.top = ((el._w.y + OY) * scale) + "px"; }
  }

  // ───────── 크기·카메라 ─────────
  function camTarget() { return Math.max(W - BW - 24, Math.min(24, Math.round(W / 2 - CENTER[region]))); }
  function resize() {
    const r = cv.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const asp = r.width / r.height;
    narrow = BW / asp > BH * 1.3;
    if (asp >= BW / BH) { H = BH; W = Math.ceil(BH * asp); }
    else if (!narrow) { W = BW; H = Math.ceil(BW / asp); }
    else { H = BH; W = Math.ceil(H * asp); }
    cv.width = W; cv.height = H;
    OX = narrow ? camTarget() : Math.floor((W - BW) / 2); OY = H - BH;
    scale = r.width / W;
    ctx.imageSmoothingEnabled = false;
    labelBox.querySelectorAll(".rl").forEach((e) => e.remove());
    for (const reg of window.SIM.REGIONS) {
      const el = document.createElement("div");
      el.className = "rl" + (reg.key === region ? " on" : "");
      el.dataset.k = reg.key;
      el.textContent = `${reg.emoji} ${reg.short}`;
      labelBox.appendChild(el);
    }
    statKey = "";
    refreshBubbles(true);
  }

  function frame(now) {
    if (cv.width !== W || !cv.width) resize();
    if (narrow) {
      const tg = camTarget();
      if (Math.abs(tg - OX) > 0.5) { OX += (tg - OX) * 0.12; placeOverlay(); }
      else if (OX !== tg) { OX = tg; placeOverlay(); }
    }
    if (keyOf() !== statKey) { buildStatic(); refreshBubbles(); }
    const t = now / 1000;
    ctx.fillStyle = "#6cbf4a"; ctx.fillRect(0, 0, W, H);
    ctx.drawImage(stat, Math.round(OX + XL), Math.round(OY + YT));
    ctx.save(); ctx.translate(Math.round(OX), OY);
    drawDynamic(ctx, t, now);
    ctx.restore();
    const nat = getSt().v.nature;
    if (nat < 35) { ctx.fillStyle = `rgba(110,100,80,${(35 - nat) / 35 * 0.22})`; ctx.fillRect(0, 0, W, H); }
    requestAnimationFrame(frame);
  }

  window.World = {
    BW, BH,
    init(opts) {
      cv = opts.canvas; ctx = cv.getContext("2d"); getSt = opts.getState; C = opts.core; onTap = opts.onRegionTap; labelBox = opts.labelBox;
      buildSprites();
      new ResizeObserver(resize).observe(cv);
      addEventListener("orientationchange", () => setTimeout(resize, 300));
      cv.addEventListener("click", (e) => {
        const r = cv.getBoundingClientRect();
        const x = (e.clientX - r.left) / scale - OX;
        onTap(x < 220 ? "mountain" : x < 476 ? "plain" : "sea");
      });
      requestAnimationFrame(() => { resize(); requestAnimationFrame(frame); });
    },
    setRegion(k) { region = k; labelBox.querySelectorAll(".rl").forEach((el) => el.classList.toggle("on", el.dataset.k === k)); },
    built(id) {
      const [x, y] = ANCHOR[id];
      for (let i = 0; i < 50; i++) fx.dust.push({ x: x + (Math.random() - 0.5) * 40, y: y + (Math.random() - 0.5) * 16, vx: (Math.random() - 0.5) * 0.7, vy: -Math.random() * 0.9, s: 1 + (Math.random() * 3 | 0), l: 40 + Math.random() * 30 });
      fx.flash.push({ x, y, t: performance.now() });
    },
    reset() { fx.dust = []; fx.flash = []; statKey = ""; },
    // 보고서용: 마을 전체(BW×BH)를 k배로 키운 그림 + 주민 말풍선
    snapshot(k = 3, opt = {}) {
      const realGet = getSt;
      if (opt.state) { getSt = () => opt.state; statKey = ""; }
      if (keyOf() !== statKey) buildStatic();
      const small = document.createElement("canvas"); small.width = BW; small.height = BH;
      const sc = small.getContext("2d"); sc.imageSmoothingEnabled = false;
      sc.fillStyle = "#6cbf4a"; sc.fillRect(0, 0, BW, BH);
      sc.drawImage(stat, XL, YT);
      const saveW = W; W = BW; drawDynamic(sc, 12.3, performance.now() + 5000); W = saveW;
      const big = document.createElement("canvas"); big.width = BW * k; big.height = BH * k;
      const bc = big.getContext("2d"); bc.imageSmoothingEnabled = false;
      bc.drawImage(small, 0, 0, BW * k, BH * k);
      bc.font = `${7 * k}px Jua, sans-serif`; bc.textBaseline = "middle"; bc.textAlign = "center";
      for (const b of opt.bubbles === false ? [] : bubbleList()) {
        const tw = bc.measureText(b.text).width, bw = tw + 8 * k, bh = 11 * k;
        const x = b.x * k, y = (b.y - 6) * k - bh;
        bc.fillStyle = "#2b2230"; bc.beginPath(); bc.roundRect(x - bw / 2 - k, y - k, bw + 2 * k, bh + 2 * k, 3 * k); bc.fill();
        bc.beginPath(); bc.moveTo(x - 3 * k, y + bh); bc.lineTo(x + 3 * k, y + bh); bc.lineTo(x, y + bh + 4 * k); bc.fill();
        bc.fillStyle = b.tone === "bad" ? "#ffecea" : "#ffffff"; bc.beginPath(); bc.roundRect(x - bw / 2, y, bw, bh, 2.5 * k); bc.fill();
        bc.fillStyle = "#1f2a37"; bc.fillText(b.text, x, y + bh / 2 + k * 0.5);
      }
      if (opt.state) { getSt = realGet; statKey = ""; }
      return big;
    },
  };
})();
