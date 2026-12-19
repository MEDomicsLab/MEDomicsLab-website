import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Moon, Sun } from "lucide-react";
import TimelineTrack from "../../components/Timeline/TimelineTrack";
import useTimelineScroll from "../../components/Timeline/useTimelineScroll";
import { posters } from "./posters";
import PosterCredits from "./PosterCredits";
import OpenCapsule from "../../components/OpenCapsule/OpenCapsule";
import PosterZoom from "./PosterZoom";
import PosterLoader from "./PosterLoader";
import "./PostersPage.css";

const Poster = memo(function Poster({ poster, index, onCenter, onZoom, zoomed, capsule }) {
  const { title, width, height, image, dateLabel, venue } = poster;
  const hide = () => capsule.current?.classList.remove("is-shown");
  return (
    <figure
      className="poster-piece"
      style={{ "--ratio": width / height }}
      onFocus={(event) => {
        if (event.target.matches(":focus-visible")) onCenter?.(index);
      }}
    >
      <div className="poster-beam" aria-hidden="true" />
      <div className="poster-light" aria-hidden="true" />
      <button
        type="button"
        className="poster-frame poster-wood"
        aria-label={`Zoom in on ${title}`}
        aria-haspopup="dialog"
        aria-expanded={zoomed}
        onPointerMove={(event) => {
          if (event.pointerType !== "mouse" || zoomed) return;
          capsule.current.style.setProperty("--cx", `${event.clientX}px`);
          capsule.current.style.setProperty("--cy", `${event.clientY}px`);
          capsule.current.classList.add("is-shown");
        }}
        onPointerLeave={hide}
        onPointerCancel={hide}
        onClick={(event) => {
          hide();
          onZoom(index, event.currentTarget);
        }}
      >
        <img
          src={image}
          width={width}
          height={height}
          alt={title}
          decoding="async"
          draggable={false}
        />
      </button>
      <figcaption>
        {venue && (
          <div className="poster-label">
            <strong>{venue}</strong>
            <span>{dateLabel}</span>
          </div>
        )}
        <PosterCredits poster={poster} />
      </figcaption>
    </figure>
  );
});

