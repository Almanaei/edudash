import { PrismaAdapter } from "@next-auth/prisma-adapter"
import { NextAuthOptions } from "next-auth"
import CredentialsProvider from "next-auth/providers/credentials"
import { prisma } from "@/lib/prisma"


declare module "next-auth" {
  interface Session {
    user: {
      id: string
      email: string
      name: string
      role: string
      languagePreference: string
      avatar?: string
    }
  }
  
  interface User {
    id: string
    email: string
    name: string
    role: string
    languagePreference: string
    avatar?: string
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string
    role: string
    languagePreference: string
  }
}

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Invalid credentials")
        }

        try {
          const user = await prisma.user.findUnique({
            where: { email: credentials.email },
            include: { permissions: true }
          })

          if (!user) {
            throw new Error("User not found")
          }

          // For demo purposes, we'll use a simple password comparison
          // In production, use proper password hashing with bcrypt
          const isPasswordValid = credentials.password === "admin123" // Temporary

          if (!isPasswordValid) {
            throw new Error("Invalid password")
          }

          return {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            languagePreference: user.languagePreference,
            avatar: user.avatar ?? undefined,
          }
        } catch (error) {
          // Re-throw known errors, or throw a generic error
          if (error instanceof Error) {
            throw error
          }
          throw new Error("Authentication failed")
        }
      }
    })
  ],
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
        token.role = user.role
        token.languagePreference = user.languagePreference
      }
      return token
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.id
        session.user.role = token.role
        session.user.languagePreference = token.languagePreference
      }
      return session
    }
  },
  pages: {
    signIn: "/auth/signin",
    error: "/auth/error",
  },
  secret: process.env.NEXTAUTH_SECRET,
}