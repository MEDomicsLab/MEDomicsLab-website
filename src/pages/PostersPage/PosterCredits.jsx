import { useState } from "react";
import { Link } from "react-router-dom";
import { Download } from "lucide-react";
import AvatarStack from "../../components/AvatarStack/AvatarStack";
import useMediaQuery from "../../lib/useMediaQuery";
import { getMemberByName } from "../../lib/team";

const roles = {
  authors: "Author",
  presenters: "Presenter",
  supervisors: "Supervisor",
  team: "Team member",
};

const ROW_SIZE = 5;

function PosterMembers({ members }) {
  const touch = useMediaQuery("(hover: none)");
  const [inside, setInside] = useState(false);
  const [hovered, setHovered] = useState("");
  const [focused, setFocused] = useState("");

  const profile = ({ member, role }, avatar) => {
    const label = role === "Supervisor" ? `${member.name} (supervisor)` : member.name;
    return (
      <Link
        to={`/team/${member.slug}`}
        className="poster-member"
        aria-label={member.name}
        aria-description={role}
        onPointerEnter={() => setHovered(label)}
        onPointerLeave={() => setHovered("")}
        onFocus={() => setFocused(label)}
        onBlur={() => setFocused("")}
      >
        {avatar}
      </Link>
    );
  };

  return (
    <div
      className="poster-members"
      onPointerEnter={() => setInside(true)}
      onPointerLeave={() => setInside(false)}
    >
      {Array.from({ length: Math.ceil(members.length / ROW_SIZE) }, (_, row) => (
        <AvatarStack
          key={row}
          className="poster-member-row"
          people={members.slice(row * ROW_SIZE, (row + 1) * ROW_SIZE)}
          open={touch || inside || !!focused}
          renderPerson={profile}
        />
      ))}
      {(hovered || focused) && (
        <span className="poster-member-name" aria-hidden="true">
          {hovered || focused}
        </span>
      )}
    </div>
  );
}

export default function PosterCredits({ poster }) {
  const people = Object.entries(roles).flatMap(([key, role]) =>
    (poster[key] ?? []).map((name) => ({ name, role, member: getMemberByName(name) }))
  );
  const members = people.filter(({ member }) => member?.image && member.slug);
  const guests = people.filter(({ member }) => !member?.image || !member.slug);
  return (
    <>
      <a
        className="poster-download"
        href={poster.pdf}
        download
        aria-label={`Download ${poster.title} (PDF)`}
      >
        <Download aria-hidden="true" size={15} />
        Download
      </a>
      <div className="poster-credits">
        {members.length > 0 && <PosterMembers members={members} />}
        {guests.length > 0 && (
          <div className="poster-guests">
            {guests
              .map(({ name, role }) => (role === "Supervisor" ? `${name} (co-supervisor)` : name))
              .join(" · ")}
          </div>
        )}
      </div>
    </>
  );
}
