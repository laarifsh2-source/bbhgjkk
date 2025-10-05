'use client'

import { useState, useEffect } from 'react'
import { Valuation } from '@/lib/types/database'

export default function AdminValuations() {
  const [valuations, setValuations] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedValuation, setSelectedValuation] = useState<any>(null)
  const [showOverrideModal, setShowOverrideModal] = useState(false)
  const [overrideData, setOverrideData] = useState({
    bin_value: 0,
    price_min: 0,
    price_max: 0,
    confidence: 0,
    reason: ''
  })

  useEffect(() => {
    fetchValuations()
  }, [])

  const fetchValuations = async () => {
    try {
      const response = await fetch('/api/admin/valuations?limit=50')
      const data = await response.json()
      setValuations(data.valuations || [])
    } catch (error) {
      console.error('Failed to fetch valuations:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleRerun = async (valuationId: string) => {
    if (!confirm('Are you sure you want to re-run this valuation?')) return

    try {
      const response = await fetch(`/api/admin/valuations/${valuationId}/rerun`, {
        method: 'POST',
      })

      if (response.ok) {
        alert('Valuation re-run successfully')
        fetchValuations()
      } else {
        const data = await response.json()
        alert(`Failed to re-run: ${data.error}`)
      }
    } catch (error) {
      alert('An error occurred')
    }
  }

  const handleOverride = async () => {
    if (!selectedValuation) return

    try {
      const response = await fetch(`/api/admin/valuations/${selectedValuation.valuation_id}/override`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(overrideData),
      })

      if (response.ok) {
        alert('Valuation overridden successfully')
        setShowOverrideModal(false)
        setSelectedValuation(null)
        fetchValuations()
      } else {
        const data = await response.json()
        alert(`Failed to override: ${data.error}`)
      }
    } catch (error) {
      alert('An error occurred')
    }
  }

  const openOverrideModal = (valuation: any) => {
    setSelectedValuation(valuation)
    setOverrideData({
      bin_value: valuation.bin_value || 0,
      price_min: valuation.price_min || 0,
      price_max: valuation.price_max || 0,
      confidence: valuation.confidence || 0,
      reason: ''
    })
    setShowOverrideModal(true)
  }

  if (loading) {
    return <div className="text-center py-8">Loading...</div>
  }

  return (
    <div>
      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Domain
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                User
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                BIN Value
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Date
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {valuations.map((valuation) => (
              <tr key={valuation.valuation_id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                  {valuation.domain}.{valuation.tld}
                  {valuation.is_overridden && (
                    <span className="ml-2 text-xs text-orange-600">⚠️ Overridden</span>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                  {valuation.users?.email || 'N/A'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                    valuation.status === 'completed' ? 'bg-green-100 text-green-800' :
                    valuation.status === 'failed' ? 'bg-red-100 text-red-800' :
                    valuation.status === 'processing' ? 'bg-blue-100 text-blue-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {valuation.status}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {valuation.bin_value ? `$${valuation.bin_value.toLocaleString()}` : 'N/A'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                  {new Date(valuation.created_at).toLocaleDateString()}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <button
                    onClick={() => handleRerun(valuation.valuation_id)}
                    className="text-indigo-600 hover:text-indigo-900 mr-3"
                  >
                    Re-run
                  </button>
                  <button
                    onClick={() => openOverrideModal(valuation)}
                    className="text-orange-600 hover:text-orange-900"
                  >
                    Override
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {valuations.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            No valuations found
          </div>
        )}
      </div>

      {/* Override Modal */}
      {showOverrideModal && selectedValuation && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-xl font-bold mb-4">
              Override Valuation: {selectedValuation.domain}.{selectedValuation.tld}
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  BIN Value
                </label>
                <input
                  type="number"
                  value={overrideData.bin_value}
                  onChange={(e) => setOverrideData({...overrideData, bin_value: parseFloat(e.target.value)})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Min Price
                  </label>
                  <input
                    type="number"
                    value={overrideData.price_min}
                    onChange={(e) => setOverrideData({...overrideData, price_min: parseFloat(e.target.value)})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Max Price
                  </label>
                  <input
                    type="number"
                    value={overrideData.price_max}
                    onChange={(e) => setOverrideData({...overrideData, price_max: parseFloat(e.target.value)})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Confidence (0-100)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={overrideData.confidence}
                  onChange={(e) => setOverrideData({...overrideData, confidence: parseInt(e.target.value)})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Reason <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={overrideData.reason}
                  onChange={(e) => setOverrideData({...overrideData, reason: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  rows={3}
                  required
                />
              </div>
            </div>
            
            <div className="mt-6 flex gap-3">
              <button
                onClick={handleOverride}
                disabled={!overrideData.reason}
                className="flex-1 bg-orange-600 text-white py-2 rounded-lg font-semibold hover:bg-orange-700 disabled:opacity-50"
              >
                Override
              </button>
              <button
                onClick={() => {
                  setShowOverrideModal(false)
                  setSelectedValuation(null)
                }}
                className="flex-1 bg-gray-300 text-gray-700 py-2 rounded-lg font-semibold hover:bg-gray-400"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
