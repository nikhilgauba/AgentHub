import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { encrypt } from '@/lib/crypto';
import { callExternalAgent } from '@/lib/external';

// GET /api/agents/[id]
export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const user = getAuthUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const agent = await prisma.agent.findUnique({
    where: { id: params.id },
    select: {
      id: true, name: true, description: true, category: true,
      llmProvider: true, llmModel: true, systemPrompt: true,
      temperature: true, priceMonthly: true, status: true,
      totalSubscribers: true, producerId: true,
      producer: { select: { name: true, email: true } },
      createdAt: true, updatedAt: true,
    },
  });

  if (!agent) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  // Only producer can access their own draft agents
  if (agent.status === 'DRAFT' && agent.producerId !== user.userId) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  return NextResponse.json({ agent });
}

// PUT /api/agents/[id] — update agent
export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const user = getAuthUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const agent = await prisma.agent.findUnique({ where: { id: params.id } });
  if (!agent) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (agent.producerId !== user.userId) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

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
    status,
    // external fields
    externalProvider,
    externalAgentId,
    externalApiKey,
  } = payload;

  const updateData: Record<string, unknown> = {};
  if (name !== undefined) updateData.name = name;
  if (description !== undefined) updateData.description = description;
  if (category !== undefined) updateData.category = category;

  if (externalProvider !== undefined) updateData.externalProvider = externalProvider;
  if (externalAgentId !== undefined) updateData.externalAgentId = externalAgentId;
  if (externalApiKey !== undefined) updateData.externalConfig = externalApiKey ? encrypt(externalApiKey) : null;

  // If external fields are being updated with a provided config, attempt lightweight verification
  if (externalProvider !== undefined && externalAgentId !== undefined && externalApiKey !== undefined && externalApiKey) {
    let cfg: any = null;
    try {
      cfg = JSON.parse(externalApiKey);
    } catch {
      cfg = { endpoint: externalApiKey };
    }

    try {
      await callExternalAgent(externalProvider, externalAgentId, cfg, [{ role: 'user', content: 'ping' }], '');
    } catch (e: unknown) {
      console.error('External provider verification failed (PUT)', { provider: externalProvider, externalAgentId, error: e });
      return NextResponse.json({ error: 'External provider verification failed' }, { status: 400 });
    }
  }

  if (llmProvider !== undefined) updateData.llmProvider = llmProvider;
  if (llmApiKey !== undefined) updateData.llmApiKey = encrypt(llmApiKey);
  if (llmModel !== undefined) updateData.llmModel = llmModel;
  if (systemPrompt !== undefined) updateData.systemPrompt = systemPrompt;
  if (temperature !== undefined) updateData.temperature = temperature;
  if (priceMonthly !== undefined) updateData.priceMonthly = priceMonthly;
  if (status !== undefined) updateData.status = status;

  const updated = await prisma.agent.update({
    where: { id: params.id },
    data: updateData,
    select: {
      id: true, name: true, description: true, category: true,
      llmProvider: true, llmModel: true, systemPrompt: true,
      temperature: true, priceMonthly: true, status: true, updatedAt: true,
    },
  });

  return NextResponse.json({ agent: updated });
}

// DELETE /api/agents/[id]
export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const user = getAuthUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const agent = await prisma.agent.findUnique({ where: { id: params.id } });
  if (!agent) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (agent.producerId !== user.userId) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  await prisma.agent.delete({ where: { id: params.id } });
  return NextResponse.json({ success: true });
}
