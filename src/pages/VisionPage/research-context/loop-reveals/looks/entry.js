import { gsap } from "gsap";
import { SplitText } from "gsap/SplitText";

import { isHidden, linesFor } from "../engine.js";

const settings = {
  riseDuration: 0.9,
  lineDuration: 0.8,
  stagger: 0.07,
  fallDuration: 0.5,
};

const splits = new WeakMap();

const readers = new WeakMap();

const offsets = (words, triggerWords) =>
  words.map((word, i) => {
    const from = triggerWords[i].getBoundingClientRect();
    const now = word.getBoundingClientRect();
    return {
      x: from.left - (now.left - gsap.getProperty(word, "x")),
      y: from.top - (now.top - gsap.getProperty(word, "y")),
    };
  });

const lookOf = (statement) => {
  const style = getComputedStyle(statement);
  return {
    opacity: parseFloat(style.opacity),
    filter: style.filter === "none" ? "blur(0px)" : style.filter,
  };
};

const fadedLook = (section) => {
  const style = getComputedStyle(section);
  return {
    opacity: parseFloat(style.getPropertyValue("--fade")),
    filter: `blur(${style.getPropertyValue("--blur").trim()})`,
  };
};

export const entry = {
  hold: true,
  prepare(card, { term }) {
    const state = splits.get(card);
    const width = term.closest(".block").offsetWidth;
    card.style.maxWidth = `${width}px`;
    state.lines = linesFor(state, card.querySelector(".card__text"), width);
  },
  setup(section) {
    section.style.setProperty("--fall-duration", `${settings.fallDuration}s`);
    section.querySelectorAll(".term").forEach((term) => {
      const card = document.getElementById(term.getAttribute("aria-describedby"));
      const label = card.querySelector(".card__label");
      label.textContent = term.textContent.trim();
      splits.set(card, {
        triggerWords: SplitText.create(term, { type: "words", aria: "none" }).words,
        words: SplitText.create(label, { type: "words" }).words,
        lines: [],
      });
    });
  },
  open(card, { block }) {
    const { triggerWords, words, lines } = splits.get(card);
    const stage = block.querySelector(".statement");
    gsap.set(card, {
      left: stage.offsetLeft + (stage.offsetWidth - card.offsetWidth) / 2,
      top: stage.offsetTop + (stage.offsetHeight - card.offsetHeight) / 2,
    });

    const leaving = lookOf(block.querySelector(".statement"));

    readers.set(block, card);
    block.classList.add("is-reading");
    const tl = gsap.timeline();

    if (!isHidden(card)) {
      return tl
        .set(triggerWords, { opacity: 0 }, 0)
        .to(
          words,
          { x: 0, y: 0, opacity: 1, filter: "blur(0px)", duration: 0.3, ease: "power2.out" },
          0
        )
        .to(lines, { yPercent: 0, duration: 0.3, ease: "power2.out" }, 0);
    }

    gsap.set(card, { autoAlpha: 1 });
    gsap.set(words, { x: 0, y: 0 });
    const from = offsets(words, triggerWords);
    gsap.set(words, { x: (i) => from[i].x, y: (i) => from[i].y, ...leaving });
    gsap.set(triggerWords, { opacity: 0 });
    gsap.set(lines, { yPercent: 110 });
    return tl
      .to(
        words,
        {
          x: 0,
          y: 0,
          opacity: 1,
          filter: "blur(0px)",
          duration: settings.riseDuration,
          ease: "expo.out",
          stagger: settings.stagger,
        },
        0
      )
      .to(
        lines,
        {
          yPercent: 0,
          duration: settings.lineDuration,
          ease: "expo.out",
          stagger: settings.stagger,
        },
        words.length * settings.stagger
      );
  },
  close(card, { block, section }) {
    const { triggerWords, words, lines } = splits.get(card);
    const back = offsets(words, triggerWords);
    if (readers.get(block) === card) readers.delete(block);
    queueMicrotask(() => {
      if (!readers.has(block)) block.classList.remove("is-reading");
    });
    const landing = () =>
      readers.has(block) ? fadedLook(section) : { opacity: 1, filter: "blur(0px)" };
    return gsap
      .timeline()
      .to(lines, { yPercent: 110, duration: settings.fallDuration, ease: "power3.inOut" }, 0)
      .to(
        words,
        {
          x: (i) => back[i].x,
          y: (i) => back[i].y,
          opacity: () => landing().opacity,
          filter: () => landing().filter,
          duration: settings.fallDuration,
          ease: "power3.inOut",
        },
        0
      )
      .set(triggerWords, { opacity: 1 }, settings.fallDuration)
      .set(card, { autoAlpha: 0 });
  },
};
