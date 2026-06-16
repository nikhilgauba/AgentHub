import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { encrypt } from '@/lib/crypto';
import { LLM_PROVIDERS } from '@/lib/llm';
import { callExternalAgent } from '@/lib/external';

// GET /api/agents — producer's own agents
export async function GET() {
  const user = getAuthUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (user.role !== 'PRODUCER') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const agents = await prisma.agent.findMany({
    where: { producerId: user.userId },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true, name: true, description: true, category: true,
      llmProvider: true, llmModel: true, systemPrompt: true,
      temperature: true, priceMonthly: true, status: true,
      totalSubscribers: true, createdAt: true, updatedAt: true,
    },
  });

  return NextResponse.json({ agents });
}

// POST /api/agents — create agent
export async function POST(req: NextRequest) {
  const user = getAuthUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (user.role !== 'PRODUCER') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const payload = await req.json();
  const {
    name,
    description,
    category,
    llmProvider,
    llmApiKey,
    llmModel,
    systemPrompt,
    temperature,
    priceMonthly,
    // external integration
    externalProvider,
    externalAgentId,
    externalApiKey,
  } = payload;

  if (!name || !description) return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });

  let data: Record<string, unknown> = {
    producerId: user.userId,
    name,
    description,
    category: category || 'General',
    temperature: temperature ?? 0.7,
    priceMonthly: priceMonthly ?? 9.99,
  };

  // External agent connection flow
  if (externalProvider) {
    if (!externalAgentId) return NextResponse.json({ error: 'externalAgentId required for external provider' }, { status: 400 });
    const encConfig = externalApiKey ? encrypt(externalApiKey) : null;
    // If an externalApiKey/config is provided, attempt a lightweight verification call.
    if (externalApiKey) {
      let cfg: any = null;
      try {
        cfg = JSON.parse(externalApiKey);
      } catch {
        // treat as raw endpoint or apiKey string
        cfg = { endpoint: externalApiKey };
      }

      try {
        // small ping message to verify credentials/endpoint
        await callExternalAgent(externalProvider, externalAgentId, cfg, [{ role: 'user', content: 'ping' }], '');
      } catch (e: unknown) {
        console.error('External provider verification failed', { provider: externalProvider, externalAgentId, error: e });
        return NextResponse.json({ error: 'External provider verification failed' }, { status: 400 });
      }
    }
    data = {
      ...data,
      llmProvider: 'external',
      llmApiKey: encrypt(''),
      llmModel: externalProvider,
      systemPrompt: '',
      externalProvider,
      externalAgentId,
      externalConfig: encConfig,
    };
  } else {
    // Local LLM configuration
    if (!llmProvider || !llmApiKey || !llmModel || !systemPrompt) {
      return NextResponse.json({ error: 'Missing LLM configuration fields' }, { status: 400 });
    }
    // Validate provider/model
    const provider = LLM_PROVIDERS.find((p) => p.id === llmProvider);
    if (!provider) return NextResponse.json({ error: 'Invalid LLM provider' }, { status: 400 });
    if (!provider.models.includes(llmModel)) return NextResponse.json({ error: 'Invalid model for provider' }, { status: 400 });

    data = {
      ...data,
      llmProvider,
      llmApiKey: encrypt(llmApiKey),
      llmModel,
      systemPrompt,
    };
  }

  const agent = await prisma.agent.create({
    data,
    select: {
      id: true, name: true, description: true, category: true,
      llmProvider: true, llmModel: true, systemPrompt: true,
      temperature: true, priceMonthly: true, status: true, createdAt: true,
      externalProvider: true, externalAgentId: true,
    },
  });

  return NextResponse.json({ agent }, { status: 201 });
}
