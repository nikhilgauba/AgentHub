'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import AgentCard from '@/components/AgentCard';
import { Search, Bot, SlidersHorizontal, Loader2 } from 'lucide-react';

interface Agent {
  id: string;
  name: string;
  description: string;
  category: string;
  llmProvider: string;
  llmModel: string;
  priceMonthly: number;
  totalSubscribers: number;
  isSubscribed?: boolean;
  producer: { name: string };
}

const CATEGORIES = ['All', 'General', 'Coding', 'Writing', 'Research', 'Customer Support', 'Data Analysis', 'Education', 'Marketing', 'Legal'];

function MarketplaceContent() {
  const searchParams = useSearchParams();
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    fetchAgents();
  }, [debouncedSearch, category]);

  const fetchAgents = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (debouncedSearch) params.set('search', debouncedSearch);
      if (category) params.set('category', category);
      const res = await fetch(`/api/marketplace?${params}`);
      if (res.ok) {
        const data = await res.json();
        setAgents(data.agents);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Agent Marketplace</h1>
          <p className="text-sm text-gray-500 mt-1">Discover and subscribe to AI agents built by experts</p>
        </div>

        {/* Search + Filters */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search agents..."
              className="input pl-9"
            />
          </div>
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-gray-400 shrink-0" />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value === 'All' ? '' : e.target.value)}
              className="input"
            >
              {CATEGORIES.map((c) => <option key={c} value={c === 'All' ? '' : c}>{c}</option>)}
            </select>
          </div>
        </div>

        {/* Category pills */}
        <div className="flex gap-2 overflow-x-auto pb-2 mb-6 scrollbar-hide">
          {CATEGORIES.map((cat) => {
            const isActive = (cat === 'All' && !category) || cat === category;
            return (
              <button
                key={cat}
                onClick={() => setCategory(cat === 'All' ? '' : cat)}
                className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-brand-600 text-white'
                    : 'bg-white border border-gray-200 text-gray-600 hover:border-brand-300 hover:text-brand-700'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Results */}
        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
          </div>
        ) : agents.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Bot className="h-14 w-14 text-gray-300 mb-4" />
            <h2 className="text-lg font-semibold text-gray-900 mb-2">No agents found</h2>
            <p className="text-sm text-gray-500">Try a different search or category</p>
          </div>
        ) : (
          <>
            <p className="text-sm text-gray-500 mb-4">{agents.length} agent{agents.length !== 1 ? 's' : ''} available</p>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {agents.map((agent) => (
                <Link key={agent.id} href={`/marketplace/${agent.id}?sandbox=1`} className="block h-full">
                  <AgentCard
                    agent={agent}
                    actions={
                      agent.isSubscribed ? (
                        <span className="text-xs font-medium text-brand-600">Subscribed</span>
                      ) : (
                        <span className="text-xs font-medium text-gray-500">View</span>
                      )
                    }
                  />
                </Link>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}

export default function MarketplacePage() {
  return (
    <Suspense>
      <MarketplaceContent />
    </Suspense>
  );
}
