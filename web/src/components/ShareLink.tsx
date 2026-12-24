"use client";

import { useState } from "react";

export function ShareLink({ path, leagueName }: { path: string; leagueName: string }) {
  const [message, setMessage] = useState("");

  async function share() {
    const url = new URL(path, window.location.origin).toString();
    try {
      if (navigator.share) {
        await navigator.share({ title: leagueName, url });
      } else {
        await navigator.clipboard.writeText(url);
        setMessage("Link copied.");
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setMessage(`Copy this link: ${url}`);
    }
  }

  return (
    <>
      <div className="buttons">
        <button type="button" className="button" onClick={share}>Share link</button>
        <a className="button quiet" href={path} target="_blank">See what friends see</a>
      </div>
      <p className="message" role="status">{message}</p>
    </>
  );
}
