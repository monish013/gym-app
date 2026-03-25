// Content moderation — blocks 18+ / abusive / explicit content
// Uses bad-words package + custom gym-context safe list + explicit pattern matching

let Filter;
try {
  const BadWords = require('bad-words');
  Filter = new BadWords({ placeHolder: '*' });
  // Add custom blocked terms (18+, explicit, abusive)
  Filter.addWords(
    'sex', 'porn', 'nude', 'naked', 'xxx', 'adult', 'nsfw',
    'fuck', 'shit', 'bitch', 'asshole', 'bastard', 'cunt',
    'rape', 'molest', 'abuse', 'kill', 'murder', 'suicide',
    'drugs', 'cocaine', 'heroin', 'meth', 'weed', 'marijuana',
    'bet', 'gambling', 'casino'
  );
} catch (e) {
  Filter = null;
}

const EXPLICIT_PATTERNS = [
  /\b(18\s*\+|adult\s*content|explicit)\b/i,
  /\b(onlyfans|escorts?|hookup)\b/i,
  /\b(buy\s*(drugs?|pills?|steroids?))\b/i,
  /whatsapp\s*me|telegram\s*me|call\s*me\s*for/i,
  /(https?:\/\/)?(www\.)?(porn|xxx|adult|sex)\./i,
];

/**
 * Checks message content for inappropriate material
 * @returns {{ blocked: boolean, reason: string|null, cleaned: string }}
 */
const checkContent = (text) => {
  if (!text || typeof text !== 'string') {
    return { blocked: true, reason: 'Empty message', cleaned: '' };
  }

  const trimmed = text.trim();
  if (trimmed.length === 0) return { blocked: true, reason: 'Empty message', cleaned: '' };
  if (trimmed.length > 1000) return { blocked: true, reason: 'Message too long (max 1000 chars)', cleaned: '' };

  // Check explicit patterns
  for (const pattern of EXPLICIT_PATTERNS) {
    if (pattern.test(trimmed)) {
      return { blocked: true, reason: 'Message contains inappropriate content', cleaned: '' };
    }
  }

  // Check bad words
  if (Filter) {
    try {
      if (Filter.isProfane(trimmed)) {
        return { blocked: true, reason: 'Message contains offensive language', cleaned: '' };
      }
      const cleaned = Filter.clean(trimmed);
      return { blocked: false, reason: null, cleaned };
    } catch {
      return { blocked: false, reason: null, cleaned: trimmed };
    }
  }

  return { blocked: false, reason: null, cleaned: trimmed };
};

module.exports = { checkContent };
