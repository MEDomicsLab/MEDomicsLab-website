import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import homeData from "../../data/home.json";
import WavyFrame from "../../components/WavyFrame/WavyFrame.jsx";
import { postcardSignature } from "./postcardSignature.js";
import ExpandedPostcard from "./ExpandedPostcard.jsx";

const WIDTH = 1500;
const HEIGHT = 1000;
const FONT = '"PPnMTL"';
const FOOTER_FONT = `400 32px ${FONT}`;
const { front: frontData, back: backData } = homeData.sections.postcards;
const TILT_DEGREES = 1;
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });

function grain(ctx, strength) {
  let seed = 41;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < 120000; i += 1) {
    ctx.fillStyle =
      random() > 0.5 ? `rgba(255,255,255,${0.11 * strength})` : `rgba(30,25,15,${0.08 * strength})`;
    const size = random() * 2.5 + 0.5;
    ctx.fillRect(random() * WIDTH, random() * HEIGHT, size, size);
  }
}

function drawLines(ctx, text, x, y, maxWidth, lineHeight) {
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      ctx.fillText(line, x, y);
      y += lineHeight;
      line = word;
    } else line = next;
  }
  ctx.fillText(line, x, y);
}

function paint(canvas, draw, grainStrength = 1) {
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, WIDTH, HEIGHT, 24);
  ctx.clip();
  draw(ctx);
  grain(ctx, grainStrength);
  ctx.restore();
  return ctx;
}

function drawFront(ctx, photo, whiteLogo) {
  ctx.drawImage(photo, 0, 0, WIDTH, HEIGHT);
  const gradient = ctx.createLinearGradient(0, 0, 0, 470);
  gradient.addColorStop(0, "rgba(0,0,0,.62)");
  gradient.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = "#f0e7d4";
  ctx.font = `400 76px ${FONT}`;
  ctx.fillText(frontData.headingLines[0], 55, 105);
  ctx.fillText(frontData.headingLines[1], 55, 180);
  ctx.font = `400 92px ${FONT}`;
  ctx.fillText(homeData.brand.name, 440, 125);
  ctx.fillRect(440 + ctx.measureText(homeData.brand.name).width + 34, 47, 2, 142);
  ctx.drawImage(whiteLogo, 1235, 44, 155, 150);
  ctx.fillStyle = "rgba(0,0,0,.58)";
  ctx.fillRect(0, 908, WIDTH, 92);
  ctx.fillStyle = "#f0e7d4";
  ctx.font = FOOTER_FONT;
  ctx.fillText(frontData.dateAndLocation, 55, 962);
  ctx.textAlign = "right";
  ctx.fillText(frontData.universities, WIDTH - 55, 962);
}

function drawBack(ctx, mission, whiteLogo, bluePaper, paperGrain) {
  ctx.fillStyle = "#f0e7d4";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = "#25251f";
  ctx.font = `400 28px ${FONT}`;
  ctx.fillText(backData.sender, 58, 80);
  ctx.save();
  ctx.beginPath();
  ctx.rect(1190, 55, 235, 260);
  ctx.clip();
  const ratio = Math.max(235 / bluePaper.width, 260 / bluePaper.height);
  ctx.drawImage(
    bluePaper,
    1190 + (235 - bluePaper.width * ratio) / 2,
    55,
    bluePaper.width * ratio,
    bluePaper.height * ratio
  );
  ctx.fillStyle = "rgba(0,61,165,0.48)";
  ctx.fillRect(1190, 55, 235, 260);
  ctx.globalCompositeOperation = "soft-light";
  ctx.drawImage(paperGrain, 1190, 55, 235, 260);
  ctx.restore();
  ctx.strokeStyle = "#1a1a1a";
  ctx.setLineDash([3, 8]);
  ctx.lineWidth = 2;
  ctx.strokeRect(1177, 42, 261, 286);
  ctx.setLineDash([]);
  ctx.drawImage(whiteLogo, 1220, 104, 175, 170);
  ctx.fillStyle = "#ffffff";
  ctx.font = `400 21px ${FONT}`;
  ctx.fillText(homeData.brand.name, 1210, 85);
  ctx.fillStyle = "#1a1a1a";
  ctx.font = `400 34px ${FONT}`;
  ctx.fillText(backData.missionHeading, 60, 290);
  ctx.font = `400 66px ${FONT}`;
  drawLines(ctx, mission, 60, 405, 1260, 75);
  ctx.strokeStyle = "#989386";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(58, 904);
  ctx.lineTo(1442, 904);
  ctx.stroke();
  ctx.font = FOOTER_FONT;
  ctx.fillText(backData.vision, 58, 958);
}

