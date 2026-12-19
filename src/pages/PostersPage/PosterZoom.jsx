import { useLayoutEffect, useRef, useState } from "react";
import { Download, Maximize, Minus, Plus, X } from "lucide-react";
import { posters } from "./posters";

const timing = {
  duration: 680,
  easing: "cubic-bezier(.22,.65,.18,1)",
  fill: "both",
};

const move = (x, y, zoom) => `translate(${x}px, ${y}px) scale(${zoom})`;

const touchScreen = () => window.matchMedia("(pointer: coarse)").matches;

function cameraMove(source, frame, scroller, dialog) {
  const from = source.getBoundingClientRect();
  const to = frame.getBoundingClientRect();
  const room = scroller.getBoundingClientRect();
  const scale = to.width / from.width;
  frame.style.setProperty("--frame-scale", scale);
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return [];
  const dx = to.left - from.left;
  const dy = to.top - from.top;
  const mobile = touchScreen();
  const entrance = mobile ? { ...timing, duration: 320 } : timing;
  const wallX = dx - (from.left - room.left) * (scale - 1);
  const wallY = dy - (from.top - room.top) * (scale - 1);
  const animations = [
    frame.animate([{ transform: move(-dx, -dy, 1 / scale) }, { transform: "none" }], entrance),
    dialog
      .querySelector(".poster-zoom-background")
      .animate([{ opacity: 0 }, { opacity: 1 }], entrance),
    dialog.querySelector(".poster-zoom-tools").animate([{ opacity: 0 }, { opacity: 1 }], entrance),
  ];
  if (!mobile) {
    animations.push(
      scroller.animate([{ transform: "none" }, { transform: move(wallX, wallY, scale) }], timing)
    );
  }
  return animations;
}

const levels = [1, 1.5, 2, 3, 4, 6];

function Tool({ label, icon: Icon, ...props }) {
  return (
    <button type="button" aria-label={label} title={label} {...props}>
      <Icon size={18} aria-hidden="true" />
    </button>
  );
}

