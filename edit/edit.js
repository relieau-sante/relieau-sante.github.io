/* The page on which the founders change the words of the website. It reads the files of the folder texts, shows each page and
   lets them click a text and type the new words. Nothing is sent from here: they paste the finished file on GitHub, which
   asks them to sign in and keeps every earlier version. */
"use strict";
const HOUSE = "relieau-sante/relieau-sante.github.io";
const HUB = "https://github.com/" + HOUSE;
const FILES = ["home", "how-it-works", "evidence", "pilot", "about-us", "blog", "support-us", "sources", "every-page", "settings"];
const NB = "\u00a0";
const $ = (q, r) => (r || document).querySelector(q);
const files = {}; // name: { shown: the file as the website has it, first: its texts, text: the file with the changes, tree, entries }
const steps = []; // every change in its order, so that it can be repeated on the newest file from GitHub
let lang = "en",
  ready = false,
  chosen = null; // the entry in the panel

/* ------------------------------------------------------------------ reading a file of the folder texts
   They hold names with a colon, lists with a dash and texts in two languages. Every part remembers its lines. */
function read(text) {
  const lines = text.split("\n");
  let n = 0,
    heading = "",
    hint = [];
  const depth = (s) => s.length - s.trimStart().length;
  const fail = (line, why) => {
    throw Object.assign(new Error(why), { line: line + 1 });
  };
  function skip() {
    for (; n < lines.length; n++) {
      const s = lines[n].trim();
      if (!s) hint = [];
      else if (s[0] !== "#") break;
      else if (/^# ?={5,}$/.test(s)) {
        if (/^\s*# ?={5,}$/.test(lines[n + 2] || "")) {
          heading = lines[n + 1].trim().slice(1).trim();
          n += 2;
        }
        hint = [];
      } else hint.push(s.slice(1).trim());
    }
    if (n < lines.length && /^\s*\t/.test(lines[n])) fail(n, "This line starts with a tab. Use spaces.");
  }
  /* what stands behind a name or a dash. col: the column in which the name or the dash stands */
  function value(rest, col) {
    rest = rest.replace(/\s+#.*$/, "").trim();
    const node = { kind: "text", text: rest };
    if (/^[>|][-+]?$/.test(rest)) {
      let last = ++n,
        gap = "";
      node.text = "";
      for (; n < lines.length && (!lines[n].trim() || depth(lines[n]) > col); n++)
        if (lines[n].trim()) {
          node.text += gap + lines[n].trim();
          gap = rest[0] === "|" ? "\n" : " ";
          last = n + 1;
        } else if (gap) gap = "\n"; // an empty line begins a new paragraph
      n = last;
      node.block = true;
    } else if (/^[>|]/.test(rest)) fail(n, "The words belong on the next line, with more spaces in front.");
    else if (rest) {
      for (n++; n < lines.length && lines[n].trim() && depth(lines[n]) > col && lines[n].trim()[0] !== "#"; n++) node.text += " " + lines[n].trim();
      const q = node.text[0];
      if ((q === '"' || q === "'") && node.text.length > 1 && node.text.endsWith(q)) node.text = node.text.slice(1, -1).replace(q === '"' ? /\\(["\\])/g : /'(')/g, "$1");
      else if (/: |:$/.test(node.text) || /^[&*!%@`"'{}]/.test(node.text)) fail(n - 1, "This text needs the sign >- behind the colon, and the words on the next line.");
    } else {
      const from = n++;
      const [h, k] = [heading, hint];
      skip();
      if (n < lines.length && (depth(lines[n]) > col || (depth(lines[n]) === col && /^- /.test(lines[n].trim()) && !/^\s*- /.test(lines[from])))) return block(depth(lines[n]));
      n = from + 1;
      heading = h;
      hint = k;
    }
    node.done = n;
    return node;
  }
  function block(col) {
    const list = /^-(\s|$)/.test(lines[n].slice(col));
    const node = { kind: list ? "list" : "map", items: [] };
    for (;;) {
      skip();
      if (n >= lines.length || depth(lines[n]) < col) break;
      if (depth(lines[n]) > col) fail(n, "This line has too many spaces at its start.");
      const s = lines[n].slice(col),
        start = n,
        info = { heading, hint: hint.join(" ") };
      hint = [];
      let child;
      if (list) {
        if (!/^-(\s|$)/.test(s)) {
          if (/^[\w-]+:/.test(s)) break;
          fail(n, "This line should start with a dash or with more spaces.");
        }
        const rest = s.slice(1).trim(),
          inner = col + s.length - s.slice(1).trimStart().length;
        if (/^[\w-]+:(\s|$)/.test(rest)) {
          lines[n] = " ".repeat(inner) + rest;
          child = block(inner);
        } else child = value(rest, col);
      } else {
        const m = s.match(/^([\w-]+):(?:\s+(.*))?$/);
        if (!m) fail(n, "This line should start with a name and a colon, or with more spaces.");
        child = value(m[2] || "", col);
        child.key = m[1];
      }
      Object.assign(child, { line: start, col, info });
      node.items.push(child);
      node.done = child.done;
    }
    return node;
  }
  skip();
  const tree = n < lines.length ? block(0) : { kind: "map", items: [] };
  if (n < lines.length) fail(n, "This line does not fit to the lines above it.");
  return tree;
}

/* All texts of a file in one list. path: the names on the way to it. rows: the lists that it stands in */
function entries(name, tree) {
  const out = [];
  (function go(node, path, rows) {
    const two = node.kind === "map" && node.items.length && node.items.every((x) => (x.key === "en" || x.key === "fr") && x.kind === "text");
    if (node.kind === "text" || two) {
      const e = { file: name, path, id: name + "/" + path.join("/"), info: node.info, rows, node };
      if (two)
        for (const l of ["en", "fr"]) {
          const x = node.items.find((y) => y.key === l);
          e[l] = x ? x.text : "";
        }
      else e.value = node.text;
      out.push(e);
    } else
      node.items.forEach((x, i) => {
        const info = x.info;
        go(x, path.concat(node.kind === "list" ? i : x.key), node.kind === "list" ? rows.concat({ list: node, at: i, path }) : rows);
        x.info = info;
      });
  })(tree, [], []);
  let heading = "";
  out.forEach((e) => (heading = e.heading = (e.info && e.info.heading) || heading));
  return out;
}
function renew(f) {
  f.tree = read(f.text);
  f.entries = entries(f.name, f.tree);
}

/* ------------------------------------------------------------------ writing */
/* The spaces that keep a number with its word and French signs with theirs. Links and the ids of sources stay as they are.
   The French list of sources holds English titles, so no spaces are added there (asIs). */
function tidy(s, l, asIs) {
  s = s.replace(/\s+/g, " ").trim();
  return s
    .split(/(\]\([^)]*\)|\[\[[^\]]*\]\]|https?:\/\/\S+|\S+\.(?:pdf|docx|webp|jpe?g|png)\b)/)
    .map((x, i) => (i % 2 ? x : signs(x, l, asIs)))
    .join("");
}
function signs(s, l, asIs) {
  s = s.replace(/(\S)'/g, "$1’").replace(/'(?=\S)/g, "‘");
  if (l === "fr") {
    s = s.replace(/"([^"]*)"/g, "« $1 »");
    if (!asIs) s = s.replace(/([^\s;?!»%(])([;?!»%])/g, "$1 $2").replace(/([^\s:])(:)(?=\s)/g, "$1 $2");
    s = s.replace(/ ([:;?!»%])/g, NB + "$1").replace(/« ?/g, "«" + NB);
  } else s = s.replace(/"([^"]*)"/g, "“$1”");
  s = s.replace(/(US\$)\s/g, "$1").replace(/E\. coli/g, "E." + NB + "coli");
  s = s.replace(/(^|[^\p{L}\d_])(n°|No\.|pages?|[Tt]ables?|[Tt]ableaux?|articles?) (?=\d)/gu, "$1$2" + NB);
  if (l === "fr") s = s.replace(/(\d) (?=\d{3}(?!\d))/g, "$1" + NB);
  return s.replace(/(^|[^\d,.])(\d{1,3}(?:[,.\u00a0]\d+)*) (?=[A-Za-zÀ-ÿ])/g, "$1$2" + NB);
}
function wrap(s, wide) {
  const out = [];
  let row = "";
  for (const w of s.split(" ")) {
    if (row && row.length + 1 + w.length > wide) {
      out.push(row);
      row = w;
    } else row = row ? row + " " + w : w;
  }
  return row ? out.concat(row) : out;
}
function plain(s) {
  if (/^\[[\d, ]*\]$/.test(s)) return s;
  return s !== "" && (/^[\d.]+$/.test(s) ? false : /^(yes|no|on|off|true|false|null|~)$/i.test(s) || /: |:$| #|^[[\]{}&*!|>'"%@`#,?-]/.test(s)) ? '"' + s.replace(/(["\\])/g, "\\$1") + '"' : s;
}
const toggle = (e) => "value" in e && /^(yes|no)$/i.test(e.value);
const last = (e) => e.path[e.path.length - 1];
const ofPost = (e) => e.file === "blog" && e.path[0] === "posts";
const long = (e) => ofPost(e) && last(e) === "text"; // the only texts with more than one paragraph
/* Changes one text in the lines of its file. The rest of the file stays as it is. */
function put(text, entry, now) {
  const lines = text.split("\n");
  if ("value" in entry) {
    const x = entry.node,
      before = lines[x.line].slice(0, x.col) + (x.key ? x.key + ":" : "-");
    const quoted = /:\s*"[\d.]+"\s*$/.test(lines[x.line]) && /^[\d.]+$/.test(now.value),
      word = quoted ? '"' + now.value + '"' : toggle(entry) && /^(yes|no)$/.test(now.value) ? now.value : plain(now.value);
    lines.splice(x.line, x.done - x.line, (before + " " + word).trimEnd());
    return lines.join("\n");
  }
  for (const l of ["fr", "en"]) {
    const x = entry.node.items.find((y) => y.key === l);
    if (now[l] === entry[l]) continue;
    const col = x ? x.col : entry.node.items[0].col,
      pad = " ".repeat(col + 2),
      words = now[l]
        .split("\n")
        .flatMap((p, i) => (i ? [""] : []).concat(wrap(p, 96 - col - 2)))
        .map((w) => w && pad + w);
    if (x) lines.splice(x.line, x.done - x.line, lines[x.line].slice(0, col) + l + ": >-", ...words);
    else lines.splice(entry.node.done, 0, " ".repeat(col) + l + ": >-", ...words);
  }
  return lines.join("\n");
}
function copyRow(text, row) {
  const lines = text.split("\n"),
    x = row.list.items[row.at];
  lines.splice(x.done, 0, ...(x.done - x.line > 3 ? [""] : []), ...lines.slice(x.line, x.done));
  return lines.join("\n");
}
function dropRow(text, row) {
  const lines = text.split("\n"),
    x = row.list.items[row.at];
  let to = x.done;
  if (row.at < row.list.items.length - 1 && !(lines[to] || "").trim()) to++;
  lines.splice(x.line, to - x.line);
  return lines.join("\n");
}
/* An empty post at the top of the blog */
function addPost(f, day) {
  const lines = f.text.split("\n"),
    x = f.tree.items.find((y) => y.key === "posts");
  if (!x) throw new Error("other");
  const full = x.kind === "list" && x.items.length > 0,
    pad = " ".repeat(full ? x.items[0].col : x.col + 2),
    two = ["    en: >-", "    fr: >-"],
    rows = ["- show: yes", "  date: " + day, "  title:", ...two, "  text:", ...two, '  author: ""', '  photo: ""', "  photo_description:", ...two].map((r) => pad + r);
  if (full) lines.splice(x.items[0].line, 0, ...rows, "");
  else lines.splice(x.line, x.done - x.line, " ".repeat(x.col) + "posts:", ...rows);
  return lines.join("\n");
}
/* One change on one file. Also used to repeat all changes on the newest file. */
function apply(f, step) {
  const e = f.entries.find((x) => x.path.join("/") === step.path);
  if (step.do === "new") f.text = addPost(f, step.day);
  else if (step.do === "set") {
    if (!e || ("value" in e ? e.value !== step.was.value : e.en !== step.was.en || e.fr !== step.was.fr)) throw new Error("other");
    f.text = put(f.text, e, step.now);
  } else {
    const all = f.entries.filter((x) => (x.path.join("/") + "/").startsWith(step.path + "/")),
      row = all.length && all[0].rows.find((r) => r.path.concat(r.at).join("/") === step.path);
    if (!row || (step.words && step.words !== spoken(all))) throw new Error("other");
    f.text = step.do === "copy" ? copyRow(f.text, row) : dropRow(f.text, row);
  }
  renew(f);
}
const same = (e) => ("value" in e ? e.value : e.en + "|" + e.fr);
const changed = (e) => !files[e.file].first.has(same(e)); // words that the website does not have yet
const spoken = (list) => list.map(same).join("||");

/* ------------------------------------------------------------------ the page on the left */
const norm = (s) =>
  s
    .replace(/\[\[[\w-]+\]\]/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\*\*/g, "")
    .replace(/'/g, "’")
    .replace(/\u2060/g, "") // the website puts this invisible sign between a French verb and its pronoun
    .replace(/[\s\u00a0\u202f]+/g, " ")
    .replace(/ (?=[,.])/g, "")
    .trim();
function words(node) {
  if (node.nodeType === 3) return node.data;
  if (node.nodeType !== 1 || node.matches(".ref, .sep, script, style, template, svg")) return "";
  return [].map.call(node.childNodes, words).join("");
}
function numbers() {
  const n = {};
  let i = 0;
  for (const e of files.sources.entries) if (last(e) === "id") n[e.value] = ++i;
  return n;
}
const safe = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
/* A text as the website will show it */
const LINK = /\[([^[\]]+)\]\(((?:https?:\/\/|mailto:)(?:[^()\s]|\([^()\s]*\))+)\)/g;
function shown(s) {
  const n = numbers();
  return safe(s)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(LINK, (m, a, b) => '<a href="' + b.replace(/"/g, "&quot;") + '">' + a + "</a>")
    .replace(/E\.[ \u00a0]coli/g, '<i class="species">E.' + NB + "coli</i>")
    .replace(/\]\]\s?\[\[/g, ']]<span class="sep">,</span>[[')
    .replace(/\s?\[\[([\w-]+)\]\]/g, (m, k) => '<a class="ref">' + (n[k] || "?") + "</a>");
}
const frame = $("#view");
let marks = []; // [entry, span in the page]

/* The posts of the blog as _includes/post.html shows them. Here a hidden post is visible too, so that it can be found again. */
const MONTHS = {
  en: "January February March April May June July August September October November December".split(" "),
  fr: "janvier février mars avril mai juin juillet août septembre octobre novembre décembre".split(" "),
};
const photos = {}; // the photos that were chosen in this visit
const digits2 = (n) => String(n).padStart(2, "0");
/* A date as 2027-01-15, also if somebody has written it in another way */
function iso(s) {
  if (/^\d{4}-\d\d-\d\d/.test(s)) return s.slice(0, 10);
  const d = new Date(s);
  return s && !isNaN(d) ? d.getFullYear() + "-" + digits2(d.getMonth() + 1) + "-" + digits2(d.getDate()) : "";
}
const BULLET = /^[-*•] /;
function paragraphs(s) {
  let out = "",
    list = false;
  for (const p of s.split("\n")) {
    const point = BULLET.test(p);
    if (point !== list) out += point ? "<ul>" : "</ul>";
    list = point;
    out += point ? "<li>" + shown(p.replace(BULLET, "")) + "</li>\n" : "<p>" + shown(p) + "</p>\n";
  }
  return out + (list ? "</ul>" : "");
}
function drawPosts() {
  const doc = frame.contentDocument,
    end = doc && doc.querySelector(".posts .next-page");
  if (!end || $("#page").value !== "blog") return;
  const f = files.blog,
    find = (path, l) => {
      const e = f.entries.find((x) => x.path.join("/") === path);
      return !e ? "" : "value" in e ? e.value : e[l || lang];
    },
    posts = f.tree.items.find((x) => x.key === "posts"),
    other = lang === "en" ? "fr" : "en",
    dim = (w) => '<span class="edit-empty">' + w + "</span>";
  const all = (posts && posts.kind === "list" ? posts.items : [])
    .map((x, i) => {
      const get = (k, l) => find("posts/" + i + "/" + k, l),
        l = !get("title", lang) || (!get("text", lang) && get("text", other) && get("title", other)) ? other : lang;
      return { i, get, day: iso(get("date")), l: get("title", l) || get("text", l) ? l : lang, off: !/^(yes|true|on)$/i.test(get("show")) };
    })
    .sort((a, b) => (a.day === b.day ? a.i - b.i : a.day < b.day ? 1 : -1));
  let seen = 0;
  const draw = ({ i, get, day, l, off }, old) => {
    const [y, m, d] = day.split("-"),
      when = "<time>" + (day ? (lang === "fr" && +d === 1 ? "1er" : +d) + NB + MONTHS[lang][m - 1] + " " + y : dim("Date")) + "</time>",
      by = safe(get("author")),
      photo = get("photo"),
      title = '<span class="t">' + (shown(get("title", l)) || dim("Title")) + "</span>",
      box = 'class="' + (old ? "fold " : "") + "post" + (off ? " edit-off" : "") + '" data-post="' + i + '"',
      words =
        (l !== lang ? '<p class="note">' + shown(find("remarks/other_language_only")) + "</p>" : "") +
        (photo ? '<img class="shot" alt="" src="' + (photos[photo] || "../assets/photos/" + encodeURIComponent(photo)) + '">' : "") +
        '<div class="said">' + (get("text", l) ? paragraphs(get("text", l)) : "<p>" + dim("Text") + "</p>") + "</div>";
    return old
      ? "<details open " + box + "><summary>" + title + " <small>" + when + '</small></summary><div class="body">' + (by && '<p class="note">' + by + "</p>") + words + "</div></details>"
      : "<article " + box + '><p class="when"><a href="#">' + when + "</a>" + (by && "<span>" + by + "</span>") + '</p><div class="body"><h2>' + title + "</h2>" + words + "</div></article>";
  };
  const top = [],
    older = [];
  for (const p of all) {
    (seen < 3 ? top : older).push(draw(p, seen >= 3));
    seen += !p.off;
  }
  doc.querySelectorAll(".posts > .post, .posts > .older, .posts > p:not(.next-page)").forEach((x) => x.remove());
  end.insertAdjacentHTML(
    "beforebegin",
    (top.join("") || "<p>" + shown(find("remarks/no_posts")) + "</p>") + (older.length ? '<div class="older"><h2>' + shown(find("remarks/older_posts")) + "</h2>" + older.join("") + "</div>" : ""),
  );
  doc.querySelectorAll(".shot").forEach((x) => x.addEventListener("error", () => x.remove())); // the website leaves out a photo that is not there yet
}
function mark() {
  const doc = frame.contentDocument,
    page = $("#page").value;
  if (!doc || !doc.body) return;
  marks.forEach(([, span]) => span.replaceWith(...span.childNodes));
  marks = [];
  doc.body.normalize();
  const wrapIn = (e, first, last) => {
    const span = doc.createElement("span");
    span.dataset.edit = e.id;
    first.before(span);
    for (let c = first; c; ) {
      const next = c === last ? null : c.nextSibling;
      span.append(c);
      c = next;
    }
    if (changed(e) && !ofPost(e)) span.classList.add("edit-done"); // a post looks here as it will look on the website
    marks.push([e, span]);
  };
  const own = page === "settings" || page === "every-page" ? [] : [page],
    want = {};
  for (const [part, order] of [
    ["page", own.concat("about-us", "every-page")],
    ["frame", ["every-page"]],
  ]) {
    const map = (want[part] = new Map());
    for (const name of new Set(order)) {
      const here = new Map();
      for (const e of files[name].entries) {
        if ("value" in e ? !/^(name|study|number)$/.test(last(e)) : false) continue;
        const k = norm("value" in e ? e.value : e[lang]);
        if (k) here.set(k, (here.get(k) || []).concat(e));
      }
      here.forEach((v, k) => map.has(k) || map.set(k, v)); // the page itself comes before the texts that all pages share
    }
  }
  const found = [];
  (function walk(el, part) {
    if (el.matches("header.top, footer.foot")) part = "frame";
    const t = norm(words(el));
    if (!t || el.matches("svg, script, template, [data-post]")) return;
    const hit = want[part].has(t);
    if (hit && ![].some.call(el.children, (c) => norm(words(c)) === t)) {
      const cites = /\[\[/.test(want[part].get(t)[0][lang]), // the number of a source belongs to the words only if it stands in them
        kids = [].filter.call(el.childNodes, (c) => words(c).trim() || (cites && c.nodeType === 1 && c.matches(".ref, .sep")));
      return found.push([part, t, kids[0], kids[kids.length - 1]]);
    }
    // a text may also be a part of its element, for example the words in front of a small remark
    const kids = [...el.childNodes].filter((c) => c.nodeType === 1 || c.nodeType === 3 || c.nodeType === 8);
    for (let i = 0; i < kids.length; i++) {
      let end = -1;
      if (kids[i].nodeType === 3 ? kids[i].data.trim() : kids[i].nodeType === 1 && kids[i].matches(".species, strong"))
        for (let j = i, sum = ""; j < kids.length && kids[j].nodeType !== 8 && end < 0; j++) {
          sum += kids[j].nodeType === 1 && kids[j].matches(".ref, .sep") ? "" : words(kids[j]);
          if (want[part].has(norm(sum)) && !(kids[j + 1] && kids[j + 1].nodeType === 1 && kids[j + 1].matches(".ref"))) {
            found.push([part, norm(sum), kids[i], kids[j]]);
            end = j;
          }
        }
      if (end >= 0) i = end;
      else if (kids[i].nodeType === 1) walk(kids[i], part);
    }
  })(doc.body, "page");
  const seen = {};
  for (const [part, t, first, last] of found) {
    const list = want[part].get(t),
      k = part + t,
      e = list[Math.min((seen[k] = (seen[k] || 0) + 1) - 1, list.length - 1)];
    wrapIn(e, first, last);
  }
  doc.querySelectorAll("[data-post]").forEach((box) => {
    for (const [q, key] of [
      [".t", "title"],
      [".said", "text"],
    ]) {
      const e = files.blog.entries.find((x) => x.id === "blog/posts/" + box.dataset.post + "/" + key),
        at = box.querySelector(q);
      if (e && at) wrapIn(e, at.firstChild, at.lastChild);
    }
  });
  light();
}
function light() {
  for (const [e, span] of marks) span.classList.toggle("edit-now", !!chosen && e.id === chosen.id);
}
function open() {
  const o = $("#page").selectedOptions[0];
  frame.src = o.dataset[lang] + "?" + Date.now(); // past the memory of the browser, which may hold an older page
}
frame.addEventListener("load", () => {
  const doc = frame.contentDocument;
  if (!doc || !doc.body || !ready) return;
  const style = doc.createElement("style");
  style.textContent =
    "[data-edit]{cursor:pointer!important;border-radius:2px}[data-edit]:hover{outline:2px solid #288bff!important;outline-offset:3px}.edit-now{outline:3px solid #288bff!important;outline-offset:3px}" +
    ".edit-done{text-decoration:underline #288bff .12em!important;text-underline-offset:.2em!important}.src{display:none!important}.edit-empty{opacity:.4}.edit-off>*{opacity:.5}.edit-off::before{content:'Hidden, not on the website';grid-column:1/-1;font-weight:620}[data-post]{cursor:pointer}a,button,summary,label{cursor:default!important}";
  doc.head.append(style);
  doc.querySelectorAll("details").forEach((d) => (d.open = true));
  // the links of the page stand still here. A click chooses a text
  for (const on of ["click", "pointerdown", "mousedown", "touchstart", "keydown"])
    doc.addEventListener(
      on,
      (ev) => {
        if (on === "keydown" && ev.key !== "Enter") return;
        ev.stopPropagation();
        if (on === "click" || on === "keydown") ev.preventDefault();
        if (on !== "click") return;
        const span = ev.target.closest && (ev.target.closest("[data-edit]") || (ev.target.querySelectorAll("[data-edit]").length === 1 && ev.target.querySelector("[data-edit]")));
        const hit = span && marks.find((m) => m[1] === span),
          post = ev.target.closest && ev.target.closest("[data-post]"); // the date, the author or the photo
        if (hit) form(hit[0]);
        else if (post) form({ file: "blog", id: "blog/posts/" + post.dataset.post + "/title" });
      },
      true,
    );
  replay(doc);
  portraits();
  drawPosts();
  mark();
  if (chosen && ofPost(chosen)) seek(chosen);
});
function seek(e) {
  const spot = marks.find((m) => m[0].id === e.id);
  if (spot) spot[1].scrollIntoView({ block: "center" });
}
/* The page comes from the website, so the changes of this visit are shown on it again */
function replay(doc) {
  const now = {};
  for (const f of Object.values(files)) now[f.name] = { text: f.text, tree: f.tree, entries: f.entries };
  const mine = steps.splice(0);
  Object.values(files).forEach(begin);
  marks = [];
  mark();
  for (const s of mine) {
    const f = files[s.file];
    showStep(s, f);
    apply(f, s);
    steps.push(s);
    mark();
  }
  for (const f of Object.values(files)) Object.assign(f, now[f.name]);
}
function showStep(s, f) {
  if (s.file === "blog" && /^posts/.test(s.path)) return; // drawPosts shows them
  if (s.do === "set") {
    for (const [e, span] of marks) if (e.file === f.name && e.path.join("/") === s.path) span.innerHTML = shown("value" in s.now ? s.now.value : s.now[lang]) || "";
    return;
  }
  const box = boxOf(f.name, s.path);
  if (!box) return;
  if (s.do === "drop") box.remove();
  else {
    const twin = box.cloneNode(true);
    twin.querySelectorAll("[data-edit]").forEach((x) => x.replaceWith(...x.childNodes));
    if (twin.matches("[data-edit]")) return;
    box.after(twin);
  }
}
/* The portraits that were chosen in this visit */
function portraits() {
  for (const s of steps)
    if (s.do === "set" && s.file !== "blog" && /photo$/.test(s.path) && photos[s.now.value])
      for (const x of frame.contentDocument.querySelectorAll("img")) {
        const from = x.dataset.from || x.src;
        if (!from.endsWith("/photos/" + encodeURIComponent(s.was.value))) continue;
        x.dataset.from = from;
        x.src = photos[s.now.value];
      }
}
/* The part of the page that shows one row of a list */
function boxOf(name, path) {
  const spans = marks.filter(([e]) => e.file === name && (e.path.join("/") + "/").startsWith(path + "/")).map((m) => m[1]);
  if (!spans.length) return null;
  let box = spans[0].parentElement;
  while (box && !spans.every((x) => box.contains(x))) box = box.parentElement;
  while (box && !box.matches("li, tr, article, p, h2, h3, div, section")) box = box.parentElement;
  return box && box.closest("li, tr, article") && spans.every((x) => box.closest("li, tr, article").contains(x)) ? box.closest("li, tr, article") : box;
}

/* ------------------------------------------------------------------ the panel on the right */
const panel = $("#panel");
function fill(...parts) {
  panel.replaceChildren(...parts.flat().filter(Boolean));
  panel.scrollTop = 0;
}
function el(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (v !== null && v !== undefined && v !== false) e.setAttribute(k, v === true ? "" : v);
  }
  e.append(...kids.flat().filter((x) => x !== null && x !== undefined && x !== false));
  return e;
}
const link = (to, text, cls) => el("a", { href: to, target: "_blank", rel: "noopener", class: cls }, text);
const say = (key) => {
  const s = String(key).replace(/_/g, " ").replace("linkedin", "LinkedIn");
  return s[0].toUpperCase() + s.slice(1);
};
const title = (name) => [...$("#page").options].find((o) => o.value === name).textContent;
/* Where a text stands, in words, for example: Caption 2, Title */
const single = (key) => ({ people: "person", table: "row" })[key] || key.replace(/([^s])s$/, "$1");
const place = (e) =>
  e.path
    .slice(e.path.length > 1 && typeof e.path[1] !== "number" ? 1 : 0)
    .reduce((out, x, i, all) => (typeof x === "number" ? out.concat(out.pop() + " " + (x + 1)) : out.concat(say(typeof all[i + 1] === "number" ? single(x) : x))), [])
    .join(", ");
function welcome() {
  chosen = null;
  light();
  const name = $("#page").value,
    go = (text, file, path) =>
      el(
        "li",
        {},
        el(
          "button",
          {
            type: "button",
            class: "plain",
            onclick: () => {
              if ($("#page").value !== file) {
                $("#page").value = file;
                open();
              }
              form({ file, id: file + "/" + path }, { base: path.split("/").slice(0, -1).map((x) => (/^\d+$/.test(x) ? +x : x)) });
            },
          },
          text,
        ),
      );
  fill(
    el("h2", {}, "Click a text on the page to change it"),
    el("p", {}, "Type the new words in English and in French. The page shows them at once. The website changes when you save."),
    el("p", {}, el("button", { type: "button", class: "go", onclick: write }, "Write a post for the blog")),
    el("h3", {}, "More to change"),
    el(
      "ul",
      {},
      go("The advisers", "about-us", "advisers/show"),
      files[name].entries.some((e) => e.path[0] === "own_sections") && go("A new section on this page", name, "own_sections/0/show"),
      go("Booking link and e-mail address", "settings", "email"),
      files[name].entries.some((e) => e.path[0] === "search_engines") && go("Title and description in Google", name, "search_engines/title"),
      el("li", {}, el("button", { type: "button", class: "plain", onclick: list }, "All words of this page"), ", with numbers and the words that screen readers read out"),
    ),
    el("h3", {}, "Photos and PDF files"),
    el(
      "ul",
      {},
      el("li", {}, "For a new photo, click the name of the person or the post that it belongs to."),
      el("li", {}, link(HUB + "/upload/main/assets/docs", "Replace a PDF file"), ". Give the new file the same name as the old one."),
    ),
    el("h3", {}, "If a change does not arrive"),
    el("p", {}, el("button", { type: "button", onclick: inspect }, "Check the files on GitHub")),
    el("div", { role: "status" }),
    el("p", {}, link(HUB + "#readme", "Read the guide")),
  );
}
/* A new post stands at the top of the blog with the day of today. An empty one from before is used again. */
function write() {
  const f = files.blog,
    at = (key) => f.entries.find((x) => x.id === "blog/posts/0/" + key);
  if (!at("title") || [at("title"), at("text")].some((x) => x && (x.en || x.fr))) {
    const step = { file: "blog", do: "new", path: "posts", day: iso(new Date().toString()) };
    apply(f, step);
    steps.push(step);
    count();
  }
  if ($("#page").value !== "blog") {
    $("#page").value = "blog";
    open();
  } else {
    drawPosts();
    mark();
  }
  form(at("title"), { go: true });
}
function check(e, now) {
  const out = [],
    known = numbers();
  if ("value" in now) {
    if (/^(linkedin|link|link_french|booking_link|free_full_text)$/.test(last(e)) && now.value && !/^https:\/\/\S+$/.test(now.value)) out.push("The address should start with https:// and have no spaces.");
    if (last(e) === "id" && (!/^[\w-]+$/.test(now.value) || files.sources.entries.filter((x) => x.path[x.path.length - 1] === "id" && x.value === now.value).length > 1)) out.push("Each source needs an id of its own, without spaces.");
    if (e.path[0] === "email" && now.value && !/^\S+@\S+\.\S+$/.test(now.value)) out.push("This does not look like an e-mail address.");
    return out;
  }
  const { en, fr } = now;
  if (ofPost(e)) {
    const photo = files.blog.entries.find((x) => x.id === e.id.replace(/[^/]+$/, "photo"));
    if (last(e) === "photo_description") {
      if (photo && photo.value && !(en && fr)) out.push("Say in a few words what the photo shows, for people who cannot see it.");
    } else if (!en !== !fr) out.push(en ? "Without these words in French, the French page shows the post in English." : "Without these words in English, the English page shows the post in French.");
  } else if (!en !== !fr) out.push(en ? "The French words are missing." : "The English words are missing.");
  else if (!en) out.push("Without words, this text disappears from the page.");
  if ([en, fr].some((s) => (s.match(/\]\(/g) || []).length > (s.match(LINK) || []).length)) out.push("A link looks like this: [words](https://www.example.org)");
  if ([en, fr].some((s) => (s.match(/\*\*/g) || []).length % 2)) out.push("Bold words need two stars before and two stars after them.");
  const ids = (s) => (s.match(/\[\[[^\]]*\]\]/g) || []).sort().join(" ");
  for (const m of new Set((en + fr).match(/\[\[[^\]]*\]\]/g) || [])) if (!known[m.slice(2, -2)]) out.push("There is no source with the id " + m + ".");
  if (en && fr && ids(en) !== ids(fr)) out.push("The numbers of the sources differ between English and French.");
  const digits = (s) =>
    (s.replace(/\[\[[^\]]*\]\]|https?:\S+/g, "").replace(/(\d)[,.\u00a0\u202f ](?=\d)/g, "$1").match(/\d+/g) || []).sort().join(" ");
  if (en && fr && digits(en) !== digits(fr)) out.push("The figures in English and French differ. Is that right?");
  return out;
}
/* Lists that belong to a drawing keep their length */
const FIXED = /^(home\/(steps\/captions|family_day\/scenes|at_home\/chart|earlier_trials\/trials)|how-it-works\/(stages|routes\/rows)|evidence\/(two_countries\/places|.*(table_columns|cells))|pilot\/(organisation\/(sessions|equipments)|.*table_columns))/;
const ONE = { paragraphs: "paragraph", people: "person", posts: "post", points: "point", known: "point", other_results: "point", items: "item", sources: "source", own_sections: "section", phases: "phase", steps: "step", table: "row", groups: "group" };
const one = (row) => ONE[row.path[row.path.length - 1]] || "line";
const under = (path, base) => base.every((x, i) => path[i] === x);
/* The fields for one text, or for a number, an address or a yes and no */
function field(e, label) {
  const notes = el("div", {}),
    path = e.path.join("/");
  function type(l, v) {
    const cur = files[e.file].entries.find((x) => x.id === e.id),
      neat = (s) => tidy(s, l, e.file === "sources"),
      now =
        "value" in cur
          ? { value: v.trim() }
          : { en: cur.en, fr: cur.fr, [l]: long(e) ? v.split("\n").map(neat).filter(Boolean).join("\n") : neat(v) },
      was = "value" in cur ? { value: cur.value } : { en: cur.en, fr: cur.fr };
    if (JSON.stringify(now) === JSON.stringify(was)) return;
    const step = { file: e.file, do: "set", path, was, now },
      before = steps[steps.length - 1];
    apply(files[e.file], step);
    if (before && before.do === "set" && before.file === e.file && before.path === path) {
      before.now = now; // still the same change
      if (JSON.stringify(before.was) === JSON.stringify(now)) steps.pop();
    } else steps.push(step);
    if (ofPost(e)) {
      drawPosts();
      mark();
    } else {
      const fresh = files[e.file].entries.find((x) => x.id === e.id);
      for (const [m, span] of marks)
        if (m.id === e.id) {
          span.innerHTML = shown("value" in now ? now.value : now[lang]);
          span.classList.toggle("edit-done", changed(fresh));
        }
    }
    warn(now);
    count();
  }
  const warn = (now) => notes.replaceChildren(...check(e, now).map((t) => el("p", { class: "warn" }, t)));
  const here = () => {
    chosen = e;
    light();
  };
  if (toggle(e)) {
    const t = el("input", { type: "checkbox", onfocus: here, onchange: () => type("", t.checked ? "yes" : "no") });
    t.checked = /^yes$/i.test(e.value);
    return el("div", { class: "part" }, el("label", { class: "check" }, t, last(e) === "show" ? "Show this on the website" : say(last(e))), notes);
  }
  if (ofPost(e) && last(e) === "date") {
    const t = el("input", { type: "date", "data-id": e.id, onfocus: here, oninput: () => iso(t.value) && type("", iso(t.value)) });
    t.value = iso(e.value);
    return el("div", { class: "part" }, el("label", { class: "field" }, "Date", t));
  }
  if ("value" in e) {
    const t = el("input", { type: "text", "data-id": e.id, spellcheck: "false", autocomplete: "off", onfocus: here, oninput: () => type("", t.value) });
    t.value = e.value;
    warn(e);
    const set = (name) => {
      t.value = name;
      type("", name);
    };
    return el("div", { class: "part" }, el("label", { class: "field" }, label || say(last(e)), t), hint(e), last(e) === "photo" && chooser(e, set), notes);
  }
  const area = (l, name) => {
    const t = el("textarea", {
      rows: Math.min(long(e) ? 18 : 12, Math.max(long(e) ? 6 : 1, Math.ceil(e[l].length / 42))),
      class: long(e) ? "long" : null,
      "data-id": e.id,
      lang: l,
      spellcheck: "true",
      onfocus: here,
      oninput: () => type(l, t.value),
    });
    t.value = e[l].replace(/\u00a0/g, " ").replace(/\n/g, "\n\n");
    return el("label", { class: "field" }, name, t);
  };
  warn(e);
  return el("div", { class: "part", role: "group", "aria-label": label || null }, label && el("h3", {}, label), hint(e), area("en", "English"), area("fr", "French"), notes);
}
const HELP = {
  title: "In one language or in both. Without a title the post does not appear.",
  text: "Press Enter for a new paragraph. A line that starts with a dash and a space becomes a bullet point.",
  author: "May stay empty.",
  photo: "May stay empty. Please show no patients, and other people only if they have agreed.",
};
function hint(e) {
  const s = ofPost(e) ? HELP[last(e)] : e.info && e.info.hint;
  return s && !/"show"/.test(s) && el("p", { class: "hint" }, s);
}
/* A photo from a phone is large and tells where it was taken. This makes a small copy without the place, which they upload. */
function chooser(e, set) {
  const out = el("div", { role: "status" }),
    pick = el("input", { type: "file", accept: "image/jpeg,image/png,image/webp", hidden: true, onchange: small }),
    near = (key) => files[e.file].entries.find((x) => x.id === e.id.replace(/[^/]+$/, key));
  async function small() {
    const file = pick.files[0];
    pick.value = "";
    if (!file) return;
    try {
      const img = await createImageBitmap(file),
        face = !ofPost(e), // portraits are square, with the face in the upper half
        side = Math.min(img.width, img.height),
        [x, y, w, h] = face ? [(img.width - side) / 2, (img.height - side) / 4, side, side] : [0, 0, img.width, img.height],
        k = Math.min(1, (face ? 600 : 1400) / Math.max(w, h)),
        c = el("canvas", { width: Math.round(w * k), height: Math.round(h * k) }),
        g = c.getContext("2d");
      g.fillStyle = "#fff"; // behind a picture without background
      g.fillRect(0, 0, c.width, c.height);
      g.imageSmoothingQuality = "high";
      g.drawImage(img, x, y, w, h, 0, 0, c.width, c.height);
      const slug = (s) =>
          s
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "")
            .slice(0, 40),
        name = (face ? slug(near("name").value) : iso(near("date").value) + "-" + slug(file.name.replace(/\.\w+$/, ""))) + ".jpg",
        blob = await new Promise((done) => c.toBlob(done, "image/jpeg", 0.82)),
        a = el("a", { href: URL.createObjectURL(blob), download: name });
      photos[name] = c.toDataURL("image/jpeg", 0.82);
      set(name);
      document.body.append(a);
      a.click();
      a.remove();
      portraits();
      out.replaceChildren(
        el("p", { class: "warn" }, "A small copy is in your downloads: " + name + ". You upload it when you save." + (face ? "" : " Please say below what it shows, for people who cannot see it.")),
      );
    } catch (x) {
      out.replaceChildren(el("p", { class: "warn" }, "This file could not be opened as a photo. Please choose a JPG or PNG file."));
    }
  }
  return el("div", {}, pick, el("button", { type: "button", onclick: () => pick.click() }, "Choose a photo"), out);
}
/* Shows a text in the panel. Texts that belong together, such as a title and the words below it, come together. */
function form(e, { focus = true, go = false, base = null, note = "" } = {}) {
  const f = files[e.file];
  e = f.entries.find((x) => x.id === e.id);
  if (!e) return welcome();
  chosen = e;
  light();
  const row = e.rows[e.rows.length - 1];
  base = base || (row ? row.path.concat(row.at) : e.path);
  const group = f.entries.filter((x) => under(x.path, base)),
    gate = f.entries.find((x) => last(x) === "show" && under(e.path, x.path.slice(0, -1))),
    parts = [];
  if (gate && !group.includes(gate)) parts.push(field(gate));
  group.forEach((x, i) => {
    const label = x.path.length > base.length ? place({ path: ["", ...x.path.slice(base.length)] }) : "";
    parts.push(field(x, group.length > 1 ? label : ""));
    // the rows of lists that end here can be repeated or removed
    const next = group[i + 1];
    for (const r of [...x.rows].reverse()) {
      const path = r.path.concat(r.at);
      if (path.length < base.length || (next && under(next.path, path)) || FIXED.test(e.file + "/" + r.path.join("/"))) continue;
      const post = ofPost(x);
      parts.push(
        el(
          "div",
          { class: "row" },
          !post && el("button", { type: "button", onclick: () => move("copy", x, path) }, "Add a " + one(r) + " below"),
          r.list.items.length > 1 && el("button", { type: "button", onclick: () => move("drop", x, path) }, "Remove this " + one(r)),
        ),
      );
    }
  });
  const pairs = group.filter((x) => !("value" in x)),
    away = !ofPost(e) && !marks.some(([m, span]) => group.some((x) => x.id === m.id) && span.getClientRects().length);
  fill(
    note && el("p", { class: "warn" }, note),
    el("p", { class: "where" }, title(e.file) + ": " + e.heading),
    group.length > 1 || !toggle(e) ? el("h2", {}, ofPost(e) ? (group.some((x) => last(x) === "title" && (x.en || x.fr)) ? "Post" : "New post") : group.length > 1 ? (base.length > 1 ? place({ path: base }) : e.heading || title(e.file)) : place(e)) : null,
    ofPost(e) && el("p", {}, "The page shows your post as you write. Please use no names of patients. Everything you save can be read on GitHub, even a hidden post."),
    away && el("p", { class: "hint" }, gate && gate.value === "no" ? "This part is hidden. Tick the box to show it on the website." : "These words are not visible on the page."),
    ...parts,
    pairs.some((x) => /\[\[/.test(x.en + x.fr)) && el("p", { class: "hint" }, "Words in [[double brackets]] become the number of a source. Keep them where they belong."),
    pairs.length > 0 &&
      el("p", { class: "hint" }, el("span", { class: "sign" }, "**words**"), " makes words bold.", el("br"), el("span", { class: "sign" }, "[words](https://www.example.org)"), " makes a link."),
    el("p", {}, el("button", { type: "button", class: "plain", onclick: list }, "All words of this page")),
  );
  const mine = [...panel.querySelectorAll("[data-id]")].filter((x) => x.dataset.id === e.id),
    first = mine.find((x) => x.lang === lang) || mine[0];
  if (focus && first) {
    first.focus({ preventScroll: true });
    if (group.length > 1) first.closest(".part").scrollIntoView({ block: "nearest" });
  }
  if (go) seek(e);
}
/* adds a copy of a row to its list, or takes the row away */
function move(what, e, at) {
  const f = files[e.file],
    path = at.join("/"),
    step = { file: e.file, do: what, path, words: spoken(f.entries.filter((x) => under(x.path, at))) };
  showStep(step, f);
  apply(f, step);
  steps.push(step);
  drawPosts();
  mark();
  count();
  if (what === "drop") return ofPost(e) ? welcome() : list();
  const next = at.slice(0, -1).concat(at[at.length - 1] + 1),
    twin = f.entries.find((x) => under(x.path, next) && !("value" in x)) || f.entries.find((x) => under(x.path, next));
  form(twin, { base: next, note: "This is the new one. Change its words." });
}
function undo() {
  const gone = steps.pop();
  restart(steps.slice());
  open();
  if (gone && files[gone.file].entries.some((x) => x.path.join("/") === gone.path)) form({ file: gone.file, id: gone.file + "/" + gone.path }, { focus: false, go: true });
  else welcome();
}
/* starts again from the files as the website has them and repeats the given changes */
function begin(f) {
  f.text = f.shown;
  renew(f);
  f.first = new Set(f.entries.map(same));
}
function restart(list) {
  Object.values(files).forEach(begin);
  steps.length = 0;
  for (const s of list) {
    try {
      apply(files[s.file], s);
      steps.push(s);
    } catch (x) {} // a change of a row that no longer exists
  }
  count();
}
function count() {
  const n = steps.length;
  $("#save").disabled = !n;
  $("#undo").disabled = !n;
  $("#save").replaceChildren("Save", ...(n ? [" " + n, el("span", { class: "wide" }, n === 1 ? " change" : " changes")] : []));
  keep();
}
function list() {
  chosen = null;
  light();
  const name = $("#page").value,
    f = files[name],
    find = el("input", { type: "search", placeholder: "Find words", "aria-label": "Find words", oninput: draw }),
    out = el("div", {});
  function draw() {
    const q = norm(find.value).toLowerCase(),
      parts = [];
    let heading = "",
      ul;
    for (const e of f.entries) {
      const t = "value" in e ? e.value : e[lang];
      if (q && !norm("value" in e ? e.value : e.en + " " + e.fr).toLowerCase().includes(q)) continue;
      if (e.heading !== heading || !ul) {
        heading = e.heading;
        ul = el("ul", { class: "list" });
        parts.push(el("h3", {}, heading), ul);
      }
      ul.append(
        el(
          "li",
          {},
          el(
            "button",
            { type: "button", class: changed(e) ? "changed" : null, onclick: () => form(e, { go: true }) },
            el("small", {}, place(e)),
            t.replace(/\u00a0/g, " ").slice(0, 110) + (t.length > 110 ? "…" : "") || "no words",
          ),
        ),
      );
    }
    out.replaceChildren(...(parts.length ? parts : [el("p", {}, "No text on this page holds these words.")]));
    [...out.children].forEach((x, i) => i && (x.style.marginTop = x.tagName === "H3" ? "24px" : "2px"));
  }
  fill(el("h2", {}, title(name)), el("label", { class: "field" }, find), out);
  draw();
}
/* ------------------------------------------------------------------ saving */
const mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
async function newest(name) {
  const r = await fetch("https://api.github.com/repos/" + HOUSE + "/contents/texts/" + name + ".yml?ref=main", { headers: { Accept: "application/vnd.github.raw+json" }, cache: "no-store" });
  if (!r.ok) throw new Error("offline");
  return unix(await r.text());
}
const unix = (s) => s.replace(/\r\n?/g, "\n"); // some programs end their lines in another way
async function save() {
  const names = [...new Set(steps.map((s) => s.file))];
  chosen = null;
  light();
  fill(el("h2", {}, "Save"), el("p", {}, "One moment."));
  const parts = [];
  for (const name of names) {
    const f = { name, text: "" };
    let old = false,
      clash = null;
    try {
      f.text = await newest(name);
    } catch (x) {
      f.text = files[name].shown; // GitHub did not answer, so the file comes from the website
      old = true;
    }
    try {
      renew(f);
      steps.filter((s) => s.file === name).forEach((s) => apply(f, s));
    } catch (x) {
      clash = x;
    }
    parts.push(part(name, f.text, old, clash, names.length, await missing(name)));
  }
  fill(
    el("h2", {}, "Save"),
    names.length > 1 ? el("p", {}, "Your changes belong to " + names.length + " files. Please do these steps for each of them.") : null,
    ...parts,
    el("p", { class: "hint" }, "If GitHub asks you to make a fork, you are signed in with an account that may not change this website."),
    el("p", {}, el("button", { type: "button", class: "plain", onclick: welcome }, "Go back to the page")),
  );
}
/* The photos that a changed text asks for and that the website does not have yet */
async function missing(name) {
  const out = [];
  for (const s of steps)
    if (s.file === name && s.do === "set" && /\/photo$/.test(s.path) && s.now.value && !out.includes(s.now.value)) {
      const e = files[name].entries.find((x) => x.path.join("/") === s.path);
      if (!e || e.value !== s.now.value) continue; // changed again later
      const r = await fetch("../assets/photos/" + encodeURIComponent(s.now.value), { method: "HEAD", cache: "no-store" }).catch(() => null);
      if (!r || !r.ok) out.push(s.now.value);
    }
  return out;
}
function part(name, text, old, clash, many, pictures) {
  if (clash)
    return el(
      "div",
      {},
      many > 1 && el("h3", {}, title(name)),
      clash.line
        ? mistake(name, clash)
        : el("p", { class: "warn" }, "Somebody has changed the same words in the meantime. Copy your own words from the page, reload this page and make the change again."),
    );
  const done = el("p", { role: "status" }),
    copy = el("button", { type: "button", class: "go" }, "Copy the new version");
  copy.addEventListener("click", async () => {
    let ok = true;
    try {
      await navigator.clipboard.writeText(text);
    } catch (x) {
      const t = el("textarea", { style: "position:fixed;left:-99em" });
      t.value = text;
      document.body.append(t);
      t.select();
      ok = document.execCommand("copy");
      t.remove();
    }
    copy.textContent = ok ? "Copied" : "Your browser did not allow it. Please try again";
    if (ok) watch(name, text, done);
  });
  const key = (k) => el("kbd", {}, (mac ? "⌘ " : "Ctrl ") + k),
    finger = matchMedia("(pointer: coarse)").matches && !matchMedia("(any-pointer: fine)").matches;
  return el(
    "div",
    {},
    many > 1 && el("h3", { style: "margin:18px 0 12px" }, title(name)),
    old && el("p", { class: "warn", style: "margin-bottom:14px" }, "GitHub did not answer. If somebody else has changed this page in the last minutes, reload this page first."),
    el(
      "ol",
      { class: "steps" },
      pictures.length > 0 && el("li", { class: "act" }, link(HUB + "/upload/main/assets/photos", "Upload the photo", "button"), el("br"), "Choose " + pictures.join(" and ") + " from your downloads. Then click “Commit changes”."),
      el("li", { class: "act" }, copy),
      el("li", { class: "act" }, link(HUB + "/edit/main/texts/" + name + ".yml", "Open the file on GitHub", "button"), el("br"), "Sign in if GitHub asks you to."),
      finger
        ? el("li", {}, "Tap into the text there. Choose “Select all”, then “Paste”.")
        : el("li", {}, "Click into the text there. Press ", key("A"), " to select everything and ", key("V"), " to paste."),
      el("li", {}, "Click “Commit changes…”, then “Commit changes” once more."),
    ),
    done,
  );
}
/* A mistake in a file that somebody has changed by hand. GitHub does not publish the website until it is corrected. */
const mistake = (name, x) =>
  el("p", { class: "warn" }, "The file " + name + ".yml on GitHub has a mistake in ", link(HUB + "/blob/main/texts/" + name + ".yml?plain=1#L" + x.line, "line " + x.line), ". " + x.message);
async function inspect(ev) {
  const out = ev.target.parentNode.nextSibling;
  out.replaceChildren(el("p", {}, "One moment."));
  const bad = [];
  let away = false;
  for (const name of FILES) {
    try {
      read(await newest(name));
    } catch (x) {
      if (x.line) bad.push(mistake(name, x));
      else away = true;
    }
  }
  out.replaceChildren(...(bad.length ? bad : [el("p", {}, away ? "GitHub did not answer. Please try again in an hour." : "All files are in order. The website follows a change after one to two minutes.")]));
}
/* Asks the website every 15 seconds whether the new words have arrived */
function watch(name, text, line) {
  if (line.dataset.on) return;
  line.dataset.on = "1";
  line.textContent = "The website shows the new words one to two minutes after the last step.";
  let left = 80;
  (async function look() {
    if (!line.isConnected || !left--) return;
    try {
      const r = await fetch("../texts/" + name + ".yml?" + Date.now(), { cache: "no-store" });
      if (r.ok && (await r.text()).trim() === text.trim()) {
        line.replaceChildren(el("strong", {}, "Done. The website shows the new words."));
        files[name].shown = text;
        restart(steps.filter((s) => s.file !== name));
        return open();
      }
    } catch (x) {} // no connection for a moment
    setTimeout(look, 15000);
  })();
}

/* ------------------------------------------------------------------ start */
/* The browser remembers changes that are not saved yet, in case the tab closes by accident */
function keep() {
  try {
    if (steps.length) localStorage.setItem("changes", JSON.stringify(steps));
    else localStorage.removeItem("changes");
  } catch (x) {}
}
async function start() {
  try {
    await Promise.all(
      FILES.map(async (name) => {
        const r = await fetch("../texts/" + name + ".yml?" + Date.now(), { cache: "no-store" });
        if (!r.ok) throw new Error(name);
        files[name] = { name, shown: unix(await r.text()) };
      }),
    );
  } catch (x) {
    return fill(el("h2", {}, "The texts did not load"), el("p", {}, "Please check your connection and reload the page."));
  }
  for (const f of Object.values(files)) begin(f);
  ready = true;
  let kept = [];
  try {
    kept = JSON.parse(localStorage.getItem("changes")) || [];
  } catch (x) {}
  restart(kept);
  open();
  welcome();
  if (steps.length)
    panel.prepend(
      el("p", { class: "warn" }, steps.length === 1 ? "Your change from last time is still here. " : "Your " + steps.length + " changes from last time are still here. ", el("button", { type: "button", class: "plain", onclick: () => (restart([]), open(), welcome()) }, steps.length === 1 ? "Forget it" : "Forget them")),
    );
}
$("#page").addEventListener("change", () => {
  open();
  if (/^(every-page|settings)$/.test($("#page").value)) list();
  else welcome();
});
document.querySelectorAll("[data-lang]").forEach((b) =>
  b.addEventListener("click", () => {
    lang = b.dataset.lang;
    document.querySelectorAll("[data-lang]").forEach((x) => x.setAttribute("aria-pressed", x === b));
    open();
  }),
);
$("#all").addEventListener("click", list);
$("#save").addEventListener("click", save);
$("#undo").addEventListener("click", undo);
start();
