'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import Navbar from '@/components/Navbar';
import ChatSandbox from '@/components/ChatSandbox';
import {
  ArrowLeft, Bot, Users, DollarSign, Cpu, Tag, Loader2,
  CheckCircle, CreditCard, MessageSquare
} from 'lucide-react';
import { Suspense } from 'react';

interface Agent {
  id: string;
  name: string;
  description: string;
  category: string;
  llmProvider: string;
  llmModel: string;
  priceMonthly: number;
  totalSubscribers: number;
  producer: { name: string };
  status: string;
}

const PROVIDER_LABELS: Record<string, string> = {
  openai: 'OpenAI',
  anthropic: 'Anthropic',
  gemini: 'Google Gemini',
};

function AgentDetailContent() {
  const { user } = useAuth();
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const agentId = params.id as string;

  const [agent, setAgent] = useState<Agent | null>(null);
  const [loading, setLoading] = useState(true);
  const [subscribing, setSubscribing] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (searchParams.get('success') === '1') {
      setSuccessMsg('Subscription activated! You can now chat with this agent.');
      setIsSubscribed(true);
    }
    fetchAgent();
    // If marketplace link requested sandbox directly, open chat if authorized
    const openSandbox = searchParams.get('sandbox') === '1';
    if (openSandbox) setShowChat(true);
  }, [agentId]);

  const fetchAgent = async () => {
    try {
      const res = await fetch(`/api/agents/${agentId}`);
      if (!res.ok) { router.push('/marketplace'); return; }
      const data = await res.json();
      setAgent(data.agent);

      if (user?.role === 'CONSUMER') {
        const subRes = await fetch('/api/subscriptions');
        if (subRes.ok) {
          const subData = await subRes.json();
          setIsSubscribed(subData.subscriptions.some((s: { agentId: string; status: string }) => s.agentId === agentId && s.status === 'ACTIVE'));
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubscribe = async () => {
    if (!user) { router.push('/auth/login'); return; }
    if (user.role !== 'CONSUMER') { router.push('/auth/signup?role=CONSUMER'); return; }

    setSubscribing(true);
    try {
      const res = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agentId }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        alert(data.error || 'Failed to start checkout');
      }
    } finally {
      setSubscribing(false);
    }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-brand-600" /></div>;
  if (!agent) return null;

  function getSuggestionsForCategory(cat: string) {
    const byCat: Record<string, string[]> = {
      Coding: [
        'Review this JavaScript function and suggest improvements.',
        'Explain why this SQL query is slow and how to optimize it.',
        'Write a unit test for the following function: function add(a,b){return a+b}',
      ],
      Writing: [
        'Draft a product announcement email for a new AI agent.',
        'Improve clarity and tone of this paragraph for a marketing blog.',
        'Generate social media hooks for a developer tool launch.',
      ],
      Research: [
        'Summarize the latest research on retrieval-augmented generation.',
        'List reputable sources about transformer efficiency improvements.',
      ],
      'Customer Support': [
        'Provide a friendly reply to a customer who received a damaged item.',
        'Create troubleshooting steps for a login issue on mobile.',
      ],
      'Data Analysis': [
        'Explain how to pivot this dataset to compare monthly revenue.',
        'Suggest a model for forecasting sales from time-series data.',
      ],
      Education: [
        'Create a 30-minute lesson plan on linear regression for beginners.',
        'Explain the Pythagorean theorem with an example problem.',
      ],
      Marketing: [
        'Generate five ad copy variants for a SaaS product targeting CTOs.',
        'Outline a go-to-market plan for a developer-focused tool.',
      ],
      Legal: [
        'Draft a short terms-of-service clause for user data retention.',
        'Summarize the implications of GDPR for user analytics.',
      ],
    };
    return byCat[cat] ?? ['Hello, how can I help?'];
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Back */}
        <Link href="/marketplace" className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-6">
          <ArrowLeft className="h-4 w-4" />
          Back to Marketplace
        </Link>

        {successMsg && (
          <div className="mb-6 flex items-center gap-3 rounded-xl bg-green-50 border border-green-200 px-5 py-4">
            <CheckCircle className="h-5 w-5 text-green-600 shrink-0" />
            <p className="text-sm text-green-800">{successMsg}</p>
          </div>
        )}

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left — agent info */}
          <div className="lg:col-span-2 space-y-6">
            <div className="card p-6">
              <div className="flex items-start gap-4 mb-5">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-100 shrink-0">
                  <Bot className="h-7 w-7 text-brand-600" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">{agent.name}</h1>
                  <p className="text-sm text-gray-500 mt-0.5">by {agent.producer.name}</p>
                </div>
              </div>

              <p className="text-gray-600 leading-relaxed mb-6">{agent.description}</p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { icon: Tag, label: 'Category', value: agent.category },
                  { icon: Cpu, label: 'Provider', value: PROVIDER_LABELS[agent.llmProvider] || agent.llmProvider },
                  { icon: Cpu, label: 'Model', value: agent.llmModel },
                  { icon: Users, label: 'Subscribers', value: agent.totalSubscribers.toString() },
                ].map(({ icon: Icon, label, value }) => (
                  <div key={label} className="rounded-xl bg-gray-50 p-3">
                    <div className="flex items-center gap-1.5 text-xs text-gray-500 mb-1">
                      <Icon className="h-3.5 w-3.5" />
                      {label}
                    </div>
                    <p className="text-sm font-semibold text-gray-800 truncate">{value}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Chat panel */}
            {(isSubscribed || user?.role === 'PRODUCER') && (
              <div className="card overflow-hidden">
                <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-brand-600" />
                    <h2 className="font-semibold text-gray-900">Chat with {agent.name}</h2>
                  </div>
                  <button
                    onClick={() => setShowChat(!showChat)}
                    className="text-sm text-brand-600 hover:text-brand-700 font-medium"
                  >
                    {showChat ? 'Hide' : 'Open'}
                  </button>
                </div>
                {showChat && (
                  <div style={{ height: '500px' }}>
                    <ChatSandbox
                      agentId={agentId}
                      agentName={agent.name}
                      suggestions={getSuggestionsForCategory(agent.category)}
                    />
                  </div>
                )}
                {!showChat && (
                  <div className="px-5 py-8 text-center">
                    <button onClick={() => setShowChat(true)} className="btn-primary">
                      <MessageSquare className="h-4 w-4" />
                      Start Chatting
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right — subscription card */}
          <div className="space-y-4">
            <div className="card p-6 sticky top-20">
              <div className="flex items-baseline gap-1 mb-1">
                <DollarSign className="h-5 w-5 text-gray-700" />
                <span className="text-3xl font-bold text-gray-900">{agent.priceMonthly.toFixed(2)}</span>
                <span className="text-gray-500 text-sm">/month</span>
              </div>
              <p className="text-xs text-gray-400 mb-6">Cancel anytime. Billed monthly.</p>

              {isSubscribed ? (
                <div>
                  <div className="flex items-center gap-2 rounded-xl bg-green-50 border border-green-200 px-4 py-3 mb-4">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    <span className="text-sm font-medium text-green-700">Active Subscription</span>
                  </div>
                  {!showChat && (
                    <button onClick={() => setShowChat(true)} className="btn-primary w-full">
                      <MessageSquare className="h-4 w-4" />
                      Chat Now
                    </button>
                  )}
                  <Link href="/consumer/subscriptions" className="btn-secondary w-full mt-2">
                    Manage Subscription
                  </Link>
                </div>
              ) : (
                <button
                  onClick={handleSubscribe}
                  disabled={subscribing}
                  className="btn-primary w-full py-3"
                >
                  {subscribing ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
                  {subscribing ? 'Redirecting...' : 'Subscribe Now'}
                </button>
              )}

              {!user && (
                <p className="mt-3 text-center text-xs text-gray-400">
                  <Link href="/auth/login" className="text-brand-600 hover:underline">Sign in</Link>
                  {' '}or{' '}
                  <Link href="/auth/signup?role=CONSUMER" className="text-brand-600 hover:underline">create account</Link>
                </p>
              )}

              <ul className="mt-6 space-y-2 text-sm text-gray-600">
                {[
                  'Unlimited messages',
                  'Powered by ' + (PROVIDER_LABELS[agent.llmProvider] || agent.llmProvider),
                  'Secure API access',
                  'Cancel anytime',
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500 shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function AgentDetailPage() {
  return (
    <Suspense>
      <AgentDetailContent />
    </Suspense>
  );
}
