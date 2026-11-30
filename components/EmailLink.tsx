"use client";

import { useState } from "react";

// Adresse encodée en base64 : elle n'apparaît en clair ni dans le HTML ni dans le JS livré.
const ENCODED = "c2ViYXN0aWVuLmxhdTIwMjFAZ21haWwuY29t";

type Props = {
  className: string;
  arrow?: boolean;
};

export function EmailLink({ className, arrow }: Props) {
  const [email, setEmail] = useState<string | null>(null);
  const suffix = arrow && <span className="ds-arrow">→</span>;

  if (email) {
    return (
      <a className={className} href={`mailto:${email}`} ref={(el) => el?.focus()}>
        {email} {suffix}
      </a>
    );
  }

  return (
    <button
      type="button"
      className={`email-reveal ${className}`}
      onClick={() => setEmail(atob(ENCODED))}
    >
      Afficher mon e-mail {suffix}
    </button>
  );
}
