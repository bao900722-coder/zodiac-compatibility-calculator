"use client";

import { useEffect, useState } from "react";

/**
 * Card checkout is not connected yet: the Worker's checkout route sends a browser
 * here with ?payments=not_connected. The note says so where the buy buttons sit.
 */
export default function PaymentsNote() {
  const [notConnected, setNotConnected] = useState(false);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("payments") === "not_connected") {
      setNotConnected(true);
    }
  }, []);
  if (!notConnected) return null;
  return (
    <p className="zdc-note" role="status">
      Card checkout is not connected yet. The calculator stays free — the paid reports will be
      available once payments are switched on.
    </p>
  );
}
