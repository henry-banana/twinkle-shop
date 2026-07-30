import { NextResponse } from "next/server";

import { parseServerEnv } from "@/lib/env/schema";

export function proxy() {
  parseServerEnv(process.env);
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
