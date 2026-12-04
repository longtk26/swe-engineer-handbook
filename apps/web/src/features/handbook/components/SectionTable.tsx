import Link from "next/link";
import { conceptHref, coveredInHref } from "../lib/routes";
import { hasVisibleStatus } from "../lib/status";
import type { TConceptSummary } from "../types";
import { StatusBadge } from "./StatusBadge";

type SectionTableProps = {
  track: string;
  section: string;
  concepts: TConceptSummary[];
};

/** DESIGN.md track overview table: Concept, Group, Covers, Status. */
export function SectionTable({ track, section, concepts }: SectionTableProps) {
  // Approved pages show no status, so a fully approved section needs no Status column.
  const showStatus = concepts.some((c) => hasVisibleStatus(c.status));
  return (
    <div className="overflow-x-auto" tabIndex={0}>
      <table className="w-full border-collapse text-body-md">
        <thead>
          <tr className="border-b border-border text-left">
            <th className="py-2 pr-4 font-semibold">Concept</th>
            <th className="py-2 pr-4 font-semibold">Group</th>
            <th className="hidden py-2 pr-4 font-semibold md:table-cell">Covers</th>
            {showStatus && <th className="py-2 font-semibold">Status</th>}
          </tr>
        </thead>
        <tbody>
          {concepts.map((concept) => (
            <tr key={concept.slug} className="border-b border-border align-top">
              <td className="py-2 pr-4">
                <ConceptCell track={track} section={section} concept={concept} />
              </td>
              <td className="py-2 pr-4 text-muted-foreground">{concept.group}</td>
              <td className="hidden py-2 pr-4 text-muted-foreground md:table-cell">{concept.covers.join(", ")}</td>
              {showStatus && (
                <td className="py-2">
                  <StatusBadge status={concept.status} />
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ConceptCell({ track, section, concept }: { track: string; section: string; concept: TConceptSummary }) {
  if (concept.status === "covered-elsewhere") {
    const href = concept.coveredIn ? coveredInHref(concept.coveredIn) : null;
    const label = concept.coveredIn?.label.replace(/^↪\s*/, "") ?? "";
    return (
      <span className="text-muted-foreground">
        {concept.title}
        {href && (
          <>
            {" "}
            <Link href={href} className="text-primary underline underline-offset-3">
              Covered in {label}
            </Link>
          </>
        )}
      </span>
    );
  }
  const className = concept.hasPage
    ? "text-primary underline underline-offset-3"
    : "text-muted-foreground hover:text-foreground hover:underline";
  return (
    <Link href={conceptHref(track, section, concept.slug)} className={className}>
      {concept.title}
    </Link>
  );
}
