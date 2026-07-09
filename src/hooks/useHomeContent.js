import { useEffect, useState } from "react";
import Store from "../lib/store.js";

export function useHomeContent() {
  const [home, setHome] = useState(() => Store.getHomeContent());

  useEffect(() => {
    const refresh = () => setHome(Store.getHomeContent());
    window.addEventListener("focus", refresh);
    window.addEventListener("israa-home-update", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      window.removeEventListener("israa-home-update", refresh);
    };
  }, []);

  return home;
}
