// Interview practice UI. Plain DOM, no build step. All text goes in through textContent.
"use strict";

const $app = document.getElementById("app");
let status = { brains: [], default_brain: "claude", voice: "af_heart", speed: 1 };
let pollTimer = null;

// ---- helpers --------------------------------------------------------------------------------------

function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v == null) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "class") el.className = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of children.flat()) if (c != null && c !== false) el.append(c instanceof Node ? c : String(c));
  return el;
}

async function api(path, opts = {}) {
  const res = await fetch(path, {
    ...opts,
    headers: opts.body && !(opts.body instanceof Blob) ? { "Content-Type": "application/json" } : undefined,
  });
  if (!res.ok) {
    let msg = res.statusText;
    try { msg = (await res.json()).detail || msg; } catch { /* not JSON */ }
    throw new Error(typeof msg === "string" ? msg : JSON.stringify(msg));
  }
  return res.headers.get("content-type")?.includes("json") ? res.json() : res;
}
const post = (path, body) => api(path, { method: "POST", body: body instanceof Blob ? body : JSON.stringify(body || {}) });

// Like h(): arrays (from .map) are flattened and null/false skipped; replaceChildren would stringify them.
function render(...nodes) { $app.replaceChildren(...nodes.flat().filter((n) => n != null && n !== false)); }
function chip(text, cls) { return h("span", { class: `chip ${cls || text}` }, text); }
function stopPolling() { clearTimeout(pollTimer); pollTimer = null; }
function poll(fn, ms = 2000) { stopPolling(); pollTimer = setTimeout(fn, ms); }

// ---- speech out: Kokoro through /api/tts, one sentence at a time ----------------------------------

const voice = {
  queue: [], audio: null, token: 0,
  sentences(text) { return text.match(/[^.!?]+[.!?]+["')\]]*\s*|[^.!?]+$/g)?.map((s) => s.trim()).filter(Boolean) || []; },
  async speak(text, onState) {
    this.stop();
    const token = ++this.token;
    const parts = this.sentences(text);
    const fetchPart = (s) => post("/api/tts", { text: s, voice: localStorage.voice || status.voice, speed: +localStorage.speed || status.speed }).then((r) => r.blob());
    let next = parts.length ? fetchPart(parts[0]) : null;
    onState?.(true);
    try {
      for (let i = 0; i < parts.length; i++) {
        const blob = await next;
        if (token !== this.token) return;
        next = i + 1 < parts.length ? fetchPart(parts[i + 1]) : null; // fetch the next sentence while this one plays
        await new Promise((resolve) => {
          this.audio = new Audio(URL.createObjectURL(blob));
          this.audio.onended = this.audio.onerror = resolve;
          this.audio.play().catch(resolve);
        });
        if (token !== this.token) return;
      }
    } finally {
      if (token === this.token) onState?.(false);
    }
  },
  stop() { this.token++; if (this.audio) { this.audio.pause(); this.audio = null; } },
};

// ---- speech in: live captions ------------------------------------------------------------------
// The mic's audio is resampled to 16 kHz in the page and cut into phrases at short pauses. Each finished
// phrase goes to /api/stt (Parakeet) while you keep talking, and the phrase in progress is re-read about
// once a second, so your words appear as you speak. You still stop the mic yourself.

const TAP = `registerProcessor("tap", class extends AudioWorkletProcessor {
  process(inputs) { const ch = inputs[0][0]; if (ch) this.port.postMessage(ch.slice(0)); return true; }
});`;

function sttPcm(samples) {
  return fetch("/api/stt", { method: "POST", headers: { "Content-Type": "audio/pcm;rate=16000" }, body: samples.buffer })
    .then((r) => (r.ok ? r.json() : { text: "" })).then((d) => d.text || "").catch(() => "");
}

function concat(frames) {
  const out = new Float32Array(frames.reduce((n, f) => n + f.length, 0));
  let at = 0;
  for (const f of frames) { out.set(f, at); at += f.length; }
  return out;
}

class LiveTranscript {
  static FRAME = 320; // 20 ms at 16 kHz
  constructor(rate, onText) {
    this.ratio = rate / 16000; this.pos = 0; this.prev = 0; this.acc = [];
    this.onText = onText;
    this.phrases = []; this.pending = [];
    this.cur = []; this.preroll = []; this.speaking = false; this.silence = 0; this.noise = 0.003;
    this.interim = ""; this.interimBusy = false; this.lastInterim = 0;
    this.gen = 0; // bumped by reset(): transcripts still on their way for cleared speech are dropped
  }
  resample(x) { // linear interpolation from the device rate to 16 kHz; v = [prev, ...x]
    const out = [];
    const n = x.length;
    let pos = this.pos;
    while (pos <= n - 1) {
      const i = Math.floor(pos), f = pos - i, a = i === 0 ? this.prev : x[i - 1];
      out.push(a + (x[i] - a) * f);
      pos += this.ratio;
    }
    this.pos = pos - n; this.prev = x[n - 1];
    return out;
  }
  push(chunk) {
    for (const v of this.resample(chunk)) this.acc.push(v);
    while (this.acc.length >= LiveTranscript.FRAME) this.frame(Float32Array.from(this.acc.splice(0, LiveTranscript.FRAME)));
  }
  frame(f) {
    let e = 0;
    for (const v of f) e += v * v;
    const rms = Math.sqrt(e / f.length);
    const loud = rms > Math.max(0.01, this.noise * 3);
    if (!this.speaking) {
      if (!loud) this.noise = 0.95 * this.noise + 0.05 * rms;
      this.preroll.push(f);
      if (this.preroll.length > 15) this.preroll.shift(); // keep 300 ms before the first sound
      if (loud) { this.speaking = true; this.silence = 0; this.cur = this.preroll; this.preroll = []; }
      return;
    }
    this.cur.push(f);
    this.silence = loud ? 0 : this.silence + 20;
    const ms = this.cur.length * 20;
    if (this.silence >= 600 || ms >= 20000) return this.endPhrase(); // a pause, or a very long phrase
    if (ms > 600 && !this.interimBusy && Date.now() - this.lastInterim > 1000) this.refresh();
  }
  endPhrase() {
    const audio = concat(this.cur);
    this.cur = []; this.speaking = false; this.silence = 0;
    const phrase = { text: this.interim }; // show the last guess until the final text arrives
    this.phrases.push(phrase);
    const gen = this.gen;
    this.interim = "";
    this.pending.push(sttPcm(audio).then((t) => { if (gen === this.gen) { phrase.text = t; this.emit(); } }));
  }
  refresh() {
    this.interimBusy = true; this.lastInterim = Date.now();
    const n = this.phrases.length, gen = this.gen;
    sttPcm(concat(this.cur)).then((t) => {
      if (gen === this.gen && this.speaking && this.phrases.length === n) { this.interim = t; this.emit(); }
    }).finally(() => { this.interimBusy = false; });
  }
  reset() { // forget everything said so far and keep listening
    this.gen++;
    this.phrases = []; this.pending = []; this.cur = []; this.preroll = [];
    this.speaking = false; this.silence = 0; this.interim = "";
    this.emit();
  }
  text() { return [...this.phrases.map((p) => p.text), this.interim].filter(Boolean).join(" "); }
  async take() { // hand over what was said so far and keep listening (the coding interview's mic stays on)
    if (this.speaking && this.cur.length) this.endPhrase();
    const taken = this.phrases.splice(0), waits = this.pending.splice(0);
    await Promise.all(waits);
    this.emit();
    return taken.map((p) => p.text).filter(Boolean).join(" ");
  }
  emit() { this.onText(this.text()); }
  async finish() {
    if (this.speaking && this.cur.length) this.endPhrase();
    await Promise.all(this.pending);
    this.interim = "";
    return this.text();
  }
}

const mic = {
  stream: null, ctx: null, live: null, on: false,
  async open() {
    this.stream ||= await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 } });
    if (!this.ctx) {
      const ctx = new AudioContext();
      await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([TAP], { type: "text/javascript" })));
      const tap = new AudioWorkletNode(ctx, "tap");
      const mute = ctx.createGain();
      mute.gain.value = 0;
      ctx.createMediaStreamSource(this.stream).connect(tap).connect(mute).connect(ctx.destination); // pulled, silent
      tap.port.onmessage = (e) => this.on && this.live?.push(e.data);
      this.ctx = ctx;
    }
    await this.ctx.resume();
  },
  async start(onText) {
    await this.open();
    this.live = new LiveTranscript(this.ctx.sampleRate, onText);
    this.on = true;
  },
  clear() { this.live?.reset(); },
  take() { return this.live ? this.live.take() : Promise.resolve(""); },
  speaking() { return !!this.live?.speaking; },
  async stop() {
    this.on = false;
    const live = this.live;
    this.live = null;
    return live ? live.finish() : "";
  },
};

// ---- routes ---------------------------------------------------------------------------------------

async function route() {
  stopPolling();
  voice.stop();
  document.body.classList.remove("wide");
  const [, page, id] = location.hash.split("/");
  try {
    if (page === "new") return newView();
    if (page === "s" && id) return sessionView(id);
    return homeView();
  } catch (e) {
    render(h("p", { class: "error" }, e.message));
  }
}
window.addEventListener("hashchange", route);

async function homeView() {
  const list = await api("/api/sessions");
  render(
    h("div", { class: "row" }, h("h1", { class: "grow" }, "Interviews"), h("button", { class: "primary", onclick: () => (location.hash = "#/new") }, "New interview")),
    h("p", { class: "muted" }, "Practise out loud. Paste a job description to target a real role, or pick handbook pages to test what you studied."),
    list.length
      ? h("div", { class: "list" }, list.map((s) =>
          h("a", { href: `#/s/${s.id}` },
            h("span", {}, s.title || s.mode, s.company_name ? h("span", { class: "muted" }, ` · ${s.company_name}`) : null),
            h("span", { class: "row" }, s.verdict ? chip(s.verdict, "done") : null, chip(s.state), h("span", { class: "muted small" }, s.created.slice(0, 10))))))
      : h("p", { class: "muted" }, "No interviews yet."),
  );
}

