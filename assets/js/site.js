/* Menu, text size, the story of one family on the home page and the cards beside the source numbers. No tracking. The only
   requests are for pictures and pages of this site. Every page can be read in full without this file. */
(function () {
  "use strict";
  if (!window.CSS || !CSS.supports || !CSS.supports("aspect-ratio", "1")) return; // these browsers show the plain page, see plain.css
  var all = function (q, r) {
      return Array.prototype.slice.call((r || document).querySelectorAll(q));
    },
    moves = window.matchMedia && !matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Some sections have an address of their own in each language. data-o holds the one used in the other language,
     so that a link made in one language also opens the right section in the other. */
  function adopt() {
    var id = location.hash.slice(1),
      e = id && !document.getElementById(id) && all("[data-o]").filter(function (x) {
        return x.dataset.o === id;
      })[0];
    if (!e) return;
    history.replaceState(null, "", "#" + e.id);
    e.scrollIntoView({ behavior: "instant" });
  }
  adopt();
  window.addEventListener("hashchange", adopt);

  /* Narrow screens: the open menu covers the page, which neither scrolls nor takes the focus in the meantime. */
  all(".menu-btn").forEach(function (b) {
    var top = b.parentNode,
      nav = top.querySelector("nav"),
      page = all("main, footer", top.parentNode);
    function set(open) {
      b.setAttribute("aria-expanded", open);
      nav.classList.toggle("shown", open);
      top.classList.toggle("menu-open", open);
      document.documentElement.classList.toggle("still", open);
      nav.style.top = open ? top.offsetHeight + "px" : "";
      nav.scrollTop = 0;
      page.forEach(function (part) {
        part.inert = open;
      });
    }
    b.addEventListener("click", function () {
      set(b.getAttribute("aria-expanded") !== "true");
    });
    top.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && b.getAttribute("aria-expanded") === "true") {
        set(false);
        b.focus();
      }
    });
    // the menu is closed when the window becomes wide, and when the reader comes back to this page
    window.addEventListener("resize", function () {
      if (b.getAttribute("aria-expanded") !== "true") return;
      if (getComputedStyle(b).display === "none") set(false);
      else nav.style.top = top.offsetHeight + "px";
    });
    window.addEventListener("pagehide", function () {
      set(false);
    });
  });

  /* The header scrolls away with the page and returns when the reader scrolls up. */
  var y0 = window.pageYOffset,
    led = 0; // until this time the page moves by itself, and the header stays away
  window.addEventListener(
    "scroll",
    function () {
      var y = window.pageYOffset;
      if (Math.abs(y - y0) < 8) return;
      all(".top").forEach(function (h) {
        h.classList.toggle("back", y < y0 && y > 200 && Date.now() > led);
      });
      y0 = y;
    },
    { passive: true },
  );

  /* Smaller and larger text. The function textSize stands in the head of the page. This browser keeps the choice
     for the next page, and nobody else receives it. A phone stops at 150%, because longer words would not find room. */
  var letters = all("[data-size]");
  function sized() {
    return +document.documentElement.style.getPropertyValue("--k") || 1;
  }
  function next(way) {
    var k = sized(),
      sizes = [1, 1.15, 1.3, 1.5].concat(window.innerWidth > 760 ? [1.75, 2] : []).filter(function (n) {
        return way > 0 ? n > k : n < k;
      });
    return way > 0 ? sizes[0] : sizes[sizes.length - 1];
  }
  function limits() {
    letters.forEach(function (b) {
      b.setAttribute("aria-disabled", !next(+b.dataset.size));
    });
  }
  function grow(k) {
    /* the lines in front of the reader stay where they are, also behind the open menu */
    var line = 0.25 * window.innerHeight,
      mark,
      y;
    if (window.pageYOffset > 0)
      all("main h1, main h2, main h3, main p, main dt, main dd, main figcaption").some(function (e) {
        var r = e.getBoundingClientRect();
        if (!r.height || r.bottom < line || getComputedStyle(e).position === "sticky") return false; // a fixed result is no line of the text
        mark = e;
        y = r.top;
        return true;
      });
    window.textSize(k);
    limits();
    window.dispatchEvent(new Event("resize")); // the drawings and the menu adapt as in another window
    if (mark) window.scrollBy({ top: mark.getBoundingClientRect().top - y, behavior: "instant" });
    y0 = window.pageYOffset; // so that the header with the two letters stays
  }
  function saved() {
    try {
      return Math.min(+localStorage.getItem("text") || 1, window.innerWidth > 760 ? 2 : 1.5);
    } catch (e) {
      return sized();
    }
  }
  if (letters.length && window.textSize) {
    limits();
    letters.forEach(function (b) {
      b.addEventListener("click", function () {
        var to = next(+b.dataset.size);
        if (!to) return;
        try {
          if (to > 1) localStorage.setItem("text", to);
          else localStorage.removeItem("text");
        } catch (e) {} // the size then holds for this page only
        grow(to);
        var e = b.parentNode.querySelector("[data-now]");
        e.textContent = e.dataset.now.replace("{n}", Math.round(to * 100)); // read out by screen readers
      });
    });
    window.addEventListener("pageshow", function (e) {
      if (e.persisted && saved() !== sized()) grow(saved()); // the reader has chosen another size on a later page and comes back
    });
  }

  /* The number of a source opens a card with the reference and a link to the study itself.
     It shows while the mouse or the keyboard rests on the number. A click or a tap keeps it open and moves into it.
     Escape, the button or a tap elsewhere closes it. Without this file the number leads to the list of sources. */
  var card = document.createElement("div"),
    asked = null,
    kept = false,
    quiet = false,
    showing = 0,
    hiding = 0,
    wide = document.documentElement.clientWidth;
  card.className = "src";
  card.setAttribute("role", "dialog");
  card.tabIndex = -1;
  card.hidden = true;
  document.body.appendChild(card);
  function hide(back) {
    clearTimeout(hiding);
    if (!asked) return;
    var a = asked,
      inside = card.contains(document.activeElement);
    asked = null;
    kept = false;
    card.hidden = true;
    a.setAttribute("aria-expanded", "false");
    if (back === true && inside) {
      quiet = true; // the number takes the focus back without opening its card again
      a.focus({ preventScroll: true });
      quiet = false;
    }
  }
  function show(a) {
    if (asked === a) return;
    hide();
    asked = a;
    var words = a.closest("[data-card]").dataset.card.split("|"),
      text = document.createElement("p"),
      row = document.createElement("p"),
      add = function (word, to) {
        var e = document.createElement(to ? "a" : "button");
        if (to) {
          e.href = to;
          if (/^http/.test(to)) e.rel = "noopener";
        } else e.type = "button";
        e.textContent = word;
        row.appendChild(e);
        return e;
      };
    text.textContent = a.dataset.s;
    row.className = "to";
    add(words[0], a.dataset.u);
    if (a.dataset.f) add(words[1], a.dataset.f);
    add(words[2], a.getAttribute("href"));
    var shut = add("");
    shut.setAttribute("aria-label", words[3]);
    shut.addEventListener("click", function () {
      hide(true);
    });
    card.textContent = "";
    card.appendChild(text);
    card.appendChild(row);
    card.lang = a.closest("[lang]").lang;
    card.setAttribute("aria-label", a.textContent);
    card.hidden = false;
    a.setAttribute("aria-expanded", "true");
    var r = a.getBoundingClientRect(),
      w = document.documentElement.clientWidth,
      x = r.left + r.width / 2 - card.offsetWidth / 2,
      y = r.bottom - 2; // below the number, so that the sentence it belongs to stays in view
    if (y + card.offsetHeight > window.innerHeight - 8 && r.top > card.offsetHeight) y = r.top + 2 - card.offsetHeight;
    card.style.left = Math.max(12, Math.min(x, w - 12 - card.offsetWidth)) + "px";
    card.style.top = y + window.pageYOffset + "px";
  }
  function leave() {
    clearTimeout(showing);
    clearTimeout(hiding);
    if (!kept) hiding = setTimeout(hide, 180);
  }
  all("a.ref[data-s]").forEach(function (a) {
    a.setAttribute("aria-haspopup", "dialog");
    a.setAttribute("aria-expanded", "false");
    a.addEventListener("pointerenter", function (e) {
      if (e.pointerType !== "mouse" || kept) return;
      clearTimeout(hiding);
      showing = setTimeout(show, 90, a);
    });
    a.addEventListener("pointerleave", leave);
    a.addEventListener("focus", function () {
      try {
        if (!kept && !quiet && a.matches(":focus-visible")) show(a);
      } catch (e) {} // browsers that do not know :focus-visible wait for the click
    });
    a.addEventListener("blur", function () {
      if (!kept) hide();
    });
    a.addEventListener("click", function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      clearTimeout(showing);
      if (kept && asked === a) return hide();
      show(a);
      kept = true;
      card.focus({ preventScroll: true });
      if (card.getBoundingClientRect().bottom > window.innerHeight) card.scrollIntoView({ block: "nearest" });
    });
  });
  card.addEventListener("pointerenter", function () {
    clearTimeout(hiding);
  });
  card.addEventListener("pointerleave", leave);
  card.addEventListener("keydown", function (e) {
    if (e.key !== "Tab") return;
    var stops = all("a, button", card),
      i = stops.indexOf(document.activeElement);
    if (e.shiftKey ? i < 1 : i === stops.length - 1) {
      e.preventDefault(); // back to the number, so that the reader goes on from there
      hide(true);
    }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") hide(true);
  });
  document.addEventListener("pointerdown", function (e) {
    if (kept && !card.contains(e.target) && !asked.contains(e.target)) hide();
  });
  window.addEventListener(
    "scroll",
    function () {
      if (!kept) hide();
    },
    { passive: true },
  );
  window.addEventListener("resize", function () {
    if (wide === document.documentElement.clientWidth) return; // the address bar of a phone came or went
    wide = document.documentElement.clientWidth;
    hide();
  });
  window.addEventListener("hashchange", hide);

  /* Home: the button under the street tells the story of one family there, one day and the months that follow. */
  all("[data-story]").forEach(function (story) {
    var root = document.documentElement,
      button = story.querySelector("button"),
      theme = document.querySelector('meta[name="theme-color"]'),
      day = root.className.match(/h-(\w+)/)[1],
      light = day,
      turning = 0,
      told = 0; // the act that is being told, 0 when there is none

    function shine(hour) {
      if (hour !== light) {
        if (moves && root.animate) {
          all(".past").forEach(function (old) {
            old.remove(); // a reader can go through the hours faster than the light changes
          });
          all(".sky, .hills").forEach(function (sky) {
            var old = sky.cloneNode(); // stays below in the old light until the new sky covers it
            old.classList.add("past", "h-" + light);
            sky.parentNode.insertBefore(old, sky);
            sky.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: "ease-in-out" }).onfinish = function () {
              old.remove();
            };
          });
        }
        root.classList.add("turning"); // the other colours change at the same speed
        clearTimeout(turning);
        turning = setTimeout(function () {
          root.classList.remove("turning");
        }, 750);
        root.classList.replace("h-" + light, "h-" + hour);
        light = hour;
      }
      theme.content = getComputedStyle(root).getPropertyValue("--air").trim();
    }
    /* back to the light of the page */
    function present() {
      shine(day);
    }

    var strip = story.closest(".strip"),
      pictures = document.querySelector("link[rel=stylesheet]").href.replace(/css\/site\.css.*/, "img/hills/street-"),
      town = strip.querySelector(".town"),
      along = strip.querySelector(".along"),
      four = strip.querySelector(".four"),
      panel = strip.querySelector(".told"),
      slider = panel.querySelector("input"),
      goes = all("button", panel)[0],
      next = all("button", panel)[1],
      words = goes.getAttribute("data-words").split("|"), // to stop, to go on, to see it again
      lines = all("li", panel),
      cues = [], // the people of the story. They wait in a template until somebody starts it
      /* light, time in ms that the movement needs, share of the blue line that is drawn, place in the street that
         a narrow screen shows, time in which the line grows. An act lasts longer when its words need more time
         (data-ms). After these acts there is one more line, in the light of the present. */
      acts = [
        ["night", 3000, 0, 1580],
        ["dawn", 3900, 0, 560],
        ["morning", 2400, 0, 330],
        ["noon", 4000, 0.193, 330],
        ["afternoon", 4300, 0.553, 1390, 4000],
        ["golden", 3500, 0.553, 1560],
        ["sunset", 3000, 0.553, 1620],
        ["dusk", 2600, 0.553, 1540],
        ["night", 2600, 0.553, 1570],
        ["morning", 3800, 0.85, 1960],
        ["noon", 3400, 0.85, 1560],
        ["golden", 4200, 1, 1430],
      ],
      timer = 0,
      leaving = 0,
      begun = 0,
      left = 0, // ms until the next act
      late = 0, // ms that the page needs to bring the words into view
      held = false, // the reader has stopped the story
      view = 0,
      drawn = 1; // the share of the blue line that can be seen

    function load(hour) {
      var picture = new Image();
      new Image().src = pictures + hour + "-sky.svg";
      picture.src = pictures + hour + ".svg";
      return picture;
    }
    /* Narrow screens go along with whoever walks, until the reader moves the street. */
    function follow(place) {
      var most = along.scrollWidth - along.clientWidth,
        was = along.scrollLeft,
        mine = ++view,
        start = performance.now(),
        walker = moves && town.querySelector(".on .walks");
      if (most < 8) return;
      (function next(t) {
        var turn = moves ? Math.min(1, Math.max(0, t - start) / 700) : 1,
          x = place + (walker ? new DOMMatrix(getComputedStyle(walker).transform).e * 0.94 : 0), // 0.94 is the scale of the figures
          to = Math.max(0, Math.min(most, (x / 2400) * town.clientWidth - along.clientWidth / 2));
        if (mine !== view) return;
        along.scrollLeft = was + (to - was) * turn * turn * (3 - 2 * turn);
        if (turn < 1 || walker) requestAnimationFrame(next);
      })(start);
    }
    function wait(ms) {
      clearTimeout(timer);
      begun = Date.now();
      left = ms;
      if (!held)
        timer = setTimeout(function () {
          tell(told + 1);
        }, ms);
    }
    function hold(on) {
      if (!town.classList.contains("still")) left -= Date.now() - begun; // while everybody stands still, no time passes
      held = on;
      town.classList.toggle("still", on);
      goes.textContent = words[on ? 1 : 0];
      wait(Math.max(200, left));
    }
    function tell(n) {
      var act = acts[n - 1],
        line = lines[n - 1],
        same = n === told,
        fresh = false;
      clearTimeout(timer);
      clearTimeout(leaving);
      cues.forEach(function (cue) {
        if (same) cue.classList.remove("on");
        if (cue.classList.contains("on") || !cue.classList.contains("live")) return;
        cue.classList.remove("live");
        fresh = true;
      });
      if (fresh) void town.offsetWidth; // a scene that has only just been left starts from its beginning
      if (!act) held = false;
      told = act ? n : 0;
      slider.value = n;
      slider.setAttribute("aria-valuetext", line.textContent);
      slider.style.setProperty("--told", ((n - 1) / acts.length) * 100 + "%");
      lines.forEach(function (each) {
        each.classList.toggle("on", each === line);
      });
      panel.querySelector("[aria-live]").textContent = document.activeElement === slider ? "" : line.textContent;
      goes.textContent = words[act ? (held ? 1 : 0) : 2];
      if (!act && document.activeElement === next) goes.focus({ preventScroll: true });
      next.hidden = !act;
      town.classList.remove("still");
      town.classList.toggle("tale", !!act);
      cues.forEach(function (cue) {
        var here = (" " + cue.dataset.on + " ").indexOf(" " + n + " ") >= 0;
        cue.classList.toggle("on", here);
        if (here) cue.classList.add("live");
      });
      /* whoever leaves goes on moving until they have disappeared */
      leaving = setTimeout(function () {
        cues.forEach(function (cue) {
          if (!cue.classList.contains("on")) cue.classList.remove("live");
        });
      }, 450);
      view++;
      if (!act) {
        drawn = 1;
        return present();
      }
      town.style.setProperty("--pace", (act[2] < drawn ? 0 : act[4] || 1800) + "ms");
      town.style.setProperty("--done", (drawn = act[2]));
      load(act[0]).onload = function () {
        if (told === n) shine(act[0]);
      };
      if (acts[n]) load(acts[n][0]);
      follow(act[3]);
      wait(Math.max(act[1], +line.dataset.ms) + late);
      late = 0;
    }
    /* The words of the story take the place of the four captions under the street. */
    function place() {
      if (panel.hidden) return;
      four.style.height = panel.getBoundingClientRect().height + "px";
      panel.style.top = four.getBoundingClientRect().top - strip.getBoundingClientRect().top + "px";
    }
    function begin(press) {
      var people = town.querySelector("template"),
        street,
        way,
        first = load(acts[0][0]),
        begins = function () {
          if (!told && !panel.hidden) tell(1);
          first = 0;
        };
      if (people) {
        town.appendChild(people.content);
        people.remove();
        cues = all(".cue", town);
      }
      held = next.hidden = panel.hidden = false;
      goes.textContent = words[0];
      strip.classList.add("telling");
      town.classList.add("calm");
      place();
      /* The page moves until the street and the words are in view together: up as far as the lamp and the signs, 0.28 of
         the street from above, or down to the words. On flat screens the heads of the figures, at 0.53, come first. */
      street = town.getBoundingClientRect();
      way = Math.min(
        Math.max(
          Math.min(0, street.top + 0.28 * street.height),
          lines[0].parentNode.getBoundingClientRect().bottom + 20 - window.innerHeight,
        ),
        street.top + 0.53 * street.height,
      );
      led = Date.now() + 1200;
      all(".top").forEach(function (header) {
        header.classList.remove("back"); // it would cover the lamp and the roofs
      });
      if (way) window.scrollBy({ top: way, behavior: moves ? "smooth" : "auto" });
      late = Math.abs(way) > 4 ? 600 : 0;
      if (press) goes.focus({ preventScroll: true }); // the button that was pressed is hidden now
      first.onload = first.onerror = begins;
      setTimeout(function () {
        if (first) begins();
      }, 1500);
    }
    function close() {
      var inside = panel.contains(document.activeElement);
      clearTimeout(timer);
      view++;
      told = 0;
      drawn = 1;
      panel.hidden = true;
      four.style.height = "";
      strip.classList.remove("telling");
      town.classList.remove("tale", "still");
      cues.forEach(function (cue) {
        cue.classList.remove("on", "live");
      });
      if (inside) button.focus({ preventScroll: true });
      along.dispatchEvent(new Event("scroll")); // the captions follow the street again
      present();
    }
    story.hidden = false;
    button.addEventListener("click", begin);
    goes.addEventListener("click", function () {
      if (told) hold(!held);
      else tell(1);
    });
    next.addEventListener("click", function () {
      tell(told + 1);
    });
    all("button", panel)[2].addEventListener("click", close);
    slider.addEventListener("input", function () {
      tell(+slider.value);
    });
    strip.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !panel.hidden && e.target.getAttribute("aria-expanded") !== "true") close();
    });
    ["pointerdown", "wheel", "keydown"].forEach(function (on) {
      along.addEventListener(
        on,
        function () {
          view++;
        },
        { passive: true },
      );
    });
    window.addEventListener("resize", place);
    if (/^#(day|journee)$/.test(location.hash)) {
      begin(); // a link from another page or from a message
      if (document.fonts) document.fonts.ready.then(place);
    }
    ["pointerenter", "focus"].forEach(function (on) {
      button.addEventListener(
        on,
        function () {
          acts.forEach(function (act) {
            load(act[0]);
          });
        },
        { once: true },
      );
    });
  });

  /* Home, narrow screens: the last view begins in the middle of a scene, whose words would be cut. */
  all(".strip .along").forEach(function (along) {
    along.addEventListener(
      "scroll",
      function () {
        var most = along.scrollWidth - along.clientWidth;
        along.parentNode.classList.toggle("end", most > 8 && along.scrollLeft > most - 12);
      },
      { passive: true },
    );
  });

  /* An address that points into a closed fold opens it. */
  function unfold() {
    var to = location.hash.length > 1 && document.getElementById(location.hash.slice(1)),
      f = to && to.closest("details:not([open])");
    if (f) {
      f.open = true;
      to.scrollIntoView();
    }
  }
  unfold();
  window.addEventListener("hashchange", unfold);

  /* A table and the street take the keyboard focus only where they scroll sideways. */
  function reach() {
    all(".tbl, .strip [role=group]").forEach(function (t) {
      if (t.scrollWidth > t.clientWidth + 1) t.setAttribute("tabindex", "0");
      else t.removeAttribute("tabindex");
    });
  }
  reach();
  window.addEventListener("resize", reach);
  all("details").forEach(function (d) {
    d.addEventListener("toggle", reach);
  });

  /* On paper nobody can open a fold. All of them print open and close again afterwards. */
  var shut = [];
  window.addEventListener("beforeprint", function () {
    shut = all("details:not([open])");
    shut.forEach(function (d) {
      d.open = true;
    });
  });
  window.addEventListener("afterprint", function () {
    shut.forEach(function (d) {
      d.open = false;
    });
  });

  /* The next page opens faster: the browser may fetch it as soon as a reader points at its link or touches it.
     Browsers that do not know these rules leave them out. */
  if (window.HTMLScriptElement && HTMLScriptElement.supports && HTMLScriptElement.supports("speculationrules")) {
    var rules = document.createElement("script"),
      early = '{"prefetch":[{"where":{"href_matches":"/*.html"},"eagerness":"moderate"}]}'; // build_site.py puts this line on the list of what may run
    rules.type = "speculationrules";
    rules.textContent = matchMedia("(hover: hover)").matches ? early : early.replace("moderate", "conservative");
    document.head.appendChild(rules);
  }

  /* Keep the reader on the same section when changing language. */
  all("[data-lang]").forEach(function (a) {
    a.addEventListener("click", function () {
      var page = a.getAttribute("href").split("#")[0],
        id = location.hash.slice(1),
        here = id && document.getElementById(id);
      if (page && id) a.setAttribute("href", page + "#" + ((here && here.dataset.o) || id));
    });
  });
})();
