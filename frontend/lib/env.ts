// Environment variables & secrets management

export const env = {
  NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api',
  NEXT_PUBLIC_WS_URL: process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:5000',
  NODE_ENV: process.env.NODE_ENV || 'development',
};

export const validateFrontendEnv = () => {
  const requiredClientVars = ['NEXT_PUBLIC_API_URL'];
  const missing = requiredClientVars.filter((v) => !process.env[v] && typeof window === 'undefined');
  
  if (missing.length > 0) {
    console.warn(`[WARN] Missing optional frontend environment variables: ${missing.join(', ')}. Falling back to defaults.`);
  }

  return env;
};

// Execute validation on initialization
validateFrontendEnv();
