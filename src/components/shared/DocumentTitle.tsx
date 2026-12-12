import { useEffect } from "react";
import { usePathname } from "@/hooks/usePathname";
import { pageTitleFor } from "@/config/pageTitles";

export function DocumentTitle() {
  const pathname = usePathname();

  useEffect(() => {
    document.title = pageTitleFor(pathname);
  }, [pathname]);

  return null;
}
