/**
 * Secret used to sign NextAuth session tokens. Shared by the auth route,
 * getServerSession() and the proxy so they always agree.
 *
 * Set NEXTAUTH_SECRET in .env.local (one is generated for you). The fallback
 * only exists so a fresh checkout runs in development without configuration —
 * never rely on it in production.
 */
const DEV_FALLBACK_SECRET = "legitize-dev-only-secret-change-me-0d6f2c1e9b8a4f37";

export const AUTH_SECRET: string = process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET || DEV_FALLBACK_SECRET;

export const USING_FALLBACK_SECRET = AUTH_SECRET === DEV_FALLBACK_SECRET;
