import "dotenv/config";
import { defineConfig, env } from "prisma/config";

function resolveDatabaseUrl(): string {
  const databaseUrl = env("DATABASE_URL");

  if (process.env.NODE_ENV !== "production") {
    return databaseUrl;
  }

  const url = new URL(databaseUrl);

  url.searchParams.set("sslmode", "require");
  url.searchParams.set(
    "sslcert",
    "prisma/certs/aws-rds-global-bundle.pem",
  );


  return url.toString();
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: resolveDatabaseUrl(),
    shadowDatabaseUrl:
      process.env.SHADOW_DATABASE_URL,
  },
});
