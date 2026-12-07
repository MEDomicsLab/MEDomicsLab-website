import { gsap } from "gsap";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(SplitText);

const CLOSE_DELAY = 0.1;

export const reducedMotion =
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const isHidden = (el) => getComputedStyle(el).visibility === "hidden";

export const linesFor = (state, elements, key) => {
  if (!state.split || state.key !== key) {
    state.split?.revert();
    state.split = SplitText.create(elements, {
      type: "lines",
      mask: "lines",
      reduceWhiteSpace: false,
    });
    state.key = key;
  }
  return state.split.lines;
};

export const setUpHoverCards = (root, look) => {
  const running = new WeakMap();
  const listening = new AbortController();
  const { signal } = listening;
  let open = null;
  let closeCall = null;
  let pressType = "mouse";
  let wasOpenOnPress = false;
  const cards = [...root.querySelectorAll(".card")];

  const termOf = (target) => {
    const term = target instanceof Element ? target.closest(".term") : null;
    return term && root.contains(term) ? term : null;
  };
  const cardOf = (term) => document.getElementById(term.getAttribute("aria-describedby"));
  const contextOf = (term) => ({ section: root, block: term.closest(".block") });

  look.setup?.(root);

  const run = (card, animation) => {
    running.get(card)?.kill();
    running.set(card, animation);
    if (reducedMotion) animation?.progress(1);
  };

  const show = (term) => {
    closeCall?.kill();
    closeCall = null;
    if (open?.term === term) return;
    if (open) hide();

    const card = cardOf(term);
    const { section, block } = contextOf(term);
    look.prepare?.(card, { term, block });
    term.classList.add("is-open");
    if (look.hold) card.style.pointerEvents = "auto";
    open = { term, card, block, section };
    run(card, look.open(card, open));
  };

  const hide = () => {
    closeCall?.kill();
    closeCall = null;
    if (!open) return;

    const context = open;
    open = null;
    context.term.classList.remove("is-open");
    context.card.style.pointerEvents = "";
    run(context.card, look.close(context.card, context));
  };

  const isOpenArea = (el) =>
    el instanceof Node &&
    Boolean(open) &&
    (open.term.contains(el) || (look.hold && open.card.contains(el)));

  document.addEventListener(
    "pointerover",
    (ev) => {
      if (ev.pointerType === "touch") return;
      const term = termOf(ev.target);
      if (term) show(term);
      else if (isOpenArea(ev.target)) {
        closeCall?.kill();
        closeCall = null;
      }
    },
    { signal }
  );
  document.addEventListener(
    "pointerout",
    (ev) => {
      if (ev.pointerType === "touch" || !isOpenArea(ev.target) || isOpenArea(ev.relatedTarget))
        return;
      closeCall?.kill();
      closeCall = gsap.delayedCall(CLOSE_DELAY, hide);
    },
    { signal }
  );
  document.addEventListener(
    "pointerdown",
    (ev) => {
      const term = termOf(ev.target);
      pressType = ev.pointerType;
      wasOpenOnPress = Boolean(term) && open?.term === term;
      if (!term && !isOpenArea(ev.target)) hide();
    },
    { signal }
  );
  document.addEventListener(
    "focusin",
    (ev) => {
      const term = termOf(ev.target);
      if (term) show(term);
    },
    { signal }
  );
  document.addEventListener(
    "focusout",
    (ev) => {
      const term = termOf(ev.target);
      if (term && open?.term === term) hide();
    },
    { signal }
  );
  document.addEventListener(
    "click",
    (ev) => {
      const term = termOf(ev.target);
      if (!term) return;
      ev.preventDefault();
      if (pressType === "touch" && wasOpenOnPress) hide();
      else show(term);
      pressType = "mouse";
    },
    { signal }
  );
  document.addEventListener(
    "keydown",
    (ev) => {
      if (ev.key === "Escape") hide();
    },
    { signal }
  );

  let lastWidth = window.innerWidth;
  window.addEventListener(
    "resize",
    () => {
      if (window.innerWidth === lastWidth) return;
      lastWidth = window.innerWidth;
      hide();
    },
    { signal }
  );

  return () => {
    listening.abort();
    closeCall?.kill();
    if (open) {
      const context = open;
      open = null;
      running.get(context.card)?.kill();
      look.close(context.card, context)?.progress(1);
    }
    cards.forEach((card) => {
      running.get(card)?.kill();
      gsap.killTweensOf(card);
    });
    cards.forEach((card) => card.remove());
  };
};
