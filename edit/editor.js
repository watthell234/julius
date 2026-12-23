// Browser editor for juliuscgonzalez.com.
//
// The site is static files in GitHub, published by Cloudflare Pages on every
// push to the production branch. This page loads a page's HTML from the
// GitHub API, shows it with its text made editable, and on Publish writes
// the file back as a commit. Only the blocks you touched are rewritten, and
// what you type is cleaned down to plain text, bold, italics and links, so
// a stray paste can't bring styles or scripts into the site.
"use strict";

const REPO = "watthell234/julius";
const BRANCH = "claude/clever-bohr-je6rgl";
const API = "https://api.github.com/repos/" + REPO + "/contents/";
const KEY = "jg-editor-token";

// What can be edited. A "line" is one block of text where Enter does nothing;
// a "flow" holds several paragraphs (and headings on portfolio pages).
const LINE = "main h1, main > p, .lede, .kicker, figcaption, dt, dd, .as, .t, .d, .band li, .stat b, .stat span, .figs b, .figs span";
const FLOW = ".blurb, .cols > div";
const SKIP = "nav, .cta, .pn, footer";

const $ = (id) => document.getElementById(id);
const frame = $("frame"), status = $("status"), saveBtn = $("save"), undoBtn = $("undo");

let token = localStorage.getItem(KEY) || sessionStorage.getItem(KEY) || "";
let doc = null;        // the page as GitHub has it, parsed; edits are copied into it
let sha = "";          // the file version we loaded, so GitHub refuses a stale save
let units = [];        // [{live, orig, flow}] pairs of editable blocks
let images = [];       // [{live, orig, w, h}]
let dirty = new Set(); // indexes into units that were typed in
let uploads = new Map(); // repo path -> {b64, alt, orig}

function say(t) { status.textContent = t; }

async function gh(path, opts = {}) {
  const r = await fetch(API + path, {
    ...opts,
    headers: { Authorization: "Bearer " + token, Accept: "application/vnd.github+json", ...(opts.headers || {}) },
  });
  if (!r.ok) {
    const e = new Error("GitHub said " + r.status);
    e.status = r.status;
    throw e;
  }
  return r.json();
}

function fromB64(s) {
  const bin = atob(s.replace(/\n/g, ""));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}
