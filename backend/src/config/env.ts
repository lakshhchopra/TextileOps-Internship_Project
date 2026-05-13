import 'dotenv/config';

function required(name: string, fallback?: string): string {
  const v = process.env[name] ?? fallback;
  if (v === undefined) throw new Error(`Missing required environment variable: ${name}`);
  return v;
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 5000),
  frontendUrl: process.env.FRONTEND_URL ?? 'http://localhost:5173',
  jwtSecret: required('JWT_SECRET', 'dev-only-change-me-in-production-please'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  aiProvider: process.env.AI_PROVIDER ?? 'none',
  openaiApiKey: process.env.OPENAI_API_KEY ?? '',
  anthropicApiKey: process.env.ANTHROPIC_API_KEY ?? '',
  isProduction: process.env.NODE_ENV === 'production',
};
