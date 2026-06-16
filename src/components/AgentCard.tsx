'use client';

import Link from 'next/link';
import { Bot, Users, DollarSign, Cpu } from 'lucide-react';
import clsx from 'clsx';

interface AgentCardProps {
  agent: {
    id: string;
    name: string;
    description: string;
    category: string;
    llmProvider: string;
    llmModel: string;
    priceMonthly: number;
    totalSubscribers?: number;
    status?: string;
    isSubscribed?: boolean;
    producer?: { name: string };
  };
  href?: string;
  showStatus?: boolean;
  actions?: React.ReactNode;
}

const PROVIDER_COLORS: Record<string, string> = {
  openai: 'bg-green-100 text-green-700',
  anthropic: 'bg-orange-100 text-orange-700',
  gemini: 'bg-blue-100 text-blue-700',
};

export default function AgentCard({ agent, href, showStatus, actions }: AgentCardProps) {
  const cardContent = (
    <div className="card flex flex-col h-full hover:shadow-md transition-shadow">
      <div className="p-5 flex-1">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-100">
              <Bot className="h-5 w-5 text-brand-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 leading-tight">{agent.name}</h3>
              {agent.producer && (
                <p className="text-xs text-gray-500">by {agent.producer.name}</p>
              )}
            </div>
          </div>
          {showStatus && agent.status && (
            <span
              className={clsx(
                'rounded-full px-2 py-0.5 text-xs font-medium',
                agent.status === 'PUBLISHED' && 'bg-green-100 text-green-700',
                agent.status === 'DRAFT' && 'bg-yellow-100 text-yellow-700',
                agent.status === 'ARCHIVED' && 'bg-gray-100 text-gray-600'
              )}
            >
              {agent.status}
            </span>
          )}
          {agent.isSubscribed && (
            <span className="rounded-full bg-brand-100 px-2 py-0.5 text-xs font-medium text-brand-700">
              Subscribed
            </span>
          )}
        </div>

        {/* Description */}
        <p className="text-sm text-gray-600 line-clamp-2 mb-4">{agent.description}</p>

        {/* Tags */}
        <div className="flex flex-wrap gap-2 mb-4">
          <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs text-gray-600">
            {agent.category}
          </span>
                {agent.llmProvider === 'external' && agent.producer ? (
                  <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                    External
                  </span>
                ) : (
                  <span
                    className={clsx(
                      'rounded-full px-2.5 py-0.5 text-xs font-medium',
                      PROVIDER_COLORS[agent.llmProvider] || 'bg-gray-100 text-gray-600'
                    )}
                  >
                    {agent.llmProvider}
                  </span>
                )}
        </div>

        {/* Stats */}
        <div className="flex items-center gap-4 text-xs text-gray-500">
          <span className="flex items-center gap-1">
            <Cpu className="h-3.5 w-3.5" />
            {agent.llmModel}
          </span>
          {agent.totalSubscribers !== undefined && (
            <span className="flex items-center gap-1">
              <Users className="h-3.5 w-3.5" />
              {agent.totalSubscribers} subscribers
            </span>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-gray-100 px-5 py-3">
        <div className="flex items-center gap-0.5">
          <DollarSign className="h-4 w-4 text-gray-700" />
          <span className="font-bold text-gray-900">{agent.priceMonthly.toFixed(2)}</span>
          <span className="text-xs text-gray-500">/mo</span>
        </div>
        {actions}
      </div>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block h-full">
        {cardContent}
      </Link>
    );
  }

  return cardContent;
}
