import dotenv from 'dotenv';
// Environment variables & secrets management
dotenv.config();

export const validateEnv = (): { valid: boolean; missing: string[] } => {
  const requiredVars = [
    'PORT',
    'DATABASE_URL',
    'MONGODB_URI',
    'REDIS_URL',
    'JWT_SECRET',
    'LLM_API_KEY'
  ];

  const missingVars = requiredVars.filter((v) => !process.env[v]);

  if (missingVars.length > 0) {
    const errorMsg = `[FATAL] Missing required environment variables: ${missingVars.join(', ')}`;
    console.error(errorMsg);
    if (process.env.NODE_ENV !== 'test') {
      process.exit(1);
    }
    return { valid: false, missing: missingVars };
  }

  return { valid: true, missing: [] };
};

export const getEnvVar = (key: string, defaultValue?: string): string => {
  const value = process.env[key] || defaultValue;
  if (!value) {
    throw new Error(`[Env Error] Required environment variable "${key}" is not set.`);
  }
  return value;
};

