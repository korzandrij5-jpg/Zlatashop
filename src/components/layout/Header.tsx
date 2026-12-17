'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useSession, signOut } from 'next-auth/react'
import { useState, useRef, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import SearchBar from '@/components/ui/SearchBar'
import { useCart } from '@/components/providers/CartProvider'

export default function Header() {
  const { data: session }   = useSession()
  const { totalCount, toggleDrawer, cartIconRef } = useCart()
  const [menuOpen,  setMenuOpen]  = useState(false)
  const [mobileNav, setMobileNav] = useState(false)
  const [pulsing,   setPulsing]   = useState(false)
  const menuRef   = useRef<HTMLDivElement>(null)
  const prevCount = useRef(0)
  const pathname  = usePathname()

  // Pulse badge when count increases
  useEffect(() => {
    if (totalCount > prevCount.current) {
      setPulsing(true)
      const t = setTimeout(() => setPulsing(false), 500)
      prevCount.current = totalCount
      return () => clearTimeout(t)
    }
    prevCount.current = totalCount
  }, [totalCount])

  // Close menu on outside click
  useEffect(() => {
    function h(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])

  useEffect(() => { setMobileNav(false) }, [pathname])

  const navLinks = [
    { href: '/',        label: 'Catalog' },
    { href: '/about',   label: 'About'   },
    { href: '/contact', label: 'Contact' },
  ]

  const avatarSrc = session?.user?.avatarUrl ?? null

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-sm border-b border-gray-100 shadow-sm h-[var(--header-height)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-full flex items-center gap-3">

        {/* Brand */}
        <Link href="/" className="flex items-center gap-2 shrink-0 group">
          <div className="w-8 h-8 bg-brand-500 rounded-lg flex items-center justify-center group-hover:bg-brand-600 transition-colors">
            <span className="text-white font-bold text-sm">Z</span>
          </div>
          <span className="font-bold text-gray-900 text-lg hidden sm:block">
            Zlata<span className="text-brand-500">Shop</span>
          </span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-1 ml-1">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                pathname === link.href
                  ? 'bg-brand-50 text-brand-600'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
              }`}
            >
              {link.label}
            </Link>
          ))}
          {session?.user?.role === 'ADMIN' && (
            <Link
              href="/admin"
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
                pathname.startsWith('/admin')
                  ? 'bg-purple-50 text-purple-700'
                  : 'text-purple-600 hover:text-purple-800 hover:bg-purple-50'
              }`}
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              Admin
            </Link>
          )}
        </nav>

        {/* Search — flex grow */}
        <div className="flex-1 max-w-xl mx-auto">
          <SearchBar />
        </div>

        {/* Cart button */}
        <button
          ref={cartIconRef}
          onClick={toggleDrawer}
          className="relative p-2 rounded-lg hover:bg-gray-100 transition-colors shrink-0"
          aria-label="Open cart"
        >
          <svg className="w-5 h-5 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
          </svg>
          {totalCount > 0 && (
            <span
              className={`absolute -top-1 -right-1 bg-brand-500 text-white text-[10px] font-bold
                min-w-[18px] h-[18px] rounded-full flex items-center justify-center px-0.5
                ${pulsing ? 'animate-cart-pulse' : ''}`}
            >
              {totalCount > 99 ? '99+' : totalCount}
            </span>
          )}
        </button>

        {/* User menu */}
        <div className="relative shrink-0" ref={menuRef}>
          {session ? (
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-gray-100 transition-colors"
              aria-label="Account menu"
            >
              {/* Avatar */}
              <div className="w-7 h-7 rounded-full overflow-hidden bg-brand-100 flex items-center justify-center shrink-0">
                {avatarSrc ? (
                  <Image src={avatarSrc} alt="avatar" width={28} height={28} className="object-cover w-full h-full" />
                ) : (
                  <span className="text-brand-700 text-xs font-semibold">
                    {session.user?.name?.[0]?.toUpperCase() ?? session.user?.email?.[0]?.toUpperCase()}
                  </span>
                )}
              </div>
              <span className="hidden sm:block text-sm font-medium text-gray-700 max-w-[100px] truncate">
                {session.user?.name ?? session.user?.email}
              </span>
              <svg className={`w-3.5 h-3.5 text-gray-400 transition-transform hidden sm:block ${menuOpen ? 'rotate-180' : ''}`}
                fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/login"    className="btn-ghost text-sm">Login</Link>
              <Link href="/register" className="btn-primary text-sm">Register</Link>
            </div>
          )}

          {/* Dropdown */}
          {menuOpen && session && (
            <div className="absolute right-0 top-full mt-1 w-52 bg-white rounded-xl shadow-lg border border-gray-100 py-1 animate-fadeIn z-50">
              <div className="px-4 py-2 border-b border-gray-100">
                <p className="text-xs text-gray-500">Signed in as</p>
                <p className="text-sm font-medium text-gray-900 truncate">{session.user?.email}</p>
                {session.user?.role === 'ADMIN' && (
                  <span className="badge bg-purple-100 text-purple-700 mt-1">Admin</span>
                )}
              </div>
              <Link
                href="/account"
                className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                onClick={() => setMenuOpen(false)}
              >
                <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                My Account
              </Link>
              <Link
                href="/orders"
                className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                onClick={() => setMenuOpen(false)}
              >
                <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
                My Orders
              </Link>
              {session.user?.role === 'ADMIN' && (
                <Link
                  href="/admin"
                  className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                  onClick={() => setMenuOpen(false)}
                >
                  <svg className="w-4 h-4 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                  </svg>
                  Admin Dashboard
                </Link>
              )}
              <button
                onClick={() => { signOut({ callbackUrl: '/' }); setMenuOpen(false) }}
                className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                Sign out
              </button>
            </div>
          )}
        </div>

        {/* Mobile hamburger */}
        <button
          className="md:hidden p-2 rounded-lg hover:bg-gray-100 transition-colors"
          onClick={() => setMobileNav(!mobileNav)}
          aria-label="Toggle menu"
        >
          <svg className="w-5 h-5 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            {mobileNav
              ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            }
          </svg>
        </button>
      </div>

      {/* Mobile nav */}
      {mobileNav && (
        <div className="md:hidden border-t border-gray-100 bg-white px-4 py-3 space-y-1 animate-fadeIn">
          {navLinks.map((link) => (
            <Link key={link.href} href={link.href}
              className="block px-3 py-2 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors">
              {link.label}
            </Link>
          ))}
          <Link href="/account"
            className="block px-3 py-2 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors">
            My Account
          </Link>
          {session?.user?.role === 'ADMIN' && (
            <Link href="/admin"
              className="block px-3 py-2 rounded-lg text-sm font-medium text-purple-700 hover:bg-purple-50 transition-colors">
              Admin Panel
            </Link>
          )}
        </div>
      )}
    </header>
  )
}
