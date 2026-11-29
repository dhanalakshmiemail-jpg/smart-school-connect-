import { env } from '../config/env';

export interface AIProvider {
  name: string;
  configured(): boolean;
  generate(system: string, prompt: string): Promise<string>;
}

export class AIUnavailableError extends Error {}

async function postJson(url: string, headers: Record<string, string>, body: unknown): Promise<any> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body), signal: ctrl.signal });
    if (res.status === 429) throw new AIUnavailableError('The AI service is busy right now.');
    if (!res.ok) throw new AIUnavailableError(`The AI service returned status ${res.status}.`);
    return await res.json();
  } catch (e) {
    if (e instanceof AIUnavailableError) throw e;
    throw new AIUnavailableError('The AI service could not be reached.');
  } finally {
    clearTimeout(timer);
  }
}

export class GeminiProvider implements AIProvider {
  name = 'gemini';
  configured() { return !!env.geminiKey; }
  async generate(system: string, prompt: string) {
    const data = await postJson(
      `https://generativelanguage.googleapis.com/v1beta/models/${env.geminiModel}:generateContent`,
      { 'x-goog-api-key': env.geminiKey },
      {
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.5, maxOutputTokens: 800 },
      },
    );
    const text = data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? '').join('') ?? '';
    if (!text.trim()) throw new AIUnavailableError('The AI service returned an empty answer.');
    return text.trim();
  }
}

class OpenAICompatible implements AIProvider {
  constructor(public name: string, private url: string, private key: () => string, private model: () => string) {}
  configured() { return !!this.key(); }
  async generate(system: string, prompt: string) {
    const data = await postJson(this.url, { Authorization: `Bearer ${this.key()}` }, {
      model: this.model(),
      temperature: 0.5,
      max_tokens: 800,
      messages: [{ role: 'system', content: system }, { role: 'user', content: prompt }],
    });
    const text = data?.choices?.[0]?.message?.content ?? '';
    if (!text.trim()) throw new AIUnavailableError('The AI service returned an empty answer.');
    return text.trim();
  }
}

export class GroqProvider extends OpenAICompatible {
  constructor() { super('groq', 'https://api.groq.com/openai/v1/chat/completions', () => env.groqKey, () => env.groqModel); }
}
export class OpenRouterProvider extends OpenAICompatible {
  constructor() { super('openrouter', 'https://openrouter.ai/api/v1/chat/completions', () => env.openRouterKey, () => env.openRouterModel); }
}

export const AIService = {
  provider(): AIProvider {
    if (env.aiProvider === 'groq') return new GroqProvider();
    if (env.aiProvider === 'openrouter') return new OpenRouterProvider();
    return new GeminiProvider();
  },
  status() {
    const p = this.provider();
    return { provider: p.name, configured: p.configured() };
  },
  async ask(system: string, prompt: string) {
    const p = this.provider();
    if (!p.configured()) throw new AIUnavailableError('AI is not configured.');
    return { text: await p.generate(system, prompt), provider: p.name };
  },
};
