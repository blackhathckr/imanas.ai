/**
 * Next.js Middleware
 *
 * Handles authentication and role-based access control for routes.
 * Uses JWT token decoding (Edge-compatible) instead of full auth().
 */

import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';

// Routes that don't require authentication
const publicRoutes = ['/', '/product', '/login', '/register', '/forgot-password', '/reset-password'];

// Routes that require PSYCHIATRIST role only
const psychiatristRoutes = ['/dashboard', '/patients', '/appointments', '/consultations', '/chat', '/settings'];

// Routes that require PATIENT role only (for patient portal)
const patientRoutes = ['/patient'];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip middleware for API routes, static files, and public assets
  if (
    pathname.startsWith('/api') ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/static') ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  // Get JWT token (Edge-compatible)
  const token = await getToken({
    req: request,
    secret: process.env.NEXTAUTH_SECRET,
  });

  // Check if route is public
  const isPublicRoute = publicRoutes.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );

  // If not authenticated and trying to access protected route
  if (!token && !isPublicRoute) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('callbackUrl', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // If authenticated and trying to access auth pages (login, register)
  if (token && (pathname === '/login' || pathname === '/register')) {
    // Redirect based on role
    const redirectUrl = token.role === 'PATIENT' ? '/patient' : '/dashboard';
    return NextResponse.redirect(new URL(redirectUrl, request.url));
  }

  // Check role-based access
  if (token) {
    const userRole = token.role as string;

    // Check psychiatrist-only routes
    const isPsychiatristRoute = psychiatristRoutes.some(
      (route) => pathname === route || pathname.startsWith(`${route}/`)
    );

    if (isPsychiatristRoute && userRole !== 'PSYCHIATRIST') {
      // Patients trying to access psychiatrist routes - redirect to patient portal
      return NextResponse.redirect(new URL('/patient', request.url));
    }

    // Check patient-only routes
    const isPatientRoute = patientRoutes.some(
      (route) => pathname === route || pathname.startsWith(`${route}/`)
    );

    if (isPatientRoute && userRole !== 'PATIENT') {
      // Psychiatrist trying to access patient routes - redirect to dashboard
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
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
