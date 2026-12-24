"use client";

import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { Suspense } from "react";

const TABS = [
  { href: "/", label: "Leagues", segments: [null, "leagues"] },
  { href: "/players", label: "Players", segments: ["players"] },
  { href: "/teams", label: "Teams", segments: ["teams"] },
];

export function Nav() {
  return (
    <nav className="tabs" aria-label="Main">
      <Suspense fallback={<Tabs />}><CurrentTabs /></Suspense>
    </nav>
  );
}

function CurrentTabs() {
  return <Tabs segment={useSelectedLayoutSegment()} />;
}

/** Without a segment, nothing is marked as the current page yet. */
function Tabs({ segment }: { segment?: string | null }) {
  return TABS.map((tab) => (
    <Link
      key={tab.href}
      href={tab.href}
      aria-current={segment !== undefined && tab.segments.includes(segment) ? "page" : undefined}
    >
      {tab.label}
    </Link>
  ));
}
