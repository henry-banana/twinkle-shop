"use client";

import { useState } from "react";

import { postAuth } from "./auth-client";

export function SignOutButton() {
  const [busy, setBusy] = useState(false);

  return (
    <button
      className="button-secondary"
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        const result = await postAuth<{ signedOut: true }>("/api/auth/logout");
        if (result.success) window.location.assign("/");
        else setBusy(false);
      }}
    >
      {busy ? "Đang đăng xuất…" : "Đăng xuất"}
    </button>
  );
}
