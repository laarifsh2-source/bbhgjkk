'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useState, useEffect } from 'react'

interface NavigationProps {
  userEmail?: string
  coinsBalance?: number
  isAdmin?: boolean
}

export default function Navigation({ userEmail, coinsBalance = 0, isAdmin = false }: NavigationProps) {
  const router = useRouter()
  const [showMenu, setShowMenu] = useState(false)

  const handleSignOut = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/')
    router.refresh()
  }

  return (
    <nav className="bg-white shadow-sm border-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          <div className="flex items-center gap-8">
            <Link href="/dashboard" className="text-2xl font-bold text-indigo-600">
              DomainVal
            </Link>
            <div className="hidden md:flex gap-6">
              <Link href="/dashboard" className="text-gray-700 hover:text-indigo-600">
                Dashboard
              </Link>
              <Link href="/combiner" className="text-gray-700 hover:text-indigo-600">
                Domain Combiner
              </Link>
              <Link href="/coins" className="text-gray-700 hover:text-indigo-600">
                Buy Coins
              </Link>
              {isAdmin && (
                <Link href="/admin" className="text-gray-700 hover:text-indigo-600">
                  Admin Panel
                </Link>
              )}
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="bg-indigo-100 text-indigo-700 px-4 py-2 rounded-lg font-semibold">
              💰 {coinsBalance} Coins
            </div>
            
            <div className="relative">
              <button
                onClick={() => setShowMenu(!showMenu)}
                className="flex items-center gap-2 text-gray-700 hover:text-indigo-600"
              >
                <div className="w-8 h-8 bg-indigo-600 rounded-full flex items-center justify-center text-white">
                  {userEmail?.[0]?.toUpperCase() || 'U'}
                </div>
              </button>
              
              {showMenu && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg py-2 z-10">
                  <div className="px-4 py-2 text-sm text-gray-600 border-b">
                    {userEmail}
                  </div>
                  <Link
                    href="/profile"
                    className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    onClick={() => setShowMenu(false)}
                  >
                    Profile
                  </Link>
                  <Link
                    href="/transactions"
                    className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    onClick={() => setShowMenu(false)}
                  >
                    Transactions
                  </Link>
                  <button
                    onClick={handleSignOut}
                    className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-gray-100"
                  >
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </nav>
  )
}
