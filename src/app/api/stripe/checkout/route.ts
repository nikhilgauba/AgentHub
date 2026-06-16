import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { stripe } from '@/lib/stripe';

export async function POST(req: NextRequest) {
  const user = getAuthUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (user.role !== 'CONSUMER') return NextResponse.json({ error: 'Only consumers can subscribe' }, { status: 403 });

  const { agentId } = await req.json();
  if (!agentId) return NextResponse.json({ error: 'agentId required' }, { status: 400 });

  const agent = await prisma.agent.findUnique({ where: { id: agentId, status: 'PUBLISHED' } });
  if (!agent) return NextResponse.json({ error: 'Agent not found' }, { status: 404 });

  // Check for existing active subscription
  const existing = await prisma.subscription.findFirst({
    where: { consumerId: user.userId, agentId, status: 'ACTIVE' },
  });
  if (existing) return NextResponse.json({ error: 'Already subscribed' }, { status: 409 });

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      payment_method_types: ['card'],
      customer_email: user.email,
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: agent.name,
              description: agent.description,
            },
            unit_amount: Math.round(agent.priceMonthly * 100),
            recurring: { interval: 'month' },
          },
          quantity: 1,
        },
      ],
      metadata: { agentId, consumerId: user.userId },
      success_url: `${appUrl}/consumer/subscriptions?success=1`,
      cancel_url: `${appUrl}/marketplace/${agentId}?cancelled=1`,
    });

    // Create pending subscription record
    await prisma.subscription.upsert({
      where: { consumerId_agentId: { consumerId: user.userId, agentId } },
      create: {
        consumerId: user.userId,
        agentId,
        stripeSessionId: session.id,
        status: 'PENDING',
      },
      update: { stripeSessionId: session.id, status: 'PENDING' },
    });

    return NextResponse.json({ url: session.url });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Stripe error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
