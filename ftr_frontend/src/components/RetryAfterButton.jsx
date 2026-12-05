import { useEffect, useState } from "react";

export default function RetryAfterButton({ error, disabled = false, onClick, children = "Réessayer", className = "" }) {
  const retryAfter = error?.retryAfter;
  const failedAt = error?.failedAt;
  const secondsHeader = Number(retryAfter);
  const parsedDate = Date.parse(retryAfter);
  const deadline = error?.status !== 429 || !retryAfter ? 0 : Number.isFinite(secondsHeader) && secondsHeader >= 0 && failedAt ? failedAt + secondsHeader * 1000 : Number.isNaN(parsedDate) ? 0 : parsedDate;
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!deadline || deadline <= Date.now()) return undefined;
    const timer = window.setTimeout(() => {
      setNow(Date.now());
      const interval = window.setInterval(() => setNow(Date.now()), 1000);
      cleanupInterval = interval;
    }, 0);
    let cleanupInterval;
    return () => { window.clearTimeout(timer); if (cleanupInterval) window.clearInterval(cleanupInterval); };
  }, [deadline]);
  const seconds = Math.max(0, Math.ceil((deadline - now) / 1000));
  const waiting = seconds > 0;
  return <button type="button" className={className} onClick={onClick} disabled={disabled || waiting} aria-disabled={disabled || waiting}>
    {waiting ? `Réessayer dans ${seconds} s` : children}
  </button>;
}
