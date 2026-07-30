"use client";

import { useEffect, useState } from "react";
import { defaultSettings } from "@/server/settings/contract";
import { InstagramLink } from "@/features/analytics/instagram-link";

export function StorefrontFooter() {
  const [instagramUrl, setInstagramUrl] = useState(
    defaultSettings.instagram_url,
  );

  useEffect(() => {
    void fetch("/api/settings/public")
      .then(async (response) => {
        if (!response.ok) return;
        const body = await response.json();
        if (typeof body.data?.settings?.instagram_url === "string")
          setInstagramUrl(body.data.settings.instagram_url);
      })
      .catch(() => undefined);
  }, []);

  return (
    <footer className="mt-auto border-t border-pink-100 py-8 text-center text-sm text-stone-500">
      Đồ len thủ công, làm bằng cả trái tim. Theo dõi{" "}
      <InstagramLink href={instagramUrl} />.
    </footer>
  );
}