async function newView() {
  const [tracks, voices, problems, cases] = await Promise.all([api("/api/handbook"), api("/api/voices").catch(() => [status.voice]), api("/api/dsa/problems").catch(() => []), api("/api/design/cases").catch(() => [])]);
  let mode = "job";
  const f = {
    title: h("input", { type: "text", placeholder: "Backend Engineer (Go)" }),
    company_name: h("input", { type: "text", placeholder: "Acme" }),
    company: h("textarea", { rows: 5, placeholder: "About the company: product, size, tech blog, values… (optional)" }),
    jd: h("textarea", { rows: 10, placeholder: "Paste the job description" }),
    n: h("input", { type: "number", value: 8, min: 3, max: 20 }),
    fu: h("select", {}, [0, 1, 2, 3].map((n) => h("option", { value: n, selected: n === 2 }, `${n} follow-ups per question`))),
    brain: h("select", {}, status.brains.map((b) => h("option", { value: b, selected: b === status.default_brain }, b === "claude" ? "Claude Code (claude)" : "agy"))),
    model: h("input", { type: "text", placeholder: "agy default (claude: Sonnet 5.5)" }),
    voice: h("select", {}, voices.map((v) => h("option", { value: v, selected: v === (localStorage.voice || status.voice) }, v))),
  };
  const checks = [];
  const tree = h("div", { class: "tree" }, tracks.filter((t) => t.sections.length).map((t) =>
    h("details", { open: true }, h("summary", {}, t.track), t.sections.map((s) =>
      h("details", {}, h("summary", { class: "small" }, s.section), s.pages.map((p) => {
        const c = h("input", { type: "checkbox", value: p.path });
        checks.push(c);
        return h("label", {}, c, p.title, h("span", { class: "muted" }, ` · ${p.status}`));
      }))))));
  let sourceUrl = "";
  const imp = {
    url: h("input", { type: "text", placeholder: "https://careers.example.com/jobs/123 (company site, Greenhouse, Lever, Ashby…)" }),
    text: h("textarea", { rows: 3, placeholder: "…or paste the whole posting (for LinkedIn: open the job, Ctrl+A, Ctrl+C, paste here)" }),
    msg: h("p", { class: "small muted" }),
  };
  imp.btn = h("button", { onclick: importPosting }, "Import and research the company");
  async function importPosting() {
    imp.btn.disabled = true;
    imp.msg.className = "small muted";
    imp.msg.replaceChildren(h("span", { class: "spinner" }), ` ${f.brain.value} is reading the posting and researching the company… (1–3 min)`);
    try {
      const d = await post("/api/extract", { url: imp.url.value, text: imp.text.value, brain: f.brain.value, model: f.model.value });
      f.title.value = d.title; f.company_name.value = d.company_name; f.company.value = d.company; f.jd.value = d.job_description;
      sourceUrl = d.source_url;
      imp.msg.textContent = "Filled in below: check it, then plan the interview.";
    } catch (e) { imp.msg.className = "small error"; imp.msg.textContent = e.message; }
    imp.btn.disabled = false;
  }
  const jobPane = h("div", { class: "stack" },
    h("div", { class: "card stack" },
      h("label", {}, "Import a job posting (optional)"), imp.url, imp.text,
      h("div", { class: "row" }, imp.btn), imp.msg),
    h("div", { class: "row" }, h("div", { class: "grow" }, h("label", {}, "Role"), f.title), h("div", { class: "grow" }, h("label", {}, "Company"), f.company_name)),
    h("div", {}, h("label", {}, "Company information"), f.company),
    h("div", {}, h("label", {}, "Job description"), f.jd));
  const bookPane = h("div", { class: "stack", hidden: true },
    h("div", {}, h("label", {}, "Focus"), h("input", { type: "text", placeholder: "Mid-level backend interview: databases, APIs and auth", oninput: (e) => (f.title.value = e.target.value) }),
      h("p", { class: "small muted" }, "Type what you want to be interviewed on: the interviewer reads your whole handbook, picks the pages that fit, and suggests pages for what's missing. Or tick pages below to be tested on those only.")),
    h("div", {}, h("label", {}, "Pages to be tested on (optional)"), tree));
  const code = codingSetup(problems);
  const design = designSetup(cases);
  const drill = drillSetup(problems);
  const tabs = h("div", { class: "tabs" },
    h("button", { class: "on", onclick: (e) => setMode("job", e) }, "Job interview"),
    h("button", { onclick: (e) => setMode("handbook", e) }, "From my handbook"),
    h("button", { onclick: (e) => setMode("coding", e) }, "Coding interview"),
    h("button", { onclick: (e) => setMode("design", e) }, "System design"),
    h("button", { onclick: (e) => setMode("drill", e) }, "Explain drill"));
  const spokenOnly = [];
  function setMode(m, e) {
    mode = m;
    [...tabs.children].forEach((b) => b.classList.toggle("on", b === e.target));
    jobPane.hidden = m !== "job";
    bookPane.hidden = m !== "handbook";
    code.pane.hidden = m !== "coding";
    design.pane.hidden = m !== "design";
    drill.pane.hidden = m !== "drill";
    spokenOnly.forEach((el) => (el.hidden = ["coding", "design", "drill"].includes(m)));
    go.textContent = { coding: "Prepare the problem", design: "Prepare the design round", drill: "Prepare the drill" }[m] || "Plan the interview";
  }
  const err = h("p", { class: "error" });
  const go = h("button", { class: "primary", onclick: submit }, "Plan the interview");
  async function submit() {
    err.textContent = "";
    go.disabled = true;
    localStorage.voice = f.voice.value;
    try {
      if (mode === "coding" || mode === "design" || mode === "drill") {
        const s = await post("/api/sessions", { mode, ...{ coding: code, design, drill }[mode].values(), brain: f.brain.value, model: f.model.value, voice: f.voice.value });
        location.hash = `#/s/${s.id}`;
        return;
      }
      const s = await post("/api/sessions", {
        mode, title: f.title.value, company_name: mode === "job" ? f.company_name.value : "",
        company: mode === "job" ? f.company.value : "", job_description: mode === "job" ? f.jd.value : "", source_url: mode === "job" ? sourceUrl : "",
        focus: mode === "handbook" ? checks.filter((c) => c.checked).map((c) => c.value) : [],
        num_questions: +f.n.value, max_follow_ups: +f.fu.value, brain: f.brain.value, model: f.model.value, voice: f.voice.value,
      });
      location.hash = `#/s/${s.id}`;
    } catch (e) { err.textContent = e.message; go.disabled = false; }
  }
  const qBox = h("div", {}, h("label", {}, "Questions"), f.n), fuBox = h("div", {}, h("label", {}, "Follow-ups"), f.fu);
  spokenOnly.push(qBox, fuBox);
  render(
    h("h1", {}, "New interview"), tabs, jobPane, bookPane, code.pane, design.pane, drill.pane,
    h("h2", {}, "Settings"),
    h("div", { class: "row" },
      qBox, fuBox,
      h("div", {}, h("label", {}, "Interviewer"), f.brain), h("div", {}, h("label", {}, "agy model"), f.model),
      h("div", {}, h("label", {}, "Voice"), f.voice)),
    h("p", {}, go), err,
  );
}

async function sessionView(id) {
  const s = await api(`/api/sessions/${id}`);
  const views = s.mode === "coding"
    ? { planning: waitView, feedback: waitView, ready: codingPlanView, plan_failed: failView, feedback_failed: failView, interviewing: codingRoomView, done: codingReportView }
    : s.mode === "design"
      ? { planning: waitView, feedback: waitView, ready: designPlanView, plan_failed: failView, feedback_failed: failView, interviewing: designRoomView, done: designReportView }
      : s.mode === "drill"
        ? { planning: waitView, feedback: waitView, ready: drillPlanView, plan_failed: failView, feedback_failed: failView, interviewing: drillRoomView, done: drillReportView }
      : { planning: waitView, feedback: waitView, ready: planView, plan_failed: failView, feedback_failed: failView, interviewing: roomView, done: reportView };
  (views[s.state] || planView)(s);
}

function waitView(s) {
  const coding = s.mode === "coding";
  const what = s.mode === "drill"
    ? (s.state === "planning"
      ? `Preparing the drill with ${s.brain}: the problem to read aloud, its follow-ups and a model explanation… (usually under a minute)`
      : `Scoring your explanation with ${s.brain}… (usually under a minute)`)
    : s.mode === "design"
    ? (s.state === "planning"
      ? `Preparing the design round with ${s.brain}: writing the interviewer's brief, its numbers, deep dives and a reference design… (usually 1–2 min)`
      : `Reading your whiteboard, notes and transcript, then writing your debrief with ${s.brain}… (usually under a minute)`)
    : s.state === "planning"
    ? (coding ? `Preparing the problem with ${s.brain}: writing the interviewer's brief and checking its solution against the tests… (usually 1–3 min)`
      : `Planning the interview with ${s.brain}: reading the job description and your handbook… (usually 30–90 s)`)
    : (coding ? `Running your final code against every test case, then writing your debrief with ${s.brain}… (usually under a minute)`
      : `Writing your feedback with ${s.brain}… (usually under a minute)`);
  render(h("h1", {}, s.title || "Interview"), h("p", {}, h("span", { class: "spinner" }), " ", what));
  poll(() => sessionView(s.id));
}

function failView(s) {
  const planning = s.state === "plan_failed";
  const retry = h("button", { class: "primary", onclick: async () => {
    retry.disabled = true;
    try { await post(`/api/sessions/${s.id}/${planning ? "replan" : "finish"}`); sessionView(s.id); } catch (e) { alert(e.message); retry.disabled = false; }
  } }, "Try again");
  render(h("h1", {}, s.title || "Interview"), h("p", { class: "error" }, `${planning ? "Planning" : "Feedback"} failed: ${s.error}`), retry);
}

function planView(s) {
  const p = s.plan;
  const open = (p.gaps || []).filter((g) => g.status === "suggested" || g.status === "failed");
  const drafting = (p.gaps || []).some((g) => g.status === "drafting" || g.status === "queued");
  const gapRow = (g, i) => h("tr", {},
    h("td", {}, h("strong", {}, g.title), h("div", { class: "muted small" }, g.why), g.error ? h("div", { class: "error small" }, g.error) : null,
      (g.notes || []).map((n) => h("div", { class: "muted small" }, `To do: ${n}`))),
    h("td", {}, h("code", {}, g.path)),
    h("td", {}, g.status === "drafting" ? h("span", {}, h("span", { class: "spinner" }), " drafting") : chip(g.status)),
    h("td", {}, g.status === "queued" ? h("button", { onclick: () => post(`/api/sessions/${s.id}/gaps/${i}/skip`).then(() => sessionView(s.id)) }, "Cancel")
      : (g.status === "suggested" || g.status === "failed") ? h("div", { class: "row" },
      h("button", { onclick: () => post(`/api/sessions/${s.id}/gaps/${i}/draft`).then(() => sessionView(s.id)).catch((e) => alert(e.message)) }, "Draft page"),
      h("button", { onclick: () => post(`/api/sessions/${s.id}/gaps/${i}/skip`).then(() => sessionView(s.id)) }, "Skip")) : null));
  const startBtn = h("button", { class: "primary", onclick: () => startInterview(s, startBtn) }, "Start the interview");
  render(
    h("h1", {}, s.title || "Interview", s.company_name ? h("span", { class: "muted" }, ` · ${s.company_name}`) : null),
    h("p", {}, p.role_summary),
    p.topics?.length && (s.mode === "job" || !s.focus?.length) ? h("div", {},
      h("h2", {}, "Topics and your handbook"),
      h("table", {}, h("tr", {}, h("th", {}, "Topic"), h("th", {}, "Coverage"), h("th", {}, "Pages")),
        p.topics.map((t) => h("tr", {}, h("td", {}, t.name, h("div", { class: "muted small" }, t.why)), h("td", {}, chip(t.coverage)), h("td", { class: "small" }, t.pages.map((x) => h("div", {}, h("code", {}, x)))))))) : null,
    p.gaps?.length ? h("div", {},
      h("h2", {}, "Missing from your handbook"),
      h("p", { class: "muted small" }, "These topics will likely come up, but no page covers them. Draft a page to study first (it's written straight into concepts/ as status: draft for your review, following the handbook rules; drafts run one at a time, a few minutes each), or skip and interview anyway."),
      h("table", {}, p.gaps.map(gapRow))) : null,
    h("h2", {}, `${p.questions.length} questions`),
    h("details", {}, h("summary", { class: "muted" }, "Show the planned questions (spoilers)"),
      h("ol", {}, p.questions.map((q) => h("li", {}, chip(q.kind, "x"), " ", q.question)))),
    h("div", { class: "card stack" },
      h("p", { class: "small muted" }, "Use headphones so the mic doesn't pick up the interviewer's voice. Press ", h("kbd", {}, "Space"), " to start and stop answering."),
      open.length ? h("p", { class: "small" }, `${open.length} gap(s) still open: you can start anyway.`) : null,
      startBtn),
  );
  if (drafting) poll(() => sessionView(s.id), 4000);
}

async function startInterview(s, btn) {
  btn.disabled = true;
  btn.textContent = "Connecting to the interviewer…";
  try {
    await navigator.mediaDevices.getUserMedia({ audio: true }).then((st) => (mic.stream = st)).catch(() => null);
    const r = await post(`/api/sessions/${s.id}/start`);
    ({ coding: codingRoomView, design: designRoomView, drill: drillRoomView }[s.mode] || roomView)(await api(`/api/sessions/${s.id}`), r.say);
  } catch (e) { alert(e.message); btn.disabled = false; btn.textContent = "Start the interview"; }
}

