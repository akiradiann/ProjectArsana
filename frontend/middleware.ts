import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  // Define protected paths
  const protectedPaths = ['/letters', '/dashboard', '/profile'];
  const isProtectedPath = protectedPaths.some(path => 
    request.nextUrl.pathname.startsWith(path)
  );

  // Check for session cookie (named 'sid' as configured in backend)
  const sessionCookie = request.cookies.get('sid');

  if (isProtectedPath && !sessionCookie) {
    const loginUrl = new URL('/login', request.url);
    // Add returnUrl? Not strictly needed by requirement but good UX.
    return NextResponse.redirect(loginUrl);
  }

  // If trying to access login page while authenticated, redirect to letters
  if (request.nextUrl.pathname === '/login' && sessionCookie) {
    return NextResponse.redirect(new URL('/letters/incoming', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
};
