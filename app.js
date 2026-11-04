// That Could be a Sermon: game logic. Prompts live in prompts.js.

const CONFIG = {
  prepSeconds: 60,
  preachSeconds: 120,
  // Your live address, e.g. "https://thatcouldbeasermon.com/". Used to build share links.
  // Leave empty to use whatever address the page is opened from.
  siteUrl: "https://thatcouldbeasermon.com/",
  // Where "Suggest a prompt" emails go, e.g. "hello@thatcouldbeasermon.com".
  suggestEmail: "hello@thatcouldbeasermon.com"
};

/* ---------- Prompts ---------- */

const KINDS = { phrases: "Everyday line", words: "One word", topics: "Topic" };

function slug(text) {
  return text.toLowerCase().normalize("NFKD")
    .replace(/[^a-z0-9\s-]/g, "").trim()
    .replace(/[\s-]+/g, "-");
}

const ALL = (() => {
  const seen = new Set(), list = [];
  const src = window.PROMPTS || {};
  for (const key of Object.keys(KINDS)) {
    for (const raw of src[key] || []) {
      const t = String(raw).trim();
      const s = slug(t);
      if (!t || !s || seen.has(s)) continue;
      seen.add(s);
      list.push({ t, k: KINDS[key], s });
    }
  }
  return list.length ? list : [{ t: "Waiting on the runway", k: KINDS.phrases, s: "waiting-on-the-runway" }];
})();

/* ---------- Elements ---------- */

const $ = id => document.getElementById(id);
const els = {
  kind: $("kind"), prompt: $("prompt"), time: $("time"), phase: $("phase"), arc: $("arc"),
  shuffle: $("shuffle"), primary: $("primary"), hint: $("hint"),
  share: $("share"), suggest: $("suggest"), about: $("about"),
  aboutOpen: $("about-open"), aboutClose: $("about-close")
};
const CIRC = 2 * Math.PI * 54;
els.arc.style.strokeDasharray = CIRC;

let deck = [], current = null, phase = "idle", startedAt = 0, raf = 0, audio = null, wakeLock = null;

/* ---------- Deck ---------- */

function refill() {
  deck = ALL.slice();
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  if (current && deck.length > 1 && deck[deck.length - 1].s === current.s) deck.unshift(deck.pop());
}

function show(p, animate = true) {
  current = p;
  els.kind.textContent = p.k;
  els.prompt.textContent = p.t;
  if (animate) {
    els.prompt.classList.remove("swap");
    void els.prompt.offsetWidth;
    els.prompt.classList.add("swap");
  }
}

function draw() {
  if (!deck.length) refill();
  show(deck.pop());
}

// Shared links look like  yoursite.com/#p-waiting-on-the-runway
function fromHash() {
  const m = location.hash.match(/^#p-([a-z0-9-]+)$/);
  return m ? ALL.find(x => x.s === m[1]) || null : null;
}

/* ---------- Timer ---------- */

function fmt(s) {
  s = Math.max(0, Math.ceil(s - 0.001));
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}
function setArc(f) { els.arc.style.strokeDashoffset = CIRC * (1 - Math.min(1, Math.max(0, f))); }

function chime(notes) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === "suspended") audio.resume();
    const now = audio.currentTime;
    notes.forEach((f, i) => {
      const t = now + i * 0.22;
      [[f, 0.16], [f * 2.76, 0.03]].forEach(([freq, vol]) => {
        const o = audio.createOscillator(), g = audio.createGain();
        o.type = "sine"; o.frequency.value = freq;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
        o.connect(g).connect(audio.destination);
        o.start(t); o.stop(t + 1.7);
      });
    });
  } catch (e) { /* sound is optional */ }
}

