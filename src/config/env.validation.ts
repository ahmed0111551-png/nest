export function validateEnv(env: Record<string, string>) {
  for (const key of ['DB_URI', 'DB_NAME', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET']) {
    if (!env[key]) throw new Error(`Missing environment variable: ${key}`);
  }
  return env;
}
