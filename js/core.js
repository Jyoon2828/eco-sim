// 우리 마을 10년 계획 – 규칙(화면과 분리). 점수 계산, 해마다 일어나는 일, 마을 소식.
(function (root) {
  const S = root.SIM;
  const A = Object.fromEntries(S.ACTIONS.map((a) => [a.id, a]));
  const clamp = (v) => Math.max(0, Math.min(100, v));

  function newState() {
    return { year: 1, v: { ...S.START }, built: {}, flags: {}, log: [], seen: {}, hist: [{ ...S.START }], events: [] };
  }
  const has = (st, id) => st.built[id] != null;
  const hadBefore = (st, id) => st.built[id] != null && st.built[id] < st.year; // 지난해까지 지은 것
  const cutCount = (st) => ["ski", "cable", "golf"].filter((id) => has(st, id)).length;
  const jam = (st) => has(st, "road") && (has(st, "town") || has(st, "housing")) && !has(st, "ecocity");

  function available(st, id) {
    const a = A[id];
    if (has(st, id)) return { ok: false, reason: "built" };
    if (a.blockedBy && a.blockedBy.some((n) => has(st, n))) return { ok: false, reason: a.blockText };
    if (a.needs && !a.needs.some((n) => has(st, n))) return { ok: false, reason: a.needText };
    return { ok: true };
  }

  function addFx(st, fx) {
    const real = {};
    for (const k of ["eco", "life", "nature"]) {
      if (!fx[k]) continue;
      const before = st.v[k];
      st.v[k] = clamp(before + fx[k]);
      real[k] = st.v[k] - before;
    }
    return real;
  }

  function choose(st, id) {
    st.built[id] = st.year;
    st.log.push({ year: st.year, id });
    return addFx(st, A[id].fx);
  }

  // 해마다 이어지는 영향
  function ongoing(st) {
    const out = [];
    if (hadBefore(st, "factory") && !has(st, "clean"))
      out.push({ text: "🏭 공장 폐수로 바다 오염이 계속되고 있어요.", fx: { nature: -5 } });
    if (jam(st) && st.seen.jam)
      out.push({ text: "🚗 교통 체증과 매연이 계속되고 있어요.", fx: { life: -3, nature: -2 } });
    if (hadBefore(st, "rest"))
      out.push({ text: "🌲 자연 휴식년제로 숲이 조금씩 회복하고 있어요.", fx: { nature: 2 } });
    return out.map((o) => ({ text: o.text, fx: addFx(st, o.fx), raw: o.fx }));
  }

  // 마을 소식(한 해에 하나). 앞에 있을수록 먼저 나옴.
  const EVENTS = [
    {
      id: "landslide", tone: "bad", emoji: "⛰️",
      when: (st) => cutCount(st) >= 2 && !has(st, "rest"),
      head: "장마철 큰비에 산사태가 났어요!",
      text: "산비탈의 흙과 바위가 무너져 내려 도로가 막히고 집이 피해를 입었어요.",
      why: "왜 그럴까? 나무를 많이 베어 내면 비가 와도 흙을 잡아 주던 나무뿌리가 없어져서 산사태 위험이 커져요.",
      fx: { eco: -6, life: -6, nature: -4 },
    },
    {
      id: "pollution", tone: "bad", emoji: "🐟",
      when: (st) => hadBefore(st, "factory") && !has(st, "clean"),
      head: "바다에서 물고기와 조개가 사라져요",
      text: "공업 단지에서 흘러나온 폐수로 바다가 오염되었어요. 고기잡이를 하던 어민들의 걱정이 커요.",
      why: "왜 그럴까? 개발로 지역 경제는 발전했지만 환경 오염이라는 문제가 함께 생겼어요. 이대로면 해마다 자연이 아파요.",
      fx: {},
    },
    {
      id: "jam", tone: "bad", emoji: "🚗",
      when: (st) => jam(st),
      head: "출퇴근길 도로가 꽉 막혔어요",
      text: "자동차가 많아져 교통 체증이 생기고, 매연과 소음 때문에 주민들이 불편해해요.",
      why: "왜 그럴까? 교통이 발달하면 생활이 편리해지지만, 교통량이 늘면 대기 오염과 소음 문제가 생기기도 해요.",
      fx: { life: -3, nature: -2 },
    },
    {
      id: "roadkill", tone: "bad", emoji: "🦌",
      when: (st) => (hadBefore(st, "road") || hadBefore(st, "rail")) && !has(st, "corridor"),
      head: "찻길을 건너던 고라니가 다쳤어요",
      text: "숲과 들을 오가던 야생 동물들이 도로와 철길 때문에 길이 끊겼어요.",
      why: "왜 그럴까? 도로와 철도가 동물이 사는 곳을 가로지르면 동물이 자유롭게 오가기 어려워요.",
      fx: { nature: -4 },
    },
    {
      id: "jobs", tone: "bad", emoji: "🧳",
      when: (st) => st.year >= 4 && st.v.eco < 35,
      head: "일자리가 없어 젊은이들이 떠나요",
      text: "마을에 일할 곳과 놀 곳이 적어서 젊은 사람들이 도시로 떠나고 있어요.",
      why: "생각해 봐요! 개발에는 일자리, 편리한 교통처럼 좋은 점도 있어요. 환경과 개발의 균형이 중요해요.",
      fx: { life: -4 },
    },
    {
      id: "return", tone: "good", emoji: "🕊️",
      when: (st) => has(st, "clean"),
      head: "떠났던 철새와 물고기가 돌아왔어요!",
      text: "폐수를 깨끗하게 해서 내보내자 바다가 다시 맑아졌어요.",
      why: "환경 오염을 극복하려고 노력하면 자연이 다시 살아날 수 있어요. 시화호 지역도 이렇게 생물이 다시 찾아왔어요.",
      fx: { nature: 3 },
    },
    {
      id: "bikes", tone: "good", emoji: "🚲",
      when: (st) => has(st, "ecocity"),
      head: "자전거로 출근하는 사람이 늘었어요",
      text: "자동차가 줄어 도로가 덜 막히고 공기가 맑아졌어요. 지붕의 태양광 패널은 햇빛으로 전기를 만들어요.",
      why: "독일의 프라이부르크는 자전거 전용 도로와 전차, 태양광 패널로 환경을 지키는 세계적인 생태 도시예요. (교과서 124쪽)",
      fx: { life: 3 },
    },
    {
      id: "fishers", tone: "info", emoji: "🦪",
      when: (st) => has(st, "reclaim"),
      head: (st) => has(st, "factory") ? "조개 캐던 주민이 공장에 다녀요" : "조개 캐던 갯벌이 땅이 되었어요",
      text: (st) => has(st, "factory")
        ? "예전에는 갯벌에서 조개와 낙지를 잡으며 살던 주민들이 이제는 공장에서 일해요."
        : "갯벌에서 조개와 낙지를 잡으며 살던 주민들의 일터가 사라졌어요.",
      why: "간척으로 새 땅이 생기면 지역 주민들의 생활 모습도 크게 달라져요.",
      fx: {},
    },
    {
      id: "tourists", tone: "good", emoji: "🎿",
      when: (st) => has(st, "ski") || has(st, "golf") || has(st, "cable"),
      head: "주말마다 관광객으로 북적북적!",
      text: "산에 놀러 온 사람들 덕분에 식당과 숙소가 바빠졌어요.",
      why: "산이 많은 지역에서는 스키장, 케이블카 등을 만들어 여가 활동을 즐길 수 있어요.",
      fx: { eco: 4 },
    },
    {
      id: "visit", tone: "good", emoji: "🚄",
      when: (st) => has(st, "rail") || has(st, "road"),
      head: "먼 도시도 1시간이면 가요!",
      text: "도로와 철도 덕분에 다른 지역에 가기 쉬워져 사람과 물건이 활발하게 오가요.",
      why: "들이 펼쳐진 지역에는 도로·철도가 생겨나 교통이 발달해요. 지역 간 이동 시간이 줄고 교류가 활발해져요.",
      fx: { life: 3 },
    },
    {
      id: "forest", tone: "good", emoji: "🐿️",
      when: (st) => has(st, "rest"),
      head: "숲에 다람쥐와 새들이 돌아왔어요",
      text: "사람의 발길이 끊긴 동안 숲이 쉬면서 원래 모습을 되찾고 있어요.",
      why: "자연 휴식년제는 자연환경이 원래 모습을 되찾도록 일정 기간 사람의 출입을 막는 거예요.",
      fx: { nature: 2 },
    },
    {
      id: "stream", tone: "good", emoji: "🐟",
      when: (st) => has(st, "river"),
      head: "생태 하천에서 물고기 관찰 수업!",
      text: "되살아난 하천에서 아이들이 물고기와 물새를 관찰해요.",
      why: "생태 하천은 다양한 하천 생물이 잘 보존되어 있는 하천이에요.",
      fx: { life: 2 },
    },
    {
      id: "deer", tone: "good", emoji: "🦌",
      when: (st) => has(st, "corridor"),
      head: "고라니가 생태 통로로 길을 건넜어요",
      text: "감시 카메라에 고라니, 너구리가 생태 통로를 건너는 모습이 찍혔어요.",
      why: "생태 통로는 야생 동물이 자유롭게 이동하도록 도로나 철도 위에 다리를 놓거나 아래로 굴을 파서 만든 길이에요.",
      fx: {},
    },
    {
      id: "fireflies", tone: "good", emoji: "✨",
      when: (st) => st.year >= 3 && st.v.nature >= 80,
      head: "맑은 밤, 반딧불이가 반짝여요",
      text: "자연환경이 잘 지켜져서 반딧불이를 볼 수 있어요.",
      why: "",
      fx: {},
    },
  ];

  function yearEnd(st) {
    const on = ongoing(st);
    let event = null;
    for (const e of EVENTS) {
      if (st.seen[e.id] || !e.when(st)) continue;
      st.seen[e.id] = st.year;
      const fx = addFx(st, e.fx);
      event = {
        id: e.id, tone: e.tone, emoji: e.emoji, fx,
        head: typeof e.head === "function" ? e.head(st) : e.head,
        text: typeof e.text === "function" ? e.text(st) : e.text,
        why: e.why,
      };
      break;
    }
    if (event && event.id === "landslide") st.flags.slide = true;
    st.events.push(event ? { year: st.year, emoji: event.emoji, head: event.head, tone: event.tone } : { year: st.year, emoji: "🍃", head: "조용한 한 해", tone: "info" });
    return { ongoing: on, event };
  }

  function nextYear(st) { st.hist.push({ ...st.v }); st.year += 1; return st.year > S.YEARS; }

  function score(st) {
    const v = st.v, min = Math.min(v.eco, v.life, v.nature);
    const stars = min >= S.GOAL ? 3 : min >= 45 ? 2 : 1;
    let title, msg;
    if (stars === 3) { title = "🌈 조화로운 마을"; msg = "살림도 생활도 좋아지고 자연도 지켰어요! 사람과 환경이 조화를 이루는 마을이에요."; }
    else if (v.nature < 45 && (v.eco >= 60 || v.life >= 60)) { title = "🏙️ 편리하지만 자연이 아픈 마을"; msg = "개발로 살림과 생활은 좋아졌지만 자연이 많이 훼손되었어요. 환경을 지키는 노력이 더 필요했어요."; }
    else if (v.nature >= 60 && (v.eco < 45 || v.life < 45)) { title = "🌲 자연은 지켰지만 살기 불편한 마을"; msg = "자연은 잘 지켰지만 일자리와 편리한 시설이 부족해요. 필요한 개발도 함께 생각해 봐요."; }
    else { title = "⚖️ 조금 더 균형이 필요한 마을"; msg = "개발과 환경 보호 사이의 균형을 조금 더 맞춰 볼까요?"; }
    return { stars, title, msg, min };
  }

  root.SimCore = { newState, available, choose, yearEnd, nextYear, score, has, cutCount, jam, A, EVENTS };
})(typeof window !== "undefined" ? window : globalThis);
