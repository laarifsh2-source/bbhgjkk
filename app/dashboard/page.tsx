import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import Navigation from '@/components/Navigation'
import DomainEvaluator from '@/components/DomainEvaluator'
import RecentValuations from '@/components/RecentValuations'

export default async function Dashboard() {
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
        {/* Welcome Section */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Welcome back!</h1>
          <p className="mt-2 text-gray-600">Evaluate domains or generate new ideas</p>
        </div>

        {/* Main Content */}
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Domain Evaluator */}
          <div className="lg:col-span-2">
            <DomainEvaluator userId={user.id} />
          </div>

          {/* Stats Sidebar */}
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-semibold mb-4">Your Stats</h3>
              <div className="space-y-4">
                <div>
                  <p className="text-sm text-gray-600">Coins Balance</p>
                  <p className="text-2xl font-bold text-indigo-600">{profile?.coins_balance || 0}</p>
                </div>
                <div className="border-t pt-4">
                  <p className="text-sm text-gray-600">Member Since</p>
                  <p className="text-sm font-medium">
                    {profile?.created_at ? new Date(profile.created_at).toLocaleDateString() : 'N/A'}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg shadow-md p-6 text-white">
              <h3 className="text-lg font-semibold mb-2">Need More Coins?</h3>
              <p className="text-sm text-indigo-100 mb-4">
                Purchase coins to continue evaluating domains
              </p>
              <a 
                href="/coins" 
                className="block w-full bg-white text-indigo-600 text-center py-2 rounded-lg font-semibold hover:bg-gray-100"
              >
                Buy Coins
              </a>
            </div>
          </div>
        </div>

        {/* Recent Valuations */}
        <div className="mt-8">
          <RecentValuations userId={user.id} />
        </div>
      </main>
    </div>
  )
}
