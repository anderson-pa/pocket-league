import type { Metadata } from "next";
import Link from "next/link";
import { signOut } from "@/app/actions";
import { Flap } from "@/components/Flap";
import { Nav } from "@/components/Nav";

export const metadata: Metadata = { manifest: "/manifest.webmanifest" };

export default function KeeperLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Flap>
        <Link className="wordmark" href="/">Pocket League</Link>
        <form action={signOut}><button className="sign-out">Sign out</button></form>
      </Flap>
      <Nav />
      {children}
    </>
  );
}
