import type { ApiResult } from "@/lib/contracts/api";

export function safeReturnTo(value: string | undefined): string {
  return value?.startsWith("/") && !value.startsWith("//")
    ? value
    : "/account";
}

export async function postAuth<T>(
  endpoint: string,
  payload?: unknown,
): Promise<ApiResult<T>> {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "content-type": "application/json" },
    ...(payload === undefined ? {} : { body: JSON.stringify(payload) }),
  });
  return (await response.json()) as ApiResult<T>;
}
