import type { Metadata } from 'next'
import './globals.css'
import { SessionProvider }  from '@/components/providers/SessionProvider'
import { CartProvider }     from '@/components/providers/CartProvider'
import { auth }             from '@/lib/auth'
import Header               from '@/components/layout/Header'
import Footer               from '@/components/layout/Footer'
import CartDrawer           from '@/components/cart/CartDrawer'

export const metadata: Metadata = {
  title: {
    default:  'Zlata Shop — Premium Products',
    template: '%s | Zlata Shop',
  },
  description: 'Discover a curated collection of premium electronics, clothing, and home goods at Zlata Shop.',
  keywords:    ['shop', 'e-commerce', 'electronics', 'clothing', 'home'],
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await auth()

  return (
    <html lang="en">
      <body>
        <SessionProvider session={session}>
          <CartProvider>
            <div className="min-h-screen flex flex-col">
              <Header />
              <main className="flex-1 pt-[var(--header-height)]">{children}</main>
              <Footer />
            </div>
            <CartDrawer />
          </CartProvider>
        </SessionProvider>
      </body>
    </html>
  )
}
