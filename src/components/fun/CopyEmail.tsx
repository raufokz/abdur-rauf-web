"use client";

import { useEffect, useState } from "react";
import { track } from "@/lib/track";

export function CopyEmail({ email, className }: { email: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(id);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      track("email_copy");
    } catch {
      location.href = `mailto:${email}`;
    }
  };
  return (
    <>
      <button type="button" className={className} onClick={copy}>{copied ? "Copied ✓" : "Copy email"}</button>
      <span className="sr-only" role="status">{copied && "Email copied"}</span>
    </>
  );
}