function roomView(s, sayNow) {
  const qs = s.plan.questions;
  const lastSay = sayNow || [...s.turns].reverse().find((t) => t.role === "interviewer")?.text || "";
  const state = { busy: false, q: s.q_index, before: "" };
  const sayEl = h("div", { class: `say ${localStorage.hideText === "1" ? "hidden-text" : ""}` }, lastSay);
  const who = h("div", { class: "small muted" });
  const bar = h("div", { style: `width:${(100 * state.q) / qs.length}%` });
  const qLabel = h("span", { class: "small muted" });
  const answer = h("textarea", { rows: 4 });
  const micBtn = h("button", { class: "mic", title: "Space", onclick: toggleMic }, "🎤");
  const sendBtn = h("button", { class: "primary", onclick: () => send() }, "Send answer");
  const clearBtn = h("button", { title: "Esc", onclick: clearAnswer }, "Clear");
  const speakTab = h("button", { onclick: () => setMode("speak") }, "🎤 Speak");
  const typeTab = h("button", { onclick: () => setMode("type") }, "⌨️ Type");
  const autoSend = h("input", { type: "checkbox", checked: localStorage.autoSend !== "0", onchange: (e) => (localStorage.autoSend = e.target.checked ? "1" : "0") });
  const hide = h("input", { type: "checkbox", checked: localStorage.hideText === "1", onchange: (e) => { localStorage.hideText = e.target.checked ? "1" : "0"; sayEl.classList.toggle("hidden-text", e.target.checked); } });
  const hint = h("div", { class: "small muted" });
  const autoSendLabel = h("label", { class: "row small grow" }, autoSend, "Send when I stop the mic");
  const log = h("div", { class: "log" });
  const err = h("p", { class: "error small" });

  function label() { qLabel.textContent = `Question ${Math.min(state.q + 1, qs.length)} of ${qs.length}`; bar.style.width = `${(100 * state.q) / qs.length}%`; }
  function addLog(role, text) { log.append(h("p", { class: role === "candidate" ? "you" : "" }, h("strong", {}, role === "candidate" ? "You: " : "Interviewer: "), text)); log.scrollTop = log.scrollHeight; }
  function speak(text) { voice.speak(text, (on) => { who.textContent = on ? "Interviewer is speaking…" : "Your turn."; who.classList.toggle("speaking", on); }); }
  function busy(on, text) { state.busy = on; sendBtn.disabled = micBtn.disabled = clearBtn.disabled = on; if (text != null) who.textContent = text; }

  function setMode(mode, why) {
    if (mode === "type" && mic.on) toggleMic(); // keep what was said so far
    state.mode = mode;
    if (!why) localStorage.answerMode = mode;
    speakTab.classList.toggle("on", mode === "speak");
    typeTab.classList.toggle("on", mode === "type");
    micBtn.hidden = mode === "type";
    autoSendLabel.style.visibility = mode === "type" ? "hidden" : "";
    answer.placeholder = mode === "type"
      ? "Type your answer here."
      : "Your words appear here as you speak. You can also type, or fix a misheard word.";
    hint.replaceChildren(...(mode === "type"
      ? [h("kbd", {}, "Ctrl"), "+", h("kbd", {}, "Enter"), " sends. ", h("kbd", {}, "Esc"), " clears."]
      : ["Press ", h("kbd", {}, "Space"), " or the mic to answer, and again when you're done. ", h("kbd", {}, "Esc"), " or Clear starts your answer over, even while the mic is on. ", h("kbd", {}, "Ctrl"), "+", h("kbd", {}, "Enter"), " sends."]));
    if (why) err.textContent = why;
    if (mode === "type") answer.focus();
  }

  function clearAnswer() {
    if (state.busy) return;
    state.before = "";
    answer.value = "";
    if (mic.on) {
      mic.clear();
      who.textContent = "Cleared: start your answer again. Press Space or the mic when you're done.";
    } else if (state.mode === "type") answer.focus();
  }

  async function toggleMic() {
    if (state.busy) return;
    err.textContent = "";
    const join = (text) => [state.before, text].filter(Boolean).join(" ");
    try {
      if (!mic.on) {
        voice.stop();
        state.before = answer.value.trim();
        answer.readOnly = true;
        await mic.start((text) => { answer.value = join(text); answer.scrollTop = answer.scrollHeight; });
        micBtn.classList.add("rec");
        who.textContent = "Listening: your words appear below. Press Space or the mic when you're done.";
        return;
      }
      micBtn.classList.remove("rec");
      busy(true, "Finishing the transcript…");
      const text = await mic.stop();
      answer.readOnly = false;
      answer.value = join(text);
      busy(false, text ? "Check your answer, then send." : "I didn't catch that: try again or type.");
      if (text && autoSend.checked) send();
    } catch (e) {
      micBtn.classList.remove("rec");
      mic.on = false;
      answer.readOnly = false;
      busy(false, "");
      setMode("type", `The microphone isn't available (${e.message}), so you can type your answers instead.`);
    }
  }

  async function send(text = answer.value.trim()) {
    if (state.busy || mic.on) return;
    busy(true, `${s.brain} is thinking…`);
    err.textContent = "";
    try {
      const r = await post(`/api/sessions/${s.id}/answer`, { text });
      addLog("candidate", text || "(skipped)");
      addLog("interviewer", r.say);
      answer.value = "";
      state.q = r.q_index;
      label();
      sayEl.textContent = r.say;
      busy(false);
      speak(r.say);
      if (r.state === "feedback") { cleanup(); setTimeout(() => sessionView(s.id), 1500); }
    } catch (e) { busy(false, ""); err.textContent = `${e.message} (your answer is kept: send again)`; }
  }

  function onKey(e) {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); send(); return; }
    if (e.key === "Escape") { e.preventDefault(); clearAnswer(); return; }
    if (e.code !== "Space" || e.repeat || state.mode === "type" || ["TEXTAREA", "INPUT", "SELECT", "BUTTON"].includes(document.activeElement?.tagName)) return;
    e.preventDefault();
    toggleMic();
  }
  function cleanup() {
    document.removeEventListener("keydown", onKey);
    window.removeEventListener("hashchange", cleanup);
    if (mic.on) mic.stop();
  }
  document.addEventListener("keydown", onKey);
  window.addEventListener("hashchange", cleanup);

  s.turns.forEach((t) => addLog(t.role, t.text));
  label();
  const canRecord = !!(navigator.mediaDevices?.getUserMedia && window.AudioWorkletNode);
  if (!canRecord) setMode("type", "This browser can't record here, so you can type your answers instead.");
  else setMode(localStorage.answerMode === "type" ? "type" : "speak");
  render(
    h("div", { class: "room" },
      h("div", { class: "row" }, h("h1", { class: "grow" }, s.title || "Interview"), qLabel),
      h("div", { class: "progress" }, bar),
      h("div", { class: "card stack" }, sayEl, who,
        h("div", { class: "row" },
          h("button", { onclick: () => speak(sayEl.textContent) }, "Repeat"),
          h("label", { class: "row small" }, hide, "Hide the question text (listen only)"))),
      h("div", { class: "card stack" },
        h("div", { class: "tabs" }, speakTab, typeTab),
        h("div", { class: "row" }, micBtn, h("div", { class: "grow" }, answer)),
        h("div", { class: "row" }, sendBtn, clearBtn,
          h("button", { onclick: () => send("") }, "Skip question"),
          autoSendLabel,
          h("button", { class: "danger", onclick: finish }, "End and get feedback")),
        hint, err),
      h("details", {}, h("summary", { class: "muted" }, "Transcript so far"), log)),
  );
  speak(lastSay);

  async function finish() {
    if (!confirm("End the interview now and get feedback on what you answered?")) return;
    try { cleanup(); voice.stop(); await post(`/api/sessions/${s.id}/finish`); sessionView(s.id); } catch (e) { err.textContent = e.message; }
  }
}

function reportView(s) {
  const f = s.feedback;
  const qs = s.plan.questions;
  const avg = f.questions.length ? (f.questions.reduce((a, q) => a + q.score, 0) / f.questions.length).toFixed(1) : "–";
  render(
    h("h1", {}, s.title || "Interview", s.company_name ? h("span", { class: "muted" }, ` · ${s.company_name}`) : null),
    h("div", { class: "card" }, h("div", { class: "row" }, chip(f.verdict, "done"), h("span", { class: "score" }, `${avg} / 5 average`)), h("p", {}, f.overall)),
    h("div", { class: "row", style: "align-items:flex-start" },
      h("div", { class: "grow" }, h("h3", {}, "Strengths"), h("ul", {}, f.strengths.map((x) => h("li", {}, x)))),
      h("div", { class: "grow" }, h("h3", {}, "To improve"), h("ul", {}, f.improve.map((x) => h("li", {}, x))))),
    h("h2", {}, "Question by question"),
    f.questions.map((q) => h("div", { class: "card" },
      h("div", { class: "row" }, h("strong", { class: "grow" }, `Q${q.number}`), h("span", { class: "score" }, `${q.score}/5`)),
      h("blockquote", {}, qs[q.number - 1]?.question || ""),
      h("p", {}, h("strong", {}, "Good: "), q.good),
      h("p", {}, h("strong", {}, "Missing: "), q.missing),
      h("details", {}, h("summary", {}, "Model answer"), h("p", {}, q.model_answer)),
      q.review_pages.length ? h("p", { class: "small" }, "Review: ", q.review_pages.map((p) => h("code", {}, p, " "))) : null)),
    h("h2", {}, "Next steps"), h("ol", {}, f.next_steps.map((x) => h("li", {}, x))),
    h("p", { class: "muted small" }, `Saved in interviews/${s.id}/ (feedback.md, transcript.md, plan.md).`),
    h("div", { class: "row" },
      h("button", { onclick: () => post(`/api/sessions/${s.id}/finish`).then(() => sessionView(s.id)) }, "Write the feedback again"),
      h("button", { class: "primary", onclick: () => (location.hash = "#/new") }, "New interview")),
  );
}

// ---- coding interview (F08) --------------------------------------------------------------------------
// A problem on the left, an editor on the right, the interviewer below. The mic stays on while you code:
// what you say goes to the interviewer with your code when you press Send, when you pause outside the
// Code and Test phases, after a Run, and on the interviewer's routine look at your screen.

const LANG_NAME = { py: "Python", ts: "TypeScript" };
const QUIET_SECONDS = 90; // no speech and no typing: the interviewer checks in
const LOOK_SECONDS = 180; // while coding or testing: a routine look at your screen
const PAUSE_MS = 1800; // outside Code and Test, a pause this long sends what you said

