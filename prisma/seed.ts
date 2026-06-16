// Load .env if dotenv is available (optional)
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const dotenv = require('dotenv');
  // Prefer .env.local (Next.js convention) then .env
  dotenv.config({ path: '.env.local' });
  dotenv.config();
} catch (e) {}

// Ensure there's a DATABASE_URL (fallback to local sqlite file)
process.env.DATABASE_URL = process.env.DATABASE_URL || 'file:./dev.db';

// Use require() so imports happen after we set env vars
// eslint-disable-next-line @typescript-eslint/no-var-requires
const bcrypt = require('bcryptjs');
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { prisma } = require('../src/lib/prisma');
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { encrypt } = require('../src/lib/crypto');

const categories = ['Coding', 'Writing', 'Research', 'Customer Support', 'Data Analysis', 'Education', 'Marketing', 'Legal'];

async function main() {
  const producerEmail = 'producer@example.com';

  const producer = await prisma.user.upsert({
    where: { email: producerEmail },
    update: { name: 'Sample Producer', role: 'PRODUCER' },
    create: {
      email: producerEmail,
      password: bcrypt.hashSync('password', 10),
      name: 'Sample Producer',
      role: 'PRODUCER',
    },
  });

  for (const category of categories) {
    const name = `${category} Assistant`;
    // Avoid duplicates by upserting by name+producer
    await prisma.agent.upsert({
      where: { id: `${producer.id}-${name}` },
      update: {},
      create: {
        id: `${producer.id}-${name}`,
        producerId: producer.id,
        name,
        description: `A sample ${category.toLowerCase()} assistant to demonstrate the marketplace.`,
        category,
        llmProvider: 'openai',
        llmApiKey: encrypt('sk-demo-key'),
        llmModel: 'gpt-4o-mini',
        systemPrompt: `You are a helpful ${category.toLowerCase()} assistant.`,
        temperature: 0.7,
        priceMonthly: 9.99,
        status: 'PUBLISHED',
        totalSubscribers: Math.floor(Math.random() * 100),
      },
    });
  }

  console.log('Seed complete: created sample producer and agents for categories:', categories.join(', '));
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
