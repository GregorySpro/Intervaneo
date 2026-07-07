const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const bcrypt = require('bcrypt');

async function seed() {
  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
  const prisma = new PrismaClient({ adapter });

  try {
    const tenant = await prisma.tenant.create({
      data: { name: 'Intervaneo Demo', slug: 'intervaneo-demo', plan: 'PRO' },
    });

    const hash = await bcrypt.hash('Demo1234!', 12);
    const manager = await prisma.user.create({
      data: {
        tenantId: tenant.id,
        email: 'manager@demo.fr',
        passwordHash: hash,
        firstName: 'Gregory',
        lastName: 'Manager',
        role: 'MANAGER',
      },
    });

    const tech = await prisma.user.create({
      data: {
        tenantId: tenant.id,
        email: 'tech@demo.fr',
        passwordHash: await bcrypt.hash('Demo1234!', 12),
        firstName: 'Jean',
        lastName: 'Technicien',
        role: 'TECHNICIAN',
      },
    });

    console.log('✅ Tenant créé :', tenant.slug, '(', tenant.id, ')');
    console.log('✅ Manager    :', manager.email);
    console.log('✅ Technicien :', tech.email);
    console.log('🔑 Mot de passe commun : Demo1234!');
  } finally {
    await prisma.$disconnect();
  }
}

seed().catch((e) => { console.error(e); process.exit(1); });
