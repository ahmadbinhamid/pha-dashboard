import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/auth";
import { IMPERSONATION_ENDED_PATH, IMPERSONATION_HASH_PARAM } from "@/config/impersonation";
import { FullPageSpinner } from "@/components/shared/FullPageSpinner";

// Console entry point: moves the fragment's token into this tab's session.
export default function ImpersonatePage() {
  const navigate = useNavigate();
  const { enterImpersonation } = useAuth();

  useEffect(() => {
    const token = new URLSearchParams(window.location.hash.slice(1)).get(IMPERSONATION_HASH_PARAM);
    // Drop the token from the address bar and history straight away.
    window.history.replaceState(null, "", window.location.pathname);
    if (!token) {
      void navigate(IMPERSONATION_ENDED_PATH, { replace: true });
      return;
    }
    enterImpersonation(token);
    void navigate("/", { replace: true });
  }, [enterImpersonation, navigate]);

  return <FullPageSpinner />;
}
