import { useEffect, useState } from "react";
import Store from "../lib/store.js";
import { loadHomeContent } from "../lib/data.js";

export function useHomeContent() {
  const [home, setHome] = useState(() => Store.getHomeContent());

  useEffect(() => {
    let alive = true;
    loadHomeContent().then((h) => {
      if (alive && h) setHome(h);
    }).catch(() => {});
    const refresh = () => setHome(Store.getHomeContent());
    window.addEventListener("focus", refresh);
    window.addEventListener("israa-home-update", refresh);
    return () => {
      alive = false;
      window.removeEventListener("focus", refresh);
      window.removeEventListener("israa-home-update", refresh);
    };
  }, []);

  return home;
}
