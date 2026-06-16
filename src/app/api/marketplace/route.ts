import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const search = searchParams.get('search') || '';
  const category = searchParams.get('category') || '';

  const agents = await prisma.agent.findMany({
    where: {
      status: 'PUBLISHED',
      ...(search && {
        OR: [
          { name: { contains: search } },
          { description: { contains: search } },
        ],
      }),
      ...(category && { category }),
    },
    orderBy: { totalSubscribers: 'desc' },
    select: {
      id: true, name: true, description: true, category: true,
      llmProvider: true, llmModel: true,
      priceMonthly: true, totalSubscribers: true,
      producer: { select: { name: true } },
      createdAt: true,
    },
  });

  // Attach subscription status for logged-in consumers
  const user = getAuthUser();
  if (user && user.role === 'CONSUMER') {
    const subs = await prisma.subscription.findMany({
      where: { consumerId: user.userId, status: 'ACTIVE' },
      select: { agentId: true },
    });
    const subscribedIds = new Set(subs.map((s) => s.agentId));
    const enriched = agents.map((a) => ({ ...a, isSubscribed: subscribedIds.has(a.id) }));
    return NextResponse.json({ agents: enriched });
  }

  return NextResponse.json({ agents });
}
