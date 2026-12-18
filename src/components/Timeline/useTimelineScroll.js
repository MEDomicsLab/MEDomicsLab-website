import { useCallback, useEffect, useRef } from "react";

const WHEEL_LERP = 0.14;

export default function useTimelineScroll(
  scrollerRef,
  { locked = false, wheelRef = scrollerRef, smooth = false } = {}
) {
  const glide = useRef({ target: 0, frame: 0 });
  const lockedRef = useRef(locked);
  lockedRef.current = locked;

  const scrollTo = useCallback(
    (x, { immediate = false, wheel = false, drag = false } = {}) => {
      const scroller = scrollerRef.current;
      if (!scroller) return;
      const state = glide.current;
      const max = scroller.scrollWidth - scroller.clientWidth;
      state.target = Math.max(0, Math.min(max, x));
      const instant = immediate || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (instant) {
        cancelAnimationFrame(state.frame);
        state.frame = 0;
        scroller.scrollLeft = state.target;
        return;
      }
      state.rate = smooth && !wheel ? (drag ? 28 : 9) : 0;
      if (state.frame) return;
      let position = scroller.scrollLeft;
      let velocity = 0;
      let last = performance.now();
      const step = (now) => {
        const distance = position - state.target;
        const dt = Math.max(0, now - last) / 1000;
        last = now;
        if (state.rate) {
          const decay = Math.exp(-state.rate * dt);
          const slope = velocity + state.rate * distance;
          position = state.target + (distance + slope * dt) * decay;
          velocity = (velocity - state.rate * slope * dt) * decay;
        } else {
          velocity = 0;
          position -= distance * WHEEL_LERP;
        }
        if (Math.abs(state.target - position) < 0.5 && Math.abs(velocity) < 8) {
          scroller.scrollLeft = state.target;
          state.frame = 0;
          return;
        }
        scroller.scrollLeft = position;
        state.frame = requestAnimationFrame(step);
      };
      state.frame = requestAnimationFrame(step);
    },
    [scrollerRef, smooth]
  );

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return undefined;
    const state = glide.current;
    const onWheel = (event) => {
      if (event.ctrlKey || lockedRef.current || window.scrollY > 1) return;
      const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY);
      const unit = event.deltaMode === 1 ? 32 : event.deltaMode === 2 ? scroller.clientWidth : 1;
      const delta = (horizontal ? event.deltaX : event.deltaY) * unit;
      const max = scroller.scrollWidth - scroller.clientWidth;
      if (!state.frame) state.target = scroller.scrollLeft;
      if (!delta || (delta > 0 && state.target >= max - 1) || (delta < 0 && state.target <= 1)) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      scrollTo(state.target + delta, { wheel: true });
    };
    const surface = wheelRef.current;
    surface.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      surface.removeEventListener("wheel", onWheel);
      cancelAnimationFrame(state.frame);
      state.frame = 0;
    };
  }, [scrollerRef, scrollTo, wheelRef]);

  return scrollTo;
}