async function keepAwake(on) {
  try {
    if (on && !wakeLock && navigator.wakeLock) wakeLock = await navigator.wakeLock.request("screen");
    if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch (e) { wakeLock = null; }
}

const UI = {
  idle:   { label: "Ready",  primary: "Start prep",      hint: "1 minute to prep, then 2 minutes to preach." },
  prep:   { label: "Prep",   primary: "Ready to preach", hint: "Find your angle. Preaching starts on its own." },
  preach: { label: "Preach", primary: "Finish early",    hint: "The floor is yours." },
  done:   { label: "Amen",   primary: "Next prompt",     hint: "That could be a sermon." }
};

function setPhase(p) {
  phase = p;
  document.body.dataset.phase = p;
  els.phase.textContent = UI[p].label;
  els.primary.textContent = UI[p].primary;
  els.hint.textContent = UI[p].hint;
  els.shuffle.hidden = p !== "idle";
  cancelAnimationFrame(raf);
  startedAt = performance.now();
  const running = p === "prep" || p === "preach";
  keepAwake(running);
  if (running) raf = requestAnimationFrame(tick);
  else { els.time.textContent = "0:00"; setArc(0); }
}

function tick(now) {
  const el = (now - startedAt) / 1000;
  if (phase === "prep") {
    if (el >= CONFIG.prepSeconds) { chime([659.25]); setPhase("preach"); return; }
    els.time.textContent = fmt(Math.floor(el));
    setArc(el / CONFIG.prepSeconds);
  } else if (phase === "preach") {
    const left = CONFIG.preachSeconds - el;
    if (left <= 0) { chime([783.99, 987.77]); setPhase("done"); return; }
    els.time.textContent = fmt(left);
    setArc(left / CONFIG.preachSeconds);
  }
  raf = requestAnimationFrame(tick);
}

/* ---------- Footer ---------- */

function flash(btn, msg) {
  const original = btn.dataset.label || btn.textContent;
  btn.dataset.label = original;
  btn.textContent = msg;
  clearTimeout(btn._t);
  btn._t = setTimeout(() => { btn.textContent = original; }, 2200);
}

async function sharePrompt() {
  const base = CONFIG.siteUrl || (location.origin + location.pathname);
  const url = base + "#p-" + current.s;
  const text = "That could be a sermon: “" + current.t + "”. Your turn to preach.";
  if (navigator.share) {
    try { await navigator.share({ title: "That Could be a Sermon", text, url }); return; }
    catch (e) { if (e && e.name === "AbortError") return; }
  }
  try { await navigator.clipboard.writeText(text + " " + url); flash(els.share, "Link copied"); }
  catch (e) { flash(els.share, "Couldn't copy the link"); }
}

if (CONFIG.suggestEmail) {
  els.suggest.href = "mailto:" + CONFIG.suggestEmail + "?subject=" + encodeURIComponent("Prompt idea");
} else {
  els.suggest.addEventListener("click", e => { e.preventDefault(); flash(els.suggest, "Suggestions open soon"); });
}

let lastFocus = null;
function openAbout() { lastFocus = document.activeElement; els.about.hidden = false; els.aboutClose.focus(); }
function closeAbout() { els.about.hidden = true; if (lastFocus) lastFocus.focus(); }

/* ---------- Events ---------- */

els.shuffle.addEventListener("click", draw);
els.primary.addEventListener("click", () => {
  if (phase === "idle") { chime([]); setPhase("prep"); }
  else if (phase === "prep") { chime([659.25]); setPhase("preach"); }
  else if (phase === "preach") { setPhase("done"); }
  else { draw(); setPhase("idle"); }
});
els.share.addEventListener("click", sharePrompt);
els.aboutOpen.addEventListener("click", openAbout);
els.aboutClose.addEventListener("click", closeAbout);
els.about.addEventListener("click", e => { if (e.target === els.about) closeAbout(); });

document.addEventListener("keydown", e => {
  if (!els.about.hidden) { if (e.key === "Escape") closeAbout(); return; }
  if (e.code === "Space" && e.target === document.body) { e.preventDefault(); els.primary.click(); }
});
window.addEventListener("hashchange", () => {
  const p = fromHash();
  if (p && phase === "idle") show(p);
});
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && (phase === "prep" || phase === "preach")) keepAwake(true);
});

/* ---------- Start ---------- */

function start(saved) {
  refill();
  const p = fromHash() || (saved && saved.s && ALL.find(x => x.s === saved.s)) || null;
  if (p) { deck = deck.filter(x => x.s !== p.s); show(p, false); }
  else draw();
  setPhase("idle");
}
window.claude?.hot?.snapshot?.(() => ({ s: current ? current.s : null }));
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
