"use client";
import { useEffect, useState } from "react";
import { Icon } from "./Icon";

export function OfflineBanner() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const sync = () => setOnline(navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);
  if (online) return null;
  return (
    <div role="status" className="px-page-margin lg:px-gutter-xl py-gutter-sm bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container font-label text-label-md flex items-center gap-gutter-sm">
      <Icon name="wifi_off" size={18} /> You are offline. Prices may be out of date. Reconnect to place orders.
    </div>
  );
}
