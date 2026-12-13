const protectedPaths = new Set([
  '/dashboard',
  '/planner',
  '/finance',
  '/finance/subscriptions',
  '/diary',
  '/calendar',
  '/reports',
  '/assistant',
  '/settings',
]);

export function getPostLoginPath(from) {
  if (!from || !protectedPaths.has(from.pathname)) {
    return '/dashboard';
  }

  return `${from.pathname}${from.search || ''}${from.hash || ''}`;
}
