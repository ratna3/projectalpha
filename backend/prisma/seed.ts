import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create demo user
  const hashedPassword = await bcrypt.hash('password123', 10);

  const user = await prisma.user.upsert({
    where: { email: 'demo@minimeai.dev' },
    update: {},
    create: {
      email: 'demo@minimeai.dev',
      name: 'Demo User',
      password: hashedPassword,
    },
  });

  console.log('✅ Created demo user:', user.email);

  // Create demo projects
  const project1 = await prisma.project.create({
    data: {
      name: 'Todo App',
      description: 'A simple todo application with user authentication',
      status: 'active',
      userId: user.id,
      files: {
        create: [
          {
            name: 'App.tsx',
            path: 'src/App.tsx',
            content: 'import React from "react";\n\nfunction App() {\n  return <div>Hello World</div>;\n}\n\nexport default App;',
            language: 'typescript',
          },
        ],
      },
    },
  });

  console.log('✅ Created project:', project1.name);

  const project2 = await prisma.project.create({
    data: {
      name: 'E-commerce Store',
      description: 'Full-featured online store with cart and checkout',
      status: 'active',
      userId: user.id,
    },
  });

  console.log('✅ Created project:', project2.name);

  console.log('🎉 Seeding completed!');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
