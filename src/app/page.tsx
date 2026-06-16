import Link from 'next/link';
import { Bot, Zap, Shield, TrendingUp, ArrowRight, Star } from 'lucide-react';
import Navbar from '@/components/Navbar';

const features = [
  {
    icon: Bot,
    title: 'Build Custom AI Agents',
    desc: 'Connect your OpenAI, Anthropic, or Gemini API key and create specialized agents with custom system prompts and configurations.',
  },
  {
    icon: Zap,
    title: 'Sandbox Testing',
    desc: 'Test your agents in a live sandbox before publishing. Chat in real-time and fine-tune until perfect.',
  },
  {
    icon: TrendingUp,
    title: 'Monetize Your Agents',
    desc: 'Set monthly subscription pricing and earn recurring revenue from consumers who use your agents.',
  },
  {
    icon: Shield,
    title: 'Secure by Design',
    desc: 'API keys are encrypted at rest. Consumers interact with agents without ever seeing the underlying credentials.',
  },
];

const categories = ['Coding', 'Writing', 'Research', 'Customer Support', 'Data Analysis', 'Education', 'Marketing', 'Legal'];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-900 via-brand-700 to-brand-500 px-4 py-24 text-white">
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '32px 32px' }} />
        <div className="relative mx-auto max-w-4xl text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-4 py-1.5 text-sm">
            <Star className="h-3.5 w-3.5 text-yellow-400 fill-yellow-400" />
            The AI Agent Marketplace
          </div>
          <h1 className="mb-6 text-5xl font-extrabold tracking-tight sm:text-6xl">
            Build, Publish & Monetize
            <br />
            <span className="text-yellow-300">AI Agents</span>
          </h1>
          <p className="mb-10 text-xl text-white/80 max-w-2xl mx-auto leading-relaxed">
            Producers create powerful AI agents using any LLM. Consumers subscribe and use them instantly.
            No infrastructure required.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/auth/signup?role=PRODUCER" className="btn-primary bg-white text-brand-700 hover:bg-gray-100 text-base px-6 py-3">
              Start as Producer
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/marketplace" className="btn-secondary bg-transparent border-white/40 text-white hover:bg-white/10 text-base px-6 py-3">
              Browse Marketplace
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-7xl px-4 py-20">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-3">Everything you need</h2>
          <p className="text-gray-500 max-w-xl mx-auto">A complete platform for the AI agent economy</p>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="card p-6">
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-brand-100">
                <Icon className="h-6 w-6 text-brand-600" />
              </div>
              <h3 className="mb-2 font-semibold text-gray-900">{title}</h3>
              <p className="text-sm text-gray-500 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section className="bg-gray-50 px-4 py-16">
        <div className="mx-auto max-w-7xl text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-8">Agents for every use case</h2>
          <div className="flex flex-wrap gap-3 justify-center">
            {categories.map((cat) => (
              <Link
                key={cat}
                href={`/marketplace?category=${cat}`}
                className="rounded-full border border-gray-200 bg-white px-5 py-2 text-sm font-medium text-gray-700 shadow-sm hover:border-brand-300 hover:text-brand-700 hover:shadow transition-all"
              >
                {cat}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 py-20 text-center">
        <div className="rounded-2xl bg-brand-600 px-8 py-16 text-white">
          <h2 className="text-3xl font-bold mb-4">Ready to get started?</h2>
          <p className="text-white/80 mb-8 max-w-lg mx-auto">
            Join producers earning recurring revenue from AI agents and consumers accessing powerful AI tools.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/auth/signup?role=PRODUCER" className="btn-primary bg-white text-brand-700 hover:bg-gray-100 text-base px-6 py-3">
              Become a Producer
            </Link>
            <Link href="/auth/signup?role=CONSUMER" className="btn-secondary bg-transparent border-white/40 text-white hover:bg-white/10 text-base px-6 py-3">
              Sign up as Consumer
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-200 py-8 text-center text-sm text-gray-500">
        <div className="flex items-center justify-center gap-2 font-semibold text-gray-700 mb-2">
          <Bot className="h-4 w-4 text-brand-600" />
          AgentHub
        </div>
        <p>The AI agent marketplace for producers and consumers.</p>
      </footer>
    </div>
  );
}
