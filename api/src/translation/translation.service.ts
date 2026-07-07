import { Injectable, Logger } from '@nestjs/common';
import Groq from 'groq-sdk';

export interface I18nTranslation {
  titleI18n: Record<string, string>;
  descriptionI18n?: Record<string, string>;
}

@Injectable()
export class TranslationService {
  private readonly logger = new Logger(TranslationService.name);
  private readonly client: Groq | null;

  constructor() {
    const apiKey = process.env.GROQ_API_KEY;
    this.client = apiKey ? new Groq({ apiKey }) : null;
    if (!this.client) {
      this.logger.warn('GROQ_API_KEY not set – auto-translation disabled');
    }
  }

  async translateIntervention(
    title: string,
    description?: string | null,
  ): Promise<I18nTranslation | null> {
    if (!this.client) return null;

    const hasDesc = !!description;
    const descLine = hasDesc ? `\nDescription: "${description}"` : '';
    const descFormat = hasDesc
      ? ',\n  "descriptionI18n": { "fr": "...", "en": "...", "es": "..." }'
      : '';

    const prompt = `Translate the following intervention data to French (fr), English (en), and Spanish (es).
Auto-detect the source language. If the text is already in one of those languages, keep it verbatim for that locale.
Return ONLY valid JSON — no explanation, no markdown.

Title: "${title}"${descLine}

Expected JSON:
{
  "titleI18n": { "fr": "...", "en": "...", "es": "..." }${descFormat}
}`;

    try {
      const completion = await this.client.chat.completions.create({
        model: 'llama-3.3-70b-versatile',
        max_tokens: 600,
        temperature: 0.1,
        messages: [{ role: 'user', content: prompt }],
      });

      const raw = completion.choices[0]?.message?.content ?? '';
      const match = raw.match(/\{[\s\S]*\}/);
      if (!match) throw new Error('No JSON found in response');

      return JSON.parse(match[0]) as I18nTranslation;
    } catch (err) {
      this.logger.error('Translation failed', err);
      return null;
    }
  }
}
