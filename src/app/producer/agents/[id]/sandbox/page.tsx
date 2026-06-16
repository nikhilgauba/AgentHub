'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import Navbar from '@/components/Navbar';
import ChatSandbox from '@/components/ChatSandbox';
import { ArrowLeft, Edit, Globe, Loader2, Bot } from 'lucide-react';

interface Agent {
  id: string;
  name: string;
  description: string;
  llmProvider: string;
  llmModel: string;
  systemPrompt: string;
  temperature: number;
  priceMonthly: number;
  status: string;
}

export default function SandboxPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const params = useParams();
  const agentId = params.id as string;

  const [agent, setAgent] = useState<Agent | null>(null);
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!user) { router.push('/auth/login'); return; }
    if (user.role !== 'PRODUCER') { router.push('/marketplace'); return; }
    fetchAgent();
  }, [user, authLoading]);

  const fetchAgent = async () => {
    try {
      const res = await fetch(`/api/agents/${agentId}`);
      if (res.ok) {
        const data = await res.json();
        setAgent(data.agent);
      } else {
        router.push('/producer/agents');
      }
    } finally {
      setLoading(false);
    }
  };

  const publish = async () => {
    setPublishing(true);
    try {
      await fetch(`/api/agents/${agentId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'PUBLISHED' }),
      });
      await fetchAgent();
    } finally {
      setPublishing(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
      </div>
    );
  }

  if (!agent) return null;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />
      <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Link href="/producer/agents" className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600">
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-gray-900">{agent.name}</h1>
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                  agent.status === 'PUBLISHED' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                }`}>
                  {agent.status}
                </span>
              </div>
              <p className="text-sm text-gray-500">{agent.llmProvider} · {agent.llmModel} · temp {agent.temperature}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link href={`/producer/agents/${agentId}/edit`} className="btn-secondary">
              <Edit className="h-4 w-4" />
              Edit
            </Link>
            {agent.status === 'DRAFT' && (
              <button onClick={publish} disabled={publishing} className="btn-primary">
                {publishing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Globe className="h-4 w-4" />}
                {publishing ? 'Publishing...' : 'Publish'}
              </button>
            )}
          </div>
        </div>

        {/* Layout: System prompt + Chat */}
        <div className="grid lg:grid-cols-5 gap-6 flex-1 min-h-0">
          {/* System prompt panel */}
          <div className="lg:col-span-2 space-y-4">
            <div className="card p-5">
              <div className="flex items-center gap-2 mb-3">
                <Bot className="h-4 w-4 text-brand-600" />
                <h2 className="font-semibold text-sm text-gray-900">System Prompt</h2>
              </div>
              <pre className="text-xs text-gray-600 whitespace-pre-wrap font-mono bg-gray-50 rounded-lg p-3 max-h-64 overflow-y-auto">
                {agent.systemPrompt}
              </pre>
            </div>

            <div className="card p-5">
              <h2 className="font-semibold text-sm text-gray-900 mb-3">Agent Details</h2>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-gray-500">Provider</dt>
                  <dd className="font-medium capitalize">{agent.llmProvider}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-gray-500">Model</dt>
                  <dd className="font-medium">{agent.llmModel}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-gray-500">Temperature</dt>
                  <dd className="font-medium">{agent.temperature}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-gray-500">Price</dt>
                  <dd className="font-medium">${agent.priceMonthly}/mo</dd>
                </div>
              </dl>
            </div>
          </div>

          {/* Chat sandbox */}
          <div className="lg:col-span-3" style={{ minHeight: '500px' }}>
            <ChatSandbox agentId={agentId} agentName={agent.name} />
          </div>
        </div>
      </div>
    </div>
  );
}
