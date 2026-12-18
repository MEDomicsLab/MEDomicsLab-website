const strokes = [
  // M
  "M3 65 C9 44 32 7 38 9 C44 11 25 66 22 81 C32 58 65 6 70 11 C73 14 53 65 53 77 C66 53 97 5 103 9 C108 13 76 76 84 81 Q89 83 101 70",
  // E
  "M145 23 C164 -5 103 16 117 40 Q120 45 137 42 C107 46 90 82 114 81 Q128 81 150 65",
  // D
  "M178 22 Q167 50 153 79",
  "M144 32 C153 9 221 -6 207 36 C199 63 164 86 146 81 C132 77 162 69 188 74 Q199 76 212 62",
  // omics
  "M229 52 C216 47 198 82 214 78 C228 75 239 47 226 54 C221 58 230 71 249 54 L239 77 C247 65 268 40 260 62 L254 76 C269 55 284 42 275 64 C265 87 282 75 298 52 C283 81 291 82 311 62",
  "M331 58 C341 42 315 52 310 69 C305 86 331 73 348 50 C342 61 360 71 341 78 C331 80 329 74 344 74 Q357 77 377 61",
  "M301 39 l2 -3",
  // Lab
  "M368 54 C392 49 424 -3 404 8 C387 18 386 64 362 81 C376 62 392 92 410 68",
  "M434 57 C429 41 400 66 409 76 C414 81 431 62 437 51 C419 94 448 70 463 42 C490 -9 461 19 453 52 L445 77 C468 44 484 50 464 72 C446 87 449 67 463 72 Q477 76 494 60",
  "M490 91 C425 80 313 88 241 102",
];

export function postcardSignature(ctx) {
  let total = 0;
  const paths = strokes.map((d) => {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", d);
    const start = total;
    total += path.getTotalLength();
    return { path: new Path2D(d), start };
  });
  let paper = ctx.getImageData(860, 708, 570, 184);

  return (elapsed, motion) => {
    if (!paper) return;
    const progress = motion ? Math.min(elapsed / 1900, 1) : 1;
    ctx.putImageData(paper, 860, 708);
    ctx.save();
    ctx.translate(885, 763);
    ctx.rotate(-0.075);
    ctx.scale(1.06, 1.06);
    ctx.strokeStyle = "#153e78";
    ctx.lineWidth = 4.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const { path, start } of paths) {
      const length = progress * total - start;
      if (length <= 0) break;
      ctx.setLineDash([length, total]);
      ctx.stroke(path);
    }
    ctx.restore();
    if (progress === 1) paper = null;
  };
}
