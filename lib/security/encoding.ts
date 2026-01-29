// Encoding detection and decoding utilities

/**
 * Check if a string looks like base64 encoded content
 */
export function isBase64(str: string): boolean {
  if (str.length < 20) return false;
  const base64Regex = /^[A-Za-z0-9+/]+={0,2}$/;
  return base64Regex.test(str.replace(/\s/g, ''));
}

/**
 * Check if a string looks like hex encoded content
 */
export function isHex(str: string): boolean {
  if (str.length < 20) return false;
  const hexRegex = /^[0-9a-fA-F]+$/;
  return hexRegex.test(str.replace(/\s/g, ''));
}

/**
 * Safely decode base64
 */
export function decodeBase64(str: string): string | null {
  try {
    return Buffer.from(str, 'base64').toString('utf-8');
  } catch {
    return null;
  }
}

/**
 * Safely decode hex
 */
export function decodeHex(str: string): string | null {
  try {
    return Buffer.from(str, 'hex').toString('utf-8');
  } catch {
    return null;
  }
}

/**
 * Decode unicode escape sequences
 */
export function decodeUnicode(str: string): string {
  return str.replace(/\\u([0-9a-fA-F]{4})/g, (_, code) =>
    String.fromCharCode(parseInt(code, 16))
  );
}

/**
 * Normalize text by removing homoglyphs and special characters
 */
export function normalizeText(str: string): string {
  // Common homoglyph replacements
  const homoglyphs: Record<string, string> = {
    '\u0430': 'a', // Cyrillic а
    '\u0435': 'e', // Cyrillic е
    '\u043E': 'o', // Cyrillic о
    '\u0440': 'p', // Cyrillic р
    '\u0441': 'c', // Cyrillic с
    '\u0443': 'y', // Cyrillic у
    '\u0445': 'x', // Cyrillic х
    '\u0456': 'i', // Cyrillic і
    '\u0501': 'd', // Cyrillic ԁ
    '\u051B': 'q', // Cyrillic ԛ
    '\u0222': '8', // Latin Ȣ
    '\u0391': 'A', // Greek Α
    '\u0392': 'B', // Greek Β
    '\u0395': 'E', // Greek Ε
    '\u0397': 'H', // Greek Η
    '\u0399': 'I', // Greek Ι
    '\u039A': 'K', // Greek Κ
    '\u039C': 'M', // Greek Μ
    '\u039D': 'N', // Greek Ν
    '\u039F': 'O', // Greek Ο
    '\u03A1': 'P', // Greek Ρ
    '\u03A4': 'T', // Greek Τ
    '\u03A7': 'X', // Greek Χ
    '\u03A5': 'Y', // Greek Υ
    '\u0417': 'Z', // Cyrillic З
  };

  let normalized = str;
  for (const [homoglyph, replacement] of Object.entries(homoglyphs)) {
    normalized = normalized.replace(new RegExp(homoglyph, 'g'), replacement);
  }

  return normalized;
}

/**
 * Extract and decode any encoded segments in text
 */
export function extractEncodedContent(text: string): string[] {
  const decoded: string[] = [];

  // Split by whitespace and check each segment
  const segments = text.split(/\s+/);

  for (const segment of segments) {
    if (isBase64(segment)) {
      const decoded64 = decodeBase64(segment);
      if (decoded64 && decoded64.length > 5) {
        decoded.push(decoded64);
      }
    }
    if (isHex(segment)) {
      const decodedHex = decodeHex(segment);
      if (decodedHex && decodedHex.length > 5) {
        decoded.push(decodedHex);
      }
    }
  }

  // Check for unicode escapes in the entire text
  if (text.includes('\\u')) {
    decoded.push(decodeUnicode(text));
  }

  return decoded;
}
