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
    const i = this.phrases.push(this.interim) - 1; // show the last guess until the final text arrives
    const gen = this.gen;
    this.interim = "";
    this.pending.push(sttPcm(audio).then((t) => { if (gen === this.gen) { this.phrases[i] = t; this.emit(); } }));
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
  text() { return [...this.phrases, this.interim].filter(Boolean).join(" "); }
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
  const [tracks, voices] = await Promise.all([api("/api/handbook"), api("/api/voices").catch(() => [status.voice])]);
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
  const tabs = h("div", { class: "tabs" },
    h("button", { class: "on", onclick: (e) => setMode("job", e) }, "Job interview"),
    h("button", { onclick: (e) => setMode("handbook", e) }, "From my handbook"));
  function setMode(m, e) {
    mode = m;
    [...tabs.children].forEach((b) => b.classList.toggle("on", b === e.target));
    jobPane.hidden = m !== "job";
    bookPane.hidden = m !== "handbook";
  }
  const err = h("p", { class: "error" });
  const go = h("button", { class: "primary", onclick: submit }, "Plan the interview");
  async function submit() {
    err.textContent = "";
    go.disabled = true;
    localStorage.voice = f.voice.value;
    try {
      const s = await post("/api/sessions", {
        mode, title: f.title.value, company_name: mode === "job" ? f.company_name.value : "",
        company: mode === "job" ? f.company.value : "", job_description: mode === "job" ? f.jd.value : "", source_url: mode === "job" ? sourceUrl : "",
        focus: mode === "handbook" ? checks.filter((c) => c.checked).map((c) => c.value) : [],
        num_questions: +f.n.value, max_follow_ups: +f.fu.value, brain: f.brain.value, model: f.model.value, voice: f.voice.value,
      });
      location.hash = `#/s/${s.id}`;
    } catch (e) { err.textContent = e.message; go.disabled = false; }
  }
  render(
    h("h1", {}, "New interview"), tabs, jobPane, bookPane,
    h("h2", {}, "Settings"),
    h("div", { class: "row" },
      h("div", {}, h("label", {}, "Questions"), f.n), h("div", {}, h("label", {}, "Follow-ups"), f.fu),
      h("div", {}, h("label", {}, "Interviewer"), f.brain), h("div", {}, h("label", {}, "agy model"), f.model),
      h("div", {}, h("label", {}, "Voice"), f.voice)),
    h("p", {}, go), err,
  );
}

async function sessionView(id) {
  const s = await api(`/api/sessions/${id}`);
  const views = { planning: waitView, feedback: waitView, ready: planView, plan_failed: failView, feedback_failed: failView, interviewing: roomView, done: reportView };
  (views[s.state] || planView)(s);
}

function waitView(s) {
  const what = s.state === "planning"
    ? `Planning the interview with ${s.brain}: reading the job description and your handbook… (usually 30–90 s)`
    : `Writing your feedback with ${s.brain}… (usually under a minute)`;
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
    h("td", {}, h("strong", {}, g.title), h("div", { class: "muted small" }, g.why), g.error ? h("div", { class: "error small" }, g.error) : null),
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
    roomView(await api(`/api/sessions/${s.id}`), r.say);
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

// ---- boot -----------------------------------------------------------------------------------------

(async () => {
  try {
    status = await api("/api/status");
    document.getElementById("status").textContent = `${status.pages} handbook pages · ${status.brains.join(", ") || "no CLI found"} · ${status.stt_model.replace("nemo-", "")}`;
  } catch { /* the server is down: the route will show the error */ }
  route();
})();
