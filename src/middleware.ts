import { NextResponse, type NextRequest } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";

type CookieToSet = { name: string; value: string; options: CookieOptions };

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });

  // Referral tracking: ?ref=CODE is stored for 30 days and attached to orders/sign-ups.
  const ref = request.nextUrl.searchParams.get("ref");
  if (ref && /^[A-Za-z0-9]{4,16}$/.test(ref)) {
    response.cookies.set("apex_ref", ref.toUpperCase(), { maxAge: 60 * 60 * 24 * 30, sameSite: "lax", httpOnly: true, path: "/" });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return response; // demo mode

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet: CookieToSet[]) => {
        toSet.forEach(({ name, value }) => request.cookies.set(name, value));
        const refCookie = response.cookies.get("apex_ref");
        response = NextResponse.next({ request });
        if (refCookie) response.cookies.set(refCookie);
        toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // Refreshes the session cookie if needed.
  const { data: { user } } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  if (!user && (path.startsWith("/admin") || (path.startsWith("/account") && path !== "/account/login" && path !== "/account/register" && path !== "/account/reset"))) {
    const login = request.nextUrl.clone();
    login.pathname = "/account/login";
    login.searchParams.set("next", path);
    return NextResponse.redirect(login);
  }
  // Role checks for /admin happen server-side in the admin layout and in the database (RLS).
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|api/stripe/webhook|.*\\.(?:svg|png|jpg|jpeg|webp)$).*)"],
};
