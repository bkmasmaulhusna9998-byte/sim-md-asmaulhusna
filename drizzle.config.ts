import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';

const dbUrl = process.env.TURSO_DATABASE_URL || 'file:local.db';
const isTursoCloud = dbUrl.startsWith('libsql://') || dbUrl.startsWith('https://');

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: isTursoCloud ? 'turso' : 'sqlite',
  dbCredentials: isTursoCloud
    ? {
        url: dbUrl,
        authToken: process.env.TURSO_AUTH_TOKEN!,
      }
    : {
        url: dbUrl,
      },
});
