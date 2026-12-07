import { setUpHoverCards } from "./engine.js";
import "./loop-reveals.css";
import { entry } from "./looks/entry.js";
import "./looks/entry.css";

const VIEW = { x: 20, y: 70, width: 520, height: 300 };
const ARCS = [
  "M212.0 106.9A132 132 0 0 1 348.0 106.9",
  "M393.1 152.0A132 132 0 0 1 393.1 288.0",
  "M348.0 333.1A132 132 0 0 1 212.0 333.1",
  "M166.9 288.0A132 132 0 0 1 166.9 152.0",
];
const PLACES = [
  { x: 168, y: 108, anchor: "end" },
  { x: 392, y: 108, anchor: "start" },
  { x: 392, y: 352, anchor: "start" },
  { x: 168, y: 352, anchor: "end" },
];
const LOGO = "/images/homepage-neue/MEDomics-white-320.webp";

const svg = (id) => {
  const ns = "http://www.w3.org/2000/svg";
  const art = document.createElementNS(ns, "svg");
  art.setAttribute("class", "cycle-art");
  art.setAttribute("viewBox", `${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`);
  art.setAttribute("aria-hidden", "true");
  art.setAttribute("focusable", "false");
  art.innerHTML = `
    <defs>
      <marker id="${id}-tip" class="cycle-tip" viewBox="0 0 12 12" refX="10" refY="6"
        markerWidth="11" markerHeight="11" markerUnits="userSpaceOnUse" orient="auto">
        <path d="M2 1.5 10 6 2 10.5" />
      </marker>
    </defs>
    ${ARCS.map((d) => `<path class="cycle-arc" d="${d}" marker-end="url(#${id}-tip)" />`).join("")}
    <image class="cycle-logo" href="${LOGO}" x="222" y="162" width="116" height="112" />`;
  return art;
};

const element = (tag, className, attributes = {}) => {
  const el = document.createElement(tag);
  if (className) el.className = className;
  Object.entries(attributes).forEach(([name, value]) => el.setAttribute(name, value));
  return el;
};

let loops = 0;

export const mountLoop = (host, { steps }) => {
  const id = `loop-${++loops}`;

  const section = element("div", "loop", { "data-variation": "entry" });
  const block = element("div", "block");
  const statement = element("div", "statement");
  const cards = element("div", "cards");
  statement.append(svg(id));

  steps.forEach((step, i) => {
    const place = PLACES[i];
    const cardId = `${id}-${step.name.toLowerCase()}`;
    const word = element("a", `term loop-word loop-word--${place.anchor}`, {
      href: `#${cardId}`,
      "aria-describedby": cardId,
      style: [
        `--x: ${(((place.x - VIEW.x) / VIEW.width) * 100).toFixed(3)}%`,
        `--y: ${(((place.y - VIEW.y) / VIEW.height) * 100).toFixed(3)}%`,
      ].join("; "),
    });
    word.textContent = step.name;
    statement.append(word);

    const card = element("div", "card", { id: cardId, role: "tooltip" });
    const label = element("span", "card__label");
    label.textContent = step.name;
    const text = element("span", "card__text");
    text.textContent = step.text;
    card.append(label, text);
    cards.append(card);
  });

  block.append(statement, cards);
  section.append(block);
  host.replaceChildren(section);

  const takeDown = setUpHoverCards(section, entry);
  return () => {
    takeDown();
    section.remove();
  };
};
