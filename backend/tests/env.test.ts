// Environment variables & secrets management
import { describe, it, expect } from 'vitest';
import { validateEnv, getEnvVar } from '../src/config/env';

describe('Environment Variables & Secrets Management', () => {
  it('should validate environment variables successfully when required keys exist', () => {
    process.env.PORT = '5000';
    process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/db';
    process.env.MONGODB_URI = 'mongodb://localhost:27017/db';
    process.env.REDIS_URL = 'redis://localhost:6379';
    process.env.JWT_SECRET = 'test_secret_key';
    process.env.LLM_API_KEY = 'test_llm_key';

    const result = validateEnv();
    expect(result.valid).toBe(true);
    expect(result.missing).toHaveLength(0);
  });

  it('should detect missing environment variables safely', () => {
    const originalSecret = process.env.JWT_SECRET;
    delete process.env.JWT_SECRET;

    const result = validateEnv();
    expect(result.valid).toBe(false);
    expect(result.missing).toContain('JWT_SECRET');

    // Restore
    process.env.JWT_SECRET = originalSecret || 'test_secret_key';
  });

  it('should retrieve existing env variable via getEnvVar helper', () => {
    process.env.TEST_VAR = 'custom_value';
    expect(getEnvVar('TEST_VAR')).toBe('custom_value');
  });

  it('should throw error when accessing unset required env variable without default', () => {
    expect(() => getEnvVar('NON_EXISTENT_VAR')).toThrow('[Env Error]');
  });
});
