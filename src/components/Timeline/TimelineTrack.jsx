import { useEffect, useRef } from "react";
import { motion, useSpring } from "framer-motion";
import "./Timeline.css";

const SPRING = { type: "spring", stiffness: 200, damping: 16 };

export default function TimelineTrack({
  scrollerRef,
  scrollTo,
  layoutKey,
  controls,
  label,
  onKeyDown,
  minThumb = 84,
  smoothDrag = false,
  children,
}) {
  const trackRef = useRef(null);
  const thumbRef = useRef(null);
  const metrics = useRef({ max: 0, free: 0 });
  const drag = useRef(null);
  const width = useSpring(minThumb, SPRING);
  const x = useSpring(0, SPRING);
  const settled = useRef(false);

  useEffect(() => {
    const scroller = scrollerRef.current;
    const track = trackRef.current;
    if (!scroller || !track) return undefined;
    const measure = () => {
      const max = Math.max(0, scroller.scrollWidth - scroller.clientWidth);
      const visible = scroller.scrollWidth
        ? Math.min(1, scroller.clientWidth / scroller.scrollWidth)
        : 1;
      const ratio = track.clientWidth
        ? Math.min(1, Math.max(visible, minThumb / track.clientWidth))
        : visible;
      const free = track.clientWidth * (1 - ratio);
      const progress = max > 0 ? scroller.scrollLeft / max : 0;
      metrics.current = { max, free };
      thumbRef.current?.setAttribute("aria-valuenow", String(Math.round(progress * 100)));
      if (!settled.current && track.clientWidth > 0) {
        settled.current = true;
        width.jump(ratio * track.clientWidth);
        x.jump(progress * free);
      } else {
        width.set(ratio * track.clientWidth);
        if (smoothDrag) x.jump(progress * free);
        else x.set(progress * free);
      }
    };
    measure();
    scroller.addEventListener("scroll", measure, { passive: true });
    const observer = new ResizeObserver(measure);
    observer.observe(scroller);
    observer.observe(track);
    if (scroller.firstElementChild) observer.observe(scroller.firstElementChild);
    return () => {
      scroller.removeEventListener("scroll", measure);
      observer.disconnect();
    };
  }, [scrollerRef, layoutKey, minThumb, width, x, smoothDrag]);

  const startDrag = (event) => {
    if (event.button !== 0) return;
    const scroller = scrollerRef.current;
    const { max, free } = metrics.current;
    if (!scroller || max <= 0 || free <= 0) return;
    drag.current = { pointer: event.clientX, scroll: scroller.scrollLeft, perPixel: max / free };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const moveDrag = (event) => {
    if (!drag.current) return;
    const { pointer, scroll, perPixel } = drag.current;
    scrollTo(scroll + (event.clientX - pointer) * perPixel, {
      immediate: !smoothDrag,
      drag: smoothDrag,
    });
  };
  const endDrag = () => {
    drag.current = null;
  };
  return (
    <div ref={trackRef} className="evcal-bar-track">
      <motion.div
        className="evcal-bar-thumb"
        style={{ x, width }}
        role="scrollbar"
        aria-controls={controls}
        aria-orientation="horizontal"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={0}
        ref={thumbRef}
        tabIndex={0}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={onKeyDown}
      >
        <div className="evcal-bar-handle">{children}</div>
      </motion.div>
    </div>
  );
}
