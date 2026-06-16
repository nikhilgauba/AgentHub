import { NextRequest, NextResponse } from 'next/server';

interface ModelInfo {
  id: string;
  name: string;
  description: string;
  provider: string;
}

// AWS Bedrock available models
const AWS_BEDROCK_MODELS: ModelInfo[] = [
  { id: 'anthropic.claude-3-sonnet-20240229-v1:0', name: 'Claude 3 Sonnet', description: 'Fast and balanced performance', provider: 'aws' },
  { id: 'anthropic.claude-3-opus-20240229-v1:0', name: 'Claude 3 Opus', description: 'Most capable model', provider: 'aws' },
  { id: 'anthropic.claude-3-haiku-20240307-v1:0', name: 'Claude 3 Haiku', description: 'Fast and cost-effective', provider: 'aws' },
  { id: 'mistral.mistral-7b-instruct-v0:2', name: 'Mistral 7B', description: 'Open-source instruction-tuned model', provider: 'aws' },
  { id: 'mistral.mistral-large-2402-v1:0', name: 'Mistral Large', description: 'Large multilingual model', provider: 'aws' },
  { id: 'meta.llama2-13b-chat-v1', name: 'Llama 2 13B', description: 'Meta Llama 2 chat model', provider: 'aws' },
  { id: 'meta.llama2-70b-chat-v1', name: 'Llama 2 70B', description: 'Meta Llama 2 70B chat model', provider: 'aws' },
  { id: 'cohere.command-r-v1:0', name: 'Cohere Command R', description: 'Advanced retrieval augmented generation', provider: 'aws' },
  { id: 'cohere.command-light-text-v14:7:4k', name: 'Cohere Command Light', description: 'Fast text generation', provider: 'aws' },
];

// Azure OpenAI available models
const AZURE_OPENAI_MODELS: ModelInfo[] = [
  { id: 'gpt-4-turbo', name: 'GPT-4 Turbo', description: 'Most capable model, vision support', provider: 'azure' },
  { id: 'gpt-4', name: 'GPT-4', description: 'Advanced reasoning and generation', provider: 'azure' },
  { id: 'gpt-35-turbo', name: 'GPT-3.5 Turbo', description: 'Fast and cost-effective', provider: 'azure' },
  { id: 'gpt-4-vision', name: 'GPT-4 Vision', description: 'Image understanding capability', provider: 'azure' },
  { id: 'gpt-4-32k', name: 'GPT-4 32K', description: 'Extended context window', provider: 'azure' },
];

// Google Vertex/Generative AI available models
const GOOGLE_VERTEX_MODELS: ModelInfo[] = [
  { id: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro', description: 'Most capable Gemini model', provider: 'google' },
  { id: 'gemini-1.5-flash', name: 'Gemini 1.5 Flash', description: 'Fast and cost-effective', provider: 'google' },
  { id: 'gemini-pro', name: 'Gemini Pro', description: 'Fast text generation', provider: 'google' },
  { id: 'gemini-pro-vision', name: 'Gemini Pro Vision', description: 'Image understanding', provider: 'google' },
  { id: 'text-bison@001', name: 'Text Bison', description: 'Legacy text generation model', provider: 'google' },
  { id: 'chat-bison@001', name: 'Chat Bison', description: 'Legacy chat model', provider: 'google' },
];

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const provider = searchParams.get('provider')?.toLowerCase();

  let models: ModelInfo[] = [];

  switch (provider) {
    case 'aws':
      models = AWS_BEDROCK_MODELS;
      break;
    case 'azure':
      models = AZURE_OPENAI_MODELS;
      break;
    case 'google':
      models = GOOGLE_VERTEX_MODELS;
      break;
    default:
      return NextResponse.json({ error: 'Invalid provider' }, { status: 400 });
  }

  return NextResponse.json({ models });
}