function mmss(sec) { sec = Math.max(0, Math.floor(sec)); return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`; }
function shortJson(x, n = 160) { const s = JSON.stringify(x); return s === undefined ? "undefined" : s.length <= n ? s : `${s.slice(0, n - 1)}…`; }

function codingSetup(problems) {
  const source = h("select", {},
    h("option", { value: "studied" }, "A topic I've studied"),
    h("option", { value: "unseen" }, "Unseen: a problem outside the NeetCode 150"),
    h("option", { value: "specific" }, "A specific problem"));
  const bySection = {};
  for (const p of problems) (bySection[p.section] ||= []).push(p);
  const problem = h("select", { disabled: true }, Object.entries(bySection).map(([sec, ps]) =>
    h("optgroup", { label: sec }, ps.map((p) => h("option", { value: p.slug },
      `${p.title} · ${p.level}${p.status.startsWith("✅") ? " · solved" : ""}${p.has_tests ? "" : " · the interviewer writes the tests"}`)))));
  const lang = h("select", {}, Object.entries(LANG_NAME).map(([v, n]) => h("option", { value: v, selected: v === (localStorage.codeLang || "py") }, n)));
  const level = h("select", {}, ["easy", "medium", "hard"].map((v) => h("option", { value: v, selected: v === "medium" }, v)));
  const minutes = h("select", {}, [30, 45, 60].map((v) => h("option", { value: v, selected: v === 45 }, `${v} minutes`)));
  const hints = h("input", { type: "checkbox", checked: true });
  const about = h("p", { class: "small muted" });
  const which = h("div", { class: "grow" }, h("label", {}, "Which one"), problem);
  function explain() {
    problem.disabled = source.value !== "specific";
    which.hidden = source.value !== "specific"; // the app picks the problem unless you choose one
    level.disabled = source.value === "specific";
    about.textContent = {
      studied: "An unsolved problem with tests, from a section where you've solved at least one (or, until you've solved any, from a section whose pages are written). Closest to your study plan.",
      unseen: "The interviewer writes a new problem at this level, with its tests, and checks its own solution against them before you start. Closest to a real interview: you haven't seen it.",
      specific: "The problem you pick. Problems without a folder in practice/dsa get tests written by the interviewer, checked against its solution before you start.",
    }[source.value];
  }
  source.addEventListener("change", explain);
  explain();
  const pane = h("div", { class: "stack", hidden: true },
    h("p", { class: "muted" }, "A mock coding interview: clarify the problem, give an approach, code it while you think out loud, test it, then answer a follow-up. The interviewer mostly listens while you code, as in a real one."),
    h("div", { class: "row" }, h("div", { class: "grow" }, h("label", {}, "Problem"), source), which),
    about,
    h("div", { class: "row" },
      h("div", {}, h("label", {}, "Language"), lang), h("div", {}, h("label", {}, "Level"), level), h("div", {}, h("label", {}, "Length"), minutes),
      h("label", { class: "row small", style: "margin-top:18px" }, hints, "Allow hints (each one lowers the score, as in a real interview)")));
  return {
    pane,
    values() {
      localStorage.codeLang = lang.value;
      return { problem_source: source.value, problem: source.value === "specific" ? problem.value : "", lang: lang.value, level: level.value, minutes: +minutes.value, hints: hints.checked };
    },
  };
}

// A small Markdown reader for problem statements: ## headings, paragraphs, numbered and bulleted lists,
// `code` and **bold**. Everything goes in as text nodes.
function inline(text) {
  return text.split(/(`[^`]+`|\*\*[^*]+\*\*)/).filter(Boolean).map((part) =>
    part.startsWith("`") ? h("code", {}, part.slice(1, -1)) : part.startsWith("**") ? h("strong", {}, part.slice(2, -2)) : part);
}
function markdown(md) {
  const out = [];
  let para = null, list = null, item = null;
  const flush = () => { para = null; item = null; };
  for (const raw of md.split("\n")) {
    const line = raw.trimEnd();
    if (!line.trim()) { flush(); list = null; continue; }
    let m;
    if ((m = line.match(/^#{2,3} (.*)/))) { flush(); list = null; out.push(h("h3", {}, inline(m[1]))); continue; }
    if ((m = line.match(/^(\d+)\. (.*)|^- (.*)/))) {
      const ordered = !!m[1];
      if (!list || list.ordered !== ordered) { // a blank line between items starts a new list: keep its number
        list = { ordered, el: h(ordered ? "ol" : "ul", ordered && m[1] !== "1" ? { start: m[1] } : {}) };
        out.push(list.el);
      }
      item = h("li", {}, inline(m[2] ?? m[3]));
      list.el.append(item);
      para = null;
      continue;
    }
    if (item && /^\s{2,}/.test(raw)) { item.append(h("br"), ...inline(line.trim())); continue; }
    list = null; item = null;
    if (para) para.append(" ", ...inline(line.trim()));
    else { para = h("p", {}, inline(line.trim())); out.push(para); }
  }
  return out;
}

// The editor: a textarea over a highlighted copy of its text. Indentation keys, no autocomplete.
const KEYWORDS = {
  py: "def return if elif else for while in not and or is None True False class import from as with try except finally raise pass break continue lambda yield global nonlocal del assert async await",
  ts: "const let var function return if else for while do of in new class extends export import from as type interface true false null undefined this typeof instanceof break continue switch case default throw try catch finally void async await yield readonly",
};
const TOKENS = {
  py: /(#[^\n]*)|("""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|\b(\d+(?:\.\d+)?)\b|\b([A-Za-z_]\w*)\b/g,
  ts: /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|(`(?:\\.|[^`\\])*`?|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|\b(\d+(?:\.\d+)?)\b|\b([A-Za-z_$][\w$]*)\b/g,
};

class CodeEditor {
  constructor(value, lang, onChange) {
    this.lang = lang;
    this.unit = lang === "py" ? "    " : "  ";
    this.words = new Set(KEYWORDS[lang].split(" "));
    this.ta = h("textarea", { class: "code-input", spellcheck: "false", autocapitalize: "off", autocomplete: "off", autocorrect: "off", wrap: "off", "aria-label": `${LANG_NAME[lang]} code` });
    this.pre = h("pre", { class: "code-hl", "aria-hidden": "true" });
    this.gutter = h("pre", { class: "code-gutter", "aria-hidden": "true" });
    this.el = h("div", { class: "code" }, this.gutter, h("div", { class: "code-body" }, this.pre, this.ta));
    this.ta.value = value;
    this.ta.addEventListener("input", () => { this.paint(); onChange?.(); });
    this.ta.addEventListener("scroll", () => this.sync());
    this.ta.addEventListener("keydown", (e) => this.key(e));
    this.paint();
  }
  get value() { return this.ta.value; }
  sync() { this.pre.scrollTop = this.gutter.scrollTop = this.ta.scrollTop; this.pre.scrollLeft = this.ta.scrollLeft; }
  paint() {
    const text = this.ta.value, frag = document.createDocumentFragment(), re = TOKENS[this.lang];
    let last = 0, m;
    re.lastIndex = 0;
    while ((m = re.exec(text))) {
      const cls = m[1] ? "tok-c" : m[2] ? "tok-s" : m[3] ? "tok-n" : this.words.has(m[4]) ? "tok-k" : null;
      if (!cls) continue;
      if (m.index > last) frag.append(text.slice(last, m.index));
      frag.append(h("span", { class: cls }, m[0]));
      last = m.index + m[0].length;
    }
    frag.append(text.slice(last) + "\n"); // the trailing newline keeps the last line's height
    this.pre.replaceChildren(frag);
    const n = text.split("\n").length;
    this.gutter.textContent = Array.from({ length: n }, (_, i) => i + 1).join("\n") + "\n";
    this.sync();
  }
  insert(text, selectFrom, selectTo) {
    this.ta.focus();
    // execCommand keeps the browser's undo history; setRangeText is the fallback
    const done = text ? document.execCommand("insertText", false, text) : document.execCommand("delete");
    if (!done) this.ta.setRangeText(text, this.ta.selectionStart, this.ta.selectionEnd, "end");
    if (selectFrom != null) this.ta.setSelectionRange(selectFrom, selectTo);
    this.paint();
  }
  lines() { // the start and end of the lines the selection touches
    const v = this.ta.value, s = this.ta.selectionStart, e = this.ta.selectionEnd;
    const from = v.lastIndexOf("\n", s - 1) + 1;
    let to = v.indexOf("\n", e > s && v[e - 1] === "\n" ? e - 1 : e);
    if (to === -1) to = v.length;
    return [from, to];
  }
  key(e) {
    const ta = this.ta, v = ta.value, s = ta.selectionStart, end = ta.selectionEnd;
    if (e.key === "Tab" && !e.ctrlKey && !e.altKey && !e.metaKey) {
      e.preventDefault();
      if (!e.shiftKey && s === end) return this.insert(this.unit);
      const [from, to] = this.lines();
      const block = v.slice(from, to).split("\n");
      const changed = block.map((l) => e.shiftKey ? l.replace(new RegExp(`^ {1,${this.unit.length}}`), "") : this.unit + l).join("\n");
      ta.setSelectionRange(from, to);
      return this.insert(changed, from, from + changed.length);
    }
    if (e.key === "Enter" && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
      e.preventDefault();
      const lineStart = v.lastIndexOf("\n", s - 1) + 1;
      const before = v.slice(lineStart, s), indent = before.match(/^\s*/)[0];
      const opens = this.lang === "py" ? /[:([{]\s*$/ : /[([{]\s*$/;
      const extra = opens.test(before) ? this.unit : "";
      const closes = extra && /^\s*[)\]}]/.test(v.slice(end));
      if (closes) return this.insert(`\n${indent}${extra}\n${indent}`, s + 1 + indent.length + extra.length, s + 1 + indent.length + extra.length);
      return this.insert(`\n${indent}${extra}`);
    }
    if (e.key === "Backspace" && s === end && s > 0) {
      const lineStart = v.lastIndexOf("\n", s - 1) + 1, before = v.slice(lineStart, s);
      if (before.length && /^ +$/.test(before) && before.length % this.unit.length === 0) {
        e.preventDefault();
        ta.setSelectionRange(s - this.unit.length, s);
        return this.insert("");
      }
    }
    if ("}])".includes(e.key) && s === end) { // a closing bracket on an empty line goes back one level
      const lineStart = v.lastIndexOf("\n", s - 1) + 1, before = v.slice(lineStart, s);
      if (before.length >= this.unit.length && /^ +$/.test(before)) {
        e.preventDefault();
        ta.setSelectionRange(s - this.unit.length, s);
        return this.insert(e.key);
      }
    }
  }
}

function codingPlanView(s) {
  const p = s.plan.problem;
  const startBtn = h("button", { class: "primary", onclick: () => startInterview(s, startBtn) }, "Start the interview");
  render(
    h("h1", {}, "Coding interview"),
    h("p", {}, `${LANG_NAME[s.lang]} · ${s.minutes} minutes · hints ${s.hints ? "allowed" : "off"} · ${p.level}`),
    h("p", { class: "muted" }, `The problem is ready: ${s.problem_note}. The interviewer's reference solution passed all ${s.plan.checked.cases} test cases`,
      s.plan.checked.attempts > 1 ? ` (after ${s.plan.checked.attempts - 1} fix${s.plan.checked.attempts > 2 ? "es" : ""})` : "", ". You'll see the problem when you start."),
    h("h2", {}, "How it goes"),
    h("table", {}, h("tr", {}, h("th", {}, "Phase"), h("th", {}, "Time"), h("th", {}, "What you do")),
      s.plan.phases.map((ph) => h("tr", {}, h("td", {}, ph.label), h("td", { style: "white-space:nowrap" }, `${ph.minutes} min`), h("td", { class: "small" }, {
        clarify: "Restate the problem; ask about input size, edge cases and duplicates.",
        approach: "Give a brute force, then a better approach, with its time and space complexity. Code once the interviewer agrees.",
        code: "Write the code and say what you're doing as you go.",
        test: "Walk through an example by hand, then press Run. Fix what you find.",
        follow_up: "Answer a variant of the problem.",
        wrap_up: "Ask the interviewer a question.",
      }[ph.id])))),
    h("div", { class: "card stack" },
      h("p", { class: "small muted" }, "Use headphones. The mic stays on while you code: think out loud, as you would in a real interview. ",
        h("kbd", {}, "Ctrl"), "+", h("kbd", {}, "Enter"), " sends what you said, ", h("kbd", {}, "Ctrl"), "+", h("kbd", {}, "Shift"), "+", h("kbd", {}, "Enter"), " runs your code on the examples, ",
        h("kbd", {}, "Alt"), "+", h("kbd", {}, "M"), " turns the mic on or off. The editor has no autocomplete, as on most interview pads."),
      startBtn),
  );
}

function runView(r, kind) {
  if (!r) return [];
  const out = [];
  const judged = r.judged || 0;
  out.push(h("div", { class: "row" }, h("strong", { class: "grow" }, kind === "own" ? "Your input" : "Examples"),
    judged ? h("span", { class: r.passed ? "ok" : "error" }, `${r.ok}/${judged} passed`) : null));
  if (r.load_error) out.push(h("p", { class: "error small" }, `The code didn't load: ${r.load_error}`));
  (r.cases || []).forEach((c, i) => {
    const mark = c.ok === true ? "✓" : c.ok === false ? "✗" : "→";
    out.push(h("div", { class: "case small" },
      h("div", {}, h("strong", {}, `${mark} case ${i + 1} `), h("span", { class: "muted" }, c.ms != null ? `${c.ms.toFixed(1)} ms` : "")),
      h("div", { class: "mono" }, "input    ", shortJson(c.args, 240)),
      "expected" in c ? h("div", { class: "mono" }, "expected ", shortJson(c.expected, 240)) : null,
      h("div", { class: `mono ${c.error ? "error" : ""}` }, "got      ", c.error || shortJson(c.actual, 240))));
  });
  if (r.crash) out.push(h("p", { class: "error small" }, `Stopped: ${r.crash}`));
  if (r.stdout?.trim()) out.push(h("div", { class: "small" }, h("strong", {}, "Printed"), h("pre", { class: "out" }, r.stdout.trimEnd())));
  return out;
}

function codingRoomView(s, sayNow) {
  document.body.classList.add("wide");
  const p = s.plan.problem, phases = s.plan.phases;
  const startedAt = new Date(s.started_at).getTime();
  const elapsed = () => (Date.now() - startedAt) / 1000;
  const lastLog = (s.phase_log || []).filter((e) => e.phase === s.phase).pop();
  const st = {
    busy: false, phase: s.phase, phaseAt: lastLog ? lastLog.at : 0, timeFired: new Set(), totalFired: false,
    lastActivity: Date.now(), lastTurn: Date.now(), quietFired: false, changedSinceTurn: false,
    lastSpeech: 0, speaking: false, saved: s.code,
  };
  const lastSay = sayNow || [...s.turns].reverse().find((t) => t.role === "interviewer")?.text || "";

  // header: phases and the clock
  const chips = h("div", { class: "phases" });
  const clock = h("span", { class: "clock" });
  function paintPhases() {
    const i = phases.findIndex((x) => x.id === st.phase);
    chips.replaceChildren(...phases.map((x, j) => h("span", { class: `phase ${j < i ? "past" : j === i ? "now" : ""}` }, x.label)));
  }
  function tick() {
    const t = elapsed(), ph = phases.find((x) => x.id === st.phase);
    const inPhase = t - st.phaseAt;
    clock.textContent = `${ph.label} ${mmss(inPhase)} / ${ph.minutes}:00 · ${mmss(t)} / ${s.minutes}:00`;
    clock.classList.toggle("over", inPhase > ph.minutes * 60 || t > s.minutes * 60);
    if (st.busy) return;
    if (t > s.minutes * 60 && !st.totalFired) { st.totalFired = true; return talk("time"); }
    if (inPhase > ph.minutes * 60 + 60 && !st.timeFired.has(st.phase)) { st.timeFired.add(st.phase); return talk("time"); }
    const now = Date.now();
    if (!st.speaking && !mic.speaking() && now - st.lastActivity > QUIET_SECONDS * 1000 && !st.quietFired) { st.quietFired = true; return talk("silence"); }
    const conversational = !["code", "test"].includes(st.phase);
    if (conversational && autoReply.checked && said.value.trim() && !st.speaking && !mic.speaking() && st.lastSpeech && now - st.lastSpeech > PAUSE_MS) return talk("speech");
    if (!conversational && st.changedSinceTurn && now - st.lastTurn > LOOK_SECONDS * 1000) return talk("periodic");
  }

  // the problem and the conversation
  const sayEl = h("div", { class: "say small-say" }, lastSay);
  const who = h("div", { class: "small muted" });
  const log = h("div", { class: "log" });
  function addLog(role, text) { log.append(h("p", { class: role === "candidate" ? "you" : "" }, h("strong", {}, role === "candidate" ? "You: " : "Interviewer: "), text)); log.scrollTop = log.scrollHeight; }
  function speak(text) {
    voice.speak(text, (on) => { st.speaking = on; who.textContent = on ? "Interviewer is speaking…" : ""; who.classList.toggle("speaking", on); if (!on) st.lastActivity = Date.now(); });
  }

  // your words
  const said = h("textarea", { rows: 3, placeholder: "What you say appears here while the mic is on. You can also type." });
  const micBtn = h("button", { class: "mic small-mic", title: "Alt+M", onclick: toggleMic }, "🎤");
  const sendBtn = h("button", { class: "primary", title: "Ctrl+Enter", onclick: () => talk("speech") }, "Send");
  const hintBtn = h("button", { onclick: () => talk("hint"), title: s.hints ? "Ask for a hint (lowers the score)" : "Hints are off for this interview" }, "Ask for a hint");
  const autoReply = h("input", { type: "checkbox", checked: localStorage.autoReply !== "0", onchange: (e) => (localStorage.autoReply = e.target.checked ? "1" : "0") });
  const micState = h("span", { class: "small muted" });
  const err = h("p", { class: "error small" });

  async function toggleMic() {
    err.textContent = "";
    try {
      if (mic.on) {
        const rest = await mic.stop();
        said.value = [said.value.trim(), rest].filter(Boolean).join(" ").trim();
        said.readOnly = false;
        micBtn.classList.remove("rec");
        micState.textContent = "Mic off: type, or press Alt+M to talk.";
        return;
      }
      st.typed = said.value.trim(); // typed before the mic went on: it goes first
      await mic.start((text) => {
        said.value = [st.typed, text].filter(Boolean).join(" ");
        if (text) { st.lastSpeech = Date.now(); st.lastActivity = Date.now(); st.quietFired = false; st.changedSinceTurn = true; }
      });
      said.readOnly = true;
      micBtn.classList.add("rec");
      micState.textContent = "Listening: think out loud.";
    } catch (e) {
      mic.on = false;
      said.readOnly = false;
      micBtn.classList.remove("rec");
      micState.textContent = "";
      err.textContent = `The microphone isn't available (${e.message}): type what you would say instead.`;
    }
  }
  async function takeSaid() {
    if (!mic.on) { const t = said.value.trim(); said.value = ""; return t; }
    const typed = st.typed || "";
    st.typed = "";
    const t = await mic.take();
    return [typed, t].filter(Boolean).join(" ").trim();
  }

  // the editor and Run
  const editor = new CodeEditor(s.code, s.lang, () => {
    st.lastActivity = Date.now(); st.quietFired = false; st.changedSinceTurn = true;
    clearTimeout(st.saveTimer);
    st.saveTimer = setTimeout(saveCode, 3000);
  });
  function saveCode() {
    if (editor.value === st.saved) return;
    const code = editor.value;
    api(`/api/sessions/${s.id}/code`, { method: "PUT", body: JSON.stringify({ code }) }).then(() => (st.saved = code)).catch(() => {});
  }
  const ownInput = h("input", { type: "text", class: "mono", placeholder: "Your own input: a JSON list of the arguments, e.g. [[3, 1, 2], 4]" });
  const output = h("div", { class: "output" }, h("p", { class: "small muted" }, `Run checks your code on the ${p.visible} example${p.visible > 1 ? "s" : ""} from the problem. The hidden tests run when the interview ends.`));
  const runBtn = h("button", { class: "primary", title: "Ctrl+Shift+Enter", onclick: () => runCode(false) }, "▶ Run examples");
  const ownBtn = h("button", { onclick: () => runCode(true) }, "Run my input");
  async function runCode(own) {
    if (runBtn.disabled) return;
    if (own && !ownInput.value.trim()) { ownInput.focus(); return; }
    runBtn.disabled = ownBtn.disabled = true;
    output.replaceChildren(h("p", { class: "small" }, h("span", { class: "spinner" }), " Running…"));
    try {
      const r = await post(`/api/sessions/${s.id}/run`, { code: editor.value, input: own ? ownInput.value : "" });
      st.saved = editor.value;
      output.replaceChildren(...runView(r, own ? "own" : "examples"));
      st.changedSinceTurn = true;
      if (!st.busy) talk("run");
    } catch (e) { output.replaceChildren(h("p", { class: "error small" }, e.message)); }
    runBtn.disabled = ownBtn.disabled = false;
  }

  // one turn with the interviewer
  async function talk(event) {
    if (st.busy) return;
    st.busy = true;
    sendBtn.disabled = hintBtn.disabled = true;
    const text = await takeSaid();
    if (event === "speech" && !text) { st.busy = false; sendBtn.disabled = hintBtn.disabled = false; return; }
    const quiet = Math.round((Date.now() - st.lastActivity) / 1000);
    who.textContent = event === "speech" || event === "hint" ? `${s.brain} is thinking…` : "";
    err.textContent = "";
    try {
      const r = await post(`/api/sessions/${s.id}/turn`, { event, said: text, code: editor.value, quiet });
      st.saved = editor.value;
      if (text || event === "hint") addLog("candidate", text || "(asks for a hint)");
      if (r.say) { addLog("interviewer", r.say); sayEl.textContent = r.say; speak(r.say); }
      else if (who.textContent.endsWith("thinking…")) who.textContent = "";
      if (r.phase !== st.phase) { st.phase = r.phase; st.phaseAt = elapsed(); paintPhases(); }
      st.lastTurn = Date.now(); st.changedSinceTurn = false; st.lastSpeech = 0;
      if (r.state === "feedback") { cleanup(); setTimeout(() => sessionView(s.id), 2500); }
    } catch (e) {
      if (text) { // keep it, to send again: before what the mic has heard since
        said.value = [text, said.value].filter(Boolean).join(" ");
        if (mic.on) st.typed = text;
      }
      err.textContent = e.message;
      who.textContent = "";
      st.lastTurn = Date.now();
    } finally {
      st.busy = false;
      sendBtn.disabled = hintBtn.disabled = false;
    }
  }

  async function finish() {
    if (!confirm("End the interview now? Your final code runs against every test case, then you get the debrief.")) return;
    try { saveCode(); cleanup(); voice.stop(); await post(`/api/sessions/${s.id}/finish`); sessionView(s.id); } catch (e) { err.textContent = e.message; }
  }

  function onKey(e) {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && e.shiftKey) { e.preventDefault(); runCode(false); return; }
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); talk("speech"); return; }
    if (e.altKey && (e.key === "m" || e.key === "M" || e.code === "KeyM")) { e.preventDefault(); toggleMic(); }
  }
  const timer = setInterval(tick, 500);
  function cleanup() {
    clearInterval(timer);
    clearTimeout(st.saveTimer);
    document.removeEventListener("keydown", onKey);
    window.removeEventListener("hashchange", cleanup);
    if (mic.on) mic.stop();
  }
  document.addEventListener("keydown", onKey);
  window.addEventListener("hashchange", cleanup);

  s.turns.forEach((t) => addLog(t.role, t.text));
  paintPhases();
  tick();
  render(
    h("div", { class: "coding" },
      h("div", { class: "row" }, h("h1", { class: "grow" }, p.title, h("span", { class: "muted" }, ` · ${LANG_NAME[s.lang]}`)), clock,
        h("button", { class: "danger", onclick: finish }, "End and get feedback")),
      chips,
      h("div", { class: "coding-grid" },
        h("div", { class: "stack" },
          h("div", { class: "card problem" }, markdown(p.statement)),
          h("div", { class: "card stack" }, h("div", { class: "row" }, h("strong", { class: "grow" }, "Interviewer"), h("button", { onclick: () => speak(sayEl.textContent) }, "Repeat")), sayEl, who),
          h("div", { class: "card stack" },
            h("div", { class: "row" }, micBtn, h("div", { class: "grow" }, said)),
            h("div", { class: "row" }, sendBtn, hintBtn, h("span", { class: "grow" }), micState),
            h("label", { class: "row small check" }, autoReply, "Send what I said when I pause (not in the Code and Test phases)"),
            err),
          h("details", {}, h("summary", { class: "muted" }, "Transcript so far"), log)),
        h("div", { class: "stack" },
          h("div", { class: "card editor-card" }, editor.el),
          h("div", { class: "row" }, runBtn, h("div", { class: "grow" }, ownInput), ownBtn),
          h("div", { class: "card" }, output)))),
  );
  if (lastSay) speak(lastSay);
  const canRecord = !!(navigator.mediaDevices?.getUserMedia && window.AudioWorkletNode);
  if (canRecord && localStorage.answerMode !== "type") toggleMic();
  else micState.textContent = "Type what you would say, then Send.";
}

