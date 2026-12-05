import { NextResponse, type NextRequest } from "next/server";

/** Repassa o caminho da página para os layouts (usado no modo de manutenção). */
export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.set("x-pathname", request.nextUrl.pathname);
  return NextResponse.next({ request: { headers } });
}

export const config = { matcher: ["/((?!api|_next|uploads|favicon.ico).*)"] };
