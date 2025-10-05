'use client'

import { useState } from 'react'
import { Valuation } from '@/lib/types/database'

interface ValuationResultProps {
  valuation: Valuation
}

export default function ValuationResult({ valuation }: ValuationResultProps) {
  const [showRaw, setShowRaw] = useState(false)
  const [isFavorite, setIsFavorite] = useState(valuation.is_favorite)

  const toggleFavorite = async () => {
    try {
      const response = await fetch(`/api/valuations/${valuation.valuation_id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_favorite: !isFavorite }),
      })

      if (response.ok) {
        setIsFavorite(!isFavorite)
      }
    } catch (error) {
      console.error('Failed to update favorite:', error)
    }
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h3 className="text-2xl font-bold text-gray-900">{valuation.domain}.{valuation.tld}</h3>
          <p className="text-sm text-gray-500 mt-1">
            Evaluated on {new Date(valuation.processed_at || valuation.created_at).toLocaleString()}
          </p>
        </div>
        <button
          onClick={toggleFavorite}
          className="text-2xl hover:scale-110 transition-transform"
        >
          {isFavorite ? '⭐' : '☆'}
        </button>
      </div>

      {valuation.status === 'completed' && (
        <>
          {/* Price Information */}
          <div className="grid md:grid-cols-3 gap-4">
            <div className="bg-indigo-50 rounded-lg p-4 text-center">
              <p className="text-sm text-gray-600 mb-1">BIN Value</p>
              <p className="text-3xl font-bold text-indigo-600">
                ${valuation.bin_value?.toLocaleString()}
              </p>
            </div>
            <div className="bg-blue-50 rounded-lg p-4 text-center">
              <p className="text-sm text-gray-600 mb-1">Price Range</p>
              <p className="text-xl font-semibold text-blue-600">
                ${valuation.price_min?.toLocaleString()} - ${valuation.price_max?.toLocaleString()}
              </p>
            </div>
            <div className="bg-green-50 rounded-lg p-4 text-center">
              <p className="text-sm text-gray-600 mb-1">Confidence</p>
              <p className="text-3xl font-bold text-green-600">
                {valuation.confidence}%
              </p>
            </div>
          </div>

          {/* Rationale */}
          {valuation.rationale_summary && valuation.rationale_summary.length > 0 && (
            <div>
              <h4 className="font-semibold text-gray-900 mb-3">Valuation Rationale</h4>
              <ul className="space-y-2">
                {valuation.rationale_summary.map((point, idx) => (
                  <li key={idx} className="flex gap-2">
                    <span className="text-indigo-600 font-bold">•</span>
                    <span className="text-gray-700">{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Tags */}
          {valuation.tags && valuation.tags.length > 0 && (
            <div>
              <h4 className="font-semibold text-gray-900 mb-3">Tags & Factors</h4>
              <div className="flex flex-wrap gap-2">
                {valuation.tags.map((tag, idx) => (
                  <span
                    key={idx}
                    className="bg-gray-100 text-gray-700 px-3 py-1 rounded-full text-sm"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Assumptions */}
          {valuation.assumptions && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <h4 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                <span>⚠️</span> Assumptions
              </h4>
              <p className="text-sm text-gray-700">{valuation.assumptions}</p>
            </div>
          )}

          {/* Model Info */}
          <div className="text-sm text-gray-500 border-t pt-4">
            <p>Model: {valuation.gemini_model || 'N/A'}</p>
            {valuation.is_overridden && (
              <p className="text-orange-600 font-medium">
                ⚠️ This valuation has been manually overridden by an administrator
              </p>
            )}
          </div>

          {/* Raw AI Response (Collapsible) */}
          {valuation.gemini_response_raw && (
            <div className="border-t pt-4">
              <button
                onClick={() => setShowRaw(!showRaw)}
                className="text-indigo-600 hover:text-indigo-700 font-medium text-sm flex items-center gap-2"
              >
                <span>{showRaw ? '▼' : '▶'}</span>
                {showRaw ? 'Hide' : 'Show'} Raw AI Response
              </button>
              {showRaw && (
                <pre className="mt-3 bg-gray-50 rounded-lg p-4 text-xs overflow-auto max-h-96 border">
                  {JSON.stringify(valuation.gemini_response_raw, null, 2)}
                </pre>
              )}
            </div>
          )}
        </>
      )}

      {valuation.status === 'pending' && (
        <div className="text-center py-8">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
          <p className="mt-4 text-gray-600">Pending evaluation...</p>
        </div>
      )}

      {valuation.status === 'processing' && (
        <div className="text-center py-8">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
          <p className="mt-4 text-gray-600">Processing your domain...</p>
        </div>
      )}

      {valuation.status === 'failed' && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-center">
          <p className="text-red-600 font-medium">Evaluation Failed</p>
          {valuation.error_message && (
            <p className="text-sm text-red-500 mt-2">{valuation.error_message}</p>
          )}
        </div>
      )}
    </div>
  )
}
