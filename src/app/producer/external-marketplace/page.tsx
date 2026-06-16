'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import AgentCard from '@/components/AgentCard';
import { Bot, FlaskConical } from 'lucide-react';

export default function ExternalMarketplacePage() {
  const [agents, setAgents] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [connectOpen, setConnectOpen] = useState(false);
  const [form, setForm] = useState({ externalProvider: 'aws', externalAgentId: '', externalApiKey: '', name: '', description: '' });

  const fetchAgents = async () => {
    setLoading(true);
    const res = await fetch('/api/agents');
    const data = await res.json();
    const external = (data.agents || []).filter((a: any) => a.externalProvider);
    setAgents(external);
    setLoading(false);
  };

  useEffect(() => { fetchAgents(); }, []);

  const connect = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        name: form.name || `External ${form.externalProvider} ${form.externalAgentId}`,
        description: form.description || 'Connected external agent',
        category: 'General',
        externalProvider: form.externalProvider,
        externalAgentId: form.externalAgentId,
        externalApiKey: form.externalApiKey,
      };
      const res = await fetch('/api/agents', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        alert(d.error || 'Failed to connect');
      } else {
        await fetchAgents();
        setConnectOpen(false);
      }
    } finally { setLoading(false); }
  };

  const publish = async (id: string) => {
    setLoading(true);
    await fetch(`/api/agents/${encodeURIComponent(id)}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'PUBLISHED' }) });
    await fetchAgents();
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold">External Marketplace</h1>
            <p className="text-sm text-gray-500">Connect to external provider marketplaces and manage connected agents.</p>
          </div>
          <div className="flex gap-2">
            <button className="btn-secondary" onClick={() => setConnectOpen(!connectOpen)}>
              {connectOpen ? 'Close' : 'Connect Provider'}
            </button>
            <Link href="/producer/agents/create" className="btn-primary">
              <FlaskConical className="h-4 w-4 mr-2" /> Create Local Agent
            </Link>
          </div>
        </div>

        {connectOpen && (
          <form onSubmit={connect} className="card p-6 mb-6">
            <h3 className="font-semibold mb-3">Connect External Provider</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Provider</label>
                <select value={form.externalProvider} onChange={(e) => setForm((p) => ({ ...p, externalProvider: e.target.value }))} className="input">
                  <option value="aws">AWS</option>
                  <option value="azure">Azure</option>
                  <option value="google">Google</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label className="label">External Agent ID</label>
                <input value={form.externalAgentId} onChange={(e) => setForm((p) => ({ ...p, externalAgentId: e.target.value }))} className="input" />
              </div>
            </div>
            <div className="mt-3">
              <label className="label">Name (optional)</label>
              <input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" />
            </div>
            <div className="mt-3">
              <label className="label">Description (optional)</label>
              <input value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="input" />
            </div>
            <div className="mt-3">
              <label className="label">External Config / API key (JSON or endpoint)</label>
              <input value={form.externalApiKey} onChange={(e) => setForm((p) => ({ ...p, externalApiKey: e.target.value }))} className="input" />
              <p className="text-xs text-gray-400 mt-1">Example: {`{"endpoint":"https://bedrock.us-west-2.amazonaws.com/your-path","region":"us-west-2"}`}</p>
            </div>
            <div className="mt-4 flex gap-2">
              <button type="submit" className="btn-primary">Connect</button>
              <button type="button" onClick={() => setConnectOpen(false)} className="btn-secondary">Cancel</button>
            </div>
          </form>
        )}

        <section>
          <h2 className="text-lg font-semibold mb-3">Connected External Agents</h2>
          {loading && <div>Loading...</div>}
          {!loading && agents.length === 0 && <div className="text-sm text-gray-500">No connected external agents yet.</div>}
          <div className="grid grid-cols-1 gap-4 mt-3">
            {agents.map((a) => (
              <div key={a.id} className="card p-4 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <AgentCard agent={a} />
                </div>
                <div className="flex gap-2">
                  <Link href={`/producer/agents/${a.id}/sandbox`} className="btn-secondary">Test</Link>
                  <Link href={`/producer/agents/${a.id}/edit`} className="btn-secondary">Edit</Link>
                  <button onClick={() => publish(a.id)} className="btn-primary">Publish</button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
