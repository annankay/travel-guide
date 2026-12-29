"use client";

import { useState } from "react";
import { toSharedList, writeShareText } from "../lib/share";
import type { Results, Search } from "../lib/types";

export function ShareButton({ search, results }: { search: Search; results: Results }) {
  const [copied, setCopied] = useState("");
  const [link, setLink] = useState("");
  const usedLocation = "location" in search.where;

  const share = async () => {
    const url = `${window.location.origin}/list#${writeShareText(toSharedList(search, results, new Date()))}`;
    setCopied("");
    setLink("");
    if (navigator.share) {
      try {
        await navigator.share({ title: "Accra list", url });
        return;
      } catch (error) {
        // Closing the share menu is not a problem. For anything else, copy instead.
        if ((error as Error).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied("Link copied. Paste it into a message.");
    } catch {
      setLink(url);
    }
  };

  return (
    <div className="share">
      <button type="button" className="main-button" onClick={share}>Share this list</button>
      <p role="status" className="hint">{copied}</p>
      {link && (
        <label>
          Copy this link
          <input readOnly value={link} onFocus={(e) => e.target.select()} />
        </label>
      )}
      <p className="hint">
        The link includes these places and your answers.{usedLocation && " It doesn't include your location."}
      </p>
    </div>
  );
}
