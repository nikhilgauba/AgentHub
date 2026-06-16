export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface LLMConfig {
  provider: string;
  apiKey: string;
  model: string;
  systemPrompt: string;
  temperature?: number;
}

export async function callLLM(
  config: LLMConfig,
  messages: ChatMessage[]
): Promise<string> {
  const { provider, apiKey, model, systemPrompt, temperature = 0.7 } = config;

  // Demo/mock fallback: helpful for local demos or seeded demo keys
  if (process.env.USE_MOCK_LLM === '1' || String(apiKey).startsWith('sk-demo')) {
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    const sample = lastUser ? lastUser.content : 'Hello';
    return `Demo reply — echoing: ${sample}`;
  }

  switch (provider) {
    case 'openai':
      return callOpenAI(apiKey, model, systemPrompt, messages, temperature);
    case 'anthropic':
      return callAnthropic(apiKey, model, systemPrompt, messages, temperature);
    case 'gemini':
      return callGemini(apiKey, model, systemPrompt, messages, temperature);
    default:
      throw new Error(`Unsupported LLM provider: ${provider}`);
  }
}

async function callOpenAI(
  apiKey: string,
  model: string,
  systemPrompt: string,
  messages: ChatMessage[],
  temperature: number
): Promise<string> {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      temperature,
      messages: [
        { role: 'system', content: systemPrompt },
        ...messages,
      ],
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    if (res.status === 401) throw new Error('Invalid LLM credentials');
    throw new Error(err?.error?.message ? `OpenAI: ${err.error.message}` : `OpenAI error: ${res.status}`);
  }

  const data = await res.json();
  try {
    return String(data?.choices?.[0]?.message?.content ?? '').trim();
  } catch {
    throw new Error('Invalid OpenAI response');
  }
}

async function callAnthropic(
  apiKey: string,
  model: string,
  systemPrompt: string,
  messages: ChatMessage[],
  temperature: number
): Promise<string> {
  const anthropicMessages = messages
    .filter((m) => m.role !== 'system')
    .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }));

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      max_tokens: 4096,
      temperature,
      system: systemPrompt,
      messages: anthropicMessages,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    if (res.status === 401) throw new Error('Invalid LLM credentials');
    throw new Error(err?.error?.message ? `Anthropic: ${err.error.message}` : `Anthropic error: ${res.status}`);
  }

  const data = await res.json();
  try {
    return String(data?.content?.[0]?.text ?? '').trim();
  } catch {
    throw new Error('Invalid Anthropic response');
  }
}

async function callGemini(
  apiKey: string,
  model: string,
  systemPrompt: string,
  messages: ChatMessage[],
  temperature: number
): Promise<string> {
  const contents = messages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: { temperature },
      }),
    }
  );

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    if (res.status === 401) throw new Error('Invalid LLM credentials');
    throw new Error(err?.error?.message ? `Gemini: ${err.error.message}` : `Gemini error: ${res.status}`);
  }

  const data = await res.json();
  try {
    return String(data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '').trim();
  } catch {
    throw new Error('Invalid Gemini response');
  }
}

export const LLM_PROVIDERS = [
  {
    id: 'openai',
    name: 'OpenAI',
    models: ['gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo', 'gpt-3.5-turbo'],
  },
  {
    id: 'anthropic',
    name: 'Anthropic',
    models: ['claude-sonnet-4-6', 'claude-opus-4-8', 'claude-haiku-4-5-20251001'],
  },
  {
    id: 'gemini',
    name: 'Google Gemini',
    models: ['gemini-1.5-pro', 'gemini-1.5-flash', 'gemini-pro'],
  },
];