function toB64(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

function pick(root) {
  const skip = (el) => el.closest(SKIP);
  const flows = [...root.querySelectorAll(FLOW)].filter((el) => !skip(el));
  const lines = [...root.querySelectorAll(LINE)].filter((el) => !skip(el) && !flows.some((f) => f.contains(el)));
  const all = [...flows.map((el) => [el, true]), ...lines.map((el) => [el, false])];
  // Keep document order so the live page and the parsed copy line up one to one.
  all.sort((a, b) => (a[0].compareDocumentPosition(b[0]) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
  return all;
}

function signedIn(on) {
  $("signin").hidden = on;
  for (const id of ["tools", "hint", "frame", "save", "undo", "signout"]) $(id).hidden = !on;
}

async function load() {
  if (dirty.size || uploads.size) {
    if (!confirm("You have changes that aren't published. Discard them?")) return;
  }
  dirty.clear(); uploads.clear(); refresh();
  const path = $("page").value;
  say("Loading…");
  let file;
  try { file = await gh(path + "?ref=" + encodeURIComponent(BRANCH)); }
  catch (e) {
    if (e.status === 401 || e.status === 403 || e.status === 404) {
      say("That token can't read the repository. Check its access and sign in again.");
      signOut(false);
    } else say("Couldn't load the page. Try again.");
    return;
  }
  sha = file.sha;
  const src = fromB64(file.content);
  doc = new DOMParser().parseFromString(src, "text/html");
  frame.srcdoc = src;
  frame.onload = () => wire(path);
}

function wire(path) {
  const live = frame.contentDocument;
  const style = live.createElement("style");
  style.textContent =
    "[contenteditable]{outline:1px dashed transparent;outline-offset:4px;border-radius:2px;cursor:text}" +
    "[contenteditable]:hover{outline-color:#bbb}[contenteditable]:focus{outline:2px solid #e07a6a}" +
    "img.jg-img{cursor:pointer;transition:opacity .15s}img.jg-img:hover{opacity:.8}";
  live.head.appendChild(style);

  const a = pick(live.body), b = pick(doc.body);
  if (a.length !== b.length) { say("This page has an unexpected layout; editing is off."); return; }
  units = a.map(([el, flow], i) => ({ live: el, orig: b[i][0], flow }));
  units.forEach((u, i) => {
    u.live.contentEditable = "true";
    u.live.spellcheck = true;
    u.live.addEventListener("input", () => { dirty.add(i); refresh(); });
    u.live.addEventListener("keydown", (ev) => { if (ev.key === "Enter" && !u.flow) ev.preventDefault(); });
    u.live.addEventListener("paste", (ev) => {
      // Paste as plain text: formatting from other apps never reaches the site.
      ev.preventDefault();
      live.execCommand("insertText", false, ev.clipboardData.getData("text/plain"));
    });
  });

  const ia = [...live.querySelectorAll("main img")], ib = [...doc.querySelectorAll("main img")];
  images = ia.map((el, i) => ({ live: el, orig: ib[i], w: +el.getAttribute("width") || 1200, h: +el.getAttribute("height") || 1500 }));
  images.forEach((im) => {
    im.live.classList.add("jg-img");
    im.live.title = "Click to replace this photo";
    im.live.addEventListener("click", (ev) => { ev.preventDefault(); ev.stopPropagation(); choose(im); });
  });

  // Links shouldn't navigate away while editing.
  live.addEventListener("click", (ev) => { if (ev.target.closest("a")) ev.preventDefault(); }, true);
  live.execCommand("defaultParagraphSeparator", false, "p");
  const fit = () => { frame.style.height = live.documentElement.scrollHeight + 20 + "px"; };
  fit(); new ResizeObserver(fit).observe(live.body);
  say("Loaded " + $("page").selectedOptions[0].textContent + ".");
}

function refresh() {
  const n = dirty.size + uploads.size;
  saveBtn.disabled = n === 0;
  undoBtn.disabled = n === 0;
  if (n) say(n + (n === 1 ? " change" : " changes") + " not published yet.");
}

// --- cleaning what was typed --------------------------------------------

const SAFE_URL = /^(https?:|mailto:|\/|#)/i;

function inline(src, out) {
  for (const n of src.childNodes) {
    // Browsers type a non-breaking space at the end of a line; store a normal one.
    if (n.nodeType === Node.TEXT_NODE) { out.appendChild(doc.createTextNode(n.textContent.replace(/\u00a0/g, " "))); continue; }
    if (n.nodeType !== Node.ELEMENT_NODE) continue;
    const tag = n.tagName.toLowerCase();
    let el = null;
    if (tag === "b" || tag === "strong") el = doc.createElement("b");
    else if (tag === "i" || tag === "em") el = doc.createElement("i");
    else if (tag === "br") { out.appendChild(doc.createElement("br")); continue; }
    else if (tag === "a") {
      const href = (n.getAttribute("href") || "").trim();
      if (SAFE_URL.test(href)) { el = doc.createElement("a"); el.setAttribute("href", href); }
    }
    if (el) { inline(n, el); out.appendChild(el); } else inline(n, out);
  }
  return out;
}

function line(live, orig) {
  orig.replaceChildren();
  inline(live, orig);
  // A trailing <br> is what browsers leave in an emptied block; drop it.
  while (orig.lastChild && orig.lastChild.nodeName === "BR") orig.lastChild.remove();
}

function flow(live, orig) {
  const blocks = [];
  let cur = null;
  const flush = () => { if (cur && cur.textContent.trim()) blocks.push(cur); cur = null; };
  for (const n of live.childNodes) {
    const tag = n.nodeType === Node.ELEMENT_NODE ? n.tagName.toLowerCase() : "";
    if (["p", "div", "h2", "h3"].includes(tag)) {
      flush();
      const el = doc.createElement(tag === "div" ? "p" : tag);
      inline(n, el);
      while (el.lastChild && el.lastChild.nodeName === "BR") el.lastChild.remove();
      if (el.textContent.trim()) blocks.push(el);
    } else {
      if (!cur) cur = doc.createElement("p");
      if (n.nodeType === Node.TEXT_NODE) cur.appendChild(doc.createTextNode(n.textContent.replace(/\u00a0/g, " ")));
      else if (tag) inline({ childNodes: [n] }, cur);
    }
  }
  flush();
  const pad = orig.matches(".cols > div") ? "\n      " : "\n    ";
  orig.replaceChildren();
  blocks.forEach((el) => { orig.appendChild(doc.createTextNode(pad)); orig.appendChild(el); });
  orig.appendChild(doc.createTextNode(pad.slice(0, -2)));
}

// --- photos ---------------------------------------------------------------

let target = null;
function choose(im) { target = im; $("file").value = ""; $("file").click(); }

$("file").addEventListener("change", async () => {
  const f = $("file").files[0];
  if (!f || !target) return;
  const im = target;
  say("Preparing photo…");
  try {
    // Redrawing on a canvas resizes the photo to the slot's size, turns it the
    // right way up and drops its hidden metadata (camera, time, location).
    const bmp = await createImageBitmap(f, { imageOrientation: "from-image" });
    const c = document.createElement("canvas");
    c.width = im.w; c.height = im.h;
    const s = Math.max(im.w / bmp.width, im.h / bmp.height);
    const dw = bmp.width * s, dh = bmp.height * s;
    // Crop evenly from the sides but mostly from the bottom, where portraits have the least to lose.
    c.getContext("2d").drawImage(bmp, (im.w - dw) / 2, (im.h - dh) * 0.15, dw, dh);
    const blob = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.82));
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const alt = prompt("Describe the new photo for people who can't see it:", im.orig.getAttribute("alt") || "");
    if (alt === null) { say("Photo not changed."); return; }
    const path = im.orig.getAttribute("src").replace(/^\//, "").split("?")[0];
    uploads.set(path, { b64: toB64(bytes), alt, orig: im.orig });
    im.live.src = URL.createObjectURL(blob);
    im.live.alt = alt;
    refresh();
  } catch (e) {
    say("Couldn't read that photo. Try a JPEG or PNG.");
  }
});

// --- publishing -----------------------------------------------------------

async function put(path, b64, message, fileSha) {
  const body = { message, content: b64, branch: BRANCH };
  if (fileSha) body.sha = fileSha;
  return gh(path, { method: "PUT", body: JSON.stringify(body), headers: { "Content-Type": "application/json" } });
}

saveBtn.addEventListener("click", async () => {
  const path = $("page").value;
  const name = $("page").selectedOptions[0].textContent;
  saveBtn.disabled = true;
  say("Publishing…");
  try {
    for (const [p, u] of uploads) {
      let old = "";
      try { old = (await gh(p + "?ref=" + encodeURIComponent(BRANCH))).sha; } catch (e) { if (e.status !== 404) throw e; }
      await put(p, u.b64, "Replace a photo on " + name + " from the site editor", old);
      u.orig.setAttribute("alt", u.alt);
      // Bust browser caches so visitors see the new photo, not the old one.
      u.orig.setAttribute("src", "/" + p + "?v=" + Date.now().toString(36));
    }
    for (const i of dirty) {
      const u = units[i];
      (u.flow ? flow : line)(u.live, u.orig);
    }
    if (dirty.size || uploads.size) {
      const html = ("<!doctype html>\n" + doc.documentElement.outerHTML + "\n")
        .replace(/^(<html[^>]*>)<head>/m, "$1\n<head>")
        .replace(/\s*<\/body><\/html>\s*$/, "\n</body>\n</html>\n");
      const res = await put(path, toB64(new TextEncoder().encode(html)), "Edit " + name + " from the site editor", sha);
      sha = res.content.sha;
    }
    dirty.clear(); uploads.clear();
    saveBtn.disabled = true; undoBtn.disabled = true;
    say("Published. The live site updates in about a minute.");
  } catch (e) {
    saveBtn.disabled = false;
    say(e.status === 409 || e.status === 422
      ? "The page changed on GitHub since you opened it. Copy your text, then reload."
      : e.status === 401 || e.status === 403
        ? "That token can't write to the repository. It needs Contents: Read and write."
        : "Couldn't publish. Your edits are still here; try again.");
  }
});

undoBtn.addEventListener("click", () => { dirty.clear(); uploads.clear(); load(); });

// --- toolbar and sign-in ----------------------------------------------------

for (const btn of document.querySelectorAll("[data-cmd]")) {
  btn.addEventListener("mousedown", (e) => e.preventDefault());
  btn.addEventListener("click", () => frame.contentDocument.execCommand(btn.dataset.cmd));
}
$("link").addEventListener("mousedown", (e) => e.preventDefault());
$("link").addEventListener("click", () => {
  const d = frame.contentDocument, sel = d.getSelection();
  if (!sel || sel.isCollapsed) { say("Select some words first, then press Link."); return; }
  const url = prompt("Link to (https://… or /page/):", "https://");
  if (!url) return;
  if (!SAFE_URL.test(url.trim())) { say("Links must start with https://, mailto: or /."); return; }
  d.execCommand("createLink", false, url.trim());
  // execCommand doesn't fire input; count the change ourselves.
  const host = sel.anchorNode && (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement);
  const i = units.findIndex((u) => u.live.contains(host));
  if (i >= 0) { dirty.add(i); refresh(); }
});

$("page").addEventListener("change", load);

$("tokform").addEventListener("submit", (e) => {
  e.preventDefault();
  token = $("token").value.trim();
  if (!token) return;
  ($("remember").checked ? localStorage : sessionStorage).setItem(KEY, token);
  $("token").value = "";
  signedIn(true);
  load();
});

function signOut(clear = true) {
  localStorage.removeItem(KEY); sessionStorage.removeItem(KEY);
  token = "";
  signedIn(false);
  if (clear) say("");
}
$("signout").addEventListener("click", () => signOut());

window.addEventListener("beforeunload", (e) => { if (dirty.size || uploads.size) e.preventDefault(); });

signedIn(!!token);
if (token) load();
