import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(req: NextRequest) {
  return NextResponse.redirect(new URL("/chat", req.url));
}

export const config = {
  matcher: ["/app", "/app/:path*"],
};
