import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { decrypt } from '@/lib/crypto';
import { callLLM, ChatMessage } from '@/lib/llm';
import { callExternalAgent } from '@/lib/external';

// Simple in-memory rate limiter per agent (request timestamps)
const rateMap: Map<string, number[]> = new Map();
const RATE_WINDOW_MS = 60 * 1000; // 1 minute
const MAX_REQUESTS_PER_WINDOW = 30;

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const user = getAuthUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const agent = await prisma.agent.findUnique({ where: { id: params.id } });
  if (!agent) return NextResponse.json({ error: 'Agent not found' }, { status: 404 });

  // Allow producer (their own agent) or consumer with active subscription
  const canAccess =
    agent.producerId === user.userId ||
    (await prisma.subscription.findFirst({
      where: { agentId: agent.id, consumerId: user.userId, status: 'ACTIVE' },
    })) !== null;

  if (!canAccess) return NextResponse.json({ error: 'Forbidden — subscribe to use this agent' }, { status: 403 });

  const { messages } = (await req.json()) as { messages: ChatMessage[] };
  if (!messages || !Array.isArray(messages)) {
    return NextResponse.json({ error: 'messages array required' }, { status: 400 });
  }

  // Basic validation: ensure messages have allowed roles and reasonable length
  if (messages.length === 0) return NextResponse.json({ error: 'messages cannot be empty' }, { status: 400 });
  for (const m of messages) {
    if (!m || typeof m.content !== 'string' || m.content.length === 0 || m.content.length > 20000) {
      return NextResponse.json({ error: 'invalid message content' }, { status: 400 });
    }
    if (!['user', 'assistant', 'system'].includes(m.role)) return NextResponse.json({ error: 'invalid message role' }, { status: 400 });
  }

  // Rate limiting (in-memory). Note: this is best-effort and resets when server restarts.
  const now = Date.now();
  const entries = rateMap.get(agent.id) || [];
  const windowed = entries.filter((t) => t > now - RATE_WINDOW_MS);
  if (windowed.length >= MAX_REQUESTS_PER_WINDOW) {
    return NextResponse.json({ error: 'Rate limit exceeded. Try again later.' }, { status: 429 });
  }
  windowed.push(now);
  rateMap.set(agent.id, windowed);

  try {
    // If this agent is backed by an external provider (connected marketplace), route to external adapter
    if (agent.llmProvider === 'external' || agent.externalProvider) {
      const externalProvider = agent.externalProvider ?? agent.llmModel ?? 'external';
      const externalAgentId = agent.externalAgentId;
      const raw = agent.externalConfig ? decrypt(agent.externalConfig) : null;
      let cfg = null;
      try {
        cfg = raw ? JSON.parse(raw) : null;
      } catch {
        // fall back to raw string if not JSON
        cfg = { endpoint: raw };
      }

      const reply = await callExternalAgent(externalProvider, externalAgentId, cfg, messages, agent.systemPrompt);
      return NextResponse.json({ reply });
    }

    const apiKey = decrypt(agent.llmApiKey);
    const reply = await callLLM(
      {
        provider: agent.llmProvider,
        apiKey,
        model: agent.llmModel,
        systemPrompt: agent.systemPrompt,
        temperature: agent.temperature,
      },
      messages
    );

    return NextResponse.json({ reply });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'LLM call failed';
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
