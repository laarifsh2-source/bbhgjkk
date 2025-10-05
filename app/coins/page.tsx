import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import Navigation from '@/components/Navigation'

export default async function CoinsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth/signin')
  }

  const { data: profile } = await supabase
    .from('users')
    .select('*')
    .eq('user_id', user.id)
    .single()

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation 
        userEmail={user.email} 
        coinsBalance={profile?.coins_balance || 0}
        isAdmin={profile?.role === 'admin'}
      />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Buy Coins</h1>
          <p className="mt-2 text-gray-600">Purchase coins to evaluate more domains</p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-12">
          {/* Pricing Cards */}
          <div className="bg-white rounded-lg shadow-md p-6 border-2 border-gray-200 hover:border-indigo-500 transition-colors">
            <h3 className="text-xl font-bold text-gray-900 mb-2">Starter</h3>
            <div className="mb-4">
              <span className="text-4xl font-bold text-indigo-600">$9.99</span>
            </div>
            <p className="text-gray-600 mb-4">100 Coins</p>
            <ul className="space-y-2 mb-6">
              <li className="flex items-center gap-2 text-sm">
                <span className="text-green-500">✓</span>
                <span>10 domain valuations</span>
              </li>
              <li className="flex items-center gap-2 text-sm">
                <span className="text-green-500">✓</span>
                <span>20 combiner sessions</span>
              </li>
            </ul>
            <button className="w-full bg-indigo-600 text-white py-3 rounded-lg font-semibold hover:bg-indigo-700">
              Purchase
            </button>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6 border-2 border-indigo-500 hover:border-indigo-600 transition-colors relative">
            <div className="absolute top-0 right-0 bg-indigo-500 text-white px-3 py-1 text-sm font-semibold rounded-bl-lg rounded-tr-lg">
              Popular
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Professional</h3>
            <div className="mb-4">
              <span className="text-4xl font-bold text-indigo-600">$24.99</span>
            </div>
            <p className="text-gray-600 mb-4">300 Coins</p>
            <ul className="space-y-2 mb-6">
              <li className="flex items-center gap-2 text-sm">
                <span className="text-green-500">✓</span>
                <span>30 domain valuations</span>
              </li>
              <li className="flex items-center gap-2 text-sm">
                <span className="text-green-500">✓</span>
                <span>60 combiner sessions</span>
              </li>
              <li className="flex items-center gap-2 text-sm">
                <span className="text-green-500">✓</span>
                <span>20% bonus coins</span>
              </li>
            </ul>
            <button className="w-full bg-indigo-600 text-white py-3 rounded-lg font-semibold hover:bg-indigo-700">
              Purchase
            </button>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6 border-2 border-gray-200 hover:border-indigo-500 transition-colors">
            <h3 className="text-xl font-bold text-gray-900 mb-2">Enterprise</h3>
            <div className="mb-4">
              <span className="text-4xl font-bold text-indigo-600">$49.99</span>
            </div>
            <p className="text-gray-600 mb-4">1000 Coins</p>
            <ul className="space-y-2 mb-6">
              <li className="flex items-center gap-2 text-sm">
                <span className="text-green-500">✓</span>
                <span>100 domain valuations</span>
              </li>
              <li className="flex items-center gap-2 text-sm">
                <span className="text-green-500">✓</span>
                <span>200 combiner sessions</span>
              </li>
              <li className="flex items-center gap-2 text-sm">
                <span className="text-green-500">✓</span>
                <span>100% bonus coins</span>
              </li>
            </ul>
            <button className="w-full bg-indigo-600 text-white py-3 rounded-lg font-semibold hover:bg-indigo-700">
              Purchase
            </button>
          </div>
        </div>

        {/* Payment Integration Note */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h3 className="font-semibold text-blue-900 mb-2">💡 Payment Integration</h3>
          <p className="text-blue-800 text-sm">
            Payment gateway integration (Stripe, PayPal, etc.) is designed but not yet implemented. 
            This page demonstrates the coins purchase UI and pricing tiers. The actual payment processing 
            would be connected to your preferred payment provider.
          </p>
        </div>
      </main>
    </div>
  )
}