export default function PostersPage() {
  const capsule = useRef(null);
  const galleryRef = useRef(null);
  const scrollerRef = useRef(null);
  const wallRef = useRef(null);
  const centers = useRef([]);
  const [ready, setReady] = useState(false);
  const [current, setCurrent] = useState(0);
  const [lightRoom, setLightRoom] = useState(false);
  const [zoom, setZoom] = useState(null);
  const scrollTo = useTimelineScroll(scrollerRef, {
    locked: !ready || !!zoom,
    wheelRef: galleryRef,
    smooth: true,
  });
  const openZoom = useCallback(
    (index, source) => {
      scrollTo(scrollerRef.current.scrollLeft, { immediate: true });
      setZoom({ index, source });
    },
    [scrollTo]
  );
  const center = useCallback(
    (index) => {
      const target = centers.current[index];
      if (target !== undefined) scrollTo(target);
    },
    [scrollTo]
  );

  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    const wall = wallRef.current;
    let nearest = 0;
    const measure = () => {
      centers.current = Array.from(
        wall.children,
        (piece) => piece.offsetLeft + (piece.offsetWidth - scroller.clientWidth) / 2
      );
      wall.style.setProperty("--travel", scroller.scrollWidth - scroller.clientWidth + "px");
      centers.current.forEach((position, index) => {
        wall.children[index].style.setProperty("--center", position + "px");
      });
      scrollTo(centers.current[nearest], { immediate: true });
    };
    const update = () => {
      const x = scroller.scrollLeft;
      const next = centers.current.reduce(
        (best, target, index) =>
          Math.abs(target - x) < Math.abs(centers.current[best] - x) ? index : best,
        0
      );
      if (next !== nearest) {
        nearest = next;
        setCurrent(next);
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(scroller);
    observer.observe(wall);
    scroller.addEventListener("scroll", update);
    return () => {
      observer.disconnect();
      scroller.removeEventListener("scroll", update);
    };
  }, [scrollTo]);

  useEffect(() => {
    if (!ready || zoom) return;
    const scroller = scrollerRef.current;
    let gesture;
    const begin = (event) => {
      gesture = null;
      if (event.touches.length !== 1 || window.scrollY > 1) return;
      const touch = event.touches[0];
      scrollTo(scroller.scrollLeft, { immediate: true });
      gesture = {
        x: touch.clientX,
        y: touch.clientY,
        time: event.timeStamp,
        velocity: 0,
        vertical: false,
      };
    };
    const move = (event) => {
      if (!gesture || !event.cancelable || event.touches.length !== 1) {
        gesture = null;
        return;
      }
      const touch = event.touches[0];
      const dy = gesture.y - touch.clientY;
      if (!gesture.vertical) {
        const dx = gesture.x - touch.clientX;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 3) return;
        const left = scroller.scrollLeft;
        const max = scroller.scrollWidth - scroller.clientWidth;
        if (Math.abs(dx) > Math.abs(dy) || (dy < 0 && left <= 1) || (dy > 0 && left >= max - 1)) {
          gesture = null;
          return;
        }
        gesture.vertical = true;
      }
      event.preventDefault();
      const dt = Math.max(1, event.timeStamp - gesture.time);
      gesture.velocity = dy / dt;
      gesture.y = touch.clientY;
      gesture.time = event.timeStamp;
      scrollTo(scroller.scrollLeft + dy, { immediate: true });
    };
    const end = (event) => {
      if (gesture?.vertical && event.timeStamp - gesture.time < 80) {
        const velocity = Math.max(-3, Math.min(3, gesture.velocity));
        scrollTo(scroller.scrollLeft + velocity * 160, { wheel: true });
      }
      gesture = null;
    };
    const cancel = () => {
      gesture = null;
    };
    scroller.addEventListener("touchstart", begin, { passive: true });
    scroller.addEventListener("touchmove", move, { passive: false });
    scroller.addEventListener("touchend", end, { passive: true });
    scroller.addEventListener("touchcancel", cancel, { passive: true });
    return () => {
      scroller.removeEventListener("touchstart", begin);
      scroller.removeEventListener("touchmove", move);
      scroller.removeEventListener("touchend", end);
      scroller.removeEventListener("touchcancel", cancel);
    };
  }, [scrollTo, ready, zoom]);

  useEffect(() => {
    if (!ready || zoom) return undefined;
    const onKey = (event) => {
      if (
        event.defaultPrevented ||
        event.altKey ||
        event.metaKey ||
        event.ctrlKey ||
        window.scrollY > 1 ||
        (event.target !== document.body && !event.target.closest(".poster-gallery"))
      )
        return;
      const index = {
        ArrowLeft: current - 1,
        ArrowRight: current + 1,
        Home: 0,
        End: posters.length - 1,
      }[event.key];
      if (index === undefined) return;
      event.preventDefault();
      if (event.target.closest(".poster-piece")) {
        const selector = event.target.closest(".poster-download")
          ? ".poster-download"
          : ".poster-frame";
        wallRef.current.children[index]?.querySelector(selector).focus({ preventScroll: true });
      } else {
        center(index);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [current, center, zoom, ready]);

  const poster = posters[current];
  const date = poster.dateLabel;
  const switchLabel = lightRoom ? "Switch to dark room" : "Switch to light room";
  return (
    <section
      ref={galleryRef}
      className="poster-gallery"
      data-room={lightRoom ? "light" : "dark"}
      aria-labelledby="posters-title"
      aria-busy={!ready}
    >
      <h1 className="sr-only" id="posters-title">
        Posters
      </h1>
      <PosterLoader wallRef={wallRef} onLoaded={setReady} />
      <div
        id="posters-scroller"
        className="poster-scroller"
        ref={scrollerRef}
        tabIndex={-1}
        inert={ready ? undefined : ""}
      >
        <div className="poster-wall" ref={wallRef}>
          {posters.map((piece, index) => (
            <Poster
              key={piece.pdf}
              poster={piece}
              index={index}
              onCenter={zoom ? undefined : center}
              onZoom={openZoom}
              capsule={capsule}
              zoomed={zoom?.index === index}
            />
          ))}
        </div>
      </div>
      <div className="poster-dock" inert={ready ? undefined : ""}>
        <div className="evcal-bar">
          <button
            type="button"
            className="evcal-bar-button"
            aria-label="Previous poster"
            disabled={current === 0}
            onClick={() => center(current - 1)}
          >
            <ArrowLeft size={18} aria-hidden="true" />
          </button>
          <TimelineTrack
            scrollerRef={scrollerRef}
            scrollTo={scrollTo}
            controls="posters-scroller"
            label={`Poster ${current + 1} of ${posters.length}, ${date}`}
            minThumb={146}
            smoothDrag
          >
            <div className="evcal-bar-label">{date}</div>
          </TimelineTrack>
          <button
            type="button"
            className="evcal-bar-button"
            aria-label="Next poster"
            disabled={current === posters.length - 1}
            onClick={() => center(current + 1)}
          >
            <ArrowRight size={18} aria-hidden="true" />
          </button>
        </div>
        <button
          type="button"
          className="poster-room-switch"
          aria-label={switchLabel}
          title={switchLabel}
          onClick={() => setLightRoom(!lightRoom)}
        >
          <Sun size={19} aria-hidden="true" />
          <Moon size={19} aria-hidden="true" />
        </button>
        <span className="sr-only" aria-live="polite">
          Poster {current + 1} of {posters.length}. {poster.title}. {date}
        </span>
      </div>
      <OpenCapsule capsule={capsule}>Open poster</OpenCapsule>
      {zoom && (
        <PosterZoom {...zoom} scroller={scrollerRef.current} onClose={() => setZoom(null)} />
      )}
    </section>
  );
}
