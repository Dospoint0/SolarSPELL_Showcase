// Orthographic projection. Each circular part is plotted as a family of ellipses.
export function drawSchematic() {
  const d3 = window.d3;
  const svg = d3.select("#machine");
  const ink = "#374036",
    paper = "#e8eadc",
    graphite = "#afb6a1";
  const cx = 224,
    tilt = 0.305,
    tau = Math.PI * 2;
  const plot = d3.line();
  let spread = 1,
    collapsed = false;
  function ellipse(g, x, y, rx, ry, fill, stroke = ink, width = 1) {
    return g
      .append("ellipse")
      .attr("cx", x)
      .attr("cy", y)
      .attr("rx", rx)
      .attr("ry", ry)
      .attr("fill", fill)
      .attr("stroke", stroke)
      .attr("stroke-width", width);
  }
  function line(g, points, color = ink, width = 1, dash) {
    return g
      .append("path")
      .attr("d", plot(points))
      .attr("fill", "none")
      .attr("stroke", color)
      .attr("stroke-width", width)
      .attr("stroke-dasharray", dash || null);
  }
  function point(y, r, a) {
    return [cx + r * Math.cos(a), y + tilt * r * Math.sin(a)];
  }
  function arc(y, r, start = 0, end = Math.PI) {
    return d3
      .range(65)
      .map((i) => point(y, r, start + ((end - start) * i) / 64));
  }
  function drum(g, y, r, h, top, wall, spacing = 3.5) {
    const face = [...arc(y, r), ...arc(y + h, r).reverse()];
    g.append("path")
      .attr("d", plot(face) + "Z")
      .attr("fill", wall)
      .attr("stroke", ink)
      .attr("stroke-width", 1.35);
    for (let x = -r + 1; x < r; x += spacing) {
      const off = tilt * Math.sqrt(r * r - x * x);
      line(
        g,
        [
          [cx + x, y + off + 1],
          [cx + x, y + off + h - 1],
        ],
        ink,
        0.55,
      );
    }
    ellipse(g, cx, y, r, r * tilt, top, ink, 1.35);
  }
  function ticks(g, y, r, n, longEvery, color = ink) {
    for (let i = 0; i < n; i++) {
      const a = (i * tau) / n;
      line(
        g,
        [point(y, r, a), point(y, r - (i % longEvery === 0 ? 7 : 3.5), a)],
        color,
        i % longEvery === 0 ? 1 : 0.65,
      );
    }
  }
  function screws(g, y, r, number) {
    for (let i = 0; i < number; i++) {
      const [x, v] = point(y, r, ((i + 0.5) * tau) / number);
      ellipse(g, x, v, 3.2, 1.55, "#dfe2d2", ink, 0.8);
      line(
        g,
        [
          [x - 1.7, v + 0.55],
          [x + 1.7, v - 0.55],
        ],
        ink,
        0.7,
      );
    }
  }
  function plateSlot(g, y, v, length) {
    // Map a rectangular form control onto the sloping top plane.
    function iso(x, z) {
      return [cx + 0.865 * x - 0.5 * z, y + tilt * (0.5 * x + 0.865 * z)];
    }
    const corners = [
      [-length / 2, v - 5],
      [length / 2, v - 5],
      [length / 2, v + 5],
      [-length / 2, v + 5],
    ];
    g.append("path")
      .attr("d", plot(corners.map((p) => iso(...p))) + "Z")
      .attr("fill", "#c8cebb")
      .attr("stroke", ink);
    line(
      g,
      [iso(-length / 2 + 2, v + 1), iso(length / 2 - 1, v + 1)],
      "#77816c",
      0.8,
    );
    line(
      g,
      [iso(length / 2 - 13, v - 5), iso(length / 2 - 13, v + 5)],
      ink,
      0.8,
    );
  }
  function label(g, y, anchor, tag, title) {
    const tx = 405;
    line(g, [anchor, [377, y], [tx - 8, y]], "var(--muted)", 0.8);
    ellipse(g, anchor[0], anchor[1], 2.4, 2.4, ink, ink, 0.5);
    g.append("text")
      .attr("x", tx)
      .attr("y", y - 2)
      .attr("fill", "var(--muted)")
      .attr("font-family", "monospace")
      .attr("font-size", 10)
      .attr("letter-spacing", 1)
      .text(tag);
    g.append("text")
      .attr("x", tx)
      .attr("y", y + 15)
      .attr("fill", "var(--ink)")
      .attr("font-family", "Inter, sans-serif")
      .attr("font-size", 14)
      .attr("font-weight", 550)
      .text(title);
  }
  function render() {
    svg.selectAll("*").remove();
    const g = svg.append("g");
    const top = 142 - 68 * spread,
      middle = 176 - 13 * spread,
      base = 213 + 27 * spread;
    const grid = "#929b88";
    line(
      g,
      [
        [cx, 12],
        [cx, 318],
      ],
      grid,
      0.8,
      "9 3 2 3",
    );
    for (const x of [cx - 82, cx + 82])
      line(
        g,
        [
          [x, top],
          [x, base + 30],
        ],
        grid,
        0.75,
        "4 4",
      );
    line(
      g,
      [
        [50, 284],
        [363, 284],
      ],
      grid,
      0.6,
      "8 4 2 4",
    );
    // Datum scale and registration marks stay fixed when the assembly closes.
    line(
      g,
      [
        [33, 45],
        [33, 277],
      ],
      grid,
      0.7,
    );
    for (let i = 0; i <= 23; i++)
      line(
        g,
        [
          [33, 45 + 10 * i],
          [33 + (i % 5 === 0 ? 9 : 4), 45 + 10 * i],
        ],
        grid,
        0.7,
      );
    for (const [x, y] of [
      [61, 29],
      [375, 302],
    ]) {
      line(
        g,
        [
          [x - 5, y],
          [x + 5, y],
        ],
        grid,
        0.8,
      );
      line(
        g,
        [
          [x, y - 5],
          [x, y + 5],
        ],
        grid,
        0.8,
      );
    }
    ellipse(g, cx, base + 27, 125, 125 * tilt, "none", grid, 0.65).attr(
      "stroke-dasharray",
      "4 4",
    );
    drum(g, base + 18, 121, 7, paper, graphite, 2.6);
    drum(g, base + 8, 116, 11, paper, "#b7bda8", 3);
    drum(g, base, 121, 9, "#dce1cd", graphite, 3.5);
    ellipse(g, cx, base, 107, 107 * tilt, "none", ink, 0.9);
    ellipse(g, cx, base, 86, 86 * tilt, "#ced5bf", ink, 1);
    for (let z = -60; z <= 60; z += 12) {
      for (let x = -70; x <= 70; x += 15) {
        if (x * x + z * z < 69 * 69)
          ellipse(
            g,
            cx + x + (z % 24 === 0 ? 3 : 0),
            base + z * tilt,
            2.9,
            1.15,
            ink,
            "none",
          );
      }
    }
    screws(g, base, 101, 10);
    drum(g, middle + 5, 113, 18, "#d88150", "#ce7248", 2.4);
    drum(g, middle, 119, 6, "#eaa072", "#d2875f", 3);
    ticks(g, middle, 116, 90, 5, "#784b32");
    ellipse(g, cx, middle, 99, 99 * tilt, "none", "#724d36", 0.9);
    ellipse(g, cx, middle, 84, 84 * tilt, "#dfa078", "#794e36", 0.9);
    for (let i = 0; i < 3; i++)
      ellipse(
        g,
        cx,
        middle,
        53 + i * 9,
        (53 + i * 9) * tilt,
        "none",
        "#956644",
        0.75,
      );
    screws(g, middle, 91, 8);
    drum(g, top + 8, 111, 9, paper, graphite, 2.7);
    drum(g, top, 122, 9, "#e4e8d7", "#bdc5b0", 2.5);
    ticks(g, top, 119, 120, 5);
    ellipse(g, cx, top, 104, 104 * tilt, "none", ink, 0.8);
    ellipse(g, cx, top, 87, 87 * tilt, "#eef0e4", ink, 1.15);
    ellipse(g, cx, top, 82, 82 * tilt, "none", "#8b9582", 0.8);
    screws(g, top, 96, 10);
    for (const v of [-29, 0, 29]) plateSlot(g, top, v, 92);
    label(g, top - 14, point(top, 111, -0.36), "OUTPUT", "Search filters");
    label(
      g,
      middle - 7,
      point(middle + 9, 115, 0.13),
      "DISCOVERY",
      "Rust handler",
    );
    label(
      g,
      base + 18,
      point(base + 13, 116, 0.36),
      "SOURCE",
      "SQLite catalog",
    );
  }
  render();
  const btn = document.querySelector("#assembly");
  btn.addEventListener("click", () => {
    collapsed = !collapsed;
    btn.setAttribute("aria-pressed", String(collapsed));
    btn.querySelector("span").textContent = collapsed
      ? "Explode layers"
      : "Collapse layers";
    const dest = collapsed ? 0 : 1;
    svg.interrupt();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      spread = dest;
      render();
      return;
    }
    svg
      .transition()
      .duration(530)
      .ease(d3.easeCubicInOut)
      .tween("spacing", () => {
        const interp = d3.interpolateNumber(spread, dest);
        return (t) => {
          spread = interp(t);
          render();
        };
      });
  });
}
