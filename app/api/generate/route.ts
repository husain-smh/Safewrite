import { NextRequest, NextResponse } from 'next/server';
import { validateInput } from '@/lib/validators/input-validator';
import { validateOutput } from '@/lib/validators/output-validator';
import { buildSecurePrompt, getSystemPrompt } from '@/lib/prompt/builder';
import { generateContent } from '@/lib/llm/client';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    // Parse request
    const body = await request.json();
    const { prompt } = body;

    if (!prompt || typeof prompt !== 'string') {
      return NextResponse.json(
        { success: false, error: 'invalid_input', message: 'Please provide a valid prompt' },
        { status: 400 }
      );
    }

    // LAYER 1: Input Validation
    const inputValidation = validateInput(prompt);

    if (!inputValidation.valid || inputValidation.blocked) {
      // Log for monitoring (but never log the actual suspicious content in production)
      console.warn('Blocked input attempt:', {
        reason: inputValidation.reason,
        score: inputValidation.suspicionScore,
      });

      return NextResponse.json(
        {
          success: false,
          error: 'blocked',
          message: 'Your request could not be processed. Please try rephrasing.',
        },
        { status: 400 }
      );
    }

    // LAYER 2: Build Secure Prompt
    const { systemPrompt, userPrompt } = buildSecurePrompt(inputValidation.sanitized);

    // LAYER 3: Generate Content
    const generation = await generateContent(systemPrompt, userPrompt);

    if (!generation.success || !generation.content) {
      return NextResponse.json(
        {
          success: false,
          error: 'generation_failed',
          message: 'Unable to generate content. Please try again.',
        },
        { status: 500 }
      );
    }

    // LAYER 4: Output Validation
    const outputValidation = validateOutput(generation.content, getSystemPrompt());

    if (!outputValidation.safe || outputValidation.leaked) {
      // Log the incident (never log the actual content that leaked)
      console.error('Output validation failed:', {
        reason: outputValidation.reason,
      });

      return NextResponse.json(
        {
          success: false,
          error: 'generation_failed',
          message: 'Unable to generate content. Please try again.',
        },
        { status: 500 }
      );
    }

    // Success - return clean content
    return NextResponse.json({
      success: true,
      content: generation.content,
    });
  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'server_error',
        message: 'An unexpected error occurred. Please try again.',
      },
      { status: 500 }
    );
  }
}
