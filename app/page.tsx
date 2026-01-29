'use client';

import { useState } from 'react';

export default function Home() {
  const [prompt, setPrompt] = useState('');
  const [response, setResponse] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || loading) return;

    setLoading(true);
    setError('');
    setResponse('');

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: prompt.trim() }),
      });

      const data = await res.json();

      if (data.success) {
        setResponse(data.content);
      } else {
        setError(data.message || 'Something went wrong');
      }
    } catch {
      setError('Failed to connect. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="max-w-3xl mx-auto px-4 py-12">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-gray-900">SafeWrite</h1>
          <p className="text-gray-600 mt-1">AI-powered writing assistant</p>
        </div>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="mb-6">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200">
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="What would you like me to write?"
              className="w-full px-4 py-3 text-gray-900 placeholder-gray-400 rounded-t-lg border-0 focus:ring-0 resize-none"
              rows={5}
              maxLength={2000}
              disabled={loading}
            />
            <div className="flex items-center justify-between px-4 py-3 bg-gray-50 rounded-b-lg border-t border-gray-100">
              <span className="text-sm text-gray-500">
                {prompt.length}/2000
              </span>
              <button
                type="submit"
                disabled={!prompt.trim() || loading}
                className="px-5 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
              >
                {loading ? 'Generating...' : 'Generate'}
              </button>
            </div>
          </div>
        </form>

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-700 text-sm">{error}</p>
          </div>
        )}

        {/* Response */}
        {response && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="prose prose-gray max-w-none">
              <div className="whitespace-pre-wrap text-gray-800">{response}</div>
            </div>
            <button
              onClick={() => navigator.clipboard.writeText(response)}
              className="mt-4 text-sm text-blue-600 hover:text-blue-700"
            >
              Copy to clipboard
            </button>
          </div>
        )}

        {/* Loading State */}
        {loading && !response && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center space-x-3">
              <div className="w-2 h-2 bg-blue-600 rounded-full animate-pulse" />
              <div className="w-2 h-2 bg-blue-600 rounded-full animate-pulse delay-75" />
              <div className="w-2 h-2 bg-blue-600 rounded-full animate-pulse delay-150" />
              <span className="text-gray-500 text-sm ml-2">Generating content...</span>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
