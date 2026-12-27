import { NextRequest, NextResponse } from 'next/server'

// The cookie may outlive its session, so /login and /register check the real
// session in their pages. Redirecting them here would loop with /dashboard.
export function proxy(request: NextRequest) {
  const sessionToken =
    request.cookies.get('__Secure-better-auth.session_token') ??
    request.cookies.get('better-auth.session_token')

  if (sessionToken?.value) {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/'],
}