function codingReportView(s) {
  const f = s.feedback, p = s.plan.problem, b = s.plan.brief, fr = s.final_run || {};
  const used = s.phase_times?.reduce((a, t) => a + t.spent, 0) || 0;
  const skillName = { communication: "Communication", problem_solving: "Problem solving", coding: "Coding", verification: "Verification" };
  const fence = (code) => h("pre", { class: "out code-out" }, code.trimEnd());
  const listen = h("button", { onclick: () => voice.speak(f.say_it_like_this.map((x) => x.script).join(" ")) }, "🔊 Listen");
  render(
    h("h1", {}, p.title, h("span", { class: "muted" }, ` · ${LANG_NAME[s.lang]}`)),
    h("div", { class: "card stack" },
      h("div", { class: "row" }, chip(f.verdict, "done"),
        h("span", { class: fr.passed ? "ok" : "error" }, `Hidden tests ${fr.ok ?? 0}/${fr.judged ?? 0}`),
        h("span", { class: "muted small" }, `hints ${s.hints_given?.length || 0} · ${mmss(used)} of ${s.minutes}:00`)),
      h("p", {}, f.overall)),
    h("h2", {}, "The four skills"),
    h("table", {}, h("tr", {}, h("th", {}, "Skill"), h("th", {}, "Score"), h("th", {}, "What you did"), h("th", {}, "What was missing")),
      f.skills.map((k) => h("tr", {}, h("td", {}, skillName[k.skill] || k.skill), h("td", { class: "score" }, `${k.score}/4`), h("td", { class: "small" }, k.did), h("td", { class: "small" }, k.missing)))),
    h("p", { class: "small muted" }, "4 strong yes · 3 yes · 2 no · 1 strong no, the way interviewers grade each skill."),
    h("h2", {}, "Time per phase"),
    h("table", {}, h("tr", {}, h("th", {}, "Phase"), h("th", {}, "Spent"), h("th", {}, "Planned")),
      (s.phase_times || []).map((t) => h("tr", {}, h("td", {}, t.label), h("td", { class: t.spent > t.planned ? "error" : "" }, mmss(t.spent)), h("td", {}, mmss(t.planned))))),
    h("div", { class: "row", style: "align-items:flex-start" },
      h("div", { class: "grow" }, h("h3", {}, "Strengths"), h("ul", {}, f.strengths.map((x) => h("li", {}, x)))),
      h("div", { class: "grow" }, h("h3", {}, "To improve"), h("ul", {}, f.improve.map((x) => h("li", {}, x))))),
    h("div", { class: "row" }, h("h2", { class: "grow" }, "Say it like this"), listen),
    h("p", { class: "small muted" }, "How a strong candidate would explain this problem out loud, phase by phase."),
    f.say_it_like_this.map((x) => h("div", { class: "card" }, h("strong", {}, (s.plan.phases.find((ph) => ph.id === x.phase) || { label: x.phase }).label), h("p", {}, x.script))),
    h("h2", {}, "Code"),
    fr.details ? h("details", {}, h("summary", { class: "error small" }, "What the hidden tests found"), h("pre", { class: "out" }, fr.details)) : null,
    h("div", { class: "code-compare" },
      h("div", {}, h("h3", {}, "Your final code"), fence(s.code || "")),
      h("div", {}, h("h3", {}, "Model solution"), fence(b.reference))),
    h("details", {}, h("summary", { class: "muted" }, "The interviewer's brief: approach, clarifications, hints, follow-ups"),
      h("p", {}, h("strong", {}, "Brute force: "), b.approach.brute_force),
      h("p", {}, h("strong", {}, "Optimal: "), b.approach.optimal, ` (${b.approach.time} time, ${b.approach.space} space)`),
      h("h3", {}, "Clarifications"), h("ul", {}, b.clarifications.map((c) => h("li", {}, c.open ? h("strong", {}, "(worth asking) ") : null, `${c.question} ${c.answer}`))),
      h("h3", {}, "Hints"), h("ol", {}, b.hints.map((x) => h("li", {}, x))),
      h("h3", {}, "Follow-ups"), h("ul", {}, b.follow_ups.map((x) => h("li", {}, `${x.question} ${x.answer}`)))),
    f.review_pages.length ? h("div", {}, h("h2", {}, "Pages to review"), h("ul", {}, f.review_pages.map((x) => h("li", {}, h("code", {}, x))))) : null,
    f.next_problems.length ? h("div", {}, h("h2", {}, "Problems to try next"), h("ul", {}, f.next_problems.map((x) => h("li", {}, h("code", {}, `make dsa p=${x}`))))) : null,
    h("h2", {}, "Next steps"), h("ol", {}, f.next_steps.map((x) => h("li", {}, x))),
    h("p", { class: "muted small" }, `Saved in interviews/${s.id}/ (feedback.md, transcript.md, solution.${s.lang}, runs.md, plan.md).`),
    h("div", { class: "row" },
      h("button", { onclick: () => post(`/api/sessions/${s.id}/finish`).then(() => sessionView(s.id)) }, "Write the feedback again"),
      h("button", { class: "primary", onclick: () => (location.hash = "#/new") }, "New interview")),
  );
}