export default function PosterZoom({ index, source, scroller, onClose }) {
  const poster = posters[index];
  const dialogRef = useRef(null);
  const frameRef = useRef(null);
  const camera = useRef([]);
  const closing = useRef(false);
  const drag = useRef(null);
  const [level, setLevel] = useState(0);
  const anchor = useRef(null);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    camera.current = cameraMove(source, frameRef.current, scroller, dialog);
    return () => {
      camera.current.forEach((animation) => animation.cancel());
      dialog.close();
      if (closing.current) source.focus({ preventScroll: true });
    };
  }, [source, scroller]);

  const close = () => {
    if (closing.current) return;
    closing.current = true;
    if (!camera.current.length) {
      onClose();
      return;
    }

    const frame = frameRef.current;
    const dialog = dialogRef.current;
    const from = frame.getBoundingClientRect();
    const wallTransform = getComputedStyle(scroller).transform;
    const overlays = [
      dialog.querySelector(".poster-zoom-background"),
      dialog.querySelector(".poster-zoom-tools"),
    ];
    const opacity = getComputedStyle(overlays[0]).opacity;
    frame.getAnimations().forEach((animation) => animation.cancel());
    camera.current.forEach((animation) => animation.cancel());
    dialog.dataset.closing = "";
    const to = source.getBoundingClientRect();
    const width = frame.getBoundingClientRect().width;
    const at = (rect) => ({ transform: move(rect.left, rect.top, rect.width / width) });
    const mobile = touchScreen();
    const exit = {
      duration: mobile ? 220 : level ? 620 : 480,
      easing: "cubic-bezier(.32,0,.2,1)",
      fill: "both",
    };
    camera.current = [
      frame.animate([at(from), at(to)], exit),
      ...overlays.map((el) => el.animate([{ opacity }, { opacity: 0 }], exit)),
    ];
    if (!mobile) {
      camera.current.push(
        scroller.animate([{ transform: wallTransform }, { transform: "none" }], exit)
      );
    }
    camera.current[0].onfinish = onClose;
  };

  const zoom = (next, event) => {
    if (closing.current || !levels[next] || next === level) return;
    const frame = frameRef.current;
    if (touchScreen()) frame.getAnimations().forEach((animation) => animation.finish());
    const bounds = frame.getBoundingClientRect();
    const view = frame.parentElement.getBoundingClientRect();
    const { paddingTop, paddingBottom } = getComputedStyle(frame.parentElement);
    const x = event?.detail ? event.clientX : view.left + view.width / 2;
    const y = event?.detail
      ? event.clientY
      : view.top + (view.height + parseFloat(paddingTop) - parseFloat(paddingBottom)) / 2;
    anchor.current = { bounds, x, y };
    setLevel(next);
  };

  useLayoutEffect(() => {
    if (!anchor.current) return;
    const { bounds, x, y } = anchor.current;
    anchor.current = null;
    const frame = frameRef.current;
    frame.getAnimations().forEach((animation) => animation.finish());
    const view = frame.parentElement;
    const enlarged = frame.getBoundingClientRect();
    const scale = enlarged.width / bounds.width;
    view.scrollBy(
      enlarged.left + (x - bounds.left) * scale - x,
      enlarged.top + (y - bounds.top) * scale - y
    );
    if (camera.current.length && !touchScreen()) {
      const target = frame.getBoundingClientRect();
      const dx = bounds.left - target.left;
      const dy = bounds.top - target.top;
      frame.animate([{ transform: move(dx, dy, 1 / scale) }, { transform: "none" }], {
        duration: 320,
        easing: timing.easing,
      });
    }
  }, [level]);

  const startPan = (event) => {
    if (!event.isPrimary) return;
    drag.current = null;
    if (!level || event.button !== 0) return;
    const view = event.currentTarget.parentElement;
    drag.current = {
      x: event.clientX,
      y: event.clientY,
      left: view.scrollLeft,
      top: view.scrollTop,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const pan = (event) => {
    const start = drag.current;
    if (!start || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const dx = start.x - event.clientX;
    const dy = start.y - event.clientY;
    if (!start.moved && Math.hypot(dx, dy) < 4) return;
    start.moved = true;
    event.currentTarget.parentElement.scrollTo(start.left + dx, start.top + dy);
  };

  const handleKey = (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    switch (event.key) {
      case "+":
      case "=":
        zoom(level + 1);
        break;
      case "-":
        zoom(level - 1);
        break;
      case "0":
        zoom(0);
        break;
      default:
        return;
    }
    event.preventDefault();
  };

  return (
    <dialog
      ref={dialogRef}
      className="poster-zoom"
      style={{ "--ratio": poster.width / poster.height, "--zoom": levels[level] }}
      data-magnified={level > 0}
      aria-label={poster.title}
      data-lenis-prevent=""
      onKeyDown={handleKey}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <div className="poster-zoom-tools" role="group" aria-label="Poster controls">
        <Tool icon={Minus} label="Zoom out" disabled={!level} onClick={() => zoom(level - 1)} />
        <Tool icon={Maximize} label="Fit poster" onClick={() => zoom(0)} />
        <Tool
          icon={Plus}
          label="Zoom in"
          disabled={level === levels.length - 1}
          onClick={() => zoom(level + 1)}
        />
        <span className="poster-tool-divider" />
        <a href={poster.pdf} download aria-label="Download PDF" title="Download PDF">
          <Download size={17} aria-hidden="true" />
        </a>
        <Tool icon={X} label="Close poster" onClick={close} />
      </div>
      <button
        className="poster-zoom-background"
        type="button"
        tabIndex={-1}
        onClick={close}
        aria-label="Return to gallery"
      />
      <div className="poster-zoom-view">
        <button
          ref={frameRef}
          type="button"
          className="poster-zoom-print poster-wood"
          aria-label="Magnify poster"
          aria-pressed={level > 0}
          onPointerDown={startPan}
          onPointerMove={pan}
          onClick={(event) => {
            if (event.detail && drag.current?.moved) return;
            if (event.detail && level && touchScreen()) return;
            zoom(level ? 0 : 3, event);
          }}
        >
          <img
            src={poster.image}
            width={poster.width}
            height={poster.height}
            alt={poster.title}
            draggable={false}
          />
        </button>
      </div>
    </dialog>
  );
}
