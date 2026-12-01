"use client";
import { useEffect, useState } from "react";

/** Heure (si aujourd'hui) ou date courte, à l'heure locale du téléphone de la personne. */
export function LocalTime({ iso }: { iso: string }) {
  const [label, setLabel] = useState("");
  useEffect(() => {
    const d = new Date(iso);
    setLabel(
      d.toDateString() === new Date().toDateString()
        ? d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })
        : d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" }),
    );
  }, [iso]);
  return <time dateTime={iso}>{label}</time>;
}