// ---- boot -----------------------------------------------------------------------------------------

(async () => {
  try {
    status = await api("/api/status");
    document.getElementById("status").textContent = `${status.pages} handbook pages · ${status.brains.join(", ") || "no CLI found"} · ${status.stt_model.replace("nemo-", "")}`;
  } catch { /* the server is down: the route will show the error */ }
  route();
})();

// ---- system design interview (F09) ------------------------------------------------------------------
// A whiteboard (Excalidraw, from static/vendor/) in the middle, the conversation and a notes panel beside it.
// The whiteboard and the notes go to the interviewer, read as text, with every turn.

const DESIGN_LEVEL = { mid: "Mid-level", senior: "Senior" };
const AREA_NAME = { scoping: "Scoping", estimation: "Estimation", high_level_design: "High-level design", deep_dive: "Deep dive and trade-offs", communication: "Communication and driving", time_management: "Time management" };

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const el = document.createElement("script");
    el.src = src;
    el.onload = resolve;
    el.onerror = () => reject(new Error(`couldn't load ${src}`));
    document.head.append(el);
  });
}
async function loadExcalidraw() {
  if (window.ExcalidrawLib) return window.ExcalidrawLib;
  window.EXCALIDRAW_ASSET_PATH = "/static/vendor/excalidraw/";
  await loadScript("/static/vendor/react.production.min.js");
  await loadScript("/static/vendor/react-dom.production.min.js");
  await loadScript("/static/vendor/excalidraw/excalidraw.production.min.js");
  return window.ExcalidrawLib;
}

function designSetup(cases) {
  const groups = { "02-building-blocks": "Building blocks", "03-case-studies": "Case studies" };
  const caseSel = h("select", {},
    h("option", { value: "unseen" }, "Unseen: a common prompt the book doesn't cover"),
    Object.entries(groups).map(([sec, label]) => h("optgroup", { label }, cases.filter((c) => c.section === sec).map((c) =>
      h("option", { value: c.slug }, `${c.title}${c.written ? "" : " · no page yet"}`)))));
  const level = h("select", {}, Object.entries(DESIGN_LEVEL).map(([v, n]) => h("option", { value: v, selected: v === (localStorage.designLevel || "mid") }, n)));
  const minutes = h("select", {}, [45, 60].map((v) => h("option", { value: v }, `${v} minutes`)));
  const about = h("p", { class: "small muted" });
  const explain = () => {
    const c = cases.find((x) => x.slug === caseSel.value);
    about.textContent = !c
      ? "The interviewer picks a common design prompt the book doesn't cover, so you test whether the method carries over to a new problem. You hear it when the interview starts."
      : c.written ? `The brief comes from your page for this design (${c.page}), so the interview tests what you studied.`
        : "There's no handbook page for this design yet, so the interviewer writes its brief from its own knowledge.";
  };
  caseSel.addEventListener("change", explain);
  explain();
  const warn = status.whiteboard ? null : h("p", { class: "error small" }, "The whiteboard isn't installed yet: run make interview-setup (it downloads Excalidraw, about 6 MB). Until then you can use the notes panel only.");
  const pane = h("div", { class: "stack", hidden: true },
    h("p", { class: "muted" }, "A mock system design round: scope a vague prompt, estimate, draw a high-level design on the whiteboard, go deep on the hard parts and defend your choices, within the time of a real round. You drive; the interviewer answers, pushes and keeps time."),
    h("div", { class: "row" }, h("div", { class: "grow" }, h("label", {}, "Design"), caseSel), h("div", {}, h("label", {}, "Level"), level), h("div", {}, h("label", {}, "Length"), minutes)),
    about, warn);
  return {
    pane,
    values() {
      localStorage.designLevel = level.value;
      return { case: caseSel.value, level: level.value, minutes: +minutes.value };
    },
  };
}

const STEP_HELP = {
  scope: "Ask about features, users, scale and constraints; agree on the scope; estimate the load and storage.",
  high_level: "Draw the main parts and walk through the main flows; check the design fits the numbers.",
  deep_dive: "Go deep on the hard parts: compare options, choose, and say why. Handle what the interviewer throws in.",
  wrap_up: "Recap; name the bottlenecks, failure handling, monitoring, and what changes at ten times the scale.",
};

function designPlanView(s) {
  const startBtn = h("button", { class: "primary", onclick: () => startInterview(s, startBtn) }, "Start the interview");
  render(
    h("h1", {}, "System design interview"),
    h("p", {}, `${DESIGN_LEVEL[s.level]} · ${s.minutes} minutes · ${s.case_title || "unseen prompt"}`),
    h("p", { class: "muted" }, `The interviewer's brief is ready (${s.case_note}). It holds the numbers it gives only when you ask, the areas it will dig into, and a reference design for the debrief.`),
    h("h2", {}, "How it goes"),
    h("table", {}, h("tr", {}, h("th", {}, "Step"), h("th", {}, "Time"), h("th", {}, "What you do")),
      s.plan.phases.map((ph) => h("tr", {}, h("td", {}, ph.label), h("td", { style: "white-space:nowrap" }, `${ph.minutes} min`), h("td", { class: "small" }, STEP_HELP[ph.id])))),
    h("div", { class: "card stack" },
      h("p", { class: "small muted" }, "Use headphones. The mic stays on: talk through your thinking as you draw. Questions are sent when you pause; otherwise ",
        h("kbd", {}, "Ctrl"), "+", h("kbd", {}, "Enter"), " sends what you said, ", h("kbd", {}, "Alt"), "+", h("kbd", {}, "M"),
        " turns the mic on or off. The interviewer sees your whiteboard and notes as you go."),
      status.whiteboard ? null : h("p", { class: "error small" }, "The whiteboard isn't installed: run make interview-setup first, or use the notes panel only."),
      startBtn),
  );
}

function designRoomView(s, sayNow) {
  document.body.classList.add("wide");
  const phases = s.plan.phases;
  const startedAt = new Date(s.started_at).getTime();
  const elapsed = () => (Date.now() - startedAt) / 1000;
  const lastLog = (s.phase_log || []).filter((e) => e.phase === s.phase).pop();
  const st = {
    busy: false, phase: s.phase, phaseAt: lastLog ? lastLog.at : 0, timeFired: new Set(), totalFired: false,
    lastActivity: Date.now(), lastTurn: Date.now(), quietFired: false, changedSinceTurn: false, lastSpeech: 0,
    speaking: false, typed: "", boardVersion: -1, api: null, root: null, saved: "",
  };
  const lastSay = sayNow || [...s.turns].reverse().find((t) => t.role === "interviewer")?.text || "";

  const chips = h("div", { class: "phases" });
  const clock = h("span", { class: "clock" });
  function paintPhases() {
    const i = phases.findIndex((x) => x.id === st.phase);
    chips.replaceChildren(...phases.map((x, j) => h("span", { class: `phase ${j < i ? "past" : j === i ? "now" : ""}`, title: STEP_HELP[x.id] }, x.label)));
  }
  const activity = () => { st.lastActivity = Date.now(); st.quietFired = false; st.changedSinceTurn = true; };

  // conversation
  const opening = h("blockquote", { class: "small" }, s.opening || lastSay);
  const sayEl = h("div", { class: "say small-say" }, lastSay);
  const who = h("div", { class: "small muted" });
  const log = h("div", { class: "log" });
  function addLog(role, text) { log.append(h("p", { class: role === "candidate" ? "you" : "" }, h("strong", {}, role === "candidate" ? "You: " : "Interviewer: "), text)); log.scrollTop = log.scrollHeight; }
  function speak(text) {
    voice.speak(text, (on) => { st.speaking = on; who.textContent = on ? "Interviewer is speaking…" : ""; who.classList.toggle("speaking", on); if (!on) st.lastActivity = Date.now(); });
  }
  const said = h("textarea", { rows: 3, placeholder: "What you say appears here while the mic is on. You can also type." });
  const micBtn = h("button", { class: "mic small-mic", title: "Alt+M", onclick: toggleMic }, "🎤");
  const sendBtn = h("button", { class: "primary", title: "Ctrl+Enter", onclick: () => talk("speech") }, "Send");
  const autoSend = h("input", { type: "checkbox", checked: localStorage.designAuto !== "0", onchange: (e) => (localStorage.designAuto = e.target.checked ? "1" : "0") });
  const micState = h("span", { class: "small muted" });
  const err = h("p", { class: "error small" });
  const notes = h("textarea", { class: "mono notes", rows: 8, placeholder: "Estimates and notes, e.g.\n100M DAU × 10 reads = 1B/day ≈ 12k QPS, peak ×2\n…", oninput: () => { activity(); scheduleSave(); } });
  notes.value = s.scratch || "";

  async function toggleMic() {
    err.textContent = "";
    try {
      if (mic.on) {
        const rest = await mic.stop();
        said.value = [said.value.trim(), rest].filter(Boolean).join(" ").trim();
        said.readOnly = false;
        micBtn.classList.remove("rec");
        micState.textContent = "Mic off: type, or press Alt+M to talk.";
        return;
      }
      st.typed = said.value.trim();
      await mic.start((text) => {
        said.value = [st.typed, text].filter(Boolean).join(" ");
        if (text) { st.lastSpeech = Date.now(); activity(); }
      });
      said.readOnly = true;
      micBtn.classList.add("rec");
      micState.textContent = "Listening: think out loud.";
    } catch (e) {
      mic.on = false;
      said.readOnly = false;
      micBtn.classList.remove("rec");
      micState.textContent = "";
      err.textContent = `The microphone isn't available (${e.message}): type what you would say instead.`;
    }
  }
  async function takeSaid() {
    if (!mic.on) { const t = said.value.trim(); said.value = ""; return t; }
    const typed = st.typed;
    st.typed = "";
    return [typed, await mic.take()].filter(Boolean).join(" ").trim();
  }

  // whiteboard
  const boardEl = h("div", { class: "board" });
  const elements = () => (st.api ? st.api.getSceneElements() : s.board || []);
  function boardSig(els) { let v = 0; for (const e of els) v += (e.version || 0) + (e.isDeleted ? 1 : 0); return `${els.length}:${v}`; }
  function scheduleSave() { clearTimeout(st.saveTimer); st.saveTimer = setTimeout(saveBoard, 4000); }
  function saveBoard() {
    const body = { elements: elements(), scratch: notes.value };
    const sig = boardSig(body.elements) + body.scratch;
    if (sig === st.saved) return Promise.resolve();
    return api(`/api/sessions/${s.id}/board`, { method: "PUT", body: JSON.stringify(body) }).then(() => (st.saved = sig)).catch(() => {});
  }
  async function exportSvg() {
    if (!st.api || !window.ExcalidrawLib?.exportToSvg) return "";
    try {
      const svg = await ExcalidrawLib.exportToSvg({ elements: st.api.getSceneElements(), appState: { ...st.api.getAppState(), exportBackground: true, exportWithDarkMode: false, viewBackgroundColor: "#ffffff" }, files: st.api.getFiles() });
      return svg.outerHTML;
    } catch { return ""; }
  }
  async function mountBoard() {
    if (!status.whiteboard) {
      boardEl.replaceChildren(h("div", { class: "board-missing" }, h("p", {}, "The whiteboard isn't installed: run ", h("code", {}, "make interview-setup"), ", then reload this page. Your interview keeps going: write your design in the notes panel.")));
      return;
    }
    try {
      const Lib = await loadExcalidraw();
      const dark = matchMedia("(prefers-color-scheme: dark)").matches;
      st.root = ReactDOM.createRoot(boardEl);
      st.root.render(React.createElement(Lib.Excalidraw, {
        initialData: { elements: s.board || [], appState: { viewBackgroundColor: dark ? "#191D23" : "#ffffff" }, scrollToContent: true },
        theme: dark ? "dark" : "light",
        excalidrawAPI: (a) => { st.api = a; },
        UIOptions: { canvasActions: { loadScene: false, saveToActiveFile: false, saveAsImage: false } },
        onChange: (els) => {
          const sig = boardSig(els);
          if (st.boardVersion === -1) { st.boardVersion = sig; return; }
          if (sig !== st.boardVersion) { st.boardVersion = sig; activity(); scheduleSave(); }
        },
      }));
    } catch (e) {
      boardEl.replaceChildren(h("p", { class: "error" }, `The whiteboard didn't load (${e.message}). Use the notes panel.`));
    }
  }

  // turns
  async function talk(event) {
    if (st.busy) return;
    st.busy = true;
    sendBtn.disabled = true;
    const text = await takeSaid();
    if (event === "speech" && !text) { st.busy = false; sendBtn.disabled = false; return; }
    const quiet = Math.round((Date.now() - st.lastActivity) / 1000);
    who.textContent = event === "speech" ? `${s.brain} is thinking…` : "";
    err.textContent = "";
    try {
      const r = await post(`/api/sessions/${s.id}/turn`, { event, said: text, elements: elements(), scratch: notes.value, quiet });
      if (text) addLog("candidate", text);
      if (r.say) { addLog("interviewer", r.say); sayEl.textContent = r.say; speak(r.say); }
      else if (who.textContent.endsWith("thinking…")) who.textContent = "";
      if (r.phase !== st.phase) { st.phase = r.phase; st.phaseAt = elapsed(); paintPhases(); }
      st.lastTurn = Date.now(); st.changedSinceTurn = false; st.lastSpeech = 0;
      if (r.state === "feedback") { await wrapUp(); setTimeout(() => sessionView(s.id), 2500); }
    } catch (e) {
      if (text) { said.value = [text, said.value].filter(Boolean).join(" "); if (mic.on) st.typed = text; }
      err.textContent = e.message;
      who.textContent = "";
      st.lastTurn = Date.now();
    } finally {
      st.busy = false;
      sendBtn.disabled = false;
    }
  }
  function tick() {
    const t = elapsed(), ph = phases.find((x) => x.id === st.phase);
    const inPhase = t - st.phaseAt;
    clock.textContent = `${ph.label} ${mmss(inPhase)} / ${ph.minutes}:00 · ${mmss(t)} / ${s.minutes}:00`;
    clock.classList.toggle("over", inPhase > ph.minutes * 60 || t > s.minutes * 60);
    if (st.busy) return;
    if (t > s.minutes * 60 && !st.totalFired) { st.totalFired = true; return talk("time"); }
    if (inPhase > ph.minutes * 60 + 60 && !st.timeFired.has(st.phase)) { st.timeFired.add(st.phase); return talk("time"); }
    const now = Date.now();
    if (!st.speaking && !mic.speaking() && now - st.lastActivity > QUIET_SECONDS * 1000 && !st.quietFired) { st.quietFired = true; return talk("silence"); }
    const text = said.value.trim();
    const paused = text && !st.speaking && !mic.speaking() && st.lastSpeech && now - st.lastSpeech > PAUSE_MS;
    if (paused && autoSend.checked && (st.phase === "scope" || text.endsWith("?"))) return talk("speech");
    if (st.phase !== "scope" && st.changedSinceTurn && now - st.lastTurn > LOOK_SECONDS * 1000) return talk("periodic");
  }

  async function wrapUp() { // the end, from either side: save the final drawing and its image
    cleanup();
    const svg = await exportSvg();
    await api(`/api/sessions/${s.id}/board`, { method: "PUT", body: JSON.stringify({ elements: elements(), scratch: notes.value, svg }) }).catch(() => {});
    st.root?.unmount();
  }
  async function finish() {
    if (!confirm("End the interview now and get the debrief?")) return;
    try { voice.stop(); await wrapUp(); await post(`/api/sessions/${s.id}/finish`); sessionView(s.id); } catch (e) { err.textContent = e.message; }
  }
  function onKey(e) {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); talk("speech"); return; }
    if (e.altKey && (e.code === "KeyM" || e.key === "m" || e.key === "M")) { e.preventDefault(); toggleMic(); }
  }
  const timer = setInterval(tick, 500);
  let cleaned = false;
  function cleanup() {
    if (cleaned) return;
    cleaned = true;
    clearInterval(timer);
    clearTimeout(st.saveTimer);
    document.removeEventListener("keydown", onKey);
    window.removeEventListener("hashchange", onLeave);
    if (mic.on) mic.stop();
  }
  function onLeave() { saveBoard(); cleanup(); st.root?.unmount(); }
  document.addEventListener("keydown", onKey);
  window.addEventListener("hashchange", onLeave);

  s.turns.forEach((t) => addLog(t.role, t.text));
  paintPhases();
  tick();
  render(
    h("div", { class: "coding" },
      h("div", { class: "row" }, h("h1", { class: "grow" }, s.case_title ? `System design: ${s.case_title}` : "System design"), clock,
        h("button", { class: "danger", onclick: finish }, "End and get feedback")),
      chips,
      h("div", { class: "design-grid" },
        h("div", { class: "stack" },
          h("div", { class: "card stack" }, h("div", { class: "row" }, h("strong", { class: "grow" }, "Interviewer"), h("button", { onclick: () => speak(sayEl.textContent) }, "Repeat")),
            h("div", { class: "small muted" }, "Opening prompt"), opening, sayEl, who),
          h("div", { class: "card stack" },
            h("div", { class: "row" }, micBtn, h("div", { class: "grow" }, said)),
            h("div", { class: "row" }, sendBtn, h("span", { class: "grow" }), micState),
            h("label", { class: "row small check" }, autoSend, "Send when I pause while scoping, or after a question"),
            err),
          h("div", { class: "card stack" }, h("strong", {}, "Notes"), notes),
          h("details", {}, h("summary", { class: "muted" }, "Transcript so far"), log)),
        h("div", { class: "card board-card" }, boardEl))),
  );
  mountBoard();
  if (lastSay) speak(lastSay);
  const canRecord = !!(navigator.mediaDevices?.getUserMedia && window.AudioWorkletNode);
  if (canRecord && localStorage.answerMode !== "type") toggleMic();
  else micState.textContent = "Type what you would say, then Send.";
}

