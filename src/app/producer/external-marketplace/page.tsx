'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import AgentCard from '@/components/AgentCard';
import { Bot, FlaskConical, Check } from 'lucide-react';

interface ModelInfo {
  id: string;
  name: string;
  description: string;
  provider: string;
}

export default function ExternalMarketplacePage() {
  const [agents, setAgents] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [connectOpen, setConnectOpen] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<string>('aws');
  const [availableModels, setAvailableModels] = useState<ModelInfo[]>([]);
  const [selectedModels, setSelectedModels] = useState<Set<string>>(new Set());
  const [apiKey, setApiKey] = useState('');
  const [loadingModels, setLoadingModels] = useState(false);

  const fetchAgents = async () => {
    setLoading(true);
    const res = await fetch('/api/agents');
    const data = await res.json();
    const external = (data.agents || []).filter((a: any) => a.externalProvider);
    setAgents(external);
    setLoading(false);
  };

  const fetchAvailableModels = async (provider: string) => {
    setLoadingModels(true);
    try {
      const res = await fetch(`/api/agents/discover?provider=${provider}`);
      const data = await res.json();
      setAvailableModels(data.models || []);
      setSelectedModels(new Set()); // Reset selection when changing provider
    } catch (err) {
      console.error('Failed to fetch models:', err);
      setAvailableModels([]);
    } finally {
      setLoadingModels(false);
    }
  };

  useEffect(() => { fetchAgents(); }, []);

  useEffect(() => {
    if (connectOpen) {
      fetchAvailableModels(selectedProvider);
    }
  }, [selectedProvider, connectOpen]);

  const toggleModelSelection = (modelId: string) => {
    const newSelected = new Set(selectedModels);
    if (newSelected.has(modelId)) {
      newSelected.delete(modelId);
    } else {
      newSelected.add(modelId);
    }
    setSelectedModels(newSelected);
  };

  const connectSelected = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedModels.size === 0) {
      alert('Select at least one model');
      return;
    }
    if (!apiKey.trim()) {
      alert('API key is required');
      return;
    }

    setLoading(true);
    try {
      for (const modelId of Array.from(selectedModels)) {
        const model = availableModels.find(m => m.id === modelId);
        if (!model) continue;

        const payload = {
          name: model.name,
          description: model.description,
          category: 'General',
          externalProvider: selectedProvider,
          externalAgentId: modelId,
          externalApiKey: apiKey,
        };
        const res = await fetch('/api/agents', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
        if (!res.ok) {
          const d = await res.json().catch(() => ({}));
          console.error(`Failed to connect ${model.name}:`, d.error);
        }
      }
      await fetchAgents();
      setConnectOpen(false);
      setSelectedModels(new Set());
      setApiKey('');
      alert(`Connected ${selectedModels.size} agent(s)`);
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
              {connectOpen ? 'Close' : 'Connect Providers'}
            </button>
            <Link href="/producer/agents/create" className="btn-primary">
              <FlaskConical className="h-4 w-4 mr-2" /> Create Local Agent
            </Link>
          </div>
        </div>

        {connectOpen && (
          <form onSubmit={connectSelected} className="card p-6 mb-6">
            <h3 className="font-semibold mb-4">Connect External Provider</h3>
            
            {/* Provider Selection */}
            <div className="mb-4">
              <label className="label">Select Provider</label>
              <div className="grid grid-cols-3 gap-3">
                {['aws', 'azure', 'google'].map(p => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setSelectedProvider(p)}
                    className={`p-3 text-center rounded border-2 transition ${
                      selectedProvider === p ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="font-semibold capitalize">{p}</div>
                    <div className="text-xs text-gray-500 mt-1">
                      {p === 'aws' && 'Bedrock'}
                      {p === 'azure' && 'OpenAI'}
                      {p === 'google' && 'Vertex'}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* API Key */}
            <div className="mb-4">
              <label className="label">API Key / Credentials</label>
              <input 
                type="password" 
                value={apiKey} 
                onChange={(e) => setApiKey(e.target.value)} 
                className="input" 
                placeholder="Enter your API key for this provider"
              />
              <p className="text-xs text-gray-400 mt-1">
                {selectedProvider === 'aws' && 'AWS access key and secret will be used for SigV4 signing'}
                {selectedProvider === 'azure' && 'Azure OpenAI API key'}
                {selectedProvider === 'google' && 'Google Cloud API key or service account'}
              </p>
            </div>

            {/* Model Selection */}
            <div className="mb-4">
              <label className="label">Available Models ({selectedModels.size} selected)</label>
              {loadingModels && <div className="text-sm text-gray-500">Loading models...</div>}
              {!loadingModels && availableModels.length === 0 && (
                <div className="text-sm text-gray-500">No models available for this provider</div>
              )}
              {!loadingModels && availableModels.length > 0 && (
                <div className="space-y-2 max-h-64 overflow-y-auto border rounded-lg p-3">
                  {availableModels.map(model => (
                    <div
                      key={model.id}
                      onClick={() => toggleModelSelection(model.id)}
                      className="p-3 border rounded cursor-pointer hover:bg-gray-50 transition flex items-start gap-3"
                    >
                      <input
                        type="checkbox"
                        checked={selectedModels.has(model.id)}
                        onChange={() => {}}
                        className="mt-1"
                      />
                      <div className="flex-1">
                        <div className="font-medium">{model.name}</div>
                        <div className="text-xs text-gray-500">{model.description}</div>
                        <div className="text-xs text-gray-400 mt-1 font-mono">{model.id}</div>
                      </div>
                      {selectedModels.has(model.id) && (
                        <Check className="h-5 w-5 text-blue-500 flex-shrink-0 mt-1" />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="mt-4 flex gap-2">
              <button 
                type="submit" 
                disabled={selectedModels.size === 0 || !apiKey.trim()}
                className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Connect {selectedModels.size > 0 ? `${selectedModels.size} Model(s)` : 'Models'}
              </button>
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
