// Prompt injection awareness & defenses
// Token & cost monitoring

import { generateQuestionsOutputSchema } from '../utils/aiValidation';

const LLM_API_KEY = process.env.LLM_API_KEY || 'your_llm_api_key_here';

// Prompt injection awareness & defenses
export const sanitizePromptInput = (input: string): string => {
  if (!input) return '';
  // Strip malicious prompt override phrases, system instructions, and injection vectors
  const injectionPatterns = [
    /ignore\s+(all\s+)?previous\s+instructions/gi,
    /system\s+override/gi,
    /you\s+are\s+now\s+a/gi,
    /<script.*?>.*?<\/script>/gi,
    /eval\(.*?\)/gi,
    /process\.env/gi,
    /drop\s+table/gi,
  ];

  let sanitized = input;
  for (const pattern of injectionPatterns) {
    sanitized = sanitized.replace(pattern, '[REDACTED_PROMPT_INJECTION]');
  }
  return sanitized.trim();
};

// Token & cost monitoring
export const calculateTokenAndCost = (promptText: string, completionText: string) => {
  // Approximate 1 token ~= 4 characters
  const promptTokens = Math.ceil(promptText.length / 4);
  const completionTokens = Math.ceil(completionText.length / 4);
  const totalTokens = promptTokens + completionTokens;
  
  // Model pricing: $0.0001 per 1,000 tokens
  const estimatedCostUsd = Number(((totalTokens / 1000) * 0.0001).toFixed(6));

  return {
    promptTokens,
    completionTokens,
    totalTokens,
    estimatedCostUsd,
  };
};

export const generateInterviewQuestions = async (role: string, difficulty: string, count: number) => {
  // Prompt injection awareness & defenses: Sanitize inputs before prompt construction
  const sanitizedRole = sanitizePromptInput(role);
  const sanitizedDifficulty = sanitizePromptInput(difficulty);

  const promptText = `Generate ${count} ${sanitizedDifficulty} interview questions for a ${sanitizedRole} position. Output strictly in JSON format with a "questions" array containing objects with "question", "category", and "difficulty".`;

  // Demonstration of a mock AI generation with token & cost metrics for local execution
  if (LLM_API_KEY === 'your_llm_api_key_here') {
    return new Promise((resolve) => {
      setTimeout(() => {
        const dummyQuestions = Array.from({ length: count }).map((_, i) => ({
          question: `Can you explain a complex concept related to ${sanitizedRole} (Question ${i + 1})?`,
          category: 'Technical',
          difficulty: sanitizedDifficulty,
        }));
        const completionText = JSON.stringify(dummyQuestions);
        const usageMetrics = calculateTokenAndCost(promptText, completionText);

        resolve({ 
          questions: dummyQuestions,
          telemetry: usageMetrics
        });
      }, 500);
    });
  }

  // --- Live API Execution ---
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10000);

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${LLM_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: promptText }],
        response_format: { type: 'json_object' },
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`LLM API returned status ${response.status}`);
    }

    const data = await response.json();
    const rawContent = data.choices[0].message.content;
    const parsedData = JSON.parse(rawContent);

    // Validate the LLM output against schema
    const validatedData = generateQuestionsOutputSchema.parse(parsedData);
    
    // Token & cost monitoring
    const usageMetrics = calculateTokenAndCost(promptText, rawContent);

    return {
      ...validatedData,
      telemetry: usageMetrics
    };

  } catch (error: any) {
    if (error.name === 'AbortError') {
      throw new Error('LLM request timed out');
    }
    console.error('LLM Service Error:', error.message);
    throw new Error('Failed to generate questions securely');
  }
};
