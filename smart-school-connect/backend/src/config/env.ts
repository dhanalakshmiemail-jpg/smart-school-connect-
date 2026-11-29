import dotenv from 'dotenv';

dotenv.config();

const list = (v: string | undefined) =>
  (v ?? '').split(',').map((s) => s.trim().replace(/\/+$/, '')).filter(Boolean);

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 5000),
  mongoUri: process.env.MONGODB_URI ?? '',
  frontendOrigins: list(process.env.FRONTEND_URL ?? 'http://localhost:5173'),
  // Sign-in uses a Bearer token (no cookies), so allowing *.vercel.app origins is safe and avoids
  // CORS failures from preview URLs. Set ALLOW_VERCEL_ORIGINS=false to allow only FRONTEND_URL.
  allowVercelOrigins: (process.env.ALLOW_VERCEL_ORIGINS ?? 'true').toLowerCase() !== 'false',
  aiProvider: (process.env.AI_PROVIDER ?? 'gemini').toLowerCase(),
  geminiKey: process.env.GEMINI_API_KEY ?? '',
  geminiModel: process.env.GEMINI_MODEL ?? 'gemini-2.0-flash',
  groqKey: process.env.GROQ_API_KEY ?? '',
  groqModel: process.env.GROQ_MODEL ?? 'llama-3.1-8b-instant',
  openRouterKey: process.env.OPENROUTER_API_KEY ?? '',
  openRouterModel: process.env.OPENROUTER_MODEL ?? 'meta-llama/llama-3.1-8b-instruct:free',
  jwtSecret(): string {
    const secret = process.env.JWT_SECRET ?? '';
    // Local development only: allow a built-in key so an empty JWT_SECRET does not block sign-in.
    if (secret.length < 16 && (process.env.NODE_ENV ?? 'development') !== 'production') {
      console.warn('[warn] JWT_SECRET is empty or short; using an insecure development key. Set a real one in backend/.env.');
      return 'dev-only-insecure-secret-change-me-please-0123456789';
    }
    if (secret.length < 16) throw new Error('JWT_SECRET is missing or too short (use at least 32 characters).');
    return secret;
  },
};
