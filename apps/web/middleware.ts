import { authMiddleware } from '@clerk/nextjs';

/**
 * Authentication middleware configuration
 * Protects all routes except those explicitly marked as public
 */
export default authMiddleware({
  // Public routes that don't require authentication
  publicRoutes: [
    '/',
    '/sign-in(.*)',
    '/sign-up(.*)',
    '/api/webhooks/clerk',
    '/api/webhooks/stripe',
    '/api/health',
    '/api/contact',
    '/features',
    '/pricing',
    '/demo',
    '/docs',
    '/about',
    '/contact',
    '/privacy',
    '/terms',
  ],
  // Routes that can be accessed while signed out but will show user info if signed in
  ignoredRoutes: [
    '/api/webhooks/clerk',
  ],
});

export const config = {
  matcher: ['/((?!.+\\.[\\w]+$|_next).*)', '/', '/(api|trpc)(.*)'],
};
