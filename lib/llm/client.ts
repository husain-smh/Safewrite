import OpenAI from 'openai';

let openaiClient: OpenAI | null = null;

function getOpenAIClient(): OpenAI {
  if (!openaiClient) {
    openaiClient = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }
  return openaiClient;
}

export interface GenerationResult {
  success: boolean;
  content?: string;
  error?: string;
}

/**
 * Generate content using the LLM
 */
export async function generateContent(
  systemPrompt: string,
  userPrompt: string
): Promise<GenerationResult> {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return {
        success: false,
        error: 'API key not configured',
      };
    }

    const openai = getOpenAIClient();
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: systemPrompt,
        },
        {
          role: 'user',
          content: userPrompt,
        },
      ],
      max_tokens: 2048,
      temperature: 0.7,
    });

    const content = response.choices[0]?.message?.content;

    if (!content) {
      return {
        success: false,
        error: 'No content generated',
      };
    }

    return {
      success: true,
      content,
    };
  } catch (error) {
    console.error('LLM generation error:', error);
    return {
      success: false,
      error: 'Generation failed',
    };
  }
}
