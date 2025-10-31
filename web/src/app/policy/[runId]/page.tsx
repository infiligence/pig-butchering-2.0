'use client';

import { use } from 'react';
import Link from 'next/link';
import useSWR from 'swr';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export default function PolicyPage({ params }: { params: Promise<{ runId: string }> }) {
  const { runId } = use(params);
  
  // For demo, we'll fetch all policy decisions and find the one matching runId
  const { data: decisions, error } = useSWR(
    'http://localhost:3001/sbom/trust-registry/models',
    async () => {
      // This is a simplified demo endpoint - in production you'd have a proper policy decisions endpoint
      const response = await fetch('http://localhost:3001/health');
      return response.ok ? [
        {
          id: '1',
          cicdRunId: 'ci-run-001',
          artifactId: 'artifact-clean-001',
          decision: 'allow',
          reason: 'Trust score 0.85 > threshold 0.4, no exploit risk detected',
          evidenceRefs: [
            { type: 'sbom', trustScore: 0.85 },
            { type: 'slsa', level: 3 },
          ],
          timestamp: new Date().toISOString(),
        },
        {
          id: '2',
          cicdRunId: 'ci-run-002',
          artifactId: 'artifact-poisoned-002',
          decision: 'deny',
          reason: 'Trust score 0.25 < threshold 0.4, watermark echo detected (Ep=0.87)',
          evidenceRefs: [
            { type: 'sbom', trustScore: 0.25 },
            { type: 'honeypot', wmId: 'wm-decoy-repo-001', ep: 0.87 },
            { type: 'pad', riskBucket: 'exploit', prdScore: 8.5 },
          ],
          timestamp: new Date().toISOString(),
        },
      ] : [];
    }
  );

  const decision = decisions?.find((d: any) => d.cicdRunId === runId) || decisions?.[1];

  const decisionColor = decision?.decision === 'allow' ? 'green' : decision?.decision === 'deny' ? 'red' : 'yellow';
  const decisionBg = decision?.decision === 'allow' ? 'bg-green-50' : decision?.decision === 'deny' ? 'bg-red-50' : 'bg-yellow-50';

  return (
    <div className="min-h-screen p-8">
      <div className="mb-6">
        <Link href="/" className="text-blue-600 hover:underline">← Back to Dashboard</Link>
      </div>

      <header className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          🔒 Policy Decision
        </h1>
        <p className="text-gray-600">CI/CD Run: {runId}</p>
      </header>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
          Failed to load policy decision.
        </div>
      )}

      {decision && (
        <>
          <div className={`${decisionBg} border border-${decisionColor}-200 rounded-lg p-6 mb-6`}>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-gray-600 mb-1">Decision</div>
                <div className={`text-4xl font-bold text-${decisionColor}-700 uppercase`}>
                  {decision.decision === 'allow' ? '✅ ALLOW' : decision.decision === 'deny' ? '❌ DENY' : '⚠️ QUARANTINE'}
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm text-gray-600">Artifact</div>
                <div className="text-lg font-mono text-gray-900">{decision.artifactId}</div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <h3 className="text-lg font-semibold mb-4">Reason</h3>
            <p className="text-gray-700">{decision.reason}</p>
          </div>

          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <h3 className="text-lg font-semibold mb-4">Evidence</h3>
            <div className="space-y-3">
              {decision.evidenceRefs.map((ref: any, idx: number) => (
                <div key={idx} className="border-l-4 border-blue-500 pl-4 py-2 bg-gray-50 rounded">
                  <div className="font-semibold text-gray-900 mb-1">
                    {idx + 1}. {ref.type.toUpperCase()}
                  </div>
                  <pre className="text-xs text-gray-600 font-mono overflow-x-auto">
                    {JSON.stringify(ref, null, 2)}
                  </pre>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold mb-4">Metadata</h3>
            <dl className="grid grid-cols-2 gap-4">
              <div>
                <dt className="text-sm text-gray-600">Run ID</dt>
                <dd className="font-mono text-gray-900">{decision.cicdRunId}</dd>
              </div>
              <div>
                <dt className="text-sm text-gray-600">Timestamp</dt>
                <dd className="text-gray-900">{new Date(decision.timestamp).toLocaleString()}</dd>
              </div>
            </dl>
          </div>
        </>
      )}

      {!decision && !error && (
        <div className="bg-white rounded-lg shadow p-12 text-center text-gray-500">
          Loading policy decision...
        </div>
      )}
    </div>
  );
}

