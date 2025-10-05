'use client'

import { useState } from 'react'
import { CombinerCandidate } from '@/lib/types/database'

interface DomainCombinerProps {
  userId: string
}

export default function DomainCombiner({ userId }: DomainCombinerProps) {
  const [seedWords, setSeedWords] = useState(['', '', '', ''])
  const [maxCandidates, setMaxCandidates] = useState(20)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [candidates, setCandidates] = useState<CombinerCandidate[]>([])

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setCandidates([])
    setLoading(true)

    const validWords = seedWords.filter(w => w.trim().length > 0)

    if (validWords.length < 2) {
      setError('Please enter at least 2 seed words')
      setLoading(false)
      return
    }

    try {
      const response = await fetch('/api/combiner', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          seed_words: validWords,
          max_candidates: maxCandidates,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate combinations')
      }

      setCandidates(data.session.candidates_json || [])
    } catch (err: any) {
      setError(err.message || 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-2xl font-bold mb-4">Enter Seed Words</h2>
        
        <form onSubmit={handleGenerate} className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            {seedWords.map((word, idx) => (
              <div key={idx}>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Seed Word {idx + 1} {idx < 2 && <span className="text-red-500">*</span>}
                </label>
                <input
                  type="text"
                  value={word}
                  onChange={(e) => {
                    const newWords = [...seedWords]
                    newWords[idx] = e.target.value
                    setSeedWords(newWords)
                  }}
                  placeholder={`e.g., ${['tech', 'smart', 'cloud', 'pro'][idx]}`}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  disabled={loading}
                />
              </div>
            ))}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Max Candidates: {maxCandidates}
            </label>
            <input
              type="range"
              min="5"
              max="20"
              step="5"
              value={maxCandidates}
              onChange={(e) => setMaxCandidates(parseInt(e.target.value))}
              className="w-full"
              disabled={loading}
            />
            <p className="mt-1 text-sm text-gray-500">
              Cost: 5 coins per session
            </p>
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-lg text-sm">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-indigo-600 text-white py-3 rounded-lg font-semibold hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Generating...
              </span>
            ) : (
              'Generate Domain Ideas'
            )}
          </button>
        </form>
      </div>

      {candidates.length > 0 && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-2xl font-bold mb-4">
            Generated Candidates ({candidates.length})
          </h2>
          
          <div className="space-y-3">
            {candidates.map((candidate, idx) => (
              <div
                key={idx}
                className="border rounded-lg p-4 hover:shadow-md transition-shadow"
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <h3 className="font-bold text-lg text-gray-900">
                      {candidate.domain}
                    </h3>
                    <p className="text-sm text-gray-600 mt-1">
                      {candidate.tagline}
                    </p>
                  </div>
                  <div className="ml-4">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-indigo-600">
                        {candidate.brandability_score}
                      </div>
                      <div className="text-xs text-gray-500">
                        Brandability
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Feature badges */}
                <div className="mt-3 flex flex-wrap gap-2">
                  <span className="bg-gray-100 text-gray-700 px-2 py-1 rounded text-xs">
                    {candidate.features.length} chars
                  </span>
                  {candidate.features.has_dictionary_match && (
                    <span className="bg-green-100 text-green-700 px-2 py-1 rounded text-xs">
                      Dictionary word
                    </span>
                  )}
                  {candidate.features.pronounceable_score > 70 && (
                    <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs">
                      Pronounceable
                    </span>
                  )}
                  {!candidate.features.has_numbers && !candidate.features.has_hyphens && (
                    <span className="bg-purple-100 text-purple-700 px-2 py-1 rounded text-xs">
                      Clean
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
