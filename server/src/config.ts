const env = process.env;

function required(name: string): string {
  const v = env[name];
  if (!v) throw new Error(`Variable d'environnement manquante : ${name}`);
  return v;
}

export const config = {
  databaseUrl: required('DATABASE_URL'),
  jwtSecret: required('JWT_SECRET'),
  port: Number(env.PORT ?? 3000),
  corsOrigin: (env.CORS_ORIGIN ?? 'http://localhost:8081').split(','),
  uploadDir: env.UPLOAD_DIR ?? 'uploads',
  currency: env.CURRENCY ?? 'XAF',
  deliveryFee: Number(env.DELIVERY_FEE ?? 1000),
  commissionPercent: Number(env.COMMISSION_PERCENT ?? 10),
  momo: {
    mode: env.MOMO_MODE === 'mtn' ? ('mtn' as const) : ('mock' as const),
    baseUrl: env.MOMO_BASE_URL ?? 'https://sandbox.momodeveloper.mtn.com',
    targetEnv: env.MOMO_TARGET_ENV ?? 'sandbox',
    currency: env.MOMO_CURRENCY ?? 'EUR',
    subscriptionKey: env.MOMO_SUBSCRIPTION_KEY ?? '',
    apiUser: env.MOMO_API_USER ?? '',
    apiKey: env.MOMO_API_KEY ?? '',
  },
};

if (config.jwtSecret.length < 32) throw new Error('JWT_SECRET : 32 caractères minimum');
