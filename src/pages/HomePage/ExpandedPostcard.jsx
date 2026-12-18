import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import WavyFrame from "../../components/WavyFrame/WavyFrame.jsx";
import { getLenis } from "../../lib/lenis.js";

const openingEase = "cubic-bezier(0.22, 0.72, 0.2, 1)";
const closingEase = "cubic-bezier(0.65, 0, 0.25, 1)";

function sourceTransform(source, panel) {
  const bounds = source.getBoundingClientRect();
  return `translate(${bounds.left - panel.offsetLeft}px, ${bounds.top - panel.offsetTop}px) scale(${bounds.width / panel.offsetWidth}, ${bounds.height / panel.offsetHeight})`;
}

export default function ExpandedPostcard({ postcard, motion, canvasRef, onDismiss, onNavigate }) {
  const { front, back, initialSide, side } = postcard;
  const dialog = useRef(null);
  const panel = useRef(null);
  const shade = useRef(null);
  const closeButton = useRef(null);
  const navigation = useRef(null);
  const frontCanvas = useRef(null);
  const flip = useRef(null);
  const returnFocus = useRef(postcard[side].source);
  const animations = useRef([]);
  const closing = useRef(false);
  const [waveScale, setWaveScale] = useState(1);

  const close = () => {
    if (closing.current) return;
    closing.current = true;
    const source = postcard[side].source;
    const bounds = source.getBoundingClientRect();
    if (bounds.top < 0 || bounds.bottom > window.innerHeight) {
      source.scrollIntoView({ block: "center", behavior: "instant" });
    }
    if (!motion.current) {
      onDismiss();
      return;
    }
    flip.current.getAnimations().forEach((animation) => animation.updatePlaybackRate(2));
    const transform = getComputedStyle(panel.current).transform;
    const opacity = getComputedStyle(shade.current).opacity;
    const closeOpacity = getComputedStyle(closeButton.current).opacity;
    const navigationOpacity = getComputedStyle(navigation.current).opacity;
    animations.current.forEach((animation) => animation.cancel());
    animations.current = [
      panel.current.animate(
        [{ transform }, { transform: sourceTransform(source, panel.current) }],
        { duration: 620, easing: closingEase, fill: "forwards" }
      ),
      shade.current.animate([{ opacity }, { opacity: 0 }], {
        duration: 620,
        easing: closingEase,
        fill: "forwards",
      }),
      closeButton.current.animate([{ opacity: closeOpacity }, { opacity: 0 }], {
        duration: 220,
        fill: "forwards",
      }),
      navigation.current.animate([{ opacity: navigationOpacity }, { opacity: 0 }], {
        duration: 220,
        fill: "forwards",
      }),
    ];
    animations.current[0].finished.then(onDismiss).catch(() => {});
  };

  useLayoutEffect(() => {
    returnFocus.current = side === "front" ? front.source : back.source;
    frontCanvas.current.getContext("2d").drawImage(front.canvas, 0, 0);
    canvasRef.current.getContext("2d").drawImage(back.canvas, 0, 0);
  }, [front, back, side, canvasRef]);

  useLayoutEffect(() => {
    const element = dialog.current;
    const html = document.documentElement;
    const overflow = html.style.overflow;
    const gutter = html.style.scrollbarGutter;
    if (window.innerWidth > html.clientWidth) html.style.scrollbarGutter = "stable";
    const lenis = getLenis();
    const resumeLenis = lenis && !lenis.isStopped;
    if (resumeLenis) lenis.stop();
    html.style.overflow = "hidden";

    element.showModal();
    closeButton.current.focus({ preventScroll: true });
    const resize = () => setWaveScale(panel.current.offsetWidth / back.source.offsetWidth);
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(panel.current);
    observer.observe(back.source);
    if (motion.current) {
      const source = initialSide === "front" ? front.source : back.source;
      const controlsTiming = { delay: 260, duration: 320, fill: "both" };
      animations.current = [
        panel.current.animate(
          [{ transform: sourceTransform(source, panel.current) }, { transform: "none" }],
          { duration: 720, easing: openingEase, fill: "both" }
        ),
        shade.current.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 580,
          easing: openingEase,
          fill: "both",
        }),
        closeButton.current.animate([{ opacity: 0 }, { opacity: 1 }], controlsTiming),
        navigation.current.animate([{ opacity: 0 }, { opacity: 1 }], controlsTiming),
      ];
    }

    return () => {
      observer.disconnect();
      animations.current.forEach((animation) => animation.cancel());
      element.close();
      html.style.overflow = overflow;
      html.style.scrollbarGutter = gutter;
      if (resumeLenis) lenis.start();
      if (returnFocus.current.isConnected) returnFocus.current.focus({ preventScroll: true });
    };
  }, [front, back, initialSide, motion]);

  return createPortal(
    <dialog
      ref={dialog}
      className="neue-postcard-dialog"
      aria-label={`${side === "front" ? "Front" : "Back"} of the postcard`}
      data-lenis-prevent
      data-motion={motion.current}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <button
        type="button"
        className="neue-postcard-shade"
        ref={shade}
        aria-label="Dismiss postcard"
        tabIndex={-1}
        onClick={close}
      />
      <div className="neue-postcard-expanded" ref={panel}>
        <div className="neue-postcard-turn">
          <div className="neue-postcard-flip" data-side={side} ref={flip}>
            <div className="neue-postcard-face" aria-hidden={side !== "front"}>
              <div className="neue-postcard-surface">
                <canvas
                  ref={frontCanvas}
                  width={front.canvas.width}
                  height={front.canvas.height}
                  role="img"
                  aria-label={front.label}
                />
              </div>
            </div>
            <div className="neue-postcard-face is-back" aria-hidden={side !== "back"}>
              <WavyFrame
                className="neue-postcard-surface"
                wavelength={25 * waveScale}
                depth={5 * waveScale}
              >
                <canvas
                  ref={canvasRef}
                  width={back.canvas.width}
                  height={back.canvas.height}
                  role="img"
                  aria-label={back.label}
                  data-side="back"
                />
              </WavyFrame>
            </div>
          </div>
        </div>
        <button
          className="neue-postcard-close"
          type="button"
          ref={closeButton}
          aria-label="Close postcard"
          onClick={close}
        >
          <X size={22} strokeWidth={1.6} aria-hidden="true" />
        </button>
        <button
          ref={navigation}
          className={`neue-postcard-turn-button is-${side}`}
          type="button"
          onClick={() => {
            if (!closing.current) onNavigate(side === "front" ? "back" : "front");
          }}
        >
          {side === "front" ? (
            <>
              Back side <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" />
            </>
          ) : (
            <>
              <ArrowLeft size={16} strokeWidth={1.5} aria-hidden="true" /> Front side
            </>
          )}
        </button>
      </div>
    </dialog>,
    document.body
  );
}
