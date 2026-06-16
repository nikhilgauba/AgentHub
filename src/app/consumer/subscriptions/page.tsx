'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import Navbar from '@/components/Navbar';
import { Bot, MessageSquare, Loader2, CreditCard, CheckCircle, AlertCircle, XCircle } from 'lucide-react';
import clsx from 'clsx';

interface Subscription {
  id: string;
  status: string;
  currentPeriodEnd: string | null;
  createdAt: string;
  agent: {
    id: string;
    name: string;
    description: string;
    category: string;
    llmProvider: string;
    llmModel: string;
    priceMonthly: number;
    producer: { name: string };
  };
}

const STATUS_CONFIG = {
  ACTIVE:    { icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-50 border-green-200', label: 'Active' },
  PENDING:   { icon: AlertCircle, color: 'text-yellow-600', bg: 'bg-yellow-50 border-yellow-200', label: 'Pending' },
  PAST_DUE:  { icon: AlertCircle, color: 'text-orange-600', bg: 'bg-orange-50 border-orange-200', label: 'Past Due' },
  CANCELLED: { icon: XCircle,     color: 'text-gray-500',  bg: 'bg-gray-50 border-gray-200',   label: 'Cancelled' },
};

export default function SubscriptionsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) { router.push('/auth/login'); return; }
    if (user.role !== 'CONSUMER') { router.push('/producer/agents'); return; }
    fetchSubscriptions();
  }, [user, authLoading]);

  const fetchSubscriptions = async () => {
    try {
      const res = await fetch('/api/subscriptions');
      if (res.ok) {
        const data = await res.json();
        setSubscriptions(data.subscriptions);
      }
    } finally {
      setLoading(false);
    }
  };

  const active = subscriptions.filter((s) => s.status === 'ACTIVE');
  const inactive = subscriptions.filter((s) => s.status !== 'ACTIVE');

  if (authLoading || loading) {
    return <div className="min-h-screen flex items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-brand-600" /></div>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">My Subscriptions</h1>
            <p className="text-sm text-gray-500 mt-1">Manage your agent subscriptions</p>
          </div>
          <Link href="/marketplace" className="btn-primary">
            <Bot className="h-4 w-4" />
            Browse More
          </Link>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-8">
          {[
            { label: 'Active', value: active.length, color: 'text-green-600' },
            { label: 'Total', value: subscriptions.length, color: 'text-gray-900' },
            {
              label: 'Monthly Cost',
              value: `$${active.reduce((s, sub) => s + sub.agent.priceMonthly, 0).toFixed(2)}`,
              color: 'text-gray-900',
            },
          ].map(({ label, value, color }) => (
            <div key={label} className="card p-4">
              <p className={clsx('text-2xl font-bold', color)}>{value}</p>
              <p className="text-xs text-gray-500 mt-0.5">{label}</p>
            </div>
          ))}
        </div>

        {subscriptions.length === 0 ? (
          <div className="card flex flex-col items-center justify-center py-20 text-center">
            <CreditCard className="h-14 w-14 text-gray-300 mb-4" />
            <h2 className="text-lg font-semibold text-gray-900 mb-2">No subscriptions yet</h2>
            <p className="text-sm text-gray-500 mb-6">Discover agents in the marketplace and subscribe to get started</p>
            <Link href="/marketplace" className="btn-primary">
              <Bot className="h-4 w-4" />
              Browse Marketplace
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Active */}
            {active.length > 0 && (
              <div>
                <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-3">Active ({active.length})</h2>
                <div className="space-y-3">
                  {active.map((sub) => <SubscriptionCard key={sub.id} sub={sub} />)}
                </div>
              </div>
            )}

            {/* Inactive */}
            {inactive.length > 0 && (
              <div>
                <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-3">Past ({inactive.length})</h2>
                <div className="space-y-3">
                  {inactive.map((sub) => <SubscriptionCard key={sub.id} sub={sub} />)}
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

function SubscriptionCard({ sub }: { sub: Subscription }) {
  const cfg = STATUS_CONFIG[sub.status as keyof typeof STATUS_CONFIG] || STATUS_CONFIG.CANCELLED;
  const StatusIcon = cfg.icon;

  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-100 shrink-0">
            <Bot className="h-5 w-5 text-brand-600" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">{sub.agent.name}</h3>
            <p className="text-xs text-gray-500 mt-0.5">by {sub.agent.producer.name} · {sub.agent.llmProvider}</p>
            <p className="text-sm text-gray-600 mt-1 line-clamp-1">{sub.agent.description}</p>
          </div>
        </div>

        <div className="text-right shrink-0">
          <div className={clsx('inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium', cfg.bg)}>
            <StatusIcon className={clsx('h-3.5 w-3.5', cfg.color)} />
            <span className={cfg.color}>{cfg.label}</span>
          </div>
          <p className="text-sm font-bold text-gray-900 mt-1">${sub.agent.priceMonthly.toFixed(2)}/mo</p>
        </div>
      </div>

      {sub.status === 'ACTIVE' && (
        <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-4">
          <p className="text-xs text-gray-400">
            {sub.currentPeriodEnd
              ? `Renews ${new Date(sub.currentPeriodEnd).toLocaleDateString()}`
              : `Started ${new Date(sub.createdAt).toLocaleDateString()}`}
          </p>
          <Link href={`/marketplace/${sub.agent.id}`} className="btn-primary py-1.5 text-xs">
            <MessageSquare className="h-3.5 w-3.5" />
            Chat
          </Link>
        </div>
      )}
    </div>
  );
}
