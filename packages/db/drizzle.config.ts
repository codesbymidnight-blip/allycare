import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/schema/*.ts",
  out: "./drizzle/generated",
  dbCredentials: {
    url: process.env.DATABASE_MIGRATOR_URL ?? "postgresql://ally_migrator:synthetic_migrator_pw_change_me@localhost:5432/ap_care_dev"
  },
  strict: true,
  verbose: true
});
