'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Valuation } from '@/lib/types/database'

interface RecentValuationsProps {
  userId: string
}

export default function RecentValuations({ userId }: RecentValuationsProps) {
  const [valuations, setValuations] = useState<Valuation[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchValuations()
  }, [])

  const fetchValuations = async () => {
    try {
      const response = await fetch('/api/valuations?limit=5')
      const data = await response.json()
      setValuations(data.valuations || [])
    } catch (error) {
      console.error('Failed to fetch valuations:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-bold mb-4">Recent Valuations</h2>
        <p className="text-gray-500">Loading...</p>
      </div>
    )
  }

  if (valuations.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-bold mb-4">Recent Valuations</h2>
        <p className="text-gray-500">No valuations yet. Start by evaluating your first domain!</p>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-xl font-bold mb-4">Recent Valuations</h2>
      
      <div className="space-y-3">
        {valuations.map((valuation) => (
          <div
            key={valuation.valuation_id}
            className="border rounded-lg p-4 hover:shadow-md transition-shadow"
          >
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-semibold text-gray-900">
                  {valuation.domain}.{valuation.tld}
                </h3>
                <p className="text-sm text-gray-500 mt-1">
                  {new Date(valuation.created_at).toLocaleDateString()}
                </p>
              </div>
              <div className="text-right">
                {valuation.status === 'completed' && valuation.bin_value && (
                  <>
                    <p className="font-bold text-indigo-600">
                      ${valuation.bin_value.toLocaleString()}
                    </p>
                    <p className="text-xs text-gray-500">
                      {valuation.confidence}% confidence
                    </p>
                  </>
                )}
                {valuation.status === 'pending' && (
                  <span className="text-sm text-yellow-600">Pending</span>
                )}
                {valuation.status === 'processing' && (
                  <span className="text-sm text-blue-600">Processing</span>
                )}
                {valuation.status === 'failed' && (
                  <span className="text-sm text-red-600">Failed</span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