function designReportView(s) {
  const f = s.feedback, b = s.plan.brief;
  const used = s.phase_times?.reduce((a, t) => a + t.spent, 0) || 0;
  const img = h("img", { class: "board-img", alt: "Your final whiteboard", src: `/api/sessions/${s.id}/whiteboard.svg?t=${Date.now()}` });
  img.addEventListener("error", () => img.replaceWith(h("p", { class: "small muted" }, "No image of the whiteboard was saved.")));
  render(
    h("h1", {}, `System design: ${b.title}`),
    h("div", { class: "card stack" },
      h("div", { class: "row" }, chip(f.verdict, "done"), h("span", { class: "muted small" }, `${DESIGN_LEVEL[s.level]} · ${mmss(used)} of ${s.minutes}:00`)),
      h("p", {}, f.overall)),
    h("h2", {}, "Six areas"),
    h("table", {}, h("tr", {}, h("th", {}, "Area"), h("th", {}, "Score"), h("th", {}, "What you did"), h("th", {}, "What was missing")),
      f.areas.map((a) => h("tr", {}, h("td", {}, AREA_NAME[a.area] || a.area), h("td", { class: "score" }, `${a.score}/4`), h("td", { class: "small" }, a.did), h("td", { class: "small" }, a.missing)))),
    h("p", { class: "small muted" }, `4 strong yes · 3 yes · 2 no · 1 strong no, for a ${DESIGN_LEVEL[s.level].toLowerCase()} candidate.`),
    h("h2", {}, "Time per step"),
    h("table", {}, h("tr", {}, h("th", {}, "Step"), h("th", {}, "Spent"), h("th", {}, "Planned")),
      (s.phase_times || []).map((t) => h("tr", {}, h("td", {}, t.label), h("td", { class: t.spent > t.planned ? "error" : "" }, mmss(t.spent)), h("td", {}, mmss(t.planned))))),
    h("div", { class: "row", style: "align-items:flex-start" },
      h("div", { class: "grow" }, h("h3", {}, "Strengths"), h("ul", {}, f.strengths.map((x) => h("li", {}, x)))),
      h("div", { class: "grow" }, h("h3", {}, "To improve"), h("ul", {}, f.improve.map((x) => h("li", {}, x))))),
    h("h2", {}, "What a strong design had that yours didn't"),
    h("ul", {}, f.missing_from_design.map((x) => h("li", {}, x))),
    h("h2", {}, "Your whiteboard"), img,
    h("h2", {}, "Reference design"), h("p", {}, b.reference_design),
    h("details", {}, h("summary", { class: "muted" }, "The interviewer's brief: scope, numbers, estimates, deep dives, curveballs"),
      h("h3", {}, "Opening"), h("p", {}, b.prompt),
      h("h3", {}, "Scope"), h("p", {}, h("strong", {}, "In: "), b.scope_in.join("; ")), h("p", {}, h("strong", {}, "Out: "), b.scope_out.join("; ")),
      h("h3", {}, "Numbers, given only when asked"), h("ul", {}, b.numbers.map((n) => h("li", {}, `${n.name}: ${n.value}`))),
      h("h3", {}, "Estimates"), h("ul", {}, b.estimates.map((x) => h("li", {}, x))),
      h("h3", {}, "Deep dives"), h("ul", {}, b.deep_dives.map((d) => h("li", {}, h("strong", {}, `${d.area}: `), d.good))),
      h("h3", {}, "Curveballs"), h("ul", {}, b.curveballs.map((x) => h("li", {}, x)))),
    f.review_pages.length ? h("div", {}, h("h2", {}, "Pages to review"), h("ul", {}, f.review_pages.map((x) => h("li", {}, h("code", {}, x))))) : null,
    h("h2", {}, "Next steps"), h("ol", {}, f.next_steps.map((x) => h("li", {}, x))),
    h("p", { class: "muted small" }, `Saved in interviews/${s.id}/ (feedback.md, transcript.md, plan.md, whiteboard.excalidraw, whiteboard.svg).`),
    h("div", { class: "row" },
      h("button", { onclick: () => post(`/api/sessions/${s.id}/finish`).then(() => sessionView(s.id)) }, "Write the feedback again"),
      h("button", { class: "primary", onclick: () => (location.hash = "#/new") }, "New interview")),
  );
}

// ---- explain drill (F08) ----------------------------------------------------------------------------
// Hear a problem, think for a minute, explain the approach out loud for two, answer one or two follow-ups.
// The page runs the timers; the interviewer is asked only once the explanation is in.

const DRILL_AREA = { pattern: "Pattern", correctness: "Correctness", complexity: "Complexity", clarity: "Clarity" };
const DRILL_HELP = {
  think: "Listen to the problem, then think in silence. Spot the pattern; plan a brute force and a better approach.",
  explain: "Explain out loud: restate the problem, brute force and its cost, the better approach on the example, time and space, edge cases.",
  follow_up: "Answer one or two follow-ups about your approach or a variant of the problem.",
};

function drillSetup(problems) {
  const source = h("select", {},
    h("option", { value: "solved" }, "A problem I've solved, to keep it fresh"),
    h("option", { value: "unseen" }, "Unseen: practise spotting the pattern"),
    h("option", { value: "specific" }, "A specific problem"));
  const bySection = {};
  for (const p of problems) (bySection[p.section] ||= []).push(p);
  const problem = h("select", { disabled: true }, Object.entries(bySection).map(([sec, ps]) =>
    h("optgroup", { label: sec }, ps.map((p) => h("option", { value: p.slug }, `${p.title} · ${p.level}${p.status.startsWith("✅") ? " · solved" : ""}`)))));
  const level = h("select", {}, ["easy", "medium", "hard"].map((v) => h("option", { value: v, selected: v === "medium" }, v)));
  const about = h("p", { class: "small muted" });
  const which = h("div", { class: "grow" }, h("label", {}, "Which one"), problem);
  function explain() {
    problem.disabled = source.value !== "specific";
    which.hidden = source.value !== "specific"; // the app picks the problem unless you choose one
    level.disabled = source.value === "specific";
    about.textContent = {
      solved: "A problem you've solved, so the explanation stays fresh. Until you've solved one, a problem from a section whose pages are written.",
      unseen: "The interviewer writes a problem outside the NeetCode 150 at this level: you practise spotting the pattern on something new.",
      specific: "The problem you pick.",
    }[source.value];
  }
  source.addEventListener("change", explain);
  explain();
  const pane = h("div", { class: "stack", hidden: true },
    h("p", { class: "muted" }, "Practise the explanation alone, without code, in about six minutes: hear a problem, think for one minute, explain your approach and its complexity out loud for two, then answer one or two follow-ups. You get a score per area and a model explanation read back to you."),
    h("div", { class: "row" }, h("div", { class: "grow" }, h("label", {}, "Problem"), source), which, h("div", {}, h("label", {}, "Level"), level)),
    about);
  return {
    pane,
    values() { return { problem_source: source.value, problem: source.value === "specific" ? problem.value : "", level: level.value }; },
  };
}

