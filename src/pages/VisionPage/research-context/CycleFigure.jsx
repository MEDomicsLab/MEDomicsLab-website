import { useEffect, useId, useRef, useState } from "react";
import "./CycleFigure.css";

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

function StaticLoop({ steps }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg
      className="cycle-art"
      viewBox="20 70 520 300"
      role="img"
      aria-label="The MEDomics research cycle runs clockwise from optimize to guide, discover and validate, then back to optimize."
    >
      <defs>
        <marker
          id={`${id}-tip`}
          className="cycle-tip"
          viewBox="0 0 12 12"
          refX="10"
          refY="6"
          markerWidth="11"
          markerHeight="11"
          markerUnits="userSpaceOnUse"
          orient="auto"
        >
          <path d="M2 1.5 10 6 2 10.5" />
        </marker>
      </defs>
      {ARCS.map((d) => (
        <path key={d} className="cycle-arc" d={d} markerEnd={`url(#${id}-tip)`} />
      ))}
      <image
        href="/images/homepage-neue/MEDomics-white-320.webp"
        x="222"
        y="162"
        width="116"
        height="112"
      />
      {steps.map((step, i) => (
        <text
          key={step.name}
          className="cycle-label"
          x={PLACES[i].x}
          y={PLACES[i].y}
          textAnchor={PLACES[i].anchor}
        >
          {step.name}
        </text>
      ))}
    </svg>
  );
}

export default function CycleFigure({ steps }) {
  const host = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let takeDown = null;
    let cancelled = false;
    Promise.all([import("./loop-reveals/index.js"), document.fonts?.ready]).then(
      ([{ mountLoop }]) => {
        if (cancelled || !host.current) return;
        takeDown = mountLoop(host.current, { steps });
        setReady(true);
      }
    );
    return () => {
      cancelled = true;
      takeDown?.();
    };
  }, [steps]);

  return (
    <div className="cycle-loop">
      <div ref={host} className="cycle-loop-host" />
      {!ready && <StaticLoop steps={steps} />}
    </div>
  );
}