function rollingFooter(ctx) {
  const words = backData.footerWords;
  const paper = ctx.getImageData(1120, 922, 325, 58);
  let lastFrame = "";
  return (elapsed) => {
    const wordIndex = Math.floor(elapsed / 3000) % words.length;
    const transition = Math.max(0, ((elapsed % 3000) - 2350) / 650);
    const frameKey = transition === 0 ? `${wordIndex}` : `${elapsed}`;
    if (frameKey === lastFrame) return false;
    lastFrame = frameKey;
    ctx.putImageData(paper, 1120, 922);
    ctx.save();
    ctx.beginPath();
    ctx.rect(1120, 922, 325, 58);
    ctx.clip();
    ctx.fillStyle = "#1a1a1a";
    ctx.font = FOOTER_FONT;
    ctx.textAlign = "left";
    const drawWord = (word, incoming) => {
      let x = 1442 - ctx.measureText(word).width;
      [...word].forEach((letter, index) => {
        const progress = Math.min(1, Math.max(0, (transition - index * 0.025) / 0.7));
        const eased = 1 - (1 - progress) ** 3;
        const scale = incoming ? Math.sin((eased * Math.PI) / 2) : Math.cos((eased * Math.PI) / 2);
        ctx.save();
        ctx.translate(x, 958 + (incoming ? 25 * (1 - eased) : -25 * eased));
        ctx.scale(1, scale);
        ctx.globalAlpha = scale;
        ctx.fillText(letter, 0, 0);
        ctx.restore();
        x += ctx.measureText(letter).width;
      });
    };
    drawWord(words[wordIndex], false);
    if (transition > 0) drawWord(words[(wordIndex + 1) % words.length], true);
    ctx.restore();
    return true;
  };
}

function PostcardSide({
  children,
  label,
  motion,
  capsule,
  onOpen,
  disabled,
  expanded,
  wavy = false,
}) {
  const tilt = useRef(null);
  const move = (event) => {
    if (event.pointerType === "mouse" && !disabled && !expanded) {
      capsule.current?.style.setProperty("--cx", `${event.clientX}px`);
      capsule.current?.style.setProperty("--cy", `${event.clientY}px`);
      capsule.current?.classList.add("is-shown");
    }
    if (!motion.current || event.pointerType === "touch") return;
    const rect = tilt.current.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    tilt.current.style.transform = `perspective(500px) rotateX(${(y * 2 * TILT_DEGREES).toFixed(3)}deg) rotateY(${(-x * 2 * TILT_DEGREES).toFixed(3)}deg)`;
  };
  const reset = () => {
    capsule.current?.classList.remove("is-shown");
    tilt.current.style.transform = "";
  };
  return (
    <button
      ref={tilt}
      type="button"
      className="neue-postcard-side"
      disabled={disabled}
      aria-label={`Open postcard. ${label}`}
      aria-haspopup="dialog"
      aria-expanded={expanded}
      onClick={() => {
        reset();
        onOpen();
      }}
      onPointerMove={move}
      onPointerLeave={reset}
      onPointerCancel={reset}
    >
      {wavy ? (
        <WavyFrame as="span" className="neue-postcard-surface">
          {children}
        </WavyFrame>
      ) : (
        <span className="neue-postcard-surface">{children}</span>
      )}
    </button>
  );
}

