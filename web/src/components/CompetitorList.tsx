import Link from "next/link";
import type { Competitor } from "@/lib/data";
import { Badge } from "./Badge";

export function CompetitorList({ competitors }: { competitors: Competitor[] }) {
  const active = competitors.filter((c) => c.isActive);
  const retired = competitors.filter((c) => !c.isActive);
  return (
    <>
      <Rows competitors={active} />
      {retired.length > 0 && (
        <details>
          <summary>Retired ({retired.length})</summary>
          <Rows competitors={retired} />
        </details>
      )}
    </>
  );
}

function Rows({ competitors }: { competitors: Competitor[] }) {
  return (
    <ul className="rows">
      {competitors.map((c) => (
        <li key={c.id}>
          <Link className="row" href={`/${c.kind}s/${c.id}`}>
            <Badge color={c.color} />
            <span className="grow">
              <strong>{c.name}</strong>
              {c.kind === "team" && <small>{c.roster.join(", ")}</small>}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
