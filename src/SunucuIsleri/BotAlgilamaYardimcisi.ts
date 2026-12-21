export const BOT_USER_AGENT_DESENI =
  /(googlebot|bingbot|yandex|gptbot|perplexitybot|claudebot|whatsapp|facebookexternalhit)/i;

export function aramaVeyaAiBotuMu(userAgent?: string): boolean {
  if (!userAgent) return false;
  return BOT_USER_AGENT_DESENI.test(String(userAgent));
}