export default function LabPostcard({ paused, mission }) {
  const front = useRef(null);
  const back = useRef(null);
  const motion = useRef(false);
  const capsule = useRef(null);
  const expandedCanvas = useRef(null);
  const signature = useRef(null);
  const expandedSide = useRef(null);
  const updatePlayback = useRef(null);
  const [ready, setReady] = useState(false);
  const [expanded, setExpanded] = useState(null);
  const dismiss = useCallback(() => setExpanded(null), []);
  const frontLabel = `${frontData.headingLines.join(" ")} ${homeData.brand.name}. ${frontData.photoDescription} ${frontData.dateAndLocation}. ${frontData.universities}.`;
  const backLabel = `${backData.sender}. ${backData.missionHeading}. ${mission} Signed ${homeData.brand.name}. ${backData.vision} ${backData.footerWords.join(". ")}.`;

  const open = (side) => {
    if (side === "back") signature.current?.(0, false);
    setExpanded({
      initialSide: side,
      side,
      front: { source: front.current.closest("button"), canvas: front.current, label: frontLabel },
      back: { source: back.current.closest("button"), canvas: back.current, label: backLabel },
    });
  };

  const navigate = (side) => {
    if (side === "back") signature.current?.(0, false);
    setExpanded((current) => ({ ...current, side }));
  };

  useEffect(() => {
    expandedSide.current = expanded?.side;
    updatePlayback.current?.();
  }, [expanded?.side]);

  useEffect(() => {
    const reducedMotion = window.matchMedia(REDUCED_MOTION_QUERY);
    const update = () => {
      motion.current = !paused && !reducedMotion.matches;
    };
    update();
    reducedMotion.addEventListener("change", update);
    return () => reducedMotion.removeEventListener("change", update);
  }, [paused]);

  useEffect(() => {
    let cancelled = false;
    let frame = 0;
    let observer;

    async function setup() {
      await document.fonts.load(`400 60px ${FONT}`);
      const [photo, whiteLogo, bluePaper, paperGrain] = await Promise.all([
        loadImage(frontData.photo),
        loadImage(homeData.brand.lightLogoUrl),
        loadImage(backData.stampTexture),
        loadImage(backData.paperTexture),
      ]);
      if (cancelled) return;
      paint(front.current, (ctx) => drawFront(ctx, photo, whiteLogo), 0.3);
      const backContext = paint(back.current, (ctx) =>
        drawBack(ctx, mission, whiteLogo, bluePaper, paperGrain)
      );
      const drawFooter = rollingFooter(backContext);
      const sign = postcardSignature(backContext);
      signature.current = sign;
      sign(0, motion.current);
      drawFooter(0);
      setReady(true);

      let elapsed = 0;
      let previous = null;
      let visible = false;
      const tick = (time) => {
        if (previous !== null && motion.current) elapsed += Math.min(time - previous, 100);
        previous = time;
        sign(elapsed, motion.current);
        if (drawFooter(elapsed) && expandedCanvas.current?.dataset.side === "back") {
          expandedCanvas.current.getContext("2d").drawImage(back.current, 0, 0);
        }
        frame = requestAnimationFrame(tick);
      };
      updatePlayback.current = () => {
        if (visible || expandedSide.current === "back") {
          if (!frame) frame = requestAnimationFrame(tick);
        } else {
          cancelAnimationFrame(frame);
          frame = 0;
          previous = null;
        }
      };
      const threshold = 0.8;
      observer = new IntersectionObserver(
        ([entry]) => {
          visible = entry.intersectionRatio >= threshold;
          updatePlayback.current();
        },
        { threshold }
      );
      observer.observe(back.current);
    }
    setup().catch(() => {});
    return () => {
      cancelled = true;
      signature.current = null;
      updatePlayback.current = null;
      cancelAnimationFrame(frame);
      observer?.disconnect();
    };
  }, [mission]);

  return (
    <div className={`neue-postcard ${ready ? "is-ready" : ""}`}>
      <PostcardSide
        motion={motion}
        capsule={capsule}
        label={frontLabel}
        disabled={!ready}
        expanded={expanded?.side === "front"}
        onOpen={() => open("front")}
      >
        <canvas ref={front} width={WIDTH} height={HEIGHT} />
      </PostcardSide>
      <PostcardSide
        motion={motion}
        capsule={capsule}
        wavy
        label={backLabel}
        disabled={!ready}
        expanded={expanded?.side === "back"}
        onOpen={() => open("back")}
      >
        <canvas ref={back} width={WIDTH} height={HEIGHT} />
      </PostcardSide>
      {ready &&
        createPortal(
          <span ref={capsule} className="neue-postcard-capsule" aria-hidden="true">
            <svg viewBox="0 0 12 12">
              <path d="M6 1.5v9M1.5 6h9" />
            </svg>
            Open postcard
          </span>,
          document.body
        )}
      {expanded && (
        <ExpandedPostcard
          postcard={expanded}
          motion={motion}
          canvasRef={expandedCanvas}
          onDismiss={dismiss}
          onNavigate={navigate}
        />
      )}
    </div>
  );
}
