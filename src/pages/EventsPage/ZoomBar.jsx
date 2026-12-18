import TimelineTrack from "../../components/Timeline/TimelineTrack.jsx";
import { motion } from "framer-motion";
import { ZOOM_LEVELS } from "./eventsCalendar";

const SPRING = { type: "spring", stiffness: 200, damping: 16 };

const MinusIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" aria-hidden="true">
    <path
      d="M 0 6 C 0 5.586 0.336 5.25 0.75 5.25 L 11.25 5.25 C 11.664 5.25 12 5.586 12 6 L 12 6 C 12 6.414 11.664 6.75 11.25 6.75 L 0.75 6.75 C 0.336 6.75 0 6.414 0 6 Z"
      fill="currentColor"
    />
  </svg>
);

const PlusIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" aria-hidden="true">
    <path
      d="M 5.25 0.75 C 5.25 0.336 5.586 0 6 0 C 6.414 0 6.75 0.336 6.75 0.75 L 6.75 5.25 L 11.25 5.25 C 11.664 5.25 12 5.586 12 6 C 12 6.414 11.664 6.75 11.25 6.75 L 6.75 6.75 L 6.75 11.25 C 6.75 11.664 6.414 12 6 12 C 5.586 12 5.25 11.664 5.25 11.25 L 5.25 6.75 L 0.75 6.75 C 0.336 6.75 0 6.414 0 6 C 0 5.586 0.336 5.25 0.75 5.25 L 5.25 5.25 Z"
      fill="currentColor"
    />
  </svg>
);

export default function ZoomBar({ scrollerRef, scrollTo, zoom, onZoom, layoutKey }) {
  const stepScroll = (event) => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const column = scroller.querySelector("[data-column]")?.offsetWidth ?? 200;
    const delta = { ArrowLeft: -column, ArrowRight: column, PageUp: -scroller.clientWidth }[
      event.key
    ];
    const target = {
      Home: 0,
      End: scroller.scrollWidth,
      PageDown: scroller.scrollLeft + scroller.clientWidth,
    }[event.key];
    if (delta === undefined && target === undefined) return;
    event.preventDefault();
    scrollTo(target ?? scroller.scrollLeft + delta);
  };

  const level = ZOOM_LEVELS[zoom];
  return (
    <div className="evcal-bar">
      <button
        type="button"
        className="evcal-bar-button"
        onClick={() => onZoom(zoom - 1)}
        disabled={zoom === 0}
        aria-label={zoom > 0 ? `Zoom out to ${ZOOM_LEVELS[zoom - 1].toLowerCase()}` : "Zoom out"}
      >
        <MinusIcon />
      </button>
      <TimelineTrack
        scrollerRef={scrollerRef}
        scrollTo={scrollTo}
        layoutKey={layoutKey}
        controls="evcal-scroller"
        label={`Timeline position, showing ${level.toLowerCase()}`}
        onKeyDown={stepScroll}
      >
        <motion.div
          className="evcal-bar-labels"
          initial={false}
          animate={{ top: `${-zoom * 100}%` }}
          transition={SPRING}
          aria-hidden="true"
        >
          {ZOOM_LEVELS.map((label) => (
            <div key={label} className="evcal-bar-label">
              {label}
            </div>
          ))}
        </motion.div>
      </TimelineTrack>
      <button
        type="button"
        className="evcal-bar-button"
        onClick={() => onZoom(zoom + 1)}
        disabled={zoom === ZOOM_LEVELS.length - 1}
        aria-label={
          zoom < ZOOM_LEVELS.length - 1
            ? `Zoom in to ${ZOOM_LEVELS[zoom + 1].toLowerCase()}`
            : "Zoom in"
        }
      >
        <PlusIcon />
      </button>
      <span className="sr-only" aria-live="polite">
        Showing {level.toLowerCase()}
      </span>
    </div>
  );
}
