import { useEffect, useRef, useState } from "react";
import { getMissionOrderUrl } from "./api";
import { isActiveSessionScope } from "../../app/sessionScope";
import { DownloadIcon } from "../../components/common/Icons";
import { uiClasses } from "../../components/common/uiClasses";

export default function MissionOrderButton({ tripId, token, sessionScope }) {
  const [pending, setPending] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [message, setMessage] = useState("");
  const active = useRef(true);

  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);

  const requestAndOpen = async () => {
    if (pending) return;
    setAttempted(true);
    const requestedFor = sessionScope;
    setPending(true);
    setMessage("");
    const popup = window.open("about:blank", "_blank");
    if (!popup) {
      setPending(false);
      setMessage(
        "Autorisez les fenêtres contextuelles puis redemandez le lien.",
      );
      return;
    }
    try {
      const result = await getMissionOrderUrl(tripId, token);
      if (!active.current || !isActiveSessionScope(requestedFor)) {
        popup.close();
        return;
      }
      if (typeof result?.url !== "string" || !result.url) {
        throw new Error("L’API n’a pas retourné de lien de téléchargement.");
      }
      popup.opener = null;
      popup.location.replace(result.url);
      setMessage(
        `Le document s’ouvre. Le lien expire dans ${Math.round((result.expiresIn || 900) / 60)} minutes. Si le PDF ne s’ouvre pas, redemandez le lien.`,
      );
    } catch (error) {
      popup.close();
      if (active.current && isActiveSessionScope(requestedFor)) {
        setMessage(error.message || "Impossible de demander le document.");
      }
    } finally {
      if (active.current && isActiveSessionScope(requestedFor)) {
        setPending(false);
      }
    }
  };

  return (
    <div className="space-y-2.5">
      <button
        type="button"
        onClick={requestAndOpen}
        disabled={pending}
        className={`${uiClasses.btnSecondary} border-blue-200 text-blue-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-800`}
      >
        <DownloadIcon className="h-4 w-4" />
        <span>
          {pending
            ? "Demande du lien…"
            : attempted
              ? "Redemander le lien"
              : "Télécharger l’ordre de mission"}
        </span>
      </button>
      {message && (
        <p
          role="status"
          className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700"
        >
          {message}
        </p>
      )}
    </div>
  );
}
