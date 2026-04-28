import { auth } from "@/auth";

export default auth((req) => {
  const isLoggedIn = !!req.auth;
  const isAuthPage =
    req.nextUrl.pathname.startsWith("/login") ||
    req.nextUrl.pathname.startsWith("/signup");

  if (isAuthPage && isLoggedIn) {
    return Response.redirect(new URL("/journal", req.url));
  }
  if (
    !isAuthPage &&
    !isLoggedIn &&
    (req.nextUrl.pathname.startsWith("/journal") ||
      req.nextUrl.pathname.startsWith("/add") ||
      req.nextUrl.pathname.startsWith("/profile"))
  ) {
    return Response.redirect(new URL("/login", req.url));
  }
  return;
});

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
