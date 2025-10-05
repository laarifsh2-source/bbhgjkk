import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import Navigation from '@/components/Navigation'
import AdminValuations from '@/components/AdminValuations'

export default async function AdminPage() {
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

  if (profile?.role !== 'admin') {
    redirect('/dashboard')
  }

  // Get stats
  const { count: totalValuations } = await supabase
    .from('valuations')
    .select('*', { count: 'exact', head: true })

  const { count: totalUsers } = await supabase
    .from('users')
    .select('*', { count: 'exact', head: true })

  const { count: failedValuations } = await supabase
    .from('valuations')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'failed')

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation 
        userEmail={user.email} 
        coinsBalance={profile?.coins_balance || 0}
        isAdmin={profile?.role === 'admin'}
      />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Admin Panel</h1>
          <p className="mt-2 text-gray-600">Manage valuations, users, and audit logs</p>
        </div>

        {/* Stats Grid */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-sm font-medium text-gray-500 mb-2">Total Users</h3>
            <p className="text-3xl font-bold text-indigo-600">{totalUsers || 0}</p>
          </div>
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-sm font-medium text-gray-500 mb-2">Total Valuations</h3>
            <p className="text-3xl font-bold text-blue-600">{totalValuations || 0}</p>
          </div>
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-sm font-medium text-gray-500 mb-2">Failed Valuations</h3>
            <p className="text-3xl font-bold text-red-600">{failedValuations || 0}</p>
          </div>
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-sm font-medium text-gray-500 mb-2">Success Rate</h3>
            <p className="text-3xl font-bold text-green-600">
              {totalValuations && totalValuations > 0 
                ? Math.round(((totalValuations - (failedValuations || 0)) / totalValuations) * 100)
                : 0}%
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="mb-6 border-b border-gray-200">
          <nav className="flex gap-8">
            <a href="#valuations" className="border-b-2 border-indigo-600 text-indigo-600 py-2 font-medium">
              Valuations
            </a>
            <a href="#users" className="border-b-2 border-transparent text-gray-500 hover:text-gray-700 py-2 font-medium">
              Users
            </a>
            <a href="#audit" className="border-b-2 border-transparent text-gray-500 hover:text-gray-700 py-2 font-medium">
              Audit Logs
            </a>
          </nav>
        </div>

        {/* Valuations Table */}
        <AdminValuations />
      </main>
    </div>
  )
}
