import bcrypt from 'bcryptjs';
import prisma from '../src/shared/prisma';
import { UserRole, ServiceStatus } from '@prisma/client';

async function main() {
  console.log('🌱 Starting Database Seeding...');

  const hashedPassword = await bcrypt.hash('admin1234', 10);
  const staffPassword = await bcrypt.hash('staff1234', 10);
  const customerPassword = await bcrypt.hash('customer1234', 10);

  // 1. Seed Admin
  const admin = await prisma.user.upsert({
    where: { email: 'admin@system.com' },
    update: {},
    create: {
      email: 'admin@system.com',
      password: hashedPassword,
      role: UserRole.ADMIN,
      profile: {
        create: {
          fullName: 'System Administrator',
          phone: '+8801700000001',
          address: 'Dhaka, Bangladesh',
        },
      },
    },
  });
  console.log('✅ Admin user created/verified:', admin.email);

  // 2. Seed Staff
  const staff = await prisma.user.upsert({
    where: { email: 'staff@system.com' },
    update: {},
    create: {
      email: 'staff@system.com',
      password: staffPassword,
      role: UserRole.STAFF,
      profile: {
        create: {
          fullName: 'Master Technician John',
          phone: '+8801700000002',
          address: 'Gulshan, Dhaka',
        },
      },
    },
  });
  console.log('✅ Staff user created/verified:', staff.email);

  // 3. Seed Customer
  const customer = await prisma.user.upsert({
    where: { email: 'customer@system.com' },
    update: {},
    create: {
      email: 'customer@system.com',
      password: customerPassword,
      role: UserRole.CUSTOMER,
      profile: {
        create: {
          fullName: 'Imran Customer',
          phone: '+8801700000003',
          address: 'Dhanmondi, Dhaka',
        },
      },
    },
  });
  console.log('✅ Customer user created/verified:', customer.email);

  // 4. Seed Categories
  const homeCategory = await prisma.category.upsert({
    where: { slug: 'home-services' },
    update: {},
    create: {
      name: 'Home Services',
      slug: 'home-services',
      description: 'Comprehensive home cleaning and maintenance solutions',
      icon: 'Sparkles',
    },
  });

  const electronicsCategory = await prisma.category.upsert({
    where: { slug: 'electronics-ac' },
    update: {},
    create: {
      name: 'Electronics & AC',
      slug: 'electronics-ac',
      description: 'AC servicing, refrigerator maintenance, and appliance repairs',
      icon: 'Wrench',
    },
  });

  const plumbingCategory = await prisma.category.upsert({
    where: { slug: 'plumbing-sanitation' },
    update: {},
    create: {
      name: 'Plumbing & Sanitation',
      slug: 'plumbing-sanitation',
      description: 'Pipe leakage fixes, water tank sanitation, and plumbing',
      icon: 'Droplets',
    },
  });
  console.log('✅ Categories created/verified');

  // 5. Seed Services
  const acService = await prisma.service.upsert({
    where: { slug: 'ac-deep-cleaning-servicing' },
    update: {},
    create: {
      name: 'AC Deep Cleaning & Servicing',
      slug: 'ac-deep-cleaning-servicing',
      description: 'Master jet cleaning, gas pressure check, and cooling optimization.',
      price: 1500.0,
      durationMin: 90,
      status: ServiceStatus.ACTIVE,
      categoryId: electronicsCategory.id,
      image: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?q=80&w=800&auto=format&fit=crop',
    },
  });

  const cleaningService = await prisma.service.upsert({
    where: { slug: 'full-home-deep-cleaning' },
    update: {},
    create: {
      name: 'Full Home Deep Cleaning',
      slug: 'full-home-deep-cleaning',
      description: 'Complete floor scrubbing, kitchen degreasing, and bedroom sanitization.',
      price: 3500.0,
      durationMin: 180,
      status: ServiceStatus.ACTIVE,
      categoryId: homeCategory.id,
      image: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?q=80&w=800&auto=format&fit=crop',
    },
  });

  const fridgeService = await prisma.service.upsert({
    where: { slug: 'refrigerator-repair-gas-refill' },
    update: {},
    create: {
      name: 'Refrigerator Repair & Gas Refill',
      slug: 'refrigerator-repair-gas-refill',
      description: 'Compressor checkup, cooling coil inspection, and genuine gas refill.',
      price: 1800.0,
      durationMin: 60,
      status: ServiceStatus.ACTIVE,
      categoryId: electronicsCategory.id,
      image: 'https://images.unsplash.com/photo-1584286595398-a59f21d313f5?q=80&w=800&auto=format&fit=crop',
    },
  });

  const plumbingService = await prisma.service.upsert({
    where: { slug: 'bathroom-pipe-leakage-fix' },
    update: {},
    create: {
      name: 'Bathroom Pipe & Leakage Fix',
      slug: 'bathroom-pipe-leakage-fix',
      description: 'Concealed pipe leakage diagnosis, tap repair, and sealant application.',
      price: 800.0,
      durationMin: 45,
      status: ServiceStatus.ACTIVE,
      categoryId: plumbingCategory.id,
      image: 'https://images.unsplash.com/photo-1607472586893-edb57bdc0e39?q=80&w=800&auto=format&fit=crop',
    },
  });
  console.log('✅ Services created/verified');

  // 6. Seed Subscription Plans
  const standardPlan = await prisma.subscriptionPlan.upsert({
    where: { name: 'Standard Maintenance Plan' },
    update: {},
    create: {
      name: 'Standard Maintenance Plan',
      description: 'Ideal for small families with recurring home maintenance needs.',
      price: 2500.0,
      durationDays: 30,
      serviceCredits: 5,
      isActive: true,
      planServices: {
        create: [
          { serviceId: acService.id },
          { serviceId: plumbingService.id },
        ],
      },
    },
  });

  const premiumPlan = await prisma.subscriptionPlan.upsert({
    where: { name: 'Premium Care Plan' },
    update: {},
    create: {
      name: 'Premium Care Plan',
      description: 'All-inclusive premium subscription for full home maintenance & appliance priority service.',
      price: 5000.0,
      durationDays: 60,
      serviceCredits: 12,
      isActive: true,
      planServices: {
        create: [
          { serviceId: acService.id },
          { serviceId: cleaningService.id },
          { serviceId: fridgeService.id },
          { serviceId: plumbingService.id },
        ],
      },
    },
  });
  console.log('✅ Subscription Plans created/verified');

  // 7. Seed Initial Active Subscription for Demo Customer
  const existingSub = await prisma.subscription.findFirst({
    where: { customerId: customer.id, status: 'ACTIVE' },
  });

  if (!existingSub) {
    const today = new Date();
    const expiry = new Date(today);
    expiry.setDate(expiry.getDate() + 45);

    await prisma.subscription.create({
      data: {
        customerId: customer.id,
        subscriptionPlanId: premiumPlan.id,
        startDate: today,
        endDate: expiry,
        totalCredits: 12,
        remainingCredits: 10,
        status: 'ACTIVE',
      },
    });
    console.log('✅ Demo Customer Active Subscription seeded with 10 remaining credits');
  }

  // 8. Seed Upcoming Slots
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split('T')[0];

  const slotTimes = [
    { start: '10:00 AM', end: '11:30 AM', capacity: 2 },
    { start: '12:00 PM', end: '01:30 PM', capacity: 1 }, // 1 capacity for concurrency testing
    { start: '03:00 PM', end: '04:30 PM', capacity: 3 },
  ];

  for (const s of slotTimes) {
    const slot = await prisma.slot.create({
      data: {
        serviceId: acService.id,
        date: new Date(tomorrowStr),
        startTime: s.start,
        endTime: s.end,
        capacity: s.capacity,
        bookedCount: 0,
        isActive: true,
        staffSlots: {
          create: {
            staffId: staff.id,
          },
        },
      },
    });
    console.log(`✅ Slot seeded: ${s.start} - ${s.end} (Capacity: ${s.capacity})`);
  }

  console.log('🎉 Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