function drillPlanView(s) {
  const startBtn = h("button", { class: "primary", onclick: () => startInterview(s, startBtn) }, "Start the drill");
  render(
    h("h1", {}, "Explain drill"),
    h("p", {}, `${s.level} · ${s.problem_note}`),
    h("p", { class: "muted" }, "The interviewer's brief is ready: the problem to read aloud, two follow-ups, a rubric and a model explanation for afterwards."),
    h("h2", {}, "How it goes"),
    h("table", {}, h("tr", {}, h("th", {}, "Step"), h("th", {}, "Time"), h("th", {}, "What you do")),
      s.plan.phases.map((ph) => h("tr", {}, h("td", {}, ph.label), h("td", { style: "white-space:nowrap" }, ph.id === "follow_up" ? "about 3 min" : `${ph.minutes} min`), h("td", { class: "small" }, DRILL_HELP[ph.id])))),
    h("div", { class: "card stack" },
      h("p", { class: "small muted" }, "Use headphones. The mic turns on when the explanation starts. ", h("kbd", {}, "Ctrl"), "+", h("kbd", {}, "Enter"),
        " moves on (start explaining, done explaining, send an answer), ", h("kbd", {}, "Alt"), "+", h("kbd", {}, "M"), " turns the mic on or off."),
      startBtn),
  );
}

function drillRoomView(s, sayNow) {
  const phases = s.plan.phases, p = s.plan.problem;
  const sinceStart = () => (Date.now() - new Date(s.started_at).getTime()) / 1000;
  const lastLog = (s.phase_log || []).filter((e) => e.phase === s.phase).pop();
  const st = { phase: s.phase, busy: false, speaking: false, deadline: 0, lastSpeech: 0, typed: "" };
  const lastSay = sayNow || [...s.turns].reverse().find((t) => t.role === "interviewer")?.text || "";

  const chips = h("div", { class: "phases" });
  const clock = h("span", { class: "clock" });
  function paint() {
    const i = phases.findIndex((x) => x.id === st.phase);
    chips.replaceChildren(...phases.map((x, j) => h("span", { class: `phase ${j < i ? "past" : j === i ? "now" : ""}` }, x.label)));
    next.textContent = { think: "Start explaining", explain: "Done explaining", follow_up: "Send" }[st.phase];
    hint.textContent = DRILL_HELP[st.phase];
  }
  const sayEl = h("div", { class: "say small-say" }, lastSay);
  const who = h("div", { class: "small muted" });
  const log = h("div", { class: "log" });
  function addLog(role, text) { log.append(h("p", { class: role === "candidate" ? "you" : "" }, h("strong", {}, role === "candidate" ? "You: " : "Interviewer: "), text || "(nothing)")); log.scrollTop = log.scrollHeight; }
  function speak(text, after) {
    voice.speak(text, (on) => {
      st.speaking = on;
      who.textContent = on ? "Interviewer is speaking…" : "";
      who.classList.toggle("speaking", on);
      if (!on) after?.();
    });
  }

  const said = h("textarea", { rows: 4, placeholder: "What you say appears here while the mic is on. You can also type." });
  const micBtn = h("button", { class: "mic small-mic", title: "Alt+M", onclick: toggleMic }, "🎤");
  const next = h("button", { class: "primary", title: "Ctrl+Enter", onclick: advance });
  const autoReply = h("input", { type: "checkbox", checked: localStorage.autoReply !== "0", onchange: (e) => (localStorage.autoReply = e.target.checked ? "1" : "0") });
  const micState = h("span", { class: "small muted" });
  const hint = h("p", { class: "small muted" });
  const err = h("p", { class: "error small" });
  const canRecord = !!(navigator.mediaDevices?.getUserMedia && window.AudioWorkletNode);

  async function toggleMic(forceOn) {
    err.textContent = "";
    try {
      if (mic.on) {
        if (forceOn === true) return;
        const rest = await mic.stop();
        said.value = [said.value.trim(), rest].filter(Boolean).join(" ").trim();
        said.readOnly = false;
        micBtn.classList.remove("rec");
        micState.textContent = "Mic off: type, or press Alt+M to talk.";
        return;
      }
      st.typed = said.value.trim();
      await mic.start((text) => {
        said.value = [st.typed, text].filter(Boolean).join(" ");
        if (text) st.lastSpeech = Date.now();
      });
      said.readOnly = true;
      micBtn.classList.add("rec");
      micState.textContent = "Listening.";
    } catch (e) {
      mic.on = false;
      said.readOnly = false;
      micBtn.classList.remove("rec");
      micState.textContent = "";
      err.textContent = `The microphone isn't available (${e.message}): type what you would say instead.`;
    }
  }
  async function takeSaid() {
    if (!mic.on) { const t = said.value.trim(); said.value = ""; return t; }
    const typed = st.typed;
    st.typed = "";
    return [typed, await mic.take()].filter(Boolean).join(" ").trim();
  }

  function startThink(seconds) { st.deadline = Date.now() + seconds * 1000; }
  async function startExplain(seconds = 120) {
    st.phase = "explain";
    st.deadline = Date.now() + seconds * 1000;
    paint();
    voice.stop();
    said.value = "";
    if (mic.on) mic.clear();
    else if (canRecord && localStorage.answerMode !== "type") await toggleMic(true);
    post(`/api/sessions/${s.id}/turn`, { event: "explain_start" }).catch((e) => (err.textContent = e.message));
  }
  async function send(event) {
    if (st.busy) return;
    st.busy = true;
    next.disabled = true;
    const text = await takeSaid();
    if (event === "speech" && !text) { st.busy = false; next.disabled = false; return; }
    who.textContent = `${s.brain} is thinking…`;
    err.textContent = "";
    try {
      const r = await post(`/api/sessions/${s.id}/turn`, { event, said: text });
      addLog("candidate", text);
      st.phase = r.phase; st.lastSpeech = 0; st.deadline = 0;
      paint();
      who.textContent = "";
      if (r.say) { addLog("interviewer", r.say); sayEl.textContent = r.say; speak(r.say); }
      if (r.state === "feedback") { cleanup(); setTimeout(() => sessionView(s.id), 2500); }
    } catch (e) {
      if (text) { said.value = [text, said.value].filter(Boolean).join(" "); if (mic.on) st.typed = text; }
      err.textContent = e.message;
      who.textContent = "";
    } finally {
      st.busy = false;
      next.disabled = false;
    }
  }
  function advance() {
    if (st.phase === "think") return startExplain();
    if (st.phase === "explain") return send("explain");
    return send("speech");
  }
  function tick() {
    if (st.phase === "follow_up") {
      clock.textContent = `Follow-ups · ${mmss(sinceStart())}`;
      clock.classList.remove("over");
      if (!st.busy && autoReply.checked && said.value.trim() && !st.speaking && !mic.speaking() && st.lastSpeech && Date.now() - st.lastSpeech > PAUSE_MS) send("speech");
      return;
    }
    if (!st.deadline) { clock.textContent = st.phase === "think" ? "Think · 1:00" : "Explain · 2:00"; return; }
    const left = (st.deadline - Date.now()) / 1000;
    clock.textContent = `${st.phase === "think" ? "Think" : "Explain"} · ${mmss(Math.ceil(Math.max(0, left)))} left`;
    clock.classList.toggle("over", left < 15);
    if (left > 0 || st.busy) return;
    if (st.phase === "think") startExplain();
    else send("explain");
  }

  async function finish() {
    if (!confirm("End the drill now and get your scores?")) return;
    try { cleanup(); voice.stop(); await post(`/api/sessions/${s.id}/finish`); sessionView(s.id); } catch (e) { err.textContent = e.message; }
  }
  function onKey(e) {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); advance(); return; }
    if (e.altKey && (e.key === "m" || e.key === "M" || e.code === "KeyM")) { e.preventDefault(); toggleMic(); }
  }
  const timer = setInterval(tick, 250);
  function cleanup() {
    clearInterval(timer);
    document.removeEventListener("keydown", onKey);
    window.removeEventListener("hashchange", cleanup);
    if (mic.on) mic.stop();
  }
  document.addEventListener("keydown", onKey);
  window.addEventListener("hashchange", cleanup);

  s.turns.forEach((t) => addLog(t.role, t.text));
  paint();
  render(
    h("div", { class: "row" }, h("h1", { class: "grow" }, "Explain drill", h("span", { class: "muted" }, ` · ${p.title}`)), clock,
      h("button", { class: "danger", onclick: finish }, "End and get scores")),
    chips,
    h("div", { class: "card stack" }, h("div", { class: "row" }, h("strong", { class: "grow" }, "Interviewer"), h("button", { onclick: () => speak(sayEl.textContent) }, "Repeat")), sayEl, who),
    h("details", {}, h("summary", { class: "muted" }, "The problem as text"), h("p", {}, p.spoken)),
    h("div", { class: "card stack" },
      hint,
      h("div", { class: "row" }, micBtn, h("div", { class: "grow" }, said)),
      h("div", { class: "row" }, next, h("span", { class: "grow" }), micState),
      h("label", { class: "row small check" }, autoReply, "Send my follow-up answers when I pause"),
      err),
    h("details", {}, h("summary", { class: "muted" }, "Transcript so far"), log),
  );
  // Fresh start: the think minute begins once the problem has been read. After a reload: what's left of the step.
  const at = sinceStart() - (lastLog ? lastLog.at : 0);
  if (st.phase === "think") {
    if (sayNow) speak(sayNow, () => !st.deadline && startThink(60));
    else startThink(Math.max(5, 60 - at));
  } else if (st.phase === "explain") startExplain(Math.max(10, 120 - at));
  else {
    if (lastSay) speak(lastSay);
    if (canRecord && localStorage.answerMode !== "type") toggleMic(true);
  }
  if (!canRecord) micState.textContent = "Type what you would say.";
}

function drillReportView(s) {
  const f = s.feedback, b = s.plan.brief;
  const listen = h("button", { onclick: () => voice.speak(b.say_it_like_this) }, "🔊 Hear it");
  render(
    h("h1", {}, "Explain drill", h("span", { class: "muted" }, ` · ${b.title}`)),
    h("div", { class: "card stack" }, h("div", { class: "row" }, chip(f.verdict, "done"), h("span", { class: "muted small" }, `${s.level} · ${b.pattern}`)), h("p", {}, f.overall)),
    h("h2", {}, "Scores"),
    h("table", {}, h("tr", {}, h("th", {}, "Area"), h("th", {}, "Score"), h("th", {}, "What you did"), h("th", {}, "What was missing")),
      f.areas.map((a) => h("tr", {}, h("td", {}, DRILL_AREA[a.area] || a.area), h("td", { class: "score" }, `${a.score}/4`), h("td", { class: "small" }, a.did), h("td", { class: "small" }, a.missing)))),
    h("p", { class: "small muted" }, "4 strong yes · 3 yes · 2 no · 1 strong no."),
    h("div", { class: "row", style: "align-items:flex-start" },
      h("div", { class: "grow" }, h("h3", {}, "Strengths"), h("ul", {}, f.strengths.map((x) => h("li", {}, x)))),
      h("div", { class: "grow" }, h("h3", {}, "To improve"), h("ul", {}, f.improve.map((x) => h("li", {}, x))))),
    h("div", { class: "row" }, h("h2", { class: "grow" }, "Say it like this"), listen),
    h("div", { class: "card" }, h("p", {}, b.say_it_like_this)),
    h("details", {}, h("summary", { class: "muted" }, "What you said"), h("p", {}, s.explanation || "(nothing)")),
    h("h2", {}, "Follow-ups"),
    f.follow_ups.length ? f.follow_ups.map((x) => h("div", { class: "card stack" }, h("strong", {}, x.question),
      h("p", { class: "small" }, h("strong", {}, "You: "), x.said), h("p", { class: "small" }, h("strong", {}, "Strong: "), x.strong_answer)))
      : h("p", { class: "muted" }, "None asked."),
    h("details", {}, h("summary", { class: "muted" }, "The approach"),
      h("p", {}, h("strong", {}, "Key insight: "), b.key_insight),
      h("p", {}, h("strong", {}, "Brute force: "), b.approach.brute_force),
      h("p", {}, h("strong", {}, "Optimal: "), b.approach.optimal, ` (${b.approach.time} time, ${b.approach.space} space)`)),
    f.review_pages.length ? h("div", {}, h("h2", {}, "Pages to review"), h("ul", {}, f.review_pages.map((x) => h("li", {}, h("code", {}, x))))) : null,
    f.next_problems.length ? h("div", {}, h("h2", {}, "Drill next"), h("ul", {}, f.next_problems.map((x) => h("li", {}, h("code", {}, x))))) : null,
    h("p", { class: "muted small" }, `Saved in interviews/${s.id}/ (feedback.md, transcript.md, plan.md).`),
    h("div", { class: "row" },
      h("button", { onclick: () => post(`/api/sessions/${s.id}/finish`).then(() => sessionView(s.id)) }, "Score it again"),
      h("button", { class: "primary", onclick: () => (location.hash = "#/new") }, "New drill")),
  );
}
