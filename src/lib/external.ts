import { ChatMessage } from './llm';

async function postJson(url: string, body: any, headers: Record<string, string> = {}) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`${res.status} ${res.statusText} ${text}`);
  }
  return res.json().catch(() => ({}));
}

export async function callExternalAgent(
  provider: string,
  externalAgentId: string | null | undefined,
  config: Record<string, any> | null | undefined,
  messages: ChatMessage[],
  systemPrompt?: string
): Promise<string> {
  if (!config) throw new Error('Missing external config');

  // Simple message flattening: prefer last user message for demo-friendly providers
  const lastUser = [...messages].reverse().find((m) => m.role === 'user');
  const text = lastUser ? lastUser.content : messages.map((m) => m.content).join('\n');

  switch ((provider || '').toLowerCase()) {
    case 'aws': {
      // Prefer a proper Bedrock signed request when region and endpoint are provided.
      const endpoint = config.endpoint; // e.g. https://bedrock.us-west-2.amazonaws.com
      const region = config.region;
      const model = config.model || externalAgentId;

      if (endpoint && region) {
        try {
          // Use runtime require via eval to avoid bundlers resolving optional deps at build time
          const req: any = eval('require');
          const SignatureV4 = req('@aws-sdk/signature-v4').SignatureV4;
          const defaultProvider = req('@aws-sdk/credential-provider-node').default;
          const HttpRequest = req('@aws-sdk/protocol-http').HttpRequest;
          const Sha256 = req('@aws-crypto/sha256-js').Sha256;

          const body = JSON.stringify({ input: text, messages, systemPrompt: systemPrompt || '' });
          const url = new URL(endpoint);

          const request = new HttpRequest({
            protocol: url.protocol,
            hostname: url.hostname,
            port: url.port,
            method: 'POST',
            path: url.pathname + url.search,
            headers: {
              'content-type': 'application/json',
              host: url.hostname,
            },
            body,
          });

          const signer = new SignatureV4({
            credentials: defaultProvider(),
            service: 'bedrock',
            region,
            sha256: Sha256,
          });

          const signed = await signer.sign(request);

          const res = await fetch(endpoint, {
            method: 'POST',
            headers: signed.headers as Record<string, string>,
            body,
          });
          if (!res.ok) {
            const txt = await res.text().catch(() => '');
            throw new Error(`Bedrock error ${res.status} ${res.statusText} ${txt}`);
          }
          const data = await res.json().catch(() => ({}));
          return String(data?.output || data?.body || data?.result || data?.reply || JSON.stringify(data)).trim();
        } catch (e) {
          console.warn('AWS Bedrock signed request failed or aws-sdk not installed, falling back to simple HTTP forwarder', e);
        }
      }

      // Fallback: simple HTTP forward to endpoint with optional apiKey header
      const simpleEndpoint = config.endpoint;
      if (!simpleEndpoint) throw new Error('AWS external config missing endpoint');
      const headers: Record<string, string> = {};
      if (config.apiKey) headers['x-api-key'] = config.apiKey;
      if (config.bearerToken) headers['Authorization'] = `Bearer ${config.bearerToken}`;
      const body = { agentId: externalAgentId, input: text, systemPrompt: systemPrompt || config.systemPrompt || '', messages };
      const data = await postJson(simpleEndpoint, body, headers);
      return String(data?.output || data?.result || data?.body || data?.reply || JSON.stringify(data)).trim();
    }

    case 'azure': {
      // Prefer Azure OpenAI-compatible endpoint when deployment + apiKey provided
      // config: { endpoint, deployment, apiKey }
      const endpoint = config.endpoint;
      const deployment = config.deployment;
      const apiKey = config.apiKey || config.bearerToken;
      if (!endpoint) throw new Error('Azure external config missing endpoint');

      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (apiKey) headers['api-key'] = apiKey;

      let url = endpoint;
      // If deployment is provided, build the OpenAI-compatible chat completions URL
      if (deployment) {
        // Azure OpenAI style: {endpoint}/openai/deployments/{deployment}/chat/completions?api-version=2023-10-01-preview
        url = `${endpoint.replace(/\/$/, '')}/openai/deployments/${encodeURIComponent(deployment)}/chat/completions?api-version=2023-10-01-preview`;
      }

      const body = deployment
        ? { messages: [{ role: 'system', content: systemPrompt || '' }, ...messages], temperature: config.temperature ?? 0.7 }
        : { agentId: externalAgentId, input: text, messages, systemPrompt };

      const res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body) });
      if (!res.ok) {
        const txt = await res.text().catch(() => '');
        throw new Error(`Azure adapter error ${res.status} ${res.statusText} ${txt}`);
      }
      const data = await res.json().catch(() => ({}));
      // Map common response shapes
      return String(data?.choices?.[0]?.message?.content ?? data?.output ?? data?.result ?? data?.reply ?? JSON.stringify(data)).trim();
    }

    case 'google':
    case 'gcp': {
      // Expect config: { endpoint, apiKey, model }
      const endpoint = config.endpoint;
      const apiKey = config.apiKey;
      const model = config.model || externalAgentId;
      if (!endpoint && !apiKey) throw new Error('Google external config missing endpoint or apiKey');

      // If endpoint provided, prefer calling it directly
      if (endpoint) {
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (config.bearerToken) headers['Authorization'] = `Bearer ${config.bearerToken}`;
        const body = { agentId: externalAgentId, input: text, messages, systemPrompt };
        const data = await postJson(endpoint, body, headers);
        return String(data?.output || data?.result || data?.reply || JSON.stringify(data)).trim();
      }

      // Fallback: call Google Generative Language REST endpoint with API key
      // https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={API_KEY}
      if (!model) throw new Error('Google model not specified');
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const body = {
        systemInstruction: { parts: [{ text: systemPrompt || '' }] },
        contents: messages.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
        generationConfig: { temperature: config.temperature ?? 0.7 },
      };
      const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!res.ok) {
        const txt = await res.text().catch(() => '');
        throw new Error(`Google adapter error ${res.status} ${res.statusText} ${txt}`);
      }
      const data = await res.json().catch(() => ({}));
      return String(data?.candidates?.[0]?.content?.parts?.[0]?.text ?? data?.output ?? data?.reply ?? JSON.stringify(data)).trim();
    }

    default:
      throw new Error(`Unsupported external provider: ${provider}`);
  }
}

export const SUPPORTED_EXTERNAL = ['aws', 'azure', 'google'];
