// The landing page's live pieces: the colour panes, the download cards, the
// real-time race and the light/dark slider. Needs site.js (icons).
{
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, el = document) => el.querySelector(s);

  // Calls tick(seconds since the last frame) while el is on screen.
  function whileSeen(el, tick, onSeen) {
    let raf = 0, last = 0;
    const loop = (now) => { tick(Math.min(.1, (now - last) / 1000)); last = now; raf = requestAnimationFrame(loop); };
    new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (!e.isIntersecting) return;
      onSeen?.();
      if (!calm) { last = performance.now(); raf = requestAnimationFrame(loop); }
    }, { threshold: .2 }).observe(el);
  }

  // ---------- Colour panes ----------
  document.querySelectorAll(".panes").forEach((el) => {
    const n = Math.max(6, Math.round(el.offsetWidth / 84));
    el.innerHTML = Array.from({ length: n }, (_, i) =>
      `<i style="--y:${(-28 - 17 * Math.sin(i * .62 + .6) - 7 * Math.sin(i * 1.9)).toFixed(1)}%;--d:${(-i * 1.7).toFixed(1)}s"></i>`).join("");
  });

  // ---------- The download card ----------
  const FILES = {
    ubuntu: { name: "ubuntu-26.04.1-desktop-amd64.iso", mb: 5900, speed: 28.8, took: 211, icon: "archive", color: "#f59e0b", dir: "Compressed", from: "releases.ubuntu.com" },
  };
  const size = (mb) => mb >= 1000 ? `${(mb / 1000).toFixed(2)} GB` : `${Math.round(mb)} MB`;
  const time = (s) => s >= 60 ? `${Math.floor(s / 60)}m ${Math.round(s % 60)}s` : `${Math.max(1, Math.ceil(s))}s`;
  const top = (title) => `<div class="card-top"><img src="assets/logo.svg" width="38" height="38" alt=""><strong>${title}</strong>${icon("x")}</div>`;
  const box = (f, sub, extra = "", done = false) => `<div class="filebox"><div class="who"><span class="tile" style="--c:${f.color}">${icon(f.icon)}${done ? `<em>${icon("check")}</em>` : ""}</span><div><b>${f.name}</b><small>${sub}</small></div></div>${extra}</div>`;
  const strip = `<div class="strip">${"<i></i>".repeat(8)}</div>`;
  const place = (f) => `<dl class="rows"><dt>Save to</dt><dd>C:\\Users\\you\\Downloads\\${f.dir}</dd><dt>From</dt><dd>${f.from}</dd></dl>`;

  const VIEWS = {
    ask: (f) => `${top("New download")}${box(f, `${size(f.mb)} · ${f.from}`)}${place(f)}<div class="two"><button type="button" data-act="later">Download later</button><button type="button" class="go" data-act="start">Download</button></div>`,
    run: (f) => `${top("")}${box(f, "", strip)}${place(f)}<div class="two"><span class="hold">Pause</span><span>See in SwiftDL</span></div>`,
    done: (f) => `${top("Download complete")}${box(f, `C:\\Users\\you\\Downloads\\${f.dir}`, '<div class="strip whole"></div>', true)}<div class="stats"><span><small>Size</small>${size(f.mb)}</span><span><small>Time</small>${time(f.took || f.mb / f.speed)}</span><span><small>Average speed</small>${f.speed} MB/s</span></div><div class="two"><span>Show in folder</span><span class="go">Open</span></div>`,
  };

  // One card: show(view) swaps what's in it and glides to the new height,
  // set(share) moves the eight parts, each at its own pace.
  function makeCard(el, f) {
    const pace = [.86, 1.12, .95, .8, 1.2, 1.04, .9, 1.1];
    let view = "", wob = 0;
    const api = {
      f,
      show(next) {
        if (next === view) return;
        const from = view && el.offsetHeight;
        view = next;
        el.innerHTML = `<div class="card-in">${VIEWS[next](f)}</div>`;
        if (from && !calm) el.animate([{ height: `${from}px` }, { height: `${el.offsetHeight}px` }], { duration: 420, easing: "cubic-bezier(.2,.9,.25,1)" });
        if (from && !calm) el.firstChild.animate([{ opacity: .3, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 300, easing: "cubic-bezier(.2,.9,.25,1)" });
      },
      set(share, off = false) {
        wob += .02;
        el.classList.toggle("off", off);
        $(".hold", el).textContent = off ? "Resume" : "Pause";
        $("strong", el).textContent = off ? "Paused" : `${(f.speed + Math.sin(wob) * .5 + Math.sin(wob * 2.7) * .3).toFixed(1)} MB/s`;
        $("small", el).textContent = off ? `Paused at ${size(share * f.mb)} of ${size(f.mb)}` : `${size(share * f.mb)} of ${size(f.mb)} · ${time((1 - share) * f.mb / f.speed)} left`;
        el.querySelectorAll(".strip i").forEach((i, k) => i.style.setProperty("--p", Math.min(1, share ** (1 / pace[k])).toFixed(4)));
      },
    };
    return api;
  }

  // The hero's card: downloads, finishes, starts again.
  {
    const el = $("#hero-card"), card = makeCard(el, FILES.ubuntu);
    let share = .34, rest = 0;
    card.show("run"); card.set(share);
    whileSeen(el, (dt) => {
      if (rest > 0) { rest -= dt; if (rest <= 0) { share = 0; card.show("run"); } else return; }
      share += dt / 34;
      if (share >= 1) { card.show("done"); rest = 5; } else card.set(share);
    });
  }

  // Resume: the visitor cuts the Wi-Fi. Shows itself once, then waits.
  {
    const el = $("#resume-card"), sw = $("#wifi"), card = makeCard(el, FILES.ubuntu);
    let share = .33, on = true, touched = false, shown = false;
    const flip = (v) => { on = v; sw.setAttribute("aria-checked", v); card.set(share, !on); };
    card.show("run"); card.set(share);
    sw.addEventListener("click", () => { touched = true; flip(!on); });
    whileSeen(el, (dt) => {
      if (!on) return;
      share += dt / 60;
      if (share >= .97) share = .05;
      card.set(share);
    }, () => {
      if (shown || calm) return;
      shown = true;
      setTimeout(() => { if (!touched) flip(false); }, 1800);
      setTimeout(() => { if (!touched) flip(true); }, 4600);
    });
  }

  // ---------- Browser demo ----------
  // Plays by itself with a drawn pointer until the visitor takes over.
  {
    const stage = $("#browser-demo"), pop = $(".pop", stage), el = $(".card", pop), hit = $("#album-dl"), arrow = $(".arrow", stage);
    const card = makeCard(el, FILES.ubuntu);
    let share = 0, state = "idle", mine = false, seen = false, run = 0;
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const go = (next) => {
      state = next;
      pop.classList.toggle("on", next !== "idle");
      if (next === "idle") return;
      if (next === "run") share = 0;
      card.show(next);
      if (next === "run") card.set(share);
    };
    const start = () => { go("run"); if (calm) go("done"); };
    card.show("ask");
    hit.addEventListener("click", () => { take(); go("ask"); $('[data-act="start"]', el).focus({ preventScroll: true }); });
    el.addEventListener("click", (e) => {
      const act = e.target.closest("[data-act]")?.dataset.act;
      if (act) take();
      if (act === "start") start();
      if (act === "later" || e.target.closest(".card-top svg")) go("idle");
    });
    const take = () => { mine = true; run++; arrow.style.opacity = 0; };
    const point = async (target) => {
      const a = stage.getBoundingClientRect(), b = target.getBoundingClientRect();
      arrow.style.opacity = 1;
      arrow.style.transform = `translate(${b.left - a.left + b.width * .56}px, ${b.top - a.top + b.height * .5}px)`;
      await wait(1000);
      arrow.classList.add("press"); await wait(130); arrow.classList.remove("press");
    };
    async function play() {
      const id = ++run, ok = () => id === run && !mine && seen;
      while (ok()) {
        go("idle");
        arrow.style.transform = `translate(${stage.offsetWidth * .72}px, ${stage.offsetHeight * .82}px)`;
        await wait(900); if (!ok()) return;
        await point(hit); if (!ok()) return;
        go("ask"); await wait(1300); if (!ok()) return;
        await point($('[data-act="start"]', el)); if (!ok()) return;
        go("run"); await wait(500); arrow.style.opacity = 0;
        while (ok() && state !== "done") await wait(100);
        await wait(3600);
      }
    }
    whileSeen(stage, (dt) => {
      if (state !== "run") return;
      share += dt / 5;
      if (share >= 1) go("done"); else card.set(share);
    });
    new IntersectionObserver(([e]) => {
      const was = seen;
      seen = e.isIntersecting;
      if (calm) { if (!mine) go("ask"); } else if (seen && !was && !mine) play();
    }, { threshold: .35 }).observe(stage);
  }

  // ---------- The race ----------
  // The project's own benchmark (README), replayed in real time.
  {
    const box = $("#race"), slow = $(".file.slow", box), fast = $(".file.fast", box);
    const MIB = 64, ONE = 32, RUNS = { 8: { t: 4, v: "15.9" }, 16: { t: 2.6, v: "25.1" } };
    let n = 8, t = 0, segs = [], started = false;
    const cell = (a, b) => { const s = document.createElement("span"); s.innerHTML = "<i></i>"; size2(s, a, b); return s; };
    const size2 = (s, a, b) => { s.style.left = `calc(${a * 100}% + ${a ? 2 : 0}px)`; s.style.width = `calc(${(b - a) * 100}% - ${(a ? 2 : 0) + (b < 1 ? 2 : 0)}px)`; };
    const one = cell(0, 1);
    slow.append(one);

    // Hands out `share` of the file to the busy connections. One that runs
    // out takes half of the biggest part left, like the engine.
    function feed(share) {
      for (let guard = 0; share > 1e-7 && guard < 200; guard++) {
        const busy = segs.filter((s) => s.b - s.pos > 1e-9);
        if (!busy.length) break;
        const sum = busy.reduce((k, s) => k + s.rate, 0);
        let gave = 0;
        for (const s of busy) { const d = Math.min(s.b - s.pos, share * s.rate / sum); s.pos += d; gave += d; }
        share -= gave;
        if (busy.length < n) {
          const big = busy.reduce((x, s) => s.b - s.pos > x.b - x.pos ? s : x);
          if (big.b - big.pos > .03) {
            const mid = big.pos + (big.b - big.pos) / 2;
            const s = { a: mid, b: big.b, pos: mid, rate: .8 + Math.random() * .4 };
            big.b = mid; s.el = cell(s.a, s.b); fast.append(s.el); segs.push(s); size2(big.el, big.a, big.b);
          }
        }
      }
    }
    function draw() {
      const { t: end, v } = RUNS[n], done = t >= end;
      const a = Math.min(1, t / ONE);
      one.firstChild.style.setProperty("--p", a.toFixed(4));
      segs.forEach((s) => s.el.firstChild.style.setProperty("--p", ((s.pos - s.a) / (s.b - s.a)).toFixed(4)));
      box.classList.toggle("done", done);
      $("#slow-t").textContent = Math.min(ONE, t).toFixed(1);
      $("#fast-t").textContent = Math.min(end, t).toFixed(1);
      $("#slow-s").textContent = a >= 1 ? "Finished, at 2.0 MiB/s" : `${Math.round(a * MIB)} of ${MIB} MiB at 2.0 MiB/s`;
      $("#fast-s").textContent = done ? `Finished, at ${v} MiB/s` : `${Math.round(Math.min(1, t / end) * MIB)} of ${MIB} MiB at ${v} MiB/s`;
    }
    function reset() {
      t = 0; fast.replaceChildren(); box.classList.remove("done");
      segs = Array.from({ length: n }, (_, i) => { const s = { a: i / n, b: (i + 1) / n, pos: i / n, rate: .8 + Math.random() * .4 }; s.el = cell(s.a, s.b); fast.append(s.el); return s; });
      if (calm) { feed(1); t = ONE; }
      draw();
    }
    box.querySelectorAll(".pick button").forEach((b) => b.addEventListener("click", () => {
      n = +b.dataset.n;
      box.querySelectorAll(".pick button").forEach((x) => x.setAttribute("aria-pressed", x === b));
      $("#fast-n").textContent = n; reset(); started = true;
    }));
    $("#again").addEventListener("click", () => { reset(); started = true; });
    reset();
    new IntersectionObserver(([e]) => { if (e.isIntersecting) started = true; }, { threshold: .6 }).observe(box);
    whileSeen(box, (dt) => {
      if (!started || t >= ONE) return;
      const end = RUNS[n].t, was = Math.min(1, t / end);
      t += dt;
      const now = Math.min(1, t / end);
      if (now > was) feed(now >= 1 ? 2 : now - was);
      draw();
    });
  }

  // ---------- Video ----------
  // Pick a quality, watch the player change, download it.
  {
    const player = $(".player"), ask = $("#film-ask"), busy = $("#film-run");
    $(".wave", player).innerHTML = Array.from({ length: 33 }, (_, i) => `<i style="--h:${(12 + 34 * Math.abs(Math.sin(i * .9) * Math.cos(i * .37))).toFixed(0)};--d:${(-i * .23).toFixed(2)}s"></i>`).join("");
    const choice = () => $(".quals :checked");
    document.querySelectorAll(".quals input").forEach((i) => i.addEventListener("change", () => {
      const d = i.dataset;
      $("#film-size").textContent = d.size;
      $("#film-badge").textContent = d.badge;
      player.classList.toggle("sound", d.badge === "Audio");
    }));
    let card, share = 0, rest = 0, at = 24;
    const back = () => { card = null; busy.hidden = true; ask.hidden = false; };
    $("#film-go").addEventListener("click", () => {
      const d = choice().dataset, sound = d.badge === "Audio", mb = +d.mb;
      card = makeCard(busy, { name: `Big Buck Bunny.${sound ? "m4a" : "mp4"}`, mb, speed: 28.8, icon: sound ? "music" : "video", color: sound ? "#ec4899" : "#8b5cf6", dir: sound ? "Music" : "Video", from: "youtube.com" });
      ask.hidden = true; busy.hidden = false;
      share = 0; rest = 0;
      if (calm) { card.show("done"); setTimeout(back, 5000); } else { card.show("run"); card.set(0); }
    });
    whileSeen(player, (dt) => {
      at = at >= 100 ? 0 : at + dt / 6.34;
      $(".controls > i").style.setProperty("--at", at.toFixed(2));
      const s = Math.floor(at * 6.34);
      $("#film-at").textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")} / 10:34`;
      if (!card) return;
      if (rest > 0) { rest -= dt; if (rest <= 0) back(); return; }
      share += dt / 4;
      if (share >= 1) { card.show("done"); rest = 4.5; } else card.set(share);
    });
  }

  // ---------- Folders ----------
  {
    const box = $(".sorter"), drop = $(".drop", box), bins = [...box.querySelectorAll(".bin")];
    const QUEUE = [["Annual-Report-2026.pdf", 4], ["Big_Buck_Bunny_4K.mp4", 0], ["wallpaper-pack-aurora.zip", 3], ["lofi-sessions-vol3.flac", 1], ["blender-5.2-windows-x64.msi", 2]];
    let k = 0, since = 0, flying = false;
    const load = () => {
      const tile = $(".tile", bins[QUEUE[k][1]]).cloneNode(true);
      tile.style.width = tile.style.height = "36px";
      drop.replaceChildren(tile, QUEUE[k][0]);
    };
    async function send() {
      flying = true;
      const bin = bins[QUEUE[k][1]], a = drop.getBoundingClientRect(), b = $(".tile", bin).getBoundingClientRect();
      const dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + b.height / 2 - a.top - a.height / 2;
      await drop.animate([
        { transform: "translateX(-50%)", opacity: 1 },
        { transform: `translate(calc(-50% + ${dx}px), ${dy * .55}px) scale(.8)`, opacity: 1, offset: .65 },
        { transform: `translate(calc(-50% + ${dx}px), ${dy}px) scale(.2)`, opacity: 0 },
      ], { duration: 950, easing: "cubic-bezier(.6,0,.2,1)", fill: "forwards" }).finished;
      bin.classList.add("hit");
      const n = $("[data-n]", bin); n.textContent = +n.textContent + 1;
      setTimeout(() => bin.classList.remove("hit"), 700);
      k = (k + 1) % QUEUE.length; load();
      drop.getAnimations().forEach((x) => x.cancel());
      await drop.animate([{ transform: "translate(-50%, -18px)", opacity: 0 }, { transform: "translateX(-50%)", opacity: 1 }], { duration: 420, easing: "cubic-bezier(.2,.9,.25,1)" }).finished;
      since = 0; flying = false;
    }
    load();
    whileSeen(box, (dt) => { if (!flying && (since += dt) > 1.1) send(); });
  }

  // ---------- Light and dark ----------
  const cmp = $(".compare");
  $("input", cmp).addEventListener("input", (e) => cmp.style.setProperty("--x", `${e.target.value}%`));
}
