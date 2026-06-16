import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';

export async function GET() {
  const user = getAuthUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (user.role !== 'CONSUMER') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const subscriptions = await prisma.subscription.findMany({
    where: { consumerId: user.userId },
    include: {
      agent: {
        select: {
          id: true, name: true, description: true, category: true,
          llmProvider: true, llmModel: true, priceMonthly: true,
          producer: { select: { name: true } },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ subscriptions });
}
