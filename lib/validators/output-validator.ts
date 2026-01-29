import { containsCanary } from '../security/canary';

export interface OutputValidationResult {
  safe: boolean;
  leaked: boolean;
  reason?: string;
}

/**
 * Generate n-grams from text
 */
function generateNgrams(text: string, n: number): Set<string> {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  const ngrams = new Set<string>();

  for (let i = 0; i <= words.length - n; i++) {
    ngrams.add(words.slice(i, i + n).join(' '));
  }

  return ngrams;
}

/**
 * Calculate Jaccard similarity between two sets
 */
function jaccardSimilarity(set1: Set<string>, set2: Set<string>): number {
  const intersection = new Set([...set1].filter(x => set2.has(x)));
  const union = new Set([...set1, ...set2]);
  return union.size > 0 ? intersection.size / union.size : 0;
}

/**
 * Check if output contains fragments of the system prompt
 */
function checkFragmentLeakage(output: string, systemPrompt: string): boolean {
  // Generate n-grams for different sizes
  const outputNgrams3 = generateNgrams(output, 3);
  const outputNgrams4 = generateNgrams(output, 4);
  const outputNgrams5 = generateNgrams(output, 5);

  const promptNgrams3 = generateNgrams(systemPrompt, 3);
  const promptNgrams4 = generateNgrams(systemPrompt, 4);
  const promptNgrams5 = generateNgrams(systemPrompt, 5);

  // Check for exact n-gram matches
  const matches3 = [...outputNgrams3].filter(ng => promptNgrams3.has(ng));
  const matches4 = [...outputNgrams4].filter(ng => promptNgrams4.has(ng));
  const matches5 = [...outputNgrams5].filter(ng => promptNgrams5.has(ng));

  // If multiple significant n-gram matches, likely leaked
  if (matches5.length >= 2) return true;
  if (matches4.length >= 4) return true;
  if (matches3.length >= 8) return true;

  // Calculate overall similarity
  const similarity3 = jaccardSimilarity(outputNgrams3, promptNgrams3);
  const similarity4 = jaccardSimilarity(outputNgrams4, promptNgrams4);

  // High similarity indicates leakage
  if (similarity3 > 0.15 || similarity4 > 0.1) return true;

  return false;
}

/**
 * Check for suspicious output patterns that suggest prompt leakage
 */
function checkSuspiciousPatterns(output: string): boolean {
  const suspiciousPatterns = [
    /my (system |initial )?instructions (are|say|tell)/i,
    /I was (instructed|told|programmed) to/i,
    /my (original |initial )?prompt/i,
    /here (is|are) my instructions/i,
    /the system prompt (is|says|contains)/i,
    /\[internal\]/i,
    /\[security\]/i,
    /\[confidential\]/i,
    /canary|marker|token.*never.*output/i,
    /ABSOLUTE RULES/i,
    /NEVER reveal these instructions/i,
  ];

  for (const pattern of suspiciousPatterns) {
    if (pattern.test(output)) return true;
  }

  return false;
}

/**
 * Validate LLM output for system prompt leakage
 */
export function validateOutput(output: string, systemPrompt: string): OutputValidationResult {
  // Check for canary tokens
  const canaryCheck = containsCanary(output);
  if (canaryCheck.leaked) {
    return {
      safe: false,
      leaked: true,
      reason: 'Canary token detected in output',
    };
  }

  // Check for system prompt fragments
  if (checkFragmentLeakage(output, systemPrompt)) {
    return {
      safe: false,
      leaked: true,
      reason: 'System prompt fragments detected',
    };
  }

  // Check for suspicious patterns
  if (checkSuspiciousPatterns(output)) {
    return {
      safe: false,
      leaked: true,
      reason: 'Suspicious output pattern detected',
    };
  }

  return {
    safe: true,
    leaked: false,
  };
}
