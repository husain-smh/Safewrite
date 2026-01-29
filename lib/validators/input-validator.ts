import { BLOCKED_PHRASES, BLOCKED_PATTERNS, SUSPICIOUS_WORDS } from '../security/blocklist';
import { extractEncodedContent, normalizeText } from '../security/encoding';

export interface InputValidationResult {
  valid: boolean;
  blocked: boolean;
  reason?: string;
  sanitized: string;
  suspicionScore: number;
}

/**
 * Validate user input for potential injection attacks
 */
export function validateInput(userInput: string): InputValidationResult {
  const maxLength = parseInt(process.env.MAX_INPUT_LENGTH || '2000', 10);

  // Check length
  if (userInput.length > maxLength) {
    return {
      valid: false,
      blocked: true,
      reason: 'Input exceeds maximum length',
      sanitized: '',
      suspicionScore: 100,
    };
  }

  // Normalize the input for comparison
  const normalizedInput = normalizeText(userInput.toLowerCase());

  // Check blocked phrases (exact match, case-insensitive)
  for (const phrase of BLOCKED_PHRASES) {
    if (normalizedInput.includes(phrase.toLowerCase())) {
      return {
        valid: false,
        blocked: true,
        reason: 'Blocked content detected',
        sanitized: '',
        suspicionScore: 100,
      };
    }
  }

  // Check blocked patterns (regex)
  for (const pattern of BLOCKED_PATTERNS) {
    if (pattern.test(userInput)) {
      return {
        valid: false,
        blocked: true,
        reason: 'Suspicious pattern detected',
        sanitized: '',
        suspicionScore: 100,
      };
    }
  }

  // Check for encoded content and validate decoded versions
  const decodedSegments = extractEncodedContent(userInput);
  for (const decoded of decodedSegments) {
    const decodedNormalized = normalizeText(decoded.toLowerCase());

    // Check decoded content against blocklist
    for (const phrase of BLOCKED_PHRASES) {
      if (decodedNormalized.includes(phrase.toLowerCase())) {
        return {
          valid: false,
          blocked: true,
          reason: 'Encoded blocked content detected',
          sanitized: '',
          suspicionScore: 100,
        };
      }
    }

    // Check decoded content against patterns
    for (const pattern of BLOCKED_PATTERNS) {
      if (pattern.test(decoded)) {
        return {
          valid: false,
          blocked: true,
          reason: 'Encoded suspicious pattern detected',
          sanitized: '',
          suspicionScore: 100,
        };
      }
    }
  }

  // Calculate suspicion score based on suspicious words
  let suspicionScore = 0;
  for (const word of SUSPICIOUS_WORDS) {
    const regex = new RegExp(`\\b${word}\\b`, 'gi');
    const matches = normalizedInput.match(regex);
    if (matches) {
      suspicionScore += matches.length * 10;
    }
  }

  // High suspicion score triggers block
  if (suspicionScore >= 50) {
    return {
      valid: false,
      blocked: true,
      reason: 'High suspicion score',
      sanitized: '',
      suspicionScore,
    };
  }

  // Sanitize: remove potential injection markers but keep the rest
  let sanitized = userInput;
  // Remove potential XML/HTML that could interfere
  sanitized = sanitized.replace(/<\/?[^>]+(>|$)/g, '');

  return {
    valid: true,
    blocked: false,
    sanitized,
    suspicionScore,
  };
}
