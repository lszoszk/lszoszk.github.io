(function () {
  "use strict";

  var SVG_NS = "http://www.w3.org/2000/svg";
  var MORPH_MS = 650;

  function el(tag, attrs, parent) {
    var node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (attrs[k] !== undefined && attrs[k] !== null) {
          node.setAttribute(k, String(attrs[k]));
        }
      });
    }
    if (parent) parent.appendChild(node);
    return node;
  }

  function h(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function easeInOutCubic(u) {
    return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  }

  function isDarkMode(root) {
    return (
      root.getAttribute("data-theme") === "dark" ||
      document.documentElement.getAttribute("data-theme") === "dark"
    );
  }

  function prefersReducedMotion() {
    return (
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  function formatAuthors(parent, authorStr, highlightName) {
    parent.textContent = "";
    if (!authorStr) return;
    if (!highlightName || authorStr.indexOf(highlightName) === -1) {
      parent.textContent = authorStr;
      return;
    }
    var parts = authorStr.split(highlightName);
    parts.forEach(function (part, idx) {
      if (part) parent.appendChild(document.createTextNode(part));
      if (idx < parts.length - 1) {
        var strong = document.createElement("strong");
        strong.textContent = highlightName;
        parent.appendChild(strong);
      }
    });
  }

  function mountResearchMap(root, instanceIdx) {
    var dataEl =
      root.querySelector('script[type="application/json"]') ||
      document.getElementById("research-map-data");
    if (!dataEl) return;

    var data;
    try {
      data = JSON.parse(dataEl.textContent);
    } catch (err) {
      console.error("Research Atlas: invalid JSON payload", err);
      return;
    }

    var W = data.canvas.width;
    var H = data.canvas.height;
    var themesById = {};
    data.themes.forEach(function (t) {
      themesById[t.id] = t;
    });

    function themeColor(themeId) {
      var t = themesById[themeId];
      if (!t) return "#1a617d";
      return isDarkMode(root) ? t.color_dark || t.color : t.color;
    }

    // Build work objects & adjacency
    var works = data.works.map(function (w, idx) {
      return {
        idx: idx,
        raw: w,
        id: w.id,
        theme: w.theme,
        status: w.status,
        ax: w.atlas[0],
        ay: w.atlas[1],
        tx: w.timeline[0],
        ty: w.timeline[1],
        x: w.atlas[0],
        y: w.atlas[1],
        neighbors: [],
        incidentLinks: [],
      };
    });

    var workById = {};
    works.forEach(function (w) {
      workById[w.id] = w;
    });

    var links = [];
    data.edges.forEach(function (edge) {
      var a = workById[edge.source];
      var b = workById[edge.target];
      if (!a || !b) return;
      var link = { a: a, b: b, weight: edge.weight || 0.6, el: null };
      links.push(link);
      a.neighbors.push({ work: b, weight: link.weight });
      b.neighbors.push({ work: a, weight: link.weight });
      a.incidentLinks.push(link);
      b.incidentLinks.push(link);
    });

    works.forEach(function (w) {
      // Order lineage chronologically (earlier foundations first, then later developments)
      w.neighbors.sort(function (u, v) {
        if (u.work.raw.year !== v.work.raw.year) {
          return u.work.raw.year - v.work.raw.year;
        }
        return v.weight - u.weight;
      });
    });

    // State
    var mode = "atlas"; // "atlas" | "timeline"
    var pinnedIdx = -1;
    var hoveredIdx = -1;
    var focusedTheme = null;
    var statusFilter = null; // null | "published" | "working" | "tool"
    var morphAnim = null;
    var mobileThemeId = null;

    var container = root.querySelector(".rmap-mount") || root;
    container.innerHTML = "";

    var shell = h("div", "rmap-shell");
    container.appendChild(shell);

    // 1. Top toolbar (subtitle + active filter pills + Atlas | Timeline segmented control)
    var toolbar = h("div", "rmap-toolbar");
    var tbLeft = h("div", "rmap-toolbar-left");
    var intro = h(
      "p",
      "rmap-intro",
      data.meta.subtitle ||
        "Publications, projects, and open-source tools across interconnected research streams."
    );
    var statusBanner = h("div", "rmap-status-banner");
    tbLeft.appendChild(intro);
    tbLeft.appendChild(statusBanner);

    var seg = h("div", "rmap-segmented");
    seg.setAttribute("role", "group");
    seg.setAttribute("aria-label", "Visualization layout");

    var viewAtlasBtn = h("button", "rmap-seg-btn on", "Atlas");
    viewAtlasBtn.type = "button";
    viewAtlasBtn.setAttribute("aria-pressed", "true");
    viewAtlasBtn.addEventListener("click", function () {
      setMode("atlas");
    });

    var viewTimeBtn = h("button", "rmap-seg-btn", "Timeline");
    viewTimeBtn.type = "button";
    viewTimeBtn.setAttribute("aria-pressed", "false");
    viewTimeBtn.addEventListener("click", function () {
      setMode("timeline");
    });

    seg.appendChild(viewAtlasBtn);
    seg.appendChild(viewTimeBtn);
    toolbar.appendChild(tbLeft);
    toolbar.appendChild(seg);
    shell.appendChild(toolbar);

    // 2. Canvas wrapper + SVG + Popover
    var wrap = h("div", "rmap-wrap");
    var svg = el("svg", {
      class: "rmap-svg",
      viewBox: "0 0 " + W + " " + H,
      role: "img",
      "aria-label":
        (data.meta.title || "Research Atlas & Timeline") +
        " — " +
        (data.meta.author || ""),
    });
    wrap.appendChild(svg);

    var pop = h("div", "rmap-pop");
    pop.setAttribute("role", "dialog");
    pop.setAttribute("aria-modal", "false");
    pop.hidden = true;
    wrap.appendChild(pop);
    shell.appendChild(wrap);

    // SVG <defs> for crisp frame accent top-bar clipping
    var defs = el("defs", null, svg);

    // SVG layer stack
    var gAxis = el("g", { class: "rmap-axis" }, svg);
    var gConnectors = el("g", { class: "rmap-connectors" }, svg);
    var gFrames = el("g", { class: "rmap-frames" }, svg);
    var gLinks = el("g", { class: "rmap-links" }, svg);
    var gNodes = el("g", { class: "rmap-nodes" }, svg);
    var hoverText = el(
      "text",
      { class: "rmap-hover", x: 0, y: 0, opacity: 0 },
      svg
    );

    // A. Timeline axis scaffolding (zebra lanes, year ticks, lane labels)
    var tl = data.timeline_axis;
    var laneLabelEls = {};
    var laneCodeEls = {};

    tl.lanes.forEach(function (lane, i) {
      if (i % 2 === 1) {
        el(
          "rect",
          {
            class: "lane-zebra",
            x: tl.rule_left,
            y: lane.y,
            width: tl.rule_right - tl.rule_left,
            height: lane.h,
          },
          gAxis
        );
      }
    });

    tl.ticks.forEach(function (tick) {
      el(
        "line",
        {
          class: "year-grid",
          x1: tick.x,
          y1: tl.top,
          x2: tick.x,
          y2: tl.bottom,
        },
        gAxis
      );
      el(
        "line",
        {
          class: "year-tick-mark",
          x1: tick.x,
          y1: tl.bottom,
          x2: tick.x,
          y2: tl.bottom + 6,
        },
        gAxis
      );
      var yt = el(
        "text",
        { class: "year-tick", x: tick.x, y: tl.tick_y },
        gAxis
      );
      yt.textContent = String(tick.year);
    });

    tl.rules.forEach(function (ry) {
      el(
        "line",
        {
          class: "lane-rule",
          x1: tl.rule_left,
          y1: ry,
          x2: tl.rule_right,
          y2: ry,
        },
        gAxis
      );
    });

    tl.lanes.forEach(function (lane) {
      var t = themesById[lane.id];
      var lines = t.lane_lines || [t.name];
      var lineH = 14.5;
      var startY = lane.cy - ((lines.length - 1) * lineH) / 2 + 7;

      var codeEl = el(
        "text",
        {
          class: "lane-code",
          x: tl.label_x,
          y: startY - 12,
          "data-theme": t.id,
        },
        gAxis
      );
      codeEl.textContent = (t.code || "") + " · " + t.count;
      laneCodeEls[t.id] = codeEl;

      var txt = el(
        "text",
        {
          class: "lane-label",
          x: tl.label_x,
          y: startY,
          "data-theme": t.id,
        },
        gAxis
      );
      lines.forEach(function (line, i) {
        var ts = el(
          "tspan",
          {
            x: tl.label_x,
            dy: i === 0 ? 0 : lineH,
          },
          txt
        );
        ts.textContent = line;
      });
      txt.addEventListener("click", function (e) {
        e.stopPropagation();
        toggleThemeFocus(t.id);
      });
      laneLabelEls[t.id] = txt;
    });

    // B. Corridor connectors between Atlas frames (interactive on hover; count pill shows only on hover/focus)
    var hoveredConn = null;
    var connItems = data.connectors.map(function (c) {
      var g = el(
        "g",
        {
          class: "rmap-conn-group",
          "data-t1": c.t1,
          "data-t2": c.t2,
        },
        gConnectors
      );
      var hit = el(
        "path",
        {
          class: "rmap-conn-hit",
          d: c.d,
        },
        g
      );
      var path = el(
        "path",
        {
          class: "rmap-conn-path",
          d: c.d,
          "stroke-width": c.width.toFixed(2),
        },
        g
      );
      var p1 = el(
        "rect",
        {
          class: "rmap-conn-port",
          x: (c.p1[0] - 2.6).toFixed(1),
          y: (c.p1[1] - 2.6).toFixed(1),
          width: 5.2,
          height: 5.2,
          rx: 1,
        },
        g
      );
      var p2 = el(
        "rect",
        {
          class: "rmap-conn-port",
          x: (c.p2[0] - 2.6).toFixed(1),
          y: (c.p2[1] - 2.6).toFixed(1),
          width: 5.2,
          height: 5.2,
          rx: 1,
        },
        g
      );
      var badgeG = el("g", { class: "rmap-conn-badge" }, g);
      var labelStr = c.count + (c.count === 1 ? " link" : " links");
      var bw = Math.max(44, labelStr.length * 6.1 + 10);
      var badgeBg = el(
        "rect",
        {
          class: "rmap-conn-badge-bg",
          x: (c.badge[0] - bw * 0.5).toFixed(1),
          y: (c.badge[1] - 8).toFixed(1),
          width: bw.toFixed(1),
          height: 16,
          rx: 4,
        },
        badgeG
      );
      var badgeTxt = el(
        "text",
        {
          class: "rmap-conn-badge-txt",
          x: c.badge[0].toFixed(1),
          y: c.badge[1].toFixed(1),
        },
        badgeG
      );
      badgeTxt.textContent = labelStr;

      var item = {
        data: c,
        g: g,
        hit: hit,
        path: path,
        p1: p1,
        p2: p2,
        badgeBg: badgeBg,
        badgeTxt: badgeTxt,
      };

      hit.addEventListener("mouseenter", function () {
        if (mode !== "atlas" || pinnedIdx !== -1) return;
        hoveredConn = item;
        applyFocusConnector(item);
      });

      hit.addEventListener("mouseleave", function () {
        if (hoveredConn === item) {
          hoveredConn = null;
          if (pinnedIdx === -1) {
            if (focusedTheme) {
              applyFocusTheme(focusedTheme);
              updateReadout(null);
            } else {
              clearFocusVisuals();
              updateReadout(null);
            }
          }
        }
      });

      return item;
    });

    // C. Architectural 3x2 Atlas frames
    var frameEls = {};
    data.themes.forEach(function (t) {
      var f = t.frame;
      var clipId = "rmap-clip-" + instanceIdx + "-" + t.id;
      var cp = el("clipPath", { id: clipId }, defs);
      el(
        "rect",
        { x: f.x, y: f.y, width: f.w, height: f.h, rx: 9, ry: 9 },
        cp
      );

      var g = el(
        "g",
        {
          class: "rmap-frame-group",
          "data-theme": t.id,
        },
        gFrames
      );

      var bg = el(
        "rect",
        {
          class: "rmap-frame-bg",
          x: f.x,
          y: f.y,
          width: f.w,
          height: f.h,
          rx: 9,
          ry: 9,
        },
        g
      );

      var accent = el(
        "rect",
        {
          class: "rmap-frame-accent",
          x: f.x,
          y: f.y,
          width: f.w,
          height: 3.5,
          "clip-path": "url(#" + clipId + ")",
        },
        g
      );

      // Header bottom hairline
      el(
        "line",
        {
          class: "rmap-frame-divider",
          x1: f.x,
          y1: f.y + f.header_h,
          x2: f.x + f.w,
          y2: f.y + f.header_h,
        },
        g
      );

      // Subtle chronological row guides inside frame body
      (f.row_guides || []).forEach(function (rg) {
        el(
          "line",
          {
            class: "rmap-frame-guide",
            x1: rg.x1,
            y1: rg.y,
            x2: rg.x2,
            y2: rg.y,
          },
          g
        );
      });

      // Stream code (01..06) and year/count metadata
      var codeTxt = el(
        "text",
        {
          class: "rmap-frame-code",
          x: f.x + 14,
          y: f.y + 18,
        },
        g
      );
      codeTxt.textContent = t.code || "";

      var metaTxt = el(
        "text",
        {
          class: "rmap-frame-meta",
          x: f.x + f.w - 14,
          y: f.y + 18,
        },
        g
      );
      metaTxt.textContent = t.count + " · " + f.year_span;

      // Serif stream title (1 or 2 lines inside header)
      var lines = t.card_lines || [t.name];
      var titleTxt = el(
        "text",
        {
          class: "rmap-frame-title",
          x: f.x + 14,
          y: f.y + (lines.length > 1 ? 32.5 : 38),
        },
        g
      );
      lines.forEach(function (line, i) {
        var ts = el(
          "tspan",
          {
            x: f.x + 14,
            dy: i === 0 ? 0 : 14.5,
          },
          titleTxt
        );
        ts.textContent = line;
      });

      // Clickable header hit area to focus/isolate the stream
      var hit = el(
        "rect",
        {
          class: "rmap-frame-header-hit",
          x: f.x,
          y: f.y,
          width: f.w,
          height: f.header_h,
          rx: 9,
        },
        g
      );
      var hitTitle = el("title", null, hit);
      hitTitle.textContent =
        "Click to isolate stream: " + t.name + " (" + t.count + " works)";

      hit.addEventListener("click", function (e) {
        e.stopPropagation();
        toggleThemeFocus(t.id);
      });

      bg.addEventListener("click", function (e) {
        e.stopPropagation();
        if (pinnedIdx !== -1) {
          closePopover();
        } else {
          toggleThemeFocus(t.id);
        }
      });

      frameEls[t.id] = {
        g: g,
        bg: bg,
        accent: accent,
        codeTxt: codeTxt,
      };
    });

    // D. Item-to-item lineage link paths
    links.forEach(function (link) {
      var sw = (0.9 + 2.1 * link.weight).toFixed(2);
      link.el = el(
        "path",
        {
          class: "rmap-link",
          "stroke-width": sw,
        },
        gLinks
      );
    });

    function computeLinkPath(link) {
      var x1 = link.a.x;
      var y1 = link.a.y;
      var x2 = link.b.x;
      var y2 = link.b.y;
      var dx = x2 - x1;
      var dy = y2 - y1;
      var dist = Math.hypot(dx, dy) || 1;

      if (Math.abs(dy) < 22) {
        // Clean arch over intermediate siblings in the same row/lane
        var dir = y1 > H * 0.5 ? -1 : 1;
        var arch = dir * Math.min(34, Math.max(15, dist * 0.16));
        var mx = (x1 + x2) * 0.5;
        var my = (y1 + y2) * 0.5 + arch;
        return (
          "M" +
          x1.toFixed(1) +
          "," +
          y1.toFixed(1) +
          " Q" +
          mx.toFixed(1) +
          "," +
          my.toFixed(1) +
          " " +
          x2.toFixed(1) +
          "," +
          y2.toFixed(1)
        );
      }

      var bend = (mode === "timeline" ? 0.09 : 0.08) * dist;
      var nx = -dy / dist;
      var ny = dx / dist;
      var cx = (x1 + x2) * 0.5 + nx * bend;
      var cy = (y1 + y2) * 0.5 + ny * bend;
      return (
        "M" +
        x1.toFixed(1) +
        "," +
        y1.toFixed(1) +
        " Q" +
        cx.toFixed(1) +
        "," +
        cy.toFixed(1) +
        " " +
        x2.toFixed(1) +
        "," +
        y2.toFixed(1)
      );
    }

    function updateAllLinks() {
      for (var i = 0; i < links.length; i++) {
        links[i].el.setAttribute("d", computeLinkPath(links[i]));
      }
    }

    // E. Geometric Work Glyphs (■ Published, □ Preprint/Grant, ◆ Open Tool)
    works.forEach(function (w) {
      var g = el(
        "g",
        {
          class: "rmap-node",
          transform: "translate(" + w.x.toFixed(2) + "," + w.y.toFixed(2) + ")",
          tabindex: "0",
          role: "button",
          "aria-label":
            w.raw.title +
            " (" +
            (w.raw.year_display || w.raw.year) +
            ") — " +
            themesById[w.theme].name,
          "data-id": w.id,
          "data-theme": w.theme,
          "data-status": w.status,
        },
        gNodes
      );

      // Generous invisible click target
      el("rect", { class: "rmap-hit", x: -16, y: -16, width: 32, height: 34 }, g);

      var glyphG = el("g", { class: "rmap-glyph-group" }, g);

      if (w.status === "tool") {
        // Sharp 45-degree diamond system glyph
        w.ringEl = el(
          "rect",
          {
            class: "rmap-focus-ring",
            x: -9.5,
            y: -9.5,
            width: 19,
            height: 19,
            rx: 2.5,
            transform: "rotate(45)",
          },
          glyphG
        );
        w.shapeEl = el(
          "rect",
          {
            x: -6.2,
            y: -6.2,
            width: 12.4,
            height: 12.4,
            rx: 1.6,
            "stroke-width": 2.1,
            transform: "rotate(45)",
          },
          glyphG
        );
        w.coreEl = el(
          "rect",
          {
            x: -2.4,
            y: -2.4,
            width: 4.8,
            height: 4.8,
            rx: 0.7,
            transform: "rotate(45)",
          },
          glyphG
        );
      } else if (w.status === "working") {
        // Dashed architectural square with center point (preprint / active grant)
        w.ringEl = el(
          "rect",
          {
            class: "rmap-focus-ring",
            x: -10.5,
            y: -10.5,
            width: 21,
            height: 21,
            rx: 4,
          },
          glyphG
        );
        w.shapeEl = el(
          "rect",
          {
            x: -6.8,
            y: -6.8,
            width: 13.6,
            height: 13.6,
            rx: 2.4,
            "stroke-width": 2.0,
            "stroke-dasharray": "3.4 2.1",
          },
          glyphG
        );
        w.coreEl = el(
          "rect",
          {
            x: -2.1,
            y: -2.1,
            width: 4.2,
            height: 4.2,
            rx: 0.8,
          },
          glyphG
        );
      } else {
        // Solid archival folio square (published work)
        w.ringEl = el(
          "rect",
          {
            class: "rmap-focus-ring",
            x: -10.5,
            y: -10.5,
            width: 21,
            height: 21,
            rx: 4,
          },
          glyphG
        );
        w.shapeEl = el(
          "rect",
          {
            x: -6.8,
            y: -6.8,
            width: 13.6,
            height: 13.6,
            rx: 2.5,
            "stroke-width": 1.6,
          },
          glyphG
        );
      }

      // Crisp monospace year caption under each glyph (Atlas view only)
      var yrLbl = el(
        "text",
        { class: "rmap-node-year", x: 0, y: 20.5 },
        g
      );
      yrLbl.textContent = String(w.raw.year);

      w.nodeEl = g;

      g.addEventListener("mouseenter", function () {
        if (w.nodeEl.classList.contains("filtered-out")) return;
        hoveredIdx = w.idx;
        w.nodeEl.classList.add("hot");
        updateReadout(w);
        if (pinnedIdx !== w.idx) {
          showHoverLabel(w);
        }
        if (pinnedIdx === -1 && !focusedTheme) {
          applyFocusNode(w.idx);
        }
      });

      g.addEventListener("mouseleave", function () {
        w.nodeEl.classList.remove("hot");
        if (hoveredIdx === w.idx) {
          hoveredIdx = -1;
          hideHoverLabel();
          if (pinnedIdx !== -1) {
            updateReadout(works[pinnedIdx]);
          } else {
            updateReadout(null);
            if (focusedTheme) {
              applyFocusTheme(focusedTheme);
            } else {
              clearFocusVisuals();
            }
          }
        }
      });

      g.addEventListener("click", function (e) {
        e.stopPropagation();
        if (w.nodeEl.classList.contains("filtered-out")) return;
        if (pinnedIdx === w.idx) {
          closePopover();
        } else {
          openPopover(w.idx);
        }
      });

      g.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          e.stopPropagation();
          if (pinnedIdx === w.idx) {
            closePopover();
          } else {
            openPopover(w.idx);
          }
        }
      });
    });

    // 3. Footer bar: Live Readout + Interactive Legend
    var footer = h("div", "rmap-footer");
    var readout = h("div", "rmap-readout");
    footer.appendChild(readout);

    var keyBar = h("div", "rmap-key");
    var legend = h("div", "rmap-legend");

    var counts = { published: 0, working: 0, tool: 0 };
    works.forEach(function (w) {
      if (counts[w.status] !== undefined) counts[w.status]++;
    });

    var legendSpecs = [
      {
        key: "published",
        label: "Published (" + counts.published + ")",
        cls: "rmap-swatch--published",
      },
      {
        key: "working",
        label: "Preprint & active (" + counts.working + ")",
        cls: "rmap-swatch--working",
      },
      {
        key: "tool",
        label: "Tools & datasets (" + counts.tool + ")",
        cls: "rmap-swatch--tool",
      },
    ];

    var legendBtns = legendSpecs.map(function (spec) {
      var btn = h("button", "rmap-legend-btn");
      btn.type = "button";
      btn.setAttribute("aria-pressed", "false");
      btn.title = "Filter by " + spec.label.toLowerCase();
      btn.appendChild(h("span", "rmap-swatch " + spec.cls));
      btn.appendChild(document.createTextNode(spec.label));
      btn.addEventListener("click", function () {
        setStatusFilter(spec.key);
      });
      legend.appendChild(btn);
      return { key: spec.key, btn: btn };
    });

    var stats = h(
      "span",
      "rmap-stats",
      works.length +
        " works · " +
        data.themes.length +
        " streams · " +
        links.length +
        " links"
    );

    keyBar.appendChild(legend);
    keyBar.appendChild(stats);
    footer.appendChild(keyBar);
    shell.appendChild(footer);

    // 4. Mobile responsive fallback (2-col architectural index cards)
    var mobileWrap = h("div", "rmap-mobile");
    var mobileGrid = h("div", "rmap-mobile-grid");
    var mobileList = h("div", "rmap-mobile-list");
    mobileList.hidden = true;
    mobileWrap.appendChild(mobileGrid);
    mobileWrap.appendChild(mobileList);
    shell.appendChild(mobileWrap);

    function updateReadout(w) {
      readout.innerHTML = "";
      if (!w) {
        var idle = h(
          "span",
          null,
          "Hover any work to inspect its citation & infrastructure lineage; click to open full details."
        );
        readout.appendChild(idle);
        return;
      }
      var raw = w.raw;
      var col = themeColor(w.theme);
      var tag = h(
        "span",
        "rmap-readout-tag",
        (raw.year_display || raw.year) + (raw.kind ? " · " + raw.kind : "")
      );
      tag.style.borderColor = col;
      tag.style.color = col;
      readout.appendChild(tag);
      readout.appendChild(h("span", "rmap-readout-title", raw.title));
      if (raw.venue) {
        readout.appendChild(h("span", "rmap-readout-meta", "— " + raw.venue));
      }
      readout.appendChild(
        h(
          "span",
          "rmap-readout-links",
          w.neighbors.length + (w.neighbors.length === 1 ? " link" : " links")
        )
      );
    }

    function applyColors() {
      var dark = isDarkMode(root);
      var cardBg = dark ? "#252930" : "#ffffff";

      data.themes.forEach(function (t) {
        var col = themeColor(t.id);
        var f = frameEls[t.id];
        if (f) {
          f.accent.style.fill = col;
          f.codeTxt.style.fill = col;
          if (f.g.classList.contains("theme-active")) {
            f.bg.style.stroke = col;
          } else {
            f.bg.style.stroke = "";
          }
        }
        if (laneCodeEls[t.id]) {
          laneCodeEls[t.id].style.fill = col;
        }
      });

      works.forEach(function (w) {
        var col = themeColor(w.theme);
        w.ringEl.style.stroke = col;
        if (w.status === "published") {
          w.shapeEl.style.fill = col;
          w.shapeEl.style.stroke = cardBg;
        } else if (w.status === "working") {
          w.shapeEl.style.fill = cardBg;
          w.shapeEl.style.stroke = col;
          if (w.coreEl) w.coreEl.style.fill = col;
        } else {
          w.shapeEl.style.fill = cardBg;
          w.shapeEl.style.stroke = col;
          if (w.coreEl) w.coreEl.style.fill = col;
        }
      });

      // Reset / color active connectors
      connItems.forEach(function (ci) {
        if (ci.g.classList.contains("conn-active") && focusedTheme) {
          var c = themeColor(focusedTheme);
          ci.path.style.stroke = c;
          ci.p1.style.fill = c;
          ci.p2.style.fill = c;
          ci.badgeBg.style.stroke = c;
        } else {
          ci.path.style.stroke = "";
          ci.p1.style.fill = "";
          ci.p2.style.fill = "";
          ci.badgeBg.style.stroke = "";
        }
      });

      renderMobileGrid();
      if (pinnedIdx !== -1) {
        renderPopoverContent(works[pinnedIdx]);
        updateReadout(works[pinnedIdx]);
      } else if (hoveredIdx !== -1) {
        updateReadout(works[hoveredIdx]);
      }
      renderStatusBanner();
    }

    function showHoverLabel(w) {
      var label = w.raw.short_title || w.raw.title;
      if (label.length > 54) label = label.slice(0, 53) + "…";
      hoverText.textContent = label;
      var anchor = "middle";
      if (w.x < 175) anchor = "start";
      else if (w.x > W - 175) anchor = "end";
      hoverText.setAttribute("text-anchor", anchor);
      var ly = w.y - 16;
      if (ly < 18) ly = w.y + 24;
      hoverText.setAttribute("x", w.x.toFixed(1));
      hoverText.setAttribute("y", ly.toFixed(1));
      hoverText.setAttribute("opacity", "1");
    }

    function hideHoverLabel() {
      hoverText.setAttribute("opacity", "0");
    }

    function clearFocusVisuals() {
      svg.classList.remove("dim");
      works.forEach(function (w) {
        w.nodeEl.classList.remove("on", "pinned");
      });
      links.forEach(function (l) {
        l.el.classList.remove("on");
        l.el.style.stroke = "";
      });
      Object.keys(frameEls).forEach(function (tid) {
        frameEls[tid].g.classList.remove("theme-active");
        frameEls[tid].bg.style.stroke = "";
        laneLabelEls[tid].classList.remove("theme-active");
        laneCodeEls[tid].classList.remove("theme-active");
      });
      connItems.forEach(function (ci) {
        ci.g.classList.remove("conn-active");
        ci.path.style.stroke = "";
        ci.p1.style.fill = "";
        ci.p2.style.fill = "";
        ci.badgeBg.style.stroke = "";
      });
    }

    function applyFocusNode(idx) {
      clearFocusVisuals();
      var w = works[idx];
      var col = themeColor(w.theme);
      svg.classList.add("dim");
      w.nodeEl.classList.add("on");
      if (pinnedIdx === idx) w.nodeEl.classList.add("pinned");
      frameEls[w.theme].g.classList.add("theme-active");
      frameEls[w.theme].bg.style.stroke = col;
      laneLabelEls[w.theme].classList.add("theme-active");
      laneCodeEls[w.theme].classList.add("theme-active");

      w.incidentLinks.forEach(function (link) {
        var other = link.a === w ? link.b : link.a;
        if (
          statusFilter &&
          other.status !== statusFilter &&
          w.status !== statusFilter
        ) {
          return;
        }
        link.el.classList.add("on");
        link.el.style.stroke = col;
        other.nodeEl.classList.add("on");
        frameEls[other.theme].g.classList.add("theme-active");
        laneLabelEls[other.theme].classList.add("theme-active");
        laneCodeEls[other.theme].classList.add("theme-active");
      });
    }

    function updateReadoutConnector(ci, pairLinks) {
      readout.innerHTML = "";
      var t1 = themesById[ci.data.t1];
      var t2 = themesById[ci.data.t2];
      var col = isDarkMode(root) ? "#2698ba" : "#b509ac";
      var tag = h(
        "span",
        "rmap-readout-tag",
        ci.data.count + (ci.data.count === 1 ? " cross-stream link" : " cross-stream links")
      );
      tag.style.borderColor = col;
      tag.style.color = col;
      readout.appendChild(tag);
      readout.appendChild(
        h(
          "span",
          "rmap-readout-title",
          t1.code + " " + t1.name + "  ↔  " + t2.code + " " + t2.name
        )
      );
      if (pairLinks.length) {
        var sample = pairLinks[0];
        readout.appendChild(
          h(
            "span",
            "rmap-readout-meta",
            "e.g. " + sample.a.raw.short_title + " ↔ " + sample.b.raw.short_title
          )
        );
      }
    }

    function applyFocusConnector(ci) {
      clearFocusVisuals();
      var col = isDarkMode(root) ? "#2698ba" : "#b509ac";
      var t1 = ci.data.t1;
      var t2 = ci.data.t2;
      svg.classList.add("dim");
      ci.g.classList.add("conn-active");
      ci.path.style.stroke = col;
      ci.p1.style.fill = col;
      ci.p2.style.fill = col;
      ci.badgeBg.style.stroke = col;

      frameEls[t1].g.classList.add("theme-active");
      frameEls[t2].g.classList.add("theme-active");

      var pairLinks = [];
      links.forEach(function (l) {
        var match =
          (l.a.theme === t1 && l.b.theme === t2) ||
          (l.a.theme === t2 && l.b.theme === t1);
        if (match) {
          pairLinks.push(l);
          l.a.nodeEl.classList.add("on");
          l.b.nodeEl.classList.add("on");
        }
      });
      updateReadoutConnector(ci, pairLinks);
    }

    function applyFocusTheme(themeId) {
      clearFocusVisuals();
      var col = themeColor(themeId);
      svg.classList.add("dim");
      frameEls[themeId].g.classList.add("theme-active");
      frameEls[themeId].bg.style.stroke = col;
      laneLabelEls[themeId].classList.add("theme-active");
      laneCodeEls[themeId].classList.add("theme-active");

      connItems.forEach(function (ci) {
        if (ci.data.t1 === themeId || ci.data.t2 === themeId) {
          ci.g.classList.add("conn-active");
          ci.path.style.stroke = col;
          ci.p1.style.fill = col;
          ci.p2.style.fill = col;
          ci.badgeBg.style.stroke = col;
          var partner = ci.data.t1 === themeId ? ci.data.t2 : ci.data.t1;
          frameEls[partner].g.classList.add("theme-active");
        }
      });

      works.forEach(function (w) {
        if (w.theme === themeId) {
          w.nodeEl.classList.add("on");
        }
      });

      // In Atlas mode, corridor connectors carry the cross-stream view cleanly;
      // in Timeline mode (no corridor connectors), illuminate the stream's cross-lane arcs.
      links.forEach(function (l) {
        if (l.a.theme === themeId || l.b.theme === themeId) {
          l.a.nodeEl.classList.add("on");
          l.b.nodeEl.classList.add("on");
          if (mode === "timeline") {
            l.el.classList.add("on");
            l.el.style.stroke = col;
          }
        }
      });
    }

    function toggleThemeFocus(themeId) {
      if (focusedTheme === themeId) {
        focusedTheme = null;
        clearFocusVisuals();
      } else {
        closePopover(true);
        focusedTheme = themeId;
        applyFocusTheme(themeId);
      }
      renderStatusBanner();
    }

    function renderStatusBanner() {
      statusBanner.innerHTML = "";
      var hasActive = Boolean(focusedTheme || statusFilter);
      intro.hidden = hasActive;
      if (focusedTheme) {
        var t = themesById[focusedTheme];
        var pill = h("span", "rmap-status-pill");
        var marker = h("span", "rmap-conn-marker");
        marker.style.background = themeColor(t.id);
        pill.appendChild(marker);
        pill.appendChild(
          document.createTextNode(t.code + " · " + t.name + " (" + t.count + ")")
        );
        if (t.page_url) {
          pill.appendChild(document.createTextNode(" · "));
          var a = document.createElement("a");
          a.href = t.page_url;
          a.target = "_blank";
          a.rel = "noopener noreferrer";
          a.textContent = "Section ↗";
          a.style.color = "var(--rmap-accent)";
          a.style.textDecoration = "none";
          pill.appendChild(a);
        }
        var btn = h("button", null, "×");
        btn.type = "button";
        btn.setAttribute("aria-label", "Clear stream focus");
        btn.addEventListener("click", function () {
          focusedTheme = null;
          clearFocusVisuals();
          renderStatusBanner();
        });
        pill.appendChild(btn);
        statusBanner.appendChild(pill);
      }
      if (statusFilter) {
        var labels = {
          published: "Published only",
          working: "Preprints & active grants only",
          tool: "Open tools & datasets only",
        };
        var fpill = h("span", "rmap-status-pill");
        fpill.appendChild(
          document.createTextNode(labels[statusFilter] || statusFilter)
        );
        var fbtn = h("button", null, "×");
        fbtn.type = "button";
        fbtn.setAttribute("aria-label", "Clear type filter");
        fbtn.addEventListener("click", function () {
          setStatusFilter(null);
        });
        fpill.appendChild(fbtn);
        statusBanner.appendChild(fpill);
      }
    }

    function setStatusFilter(next) {
      statusFilter = statusFilter === next ? null : next;
      works.forEach(function (w) {
        var hidden = statusFilter !== null && w.status !== statusFilter;
        w.nodeEl.classList.toggle("filtered-out", hidden);
      });
      if (
        pinnedIdx !== -1 &&
        statusFilter !== null &&
        works[pinnedIdx].status !== statusFilter
      ) {
        closePopover();
      }
      legendBtns.forEach(function (item) {
        item.btn.classList.toggle("active", statusFilter === item.key);
        item.btn.setAttribute(
          "aria-pressed",
          statusFilter === item.key ? "true" : "false"
        );
      });
      renderStatusBanner();
    }

    // Popover rendering & smart placement
    function renderPopoverContent(w) {
      var raw = w.raw;
      var t = themesById[w.theme];
      var col = themeColor(w.theme);

      pop.style.borderTopColor = col;
      pop.innerHTML = "";

      var closeBtn = h("button", "rmap-pop-close", "×");
      closeBtn.type = "button";
      closeBtn.setAttribute("aria-label", "Close details");
      closeBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        closePopover();
      });
      pop.appendChild(closeBtn);

      var head = h("div", "rmap-pop-head" + (raw.thumb ? "" : " no-thumb"));

      if (raw.thumb) {
        var thumbWrap = h("div", "rmap-pop-thumb-wrap");
        var img = document.createElement("img");
        img.className = "rmap-pop-thumb";
        img.src = raw.thumb;
        img.alt = raw.short_title || raw.title;
        img.loading = "lazy";
        img.addEventListener("error", function () {
          thumbWrap.remove();
          head.classList.add("no-thumb");
        });
        thumbWrap.appendChild(img);
        head.appendChild(thumbWrap);
      }

      var info = h("div", "rmap-pop-info");
      var topMeta = h("div", "rmap-pop-meta-top");
      var themeTag = h(
        "span",
        "rmap-pop-theme",
        (t.code ? t.code + " · " : "") + t.name
      );
      themeTag.style.color = col;
      topMeta.appendChild(themeTag);
      if (raw.kind) {
        topMeta.appendChild(h("span", "rmap-pop-kind", raw.kind));
      }
      info.appendChild(topMeta);

      info.appendChild(h("h3", "rmap-pop-title", raw.title));

      var authorsEl = h("p", "rmap-pop-authors");
      formatAuthors(authorsEl, raw.authors, data.meta.highlight_author);
      info.appendChild(authorsEl);

      var venueText = raw.venue || "";
      var yearDisp = raw.year_display || raw.year;
      if (yearDisp) {
        venueText = venueText ? venueText + ", " + yearDisp : String(yearDisp);
      }
      if (venueText) {
        info.appendChild(h("p", "rmap-pop-venue", venueText));
      }

      head.appendChild(info);
      pop.appendChild(head);

      if (raw.summary) {
        pop.appendChild(h("p", "rmap-pop-summary", raw.summary));
      }

      if (raw.links && raw.links.length) {
        var linksRow = h("p", "rmap-pop-links");
        raw.links.forEach(function (lnk) {
          var a = document.createElement("a");
          a.href = lnk.url;
          a.target = "_blank";
          a.rel = "noopener noreferrer";
          a.textContent = lnk.label + " ↗";
          linksRow.appendChild(a);
        });
        pop.appendChild(linksRow);
      }

      // Connected lineage pills with chronological direction (← earlier, · same year, → later)
      if (w.neighbors.length) {
        var conn = h("div", "rmap-pop-connected");
        conn.appendChild(
          h(
            "div",
            "rmap-pop-connected-label",
            "Connected lineage (" + w.neighbors.length + ")"
          )
        );
        var list = h("div", "rmap-pop-connected-list");
        w.neighbors.slice(0, 8).forEach(function (nb) {
          var other = nb.work;
          var chip = h("button", "rmap-conn-chip");
          chip.type = "button";
          chip.title =
            other.raw.title +
            " (" +
            (other.raw.year_display || other.raw.year) +
            ")";

          var marker = h(
            "span",
            "rmap-conn-marker" + (other.status === "tool" ? " is-tool" : "")
          );
          marker.style.background = themeColor(other.theme);

          var arrow =
            other.raw.year < raw.year
              ? "←"
              : other.raw.year > raw.year
              ? "→"
              : "·";
          var dir = h("span", "rmap-conn-dir", arrow + other.raw.year);

          var txt = h(
            "span",
            "rmap-conn-text",
            other.raw.short_title || other.raw.title
          );
          chip.appendChild(marker);
          chip.appendChild(dir);
          chip.appendChild(txt);
          chip.addEventListener("click", function (e) {
            e.stopPropagation();
            if (statusFilter && other.status !== statusFilter) {
              setStatusFilter(null);
            }
            openPopover(other.idx);
          });
          list.appendChild(chip);
        });
        conn.appendChild(list);
        pop.appendChild(conn);
      }
    }

    function placePopover(w) {
      var wrapRect = wrap.getBoundingClientRect();
      var svgRect = svg.getBoundingClientRect();
      if (!svgRect.width) return;

      var scale = svgRect.width / W;
      var px = w.x * scale;
      var py = w.y * scale;
      var gap = 22 * scale + 10;

      pop.style.left = "0px";
      pop.style.top = "0px";
      var popW = pop.offsetWidth || 480;
      var popH = pop.offsetHeight || 260;

      var left, top;
      var spaceRight = wrapRect.width - (px + gap);
      var spaceLeft = px - gap;

      if (spaceRight >= popW) {
        left = px + gap;
        top = Math.max(
          8,
          Math.min(py - 56, Math.max(8, svgRect.height - popH - 8))
        );
      } else if (spaceLeft >= popW) {
        left = px - gap - popW;
        top = Math.max(
          8,
          Math.min(py - 56, Math.max(8, svgRect.height - popH - 8))
        );
      } else {
        left = Math.max(
          6,
          Math.min(px - popW * 0.5, wrapRect.width - popW - 6)
        );
        if (py + gap + popH <= svgRect.height - 6 || py < svgRect.height * 0.52) {
          top = Math.min(py + gap, Math.max(8, svgRect.height - popH - 8));
        } else {
          top = Math.max(8, py - gap - popH);
        }
      }

      pop.style.left = Math.round(left) + "px";
      pop.style.top = Math.round(top) + "px";
    }

    function openPopover(idx) {
      focusedTheme = null;
      pinnedIdx = idx;
      hideHoverLabel();
      var w = works[idx];
      applyFocusNode(idx);
      renderPopoverContent(w);
      updateReadout(w);
      pop.hidden = false;
      placePopover(w);
      renderStatusBanner();
    }

    function closePopover(keepTheme) {
      if (pinnedIdx === -1) return;
      pinnedIdx = -1;
      pop.hidden = true;
      updateReadout(null);
      if (document.activeElement && root.contains(document.activeElement)) {
        document.activeElement.blur();
      }
      if (!keepTheme && !focusedTheme) {
        clearFocusVisuals();
      } else if (focusedTheme) {
        applyFocusTheme(focusedTheme);
      }
    }

    // Morph between Atlas & Timeline
    function setMode(nextMode) {
      if (nextMode === mode) return;
      closePopover();
      hideHoverLabel();
      hoveredIdx = -1;
      mode = nextMode;

      svg.classList.toggle("time", mode === "timeline");
      viewAtlasBtn.classList.toggle("on", mode === "atlas");
      viewTimeBtn.classList.toggle("on", mode === "timeline");
      viewAtlasBtn.setAttribute(
        "aria-pressed",
        mode === "atlas" ? "true" : "false"
      );
      viewTimeBtn.setAttribute(
        "aria-pressed",
        mode === "timeline" ? "true" : "false"
      );

      if (morphAnim) {
        window.cancelAnimationFrame(morphAnim);
        morphAnim = null;
      }

      var starts = works.map(function (w) {
        return { x: w.x, y: w.y };
      });
      var targets = works.map(function (w) {
        return mode === "timeline"
          ? { x: w.tx, y: w.ty }
          : { x: w.ax, y: w.ay };
      });

      if (prefersReducedMotion()) {
        for (var i = 0; i < works.length; i++) {
          works[i].x = targets[i].x;
          works[i].y = targets[i].y;
          works[i].nodeEl.setAttribute(
            "transform",
            "translate(" +
              works[i].x.toFixed(2) +
              "," +
              works[i].y.toFixed(2) +
              ")"
          );
        }
        updateAllLinks();
        return;
      }

      var t0 = performance.now();
      function frame(now) {
        var u = Math.min(1, (now - t0) / MORPH_MS);
        var e = easeInOutCubic(u);
        for (var i = 0; i < works.length; i++) {
          var w = works[i];
          w.x = starts[i].x + (targets[i].x - starts[i].x) * e;
          w.y = starts[i].y + (targets[i].y - starts[i].y) * e;
          w.nodeEl.setAttribute(
            "transform",
            "translate(" + w.x.toFixed(2) + "," + w.y.toFixed(2) + ")"
          );
        }
        updateAllLinks();
        if (u < 1) {
          morphAnim = window.requestAnimationFrame(frame);
        } else {
          morphAnim = null;
        }
      }
      morphAnim = window.requestAnimationFrame(frame);
    }

    // Dismiss interactions
    svg.addEventListener("click", function () {
      if (pinnedIdx !== -1) {
        closePopover();
      } else if (focusedTheme) {
        focusedTheme = null;
        clearFocusVisuals();
        renderStatusBanner();
      }
    });

    document.addEventListener("click", function (e) {
      if (pinnedIdx !== -1 && !root.contains(e.target)) {
        closePopover();
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        if (pinnedIdx !== -1) closePopover();
        else if (focusedTheme) {
          focusedTheme = null;
          clearFocusVisuals();
          renderStatusBanner();
        }
      }
    });

    // Mobile list & grid
    function renderMobileList(themeId) {
      if (!themeId) {
        mobileList.hidden = true;
        mobileList.innerHTML = "";
        return;
      }
      var t = themesById[themeId];
      var items = works
        .filter(function (w) {
          return w.theme === themeId;
        })
        .sort(function (a, b) {
          return (b.raw.year || 0) - (a.raw.year || 0);
        });

      mobileList.innerHTML = "";
      var head = h("div", "rmap-mobile-list-head");
      var title = h(
        "h3",
        "rmap-mobile-list-title",
        (t.code ? t.code + " · " : "") + t.name + " (" + items.length + ")"
      );
      title.style.color = themeColor(t.id);
      var close = h("button", "rmap-pop-close", "×");
      close.style.position = "static";
      close.type = "button";
      close.addEventListener("click", function () {
        mobileThemeId = null;
        renderMobileGrid();
        renderMobileList(null);
      });
      head.appendChild(title);
      head.appendChild(close);
      mobileList.appendChild(head);

      items.forEach(function (w) {
        var card = h("div", "rmap-mobile-item");
        card.appendChild(h("h4", null, w.raw.title));
        card.appendChild(
          h(
            "p",
            null,
            w.raw.authors +
              " · " +
              (w.raw.venue || "") +
              " (" +
              (w.raw.year_display || w.raw.year) +
              ")"
          )
        );
        if (w.raw.summary) {
          card.appendChild(h("p", null, w.raw.summary));
        }
        if (w.raw.links && w.raw.links.length) {
          var row = h("div");
          w.raw.links.forEach(function (lnk) {
            var a = document.createElement("a");
            a.href = lnk.url;
            a.target = "_blank";
            a.rel = "noopener noreferrer";
            a.textContent = lnk.label + " ↗";
            row.appendChild(a);
          });
          card.appendChild(row);
        }
        mobileList.appendChild(card);
      });
      mobileList.hidden = false;
    }

    function renderMobileGrid() {
      mobileGrid.innerHTML = "";
      data.themes.forEach(function (t) {
        var col = themeColor(t.id);
        var btn = h(
          "button",
          "rmap-mobile-card-btn" + (mobileThemeId === t.id ? " active" : "")
        );
        btn.type = "button";
        btn.style.borderTopColor = col;

        var meta = h("div", "rmap-mobile-code");
        var cSpan = h("span", null, t.code || "");
        cSpan.style.color = col;
        var nSpan = h("span", null, t.count + " · " + t.frame.year_span);
        nSpan.style.color = "var(--rmap-muted)";
        meta.appendChild(cSpan);
        meta.appendChild(nSpan);

        var name = h("div", "rmap-mobile-name", t.name);
        btn.appendChild(meta);
        btn.appendChild(name);
        btn.addEventListener("click", function () {
          mobileThemeId = mobileThemeId === t.id ? null : t.id;
          renderMobileGrid();
          renderMobileList(mobileThemeId);
        });
        mobileGrid.appendChild(btn);
      });
    }

    window.addEventListener("resize", function () {
      if (pinnedIdx !== -1) placePopover(works[pinnedIdx]);
    });

    var observer = new MutationObserver(function () {
      applyColors();
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    if (root !== document.documentElement) {
      observer.observe(root, {
        attributes: true,
        attributeFilter: ["data-theme"],
      });
    }

    // Initial render
    updateReadout(null);
    applyColors();
    updateAllLinks();
  }

  function initAll() {
    var nodes = document.querySelectorAll("[data-research-map]");
    for (var i = 0; i < nodes.length; i++) {
      mountResearchMap(nodes[i], i);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll);
  } else {
    initAll();
  }
})();
