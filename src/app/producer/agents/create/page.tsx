'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import Navbar from '@/components/Navbar';
import { LLM_PROVIDERS } from '@/lib/llm';
import { ArrowLeft, Loader2, Eye, EyeOff, Bot, FlaskConical } from 'lucide-react';

const CATEGORIES = ['General', 'Coding', 'Writing', 'Research', 'Customer Support', 'Data Analysis', 'Education', 'Marketing', 'Legal'];

export default function CreateAgentPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
  const [createdId, setCreatedId] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: '',
    description: '',
    category: 'General',
    llmProvider: 'openai',
    llmApiKey: '',
    llmModel: 'gpt-4o',
    systemPrompt: '',
    temperature: 0.7,
    priceMonthly: 9.99,
    // external integration
    connectExternal: false,
    externalProvider: 'aws',
    externalAgentId: '',
    externalApiKey: '',
  });

  useEffect(() => {
    if (authLoading) return;
    if (!user) { router.push('/auth/login'); return; }
    if (user.role !== 'PRODUCER') { router.push('/marketplace'); }
  }, [user, authLoading]);

  const selectedProvider = LLM_PROVIDERS.find((p) => p.id === form.llmProvider);

  const set = (key: string, value: string | number) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const handleProviderChange = (provider: string) => {
    const p = LLM_PROVIDERS.find((p) => p.id === provider);
    setForm((prev) => ({ ...prev, llmProvider: provider, llmModel: p?.models[0] || '' }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/agents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to create agent');
        return;
      }

      setCreatedId(data.agent.id);
    } catch {
      setError('Network error — please try again');
    } finally {
      setLoading(false);
    }
  };

  if (createdId) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <main className="mx-auto max-w-lg px-4 py-20 text-center">
          <div className="card p-10">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100 mx-auto">
              <Bot className="h-8 w-8 text-green-600" />
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Agent Created!</h2>
            <p className="text-sm text-gray-500 mb-8">
              Your agent is saved as a draft. Test it in the sandbox before publishing.
            </p>
            <div className="flex flex-col gap-3">
              <Link href={`/producer/agents/${createdId}/sandbox`} className="btn-primary w-full justify-center py-2.5">
                <FlaskConical className="h-4 w-4" />
                Test in Sandbox
              </Link>
              <Link href="/producer/agents" className="btn-secondary w-full justify-center py-2.5">
                View All Agents
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <Link href="/producer/agents" className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-gray-900">Create Agent</h1>
            <p className="text-sm text-gray-500">Configure your AI agent for the marketplace</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Basic info */}
          <div className="card p-6 space-y-4">
            <h2 className="font-semibold text-gray-900 text-sm uppercase tracking-wide">Basic Information</h2>

            <div>
              <label className="label">Agent Name *</label>
              <input value={form.name} onChange={(e) => set('name', e.target.value)} required placeholder="e.g. Code Review Expert" className="input" />
            </div>

            <div>
              <label className="label">Description *</label>
              <textarea
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
                required
                rows={3}
                placeholder="Describe what your agent does and who it's for..."
                className="input resize-none"
              />
            </div>

            <div>
              <label className="label">Category</label>
              <select value={form.category} onChange={(e) => set('category', e.target.value)} className="input">
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>

          {/* LLM Configuration */}
          <div className="card p-6 space-y-4">
            <h2 className="font-semibold text-gray-900 text-sm uppercase tracking-wide">LLM Configuration</h2>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Provider *</label>
                <select value={form.llmProvider} onChange={(e) => handleProviderChange(e.target.value)} className="input">
                  {LLM_PROVIDERS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Model *</label>
                <select value={form.llmModel} onChange={(e) => set('llmModel', e.target.value)} className="input">
                  {selectedProvider?.models.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label className="label">API Key *</label>
              <div className="flex items-center gap-3 mb-2">
                <input type="checkbox" checked={form.connectExternal} onChange={(e) => set('connectExternal', e.target.checked)} id="connectExternal" />
                <label htmlFor="connectExternal" className="text-sm text-gray-600">Connect an external agent instead</label>
              </div>
              {form.connectExternal ? (
                <div>
                  <label className="label">External Provider</label>
                  <select value={form.externalProvider} onChange={(e) => set('externalProvider', e.target.value)} className="input">
                    <option value="aws">AWS</option>
                    <option value="azure">Azure</option>
                    <option value="google">Google</option>
                    <option value="other">Other</option>
                  </select>

                  <label className="label">External Agent ID *</label>
                  <input value={form.externalAgentId} onChange={(e) => set('externalAgentId', e.target.value)} placeholder="Agent ID in external marketplace" className="input" />

                  <label className="label">External API Key (optional)</label>
                  <input type="password" value={form.externalApiKey} onChange={(e) => set('externalApiKey', e.target.value)} placeholder="Provider-specific API key" className="input" />
                  <p className="mt-1 text-xs text-gray-400">When connecting an external agent, local LLM fields are not required.</p>
                </div>
              ) : (
              <div className="relative">
                <input
                  type={showApiKey ? 'text' : 'password'}
                  value={form.llmApiKey}
                  onChange={(e) => set('llmApiKey', e.target.value)}
                  required
                  placeholder={`Your ${selectedProvider?.name} API key`}
                  className="input pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowApiKey(!showApiKey)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-600"
                >
                  {showApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              )}
              <p className="mt-1 text-xs text-gray-400">Encrypted at rest. Never exposed to consumers.</p>
            </div>

            <div>
              <label className="label">System Prompt *</label>
              <textarea
                value={form.systemPrompt}
                onChange={(e) => set('systemPrompt', e.target.value)}
                required
                rows={5}
                placeholder="You are a helpful assistant specializing in..."
                className="input resize-none font-mono text-xs"
              />
            </div>

            <div>
              <label className="label">Temperature: {form.temperature}</label>
              <input
                type="range"
                min={0} max={1} step={0.1}
                value={form.temperature}
                onChange={(e) => set('temperature', parseFloat(e.target.value))}
                className="w-full accent-brand-600"
              />
              <div className="flex justify-between text-xs text-gray-400 mt-1">
                <span>Precise (0)</span>
                <span>Creative (1)</span>
              </div>
            </div>
          </div>

          {/* Pricing */}
          <div className="card p-6 space-y-4">
            <h2 className="font-semibold text-gray-900 text-sm uppercase tracking-wide">Pricing</h2>
            <div>
              <label className="label">Monthly Price (USD) *</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400 text-sm">$</span>
                <input
                  type="number"
                  min={0.99} max={999} step={0.01}
                  value={form.priceMonthly}
                  onChange={(e) => set('priceMonthly', parseFloat(e.target.value))}
                  required
                  className="input pl-7"
                />
              </div>
              <p className="mt-1 text-xs text-gray-400">Set a competitive price. You keep 85% after platform fees.</p>
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-base">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Bot className="h-4 w-4" />}
            {loading ? 'Creating...' : 'Create Agent'}
          </button>
        </form>
      </main>
    </div>
  );
}
