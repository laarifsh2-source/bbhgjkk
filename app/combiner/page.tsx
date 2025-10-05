import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import Navigation from '@/components/Navigation'
import DomainCombiner from '@/components/DomainCombiner'

export default async function CombinerPage() {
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
          <h1 className="text-3xl font-bold text-gray-900">Domain Combiner</h1>
          <p className="mt-2 text-gray-600">Generate brandable domain combinations from your seed words</p>
        </div>

        <DomainCombiner userId={user.id} />
      </main>
    </div>
  )
}
