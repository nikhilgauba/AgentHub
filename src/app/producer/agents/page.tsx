'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import Navbar from '@/components/Navbar';
import AgentCard from '@/components/AgentCard';
import { Plus, Bot, Loader2, Edit, FlaskConical, Globe, Archive, Trash2 } from 'lucide-react';

interface Agent {
  id: string;
  name: string;
  description: string;
  category: string;
  llmProvider: string;
  llmModel: string;
  priceMonthly: number;
  status: string;
  totalSubscribers: number;
  createdAt: string;
}

export default function ProducerAgentsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user) { router.push('/auth/login'); return; }
    if (user.role !== 'PRODUCER') { router.push('/marketplace'); return; }
    fetchAgents();
  }, [user, authLoading]);

  const fetchAgents = async () => {
    try {
      const res = await fetch('/api/agents');
      if (res.ok) {
        const data = await res.json();
        setAgents(data.agents);
      }
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (id: string, status: string) => {
    setActionLoading(id + status);
    try {
      await fetch(`/api/agents/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      await fetchAgents();
    } finally {
      setActionLoading(null);
    }
  };

  const deleteAgent = async (id: string) => {
    if (!confirm('Delete this agent? This cannot be undone.')) return;
    setActionLoading(id + 'delete');
    try {
      await fetch(`/api/agents/${id}`, { method: 'DELETE' });
      setAgents((prev) => prev.filter((a) => a.id !== id));
    } finally {
      setActionLoading(null);
    }
  };

  const stats = {
    total: agents.length,
    published: agents.filter((a) => a.status === 'PUBLISHED').length,
    drafts: agents.filter((a) => a.status === 'DRAFT').length,
    subscribers: agents.reduce((sum, a) => sum + a.totalSubscribers, 0),
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">My Agents</h1>
            <p className="text-sm text-gray-500 mt-1">Build and manage your AI agent portfolio</p>
          </div>
          <Link href="/producer/agents/create" className="btn-primary">
            <Plus className="h-4 w-4" />
            New Agent
          </Link>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Total Agents', value: stats.total },
            { label: 'Published', value: stats.published },
            { label: 'Drafts', value: stats.drafts },
            { label: 'Total Subscribers', value: stats.subscribers },
          ].map(({ label, value }) => (
            <div key={label} className="card p-4">
              <p className="text-2xl font-bold text-gray-900">{value}</p>
              <p className="text-xs text-gray-500 mt-0.5">{label}</p>
            </div>
          ))}
        </div>

        {/* Agents grid */}
        {agents.length === 0 ? (
          <div className="card flex flex-col items-center justify-center py-20 text-center">
            <Bot className="h-14 w-14 text-gray-300 mb-4" />
            <h2 className="text-lg font-semibold text-gray-900 mb-2">No agents yet</h2>
            <p className="text-sm text-gray-500 mb-6">Create your first AI agent and start earning</p>
            <Link href="/producer/agents/create" className="btn-primary">
              <Plus className="h-4 w-4" />
              Create Agent
            </Link>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {agents.map((agent) => (
              <AgentCard
                key={agent.id}
                agent={agent}
                showStatus
                actions={
                  <div className="flex items-center gap-1.5">
                    <Link
                      href={`/producer/agents/${agent.id}/sandbox`}
                      className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
                      title="Test in sandbox"
                    >
                      <FlaskConical className="h-4 w-4" />
                    </Link>
                    <Link
                      href={`/producer/agents/${agent.id}/edit`}
                      className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
                      title="Edit"
                    >
                      <Edit className="h-4 w-4" />
                    </Link>
                    {agent.status === 'DRAFT' && (
                      <button
                        onClick={() => updateStatus(agent.id, 'PUBLISHED')}
                        disabled={actionLoading === agent.id + 'PUBLISHED'}
                        className="rounded-lg p-1.5 text-gray-400 hover:bg-green-50 hover:text-green-600 transition-colors"
                        title="Publish"
                      >
                        {actionLoading === agent.id + 'PUBLISHED' ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Globe className="h-4 w-4" />
                        )}
                      </button>
                    )}
                    {agent.status === 'PUBLISHED' && (
                      <button
                        onClick={() => updateStatus(agent.id, 'ARCHIVED')}
                        disabled={actionLoading === agent.id + 'ARCHIVED'}
                        className="rounded-lg p-1.5 text-gray-400 hover:bg-yellow-50 hover:text-yellow-600 transition-colors"
                        title="Archive"
                      >
                        {actionLoading === agent.id + 'ARCHIVED' ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Archive className="h-4 w-4" />
                        )}
                      </button>
                    )}
                    <button
                      onClick={() => deleteAgent(agent.id)}
                      disabled={actionLoading === agent.id + 'delete'}
                      className="rounded-lg p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                      title="Delete"
                    >
                      {actionLoading === agent.id + 'delete' ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                }
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
