"use client";

import { useEffect, useRef, useState } from "react";

const ADDRESS = "hello@sewhail.com";

// Copies the address instead of opening a mail app. If the clipboard is not
// available, it falls back to the mailto link it is.
export function CopyEmail() {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copy(event: React.MouseEvent<HTMLAnchorElement>) {
    if (!navigator.clipboard) return;
    event.preventDefault();
    try {
      await navigator.clipboard.writeText(ADDRESS);
    } catch {
      window.location.href = `mailto:${ADDRESS}`;
      return;
    }
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <span className="copy-email">
      <a href={`mailto:${ADDRESS}`} onClick={copy} title={`copy ${ADDRESS}`}>
        email
      </a>
      <span className="copy-email-note" data-show={copied} role="status" aria-live="polite">
        {copied ? "copied" : ""}
      </span>
    </span>
  );
}
