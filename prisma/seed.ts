import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding database...')

  const adminPassword = await bcrypt.hash('Zl@t4$h0p#Adm1n!2026*Secure', 12)
  const admin = await prisma.user.upsert({
    where: { email: 'zlatashop.admin@gmail.com' },
    update: { password: adminPassword },
    create: {
      email: 'zlatashop.admin@gmail.com',
      name: 'Admin',
      password: adminPassword,
      role: 'ADMIN',
    },
  })
  console.log('✅ Admin user:', admin.email)

  const userPassword = await bcrypt.hash('user123', 12)
  const user = await prisma.user.upsert({
    where: { email: 'user@example.com' },
    update: {},
    create: {
      email: 'user@example.com',
      name: 'Test User',
      password: userPassword,
      role: 'USER',
    },
  })
  console.log('✅ Test user:', user.email)

  const products = [
    {
      id: 'sony-wh-1000xm5-headphones',
      title: 'Sony WH-1000XM5 Headphones',
      description: 'Industry-leading noise cancellation with Dual Noise Sensor technology. Up to 30-hour battery life with quick charging — 3 minutes gives 3 hours of playback.',
      price: 349.99,
      image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&q=80',
      category: 'Electronics',
      badge: 'Best Seller',
      specs: JSON.stringify({ 'Battery Life': '30 hours', Connectivity: 'Bluetooth 5.2', Weight: '250g', 'Noise Cancellation': 'Active' }),
      styles: JSON.stringify({ bgColor: '#1a1a2e', textColor: '#ffffff', accentColor: '#e94560', borderRadius: '12px', shadow: 'lg', fontWeight: 'medium' }),
      featured: true,
    },
    {
      id: 'apple-macbook-pro-14',
      title: 'Apple MacBook Pro 14"',
      description: 'Supercharged by M3 Pro chip. Up to 18 hours of battery life. Stunning Liquid Retina XDR display with ProMotion technology.',
      price: 1999.00,
      image: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=600&q=80',
      category: 'Electronics',
      badge: 'New',
      specs: JSON.stringify({ Chip: 'Apple M3 Pro', RAM: '18GB', Storage: '512GB SSD', Display: '14.2" Retina XDR', Battery: '18 hours' }),
      styles: JSON.stringify({ bgColor: '#f5f5f7', textColor: '#1d1d1f', accentColor: '#0071e3', borderRadius: '16px', shadow: 'xl', fontWeight: 'semibold' }),
      featured: true,
    },
    {
      id: 'nike-air-max-270',
      title: 'Nike Air Max 270',
      description: "Nike's first lifestyle Air Max shoe. The large Air unit delivers maximum cushioning and a bold look that pairs perfectly with any outfit.",
      price: 150.00,
      image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&q=80',
      category: 'Footwear',
      badge: 'Sale',
      specs: JSON.stringify({ Material: 'Mesh upper', Sole: 'Air Max cushioning', Sizes: 'US 6–15', Colors: '12 colorways' }),
      styles: JSON.stringify({ bgColor: '#fff8f0', textColor: '#111111', accentColor: '#ff6b35', borderRadius: '8px', shadow: 'md', fontWeight: 'normal' }),
      featured: false,
    },
    {
      id: 'levis-501-original-jeans',
      title: "Levi's 501 Original Jeans",
      description: 'The original blue jean since 1873. Straight fit with a button fly, made from heavyweight 100% cotton denim.',
      price: 89.50,
      image: 'https://images.unsplash.com/photo-1542272604-787c3835535d?w=600&q=80',
      category: 'Clothing',
      badge: null,
      specs: JSON.stringify({ Fit: 'Straight', Material: '100% Cotton Denim', Rise: 'High rise', Closure: 'Button fly' }),
      styles: JSON.stringify({ bgColor: '#e8f4f8', textColor: '#1a1a1a', accentColor: '#1565c0', borderRadius: '10px', shadow: 'sm', fontWeight: 'normal' }),
      featured: false,
    },
    {
      id: 'delonghi-espresso-machine',
      title: "De'Longhi Espresso Machine",
      description: 'Bean-to-cup fully automatic espresso with one-touch preparation. 15-bar pump pressure and integrated burr grinder.',
      price: 599.00,
      image: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=600&q=80',
      category: 'Home & Kitchen',
      badge: 'Premium',
      specs: JSON.stringify({ Pressure: '15 bar', Grinder: 'Integrated burr', Capacity: '1.8L water tank', Watts: '1450W' }),
      styles: JSON.stringify({ bgColor: '#1c1c1c', textColor: '#f5e6d3', accentColor: '#c8963e', borderRadius: '12px', shadow: 'lg', fontWeight: 'medium' }),
      featured: true,
    },
    {
      id: 'kindle-paperwhite-11th-gen',
      title: 'Kindle Paperwhite 11th Gen',
      description: 'The thinnest, lightest Kindle with a flush-front display and adjustable warm light. 300 ppi glare-free display, waterproof.',
      price: 139.99,
      image: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&q=80',
      category: 'Books & Reading',
      badge: null,
      specs: JSON.stringify({ Display: '6.8" 300 ppi', Storage: '8GB', Battery: 'Up to 10 weeks', Waterproof: 'IPX8' }),
      styles: JSON.stringify({ bgColor: '#fdf6e3', textColor: '#2c1810', accentColor: '#8b4513', borderRadius: '8px', shadow: 'sm', fontWeight: 'normal' }),
      featured: false,
    },
    {
      id: 'instant-pot-duo-7-in-1',
      title: 'Instant Pot Duo 7-in-1',
      description: "The world's best-selling multi-cooker. Pressure cooker, slow cooker, rice cooker, steamer, sauté pan, yogurt maker, and food warmer in one.",
      price: 79.95,
      image: 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=600&q=80',
      category: 'Home & Kitchen',
      badge: 'Top Rated',
      specs: JSON.stringify({ Capacity: '6 Quart', Functions: '7-in-1', Material: 'Stainless steel', Watts: '1000W' }),
      styles: JSON.stringify({ bgColor: '#f0f4f0', textColor: '#2d3a2d', accentColor: '#4caf50', borderRadius: '12px', shadow: 'md', fontWeight: 'medium' }),
      featured: false,
    },
    {
      id: 'patagonia-nano-puff-jacket',
      title: 'Patagonia Nano Puff Jacket',
      description: 'Lightweight, compressible insulation for cold adventures. Made with 100% recycled PrimaLoft Gold Eco insulation.',
      price: 249.00,
      image: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=600&q=80',
      category: 'Clothing',
      badge: 'Eco',
      specs: JSON.stringify({ Insulation: 'PrimaLoft Gold Eco', Shell: '100% recycled nylon', Weight: '310g', Fit: 'Regular' }),
      styles: JSON.stringify({ bgColor: '#e8f5e9', textColor: '#1b5e20', accentColor: '#2e7d32', borderRadius: '10px', shadow: 'md', fontWeight: 'normal' }),
      featured: false,
    },
    {
      id: 'vitamix-5200-blender',
      title: 'Vitamix 5200 Blender',
      description: 'Professional-grade blending power with variable speed control. Aircraft-grade stainless steel blades process anything in seconds.',
      price: 449.95,
      image: 'https://images.unsplash.com/photo-1570197571499-166b36435e9f?w=600&q=80',
      category: 'Home & Kitchen',
      badge: 'Pro',
      specs: JSON.stringify({ Motor: '2.0 HP', Container: '64 oz', Speeds: '10 variable + pulse', Warranty: '7 years' }),
      styles: JSON.stringify({ bgColor: '#fff3e0', textColor: '#bf360c', accentColor: '#e64a19', borderRadius: '8px', shadow: 'lg', fontWeight: 'semibold' }),
      featured: false,
    },
  ]

  for (const product of products) {
    const created = await prisma.product.upsert({
      where: { id: product.id },
      update: product,
      create: product,
    })
    console.log(`✅ ${created.title}`)
  }

  console.log('\n🎉 Done!')
  console.log('Admin: zlatashop.admin@gmail.com / Zl@t4$h0p#Adm1n!2026*Secure')
  console.log('User:  user@example.com  / user123')
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(async () => { await prisma.$disconnect() })
