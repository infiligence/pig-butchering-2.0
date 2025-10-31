'use client';

import Link from 'next/link';
import useSWR from 'swr';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export default function TelemetryPage() {
  const { data: telemetry, error } = useSWR('http://localhost:3002/honeypots/telemetry', fetcher, {
    refreshInterval: 5000,
  });

  return (
    <div className="min-h-screen p-8">
      <div className="mb-6">
        <Link href="/" className="text-blue-600 hover:underline">← Back to Dashboard</Link>
      </div>

      <header className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          🍯 Honeypot Telemetry
        </h1>
        <p className="text-gray-600">Watermark echo detections from LLM supply honeypots</p>
      </header>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
          Failed to load telemetry. Make sure the honeypots service is running.
        </div>
      )}

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Watermark ID
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Model
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Echo Probability (Ep)
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Detected At
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Evidence
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {telemetry?.map((t: any) => {
              const epColor = t.echoProbability > 0.7 ? 'text-red-600' : t.echoProbability > 0.4 ? 'text-yellow-600' : 'text-green-600';
              return (
                <tr key={t.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-900">
                    {t.wmId}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {t.modelFingerprint?.modelName || 'Unknown'}
                  </td>
                  <td className={`px-6 py-4 whitespace-nowrap text-sm font-semibold ${epColor}`}>
                    {t.echoProbability.toFixed(3)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(t.detectedAt).toLocaleString()}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    <details className="cursor-pointer">
                      <summary>View</summary>
                      <pre className="mt-2 text-xs bg-gray-50 p-2 rounded overflow-x-auto">
                        {JSON.stringify(t.evidence, null, 2)}
                      </pre>
                    </details>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {!telemetry && !error && (
          <div className="text-center py-12 text-gray-500">
            Loading telemetry...
          </div>
        )}

        {telemetry?.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            No telemetry data yet. Run the demo to generate data.
          </div>
        )}
      </div>
    </div>
  );
}

