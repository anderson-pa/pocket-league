import type { Metadata } from "next";
import { signIn } from "@/app/actions";
import { ActionForm } from "@/components/ActionForm";
import { Flap } from "@/components/Flap";

export const metadata: Metadata = { title: "Sign in", manifest: "/manifest.webmanifest" };

export default function LoginPage() {
  return (
    <>
      <Flap><span className="wordmark">Pocket League</span></Flap>
      <main className="page narrow">
        <h1>Keeping score?</h1>
        <p className="lede">Enter the scorekeeper passcode. Following along needs only the link you were sent.</p>
        <ActionForm action={signIn} submit="Sign in">
          <label className="field">Passcode
            <input name="passcode" type="password" required autoComplete="current-password" />
          </label>
        </ActionForm>
      </main>
    </>
  );
}
