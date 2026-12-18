import { motion, useReducedMotion } from "framer-motion";
import AvatarImage from "../AvatarImage/AvatarImage";
import LabAvatar from "../LabAvatar/LabAvatar";
import "./AvatarStack.css";

const BUBBLE_SIZE = 30;
const OVERLAP = 8;
const GAP = 4;
const SPREAD_SPRING = { type: "spring", stiffness: 150, damping: 22, mass: 0.9 };

export function PersonAvatar({ person }) {
  if (person.member?.image) {
    return (
      <AvatarImage
        src={person.member.image}
        alt=""
        size={BUBBLE_SIZE}
        className="evcal-avatar"
        loading="lazy"
      />
    );
  }
  return <LabAvatar size={BUBBLE_SIZE} className="evcal-avatar" />;
}

export default function AvatarStack({ people, open, className, limit = Infinity, renderPerson }) {
  const reduced = useReducedMotion();
  const shown = people.length > limit ? people.slice(0, limit - 1) : people;
  const extra = people.length - shown.length;
  const count = shown.length + (extra > 0 ? 1 : 0);
  const step = open ? OVERLAP + GAP : 0;
  const transition = (index) =>
    reduced
      ? { duration: 0 }
      : { ...SPREAD_SPRING, delay: (open ? index : count - 1 - index) * 0.035 };
  const bubbles = [
    ...shown.map((person) => {
      const avatar = <PersonAvatar person={person} />;
      return {
        key: person.member?.slug ?? person.name,
        content: renderPerson ? renderPerson(person, avatar) : avatar,
      };
    }),
    ...(extra > 0 ? [{ key: "extra", count: true, content: `+${extra}` }] : []),
  ];
  return (
    <motion.span
      className={className}
      style={{ "--spread-width": `${(count - 1) * (OVERLAP + GAP)}px` }}
      initial={false}
      animate={renderPerson ? undefined : { "--trail": `${(count - 1) * step}px` }}
      transition={transition(count - 1)}
      aria-hidden={renderPerson ? undefined : true}
    >
      {bubbles.map((bubble, index) => (
        <motion.span
          key={bubble.key}
          className={bubble.count ? "evcal-bubble is-count" : "evcal-bubble"}
          initial={false}
          animate={{ x: index * step }}
          transition={transition(index)}
        >
          {bubble.content}
        </motion.span>
      ))}
    </motion.span>
  );
}
