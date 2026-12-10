# AgroPulse project instructions

## Stack

AgroPulse is a Next.js App Router application using TypeScript, tRPC, Zod, NextAuth, Prisma, PostgreSQL, Tailwind CSS, and shadcn/ui.

## Folder structure

- `src/app/`: App Router pages and API route handlers
- `src/server/api/routers/`: Zod-validated tRPC procedures
- `src/server/auth/` and `src/server/db.ts`: authentication and the Prisma singleton
- `src/components/ui/`: shared shadcn/ui primitives
- `src/components/`: feature and dashboard components
- `prisma/schema.prisma`, `prisma/migrations/`, `prisma/seed*.ts`: data models, migrations, and seed scripts
- `generated/prisma/`: generated Prisma Client

## Feature requirements

Every feature must use Prisma models for application data, tRPC routers with Zod input validation for API operations, TypeScript types, and shadcn/ui components for user interfaces. Preserve existing models and features, keep credentials in environment variables, and add or update the relevant Prisma migration and documentation when the data model changes.
