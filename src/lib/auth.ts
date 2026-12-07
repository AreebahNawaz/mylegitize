import NextAuth, { type NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import bcrypt from "bcryptjs";

const SIGNIN_LIMIT = { limit: 10, windowMs: 15 * 60 * 1000 };

export const authOptions: NextAuthOptions = {
  // No PrismaAdapter in demo mode — JWT sessions only
  session: { strategy: "jwt" },
  pages: {
    signIn:  "/login",
    newUser: "/onboarding",
  },
  providers: [
    CredentialsProvider({
      name: "Email & Password",
      credentials: {
        email:    { label: "Email",    type: "email"    },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials.password) return null;

        const rl = rateLimit(`signin:${credentials.email.toLowerCase()}`, SIGNIN_LIMIT);
        if (!rl.allowed) throw new Error("TooManyRequests");

        const user = await prisma.user.findUnique({
          where: { email: credentials.email },
        });

        const dummyHash = "$2a$12$placeholderhashthatisnevercorrect0000000000000000000000";
        const hash      = (user as any)?.passwordHash ?? dummyHash;
        const valid     = await bcrypt.compare(credentials.password, hash);

        if (!user || !valid) return null;

        return { id: (user as any).id, name: (user as any).name ?? null, email: (user as any).email };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) token.id = user.id;
      return token;
    },
    async session({ session, token }) {
      if (session.user) session.user.id = token.id as string;
      return session;
    },
  },
};

export default NextAuth(authOptions);
