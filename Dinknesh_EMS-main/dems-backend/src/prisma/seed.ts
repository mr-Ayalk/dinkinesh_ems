import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🚀 Seeding database...');

  // 1. System Settings
  const settings = [
    { key: 'service_fee_percentage', value: '10' },
    { key: 'reservation_timer_minutes', value: '15' },
    { key: 'currency', value: 'ETB' },
  ];

  for (const setting of settings) {
    await prisma.systemSetting.upsert({
      where: { key: setting.key },
      update: {},
      create: setting,
    });
  }

  // 2. Event Categories
  const categoryData = [
    { name: 'Technology', slug: 'technology' },
    { name: 'Music', slug: 'music' },
    { name: 'Art & Culture', slug: 'art-culture' },
    { name: 'Sports', slug: 'sports' },
    { name: 'Education', slug: 'education' },
    { name: 'Business', slug: 'business' },
  ];

  const categories = await Promise.all(
    categoryData.map((cat) =>
      prisma.eventCategory.upsert({
        where: { slug: cat.slug },
        update: {},
        create: { ...cat, is_active: true },
      })
    )
  );

  // 3. Create Users (Admin and Organizers)
  const passwordHash = await bcrypt.hash('Admin@1234', 12);

  // Admin
  await prisma.user.upsert({
    where: { email: 'admin@dems.et' },
    update: {},
    create: {
      first_name: 'System',
      last_name: 'Admin',
      full_name: 'System Admin',
      email: 'admin@dems.et',
      password_hash: passwordHash,
      role: 'admin',
      status: 'active',
      email_verified: true,
    },
  });

  // Organizer User
  const organizerUser = await prisma.user.upsert({
    where: { email: 'contact@techhub.et' },
    update: {},
    create: {
      first_name: 'TechHub',
      last_name: 'Ethiopia',
      full_name: 'TechHub Ethiopia',
      email: 'contact@techhub.et',
      password_hash: passwordHash,
      role: 'organizer',
      status: 'active',
      email_verified: true,
    },
  });

  // Organizer Profile
  const organizerProfile = await prisma.organizerProfile.upsert({
    where: { user_id: organizerUser.id },
    update: {},
    create: {
      user_id: organizerUser.id,
      organization_name: 'TechHub Ethiopia',
      organization_type: 'corporate',
      work_email: 'contact@techhub.et',
      phone_number: '+251911223344',
      bio: 'Leading technology event organizer in East Africa.',
      verification_status: 'approved',
    },
  });

  // 4. Create Sample Events
  const eventsToCreate = [
    {
      title: 'Innovation Summit 2026',
      slug: 'innovation-summit-2026',
      event_type: 'conference',
      description: 'Join us for the largest technology conference in East Africa. Network with industry leaders and discover the latest innovations.',
      category_id: categories.find(c => c.slug === 'technology')?.id!,
      image_url: 'https://images.unsplash.com/photo-1773828746476-7ca780cdcb82?q=80&w=1080',
      is_featured: true,
      is_trending: true,
    },
    {
      title: 'Ethio Jazz Festival 2026',
      slug: 'ethio-jazz-festival-2026',
      event_type: 'concert',
      description: 'Experience the rich heritage of Ethiopian jazz with world-renowned artists and emerging talents.',
      category_id: categories.find(c => c.slug === 'music')?.id!,
      image_url: 'https://images.unsplash.com/photo-1571900267799-debdb80d1617?q=80&w=1080',
      is_featured: true,
      is_trending: true,
    }
  ];

  for (const ev of eventsToCreate) {
    const createdEvent = await prisma.event.upsert({
      where: { slug: ev.slug },
      update: {},
      create: {
        title: ev.title,
        slug: ev.slug,
        event_type: ev.event_type,
        description: ev.description,
        category_id: ev.category_id,
        organizer_profile_id: organizerProfile.id,
        status: 'published',
        visibility: 'public',
        image_url: ev.image_url,
        thumbnail_url: ev.image_url,
        is_featured: ev.is_featured,
        is_trending: ev.is_trending,
        // Nested Schedule (Required)
        schedule: {
          create: {
            start_datetime: new Date('2026-05-20T09:00:00Z'),
            end_datetime: new Date('2026-05-22T18:00:00Z'),
            timezone: 'Africa/Addis_Ababa',
            sales_start_datetime: new Date(),
            sales_end_datetime: new Date('2026-05-19T23:59:59Z'),
          }
        },
        // Nested Venue (Required)
        venue: {
          create: {
            venue_name: 'Millennium Hall',
            address_line1: 'Bole Road',
            city: 'Addis Ababa',
            region: 'Addis Ababa', 
            country: 'Ethiopia',
            location_type: 'physical',
          }
        },
        // Nested Ticket Tiers (Required)
        ticket_types: {
          create: [
            { 
              tier_name: 'Normal', 
              price: 500, 
              capacity: 500, 
              remaining_quantity: 500, 
              is_active: true,
              sales_start_datetime: new Date(),
              sales_end_datetime: new Date('2026-05-19T23:59:59Z')
            },
            { 
              tier_name: 'VIP', 
              price: 1500, 
              capacity: 100, 
              remaining_quantity: 100, 
              is_active: true,
              sales_start_datetime: new Date(),
              sales_end_datetime: new Date('2026-05-19T23:59:59Z')
            },
          ]
        }
      },
    });
    console.log(`✅ Event synced: ${createdEvent.title}`);
  }

  console.log('✨ Seeding completed successfully.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });