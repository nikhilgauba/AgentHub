'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import Navbar from '@/components/Navbar';
import { LLM_PROVIDERS } from '@/lib/llm';
import { ArrowLeft, Loader2, Eye, EyeOff, Save, FlaskConical } from 'lucide-react';

const CATEGORIES = ['General', 'Coding', 'Writing', 'Research', 'Customer Support', 'Data Analysis', 'Education', 'Marketing', 'Legal'];

export default function EditAgentPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const params = useParams();
  const agentId = params.id as string;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);

  const [form, setForm] = useState({
    name: '', description: '', category: 'General',
    llmProvider: 'openai', llmApiKey: '', llmModel: 'gpt-4o',
    systemPrompt: '', temperature: 0.7, priceMonthly: 9.99,
    // external
    connectExternal: false,
    externalProvider: 'aws',
    externalAgentId: '',
    externalApiKey: '',
  });

  useEffect(() => {
    if (authLoading) return;
    if (!user) { router.push('/auth/login'); return; }
    if (user.role !== 'PRODUCER') { router.push('/marketplace'); return; }
    fetchAgent();
  }, [user, authLoading]);

  const fetchAgent = async () => {
    try {
      const res = await fetch(`/api/agents/${agentId}`);
      if (!res.ok) { router.push('/producer/agents'); return; }
      const { agent } = await res.json();
      setForm({
        name: agent.name, description: agent.description, category: agent.category,
        llmProvider: agent.llmProvider, llmApiKey: '',
        llmModel: agent.llmModel, systemPrompt: agent.systemPrompt,
        temperature: agent.temperature, priceMonthly: agent.priceMonthly,
        connectExternal: !!agent.externalProvider,
        externalProvider: agent.externalProvider ?? 'aws',
        externalAgentId: agent.externalAgentId ?? '',
        externalApiKey: '',
      });
    } finally {
      setLoading(false);
    }
  };
            <div>
              <div className="flex items-center gap-3 mb-2">
                <input type="checkbox" checked={form.connectExternal} onChange={(e) => set('connectExternal', e.target.checked)} id="connectExternalEdit" />
                <label htmlFor="connectExternalEdit" className="text-sm text-gray-600">Connect an external agent instead</label>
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
                </div>
              ) : (
                <div className="relative">
                  <input
                    type={showApiKey ? 'text' : 'password'}
                    value={form.llmApiKey}
                    onChange={(e) => set('llmApiKey', e.target.value)}
                    placeholder="Enter new API key to replace..."
                    className="input pr-10"
                  />
                  <button type="button" onClick={() => setShowApiKey(!showApiKey)} className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-600">
                    {showApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              )}
    const payload: Record<string, unknown> = { ...form };
    if (!form.llmApiKey) delete payload.llmApiKey;

    try {
      const res = await fetch(`/api/agents/${agentId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Failed to save'); return; }
      setSuccess('Agent saved successfully!');
      setForm((prev) => ({ ...prev, llmApiKey: '' }));
    } catch {
      setError('Network error — please try again');
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || loading) {
    return <div className="min-h-screen flex items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-brand-600" /></div>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <Link href="/producer/agents" className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600">
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div>
              <h1 className="text-xl font-bold text-gray-900">Edit Agent</h1>
              <p className="text-sm text-gray-500">Update your agent configuration</p>
            </div>
          </div>
          <Link href={`/producer/agents/${agentId}/sandbox`} className="btn-secondary">
            <FlaskConical className="h-4 w-4" />
            Test Sandbox
          </Link>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {error && <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>}
          {success && <div className="rounded-lg bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-700">{success}</div>}

          <div className="card p-6 space-y-4">
            <h2 className="font-semibold text-gray-900 text-sm uppercase tracking-wide">Basic Information</h2>
            <div>
              <label className="label">Agent Name *</label>
              <input value={form.name} onChange={(e) => set('name', e.target.value)} required className="input" />
            </div>
            <div>
              <label className="label">Description *</label>
              <textarea value={form.description} onChange={(e) => set('description', e.target.value)} required rows={3} className="input resize-none" />
            </div>
            <div>
              <label className="label">Category</label>
              <select value={form.category} onChange={(e) => set('category', e.target.value)} className="input">
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <div className="card p-6 space-y-4">
            <h2 className="font-semibold text-gray-900 text-sm uppercase tracking-wide">LLM Configuration</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Provider</label>
                <select value={form.llmProvider} onChange={(e) => handleProviderChange(e.target.value)} className="input">
                  {LLM_PROVIDERS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Model</label>
                <select value={form.llmModel} onChange={(e) => set('llmModel', e.target.value)} className="input">
                  {selectedProvider?.models.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="label">New API Key (leave blank to keep current)</label>
              <div className="relative">
                <input
                  type={showApiKey ? 'text' : 'password'}
                  value={form.llmApiKey}
                  onChange={(e) => set('llmApiKey', e.target.value)}
                  placeholder="Enter new API key to replace..."
                  className="input pr-10"
                />
                <button type="button" onClick={() => setShowApiKey(!showApiKey)} className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-600">
                  {showApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div>
              <label className="label">System Prompt *</label>
              <textarea value={form.systemPrompt} onChange={(e) => set('systemPrompt', e.target.value)} required rows={5} className="input resize-none font-mono text-xs" />
            </div>
            <div>
              <label className="label">Temperature: {form.temperature}</label>
              <input type="range" min={0} max={1} step={0.1} value={form.temperature} onChange={(e) => set('temperature', parseFloat(e.target.value))} className="w-full accent-brand-600" />
              <div className="flex justify-between text-xs text-gray-400 mt-1"><span>Precise (0)</span><span>Creative (1)</span></div>
            </div>
          </div>

          <div className="card p-6 space-y-4">
            <h2 className="font-semibold text-gray-900 text-sm uppercase tracking-wide">Pricing</h2>
            <div>
              <label className="label">Monthly Price (USD)</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400 text-sm">$</span>
                <input type="number" min={0.99} max={999} step={0.01} value={form.priceMonthly} onChange={(e) => set('priceMonthly', parseFloat(e.target.value))} required className="input pl-7" />
              </div>
            </div>
          </div>

          <button type="submit" disabled={saving} className="btn-primary w-full py-3 text-base">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </main>
    </div>
  );
}
