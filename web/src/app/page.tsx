'use client';

import Link from 'next/link';
import useSWR from 'swr';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export default function Home() {
  const { data: sboms } = useSWR('http://localhost:3001/sbom/trust-registry/models', fetcher);
  const { data: telemetry } = useSWR('http://localhost:3002/honeypots/telemetry', fetcher);
  const { data: padEvents } = useSWR('http://localhost:3004/pad/events/high-risk', fetcher);

  const sbomCount = sboms?.length || 0;
  const telemetryCount = telemetry?.length || 0;
  const highRiskCount = padEvents?.length || 0;
  const avgTrust = sboms?.length ? (sboms.reduce((sum: number, s: any) => sum + (s.trustScore || 0.5), 0) / sboms.length).toFixed(2) : '0.00';

  return (
    <div className="min-h-screen p-8">
      <header className="mb-8">
        <h1 className="text-4xl font-bold text-gray-900 mb-2">
          Pig Butchering 2.0
        </h1>
        <p className="text-gray-600">AI Security Defense Fabric Dashboard</p>
      </header>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow p-6 border-l-4 border-blue-500">
          <div className="text-sm font-semibold text-gray-600 uppercase">SBOMs</div>
          <div className="text-3xl font-bold text-gray-900 mt-2">{sbomCount}</div>
          <div className="text-sm text-gray-500 mt-1">Avg Trust: {avgTrust}</div>
        </div>

        <div className="bg-white rounded-lg shadow p-6 border-l-4 border-yellow-500">
          <div className="text-sm font-semibold text-gray-600 uppercase">Honeypot Telemetry</div>
          <div className="text-3xl font-bold text-gray-900 mt-2">{telemetryCount}</div>
          <div className="text-sm text-gray-500 mt-1">Watermark echoes detected</div>
        </div>

        <div className="bg-white rounded-lg shadow p-6 border-l-4 border-purple-500">
          <div className="text-sm font-semibold text-gray-600 uppercase">CPG Nodes</div>
          <div className="text-3xl font-bold text-gray-900 mt-2">~</div>
          <div className="text-sm text-gray-500 mt-1">Provenance graph</div>
        </div>

        <div className="bg-white rounded-lg shadow p-6 border-l-4 border-red-500">
          <div className="text-sm font-semibold text-gray-600 uppercase">PAD Alerts</div>
          <div className="text-3xl font-bold text-gray-900 mt-2">{highRiskCount}</div>
          <div className="text-sm text-gray-500 mt-1">High-risk detections</div>
        </div>
      </div>

      {/* Quick Links */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Link href="/telemetry" className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">🍯 Honeypot Telemetry</h3>
          <p className="text-gray-600 text-sm">View watermark echo detections and model poisoning attempts</p>
        </Link>

        <Link href="/lineage/artifact-clean-001" className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">📊 Code Provenance</h3>
          <p className="text-gray-600 text-sm">Explore lineage graphs and trust propagation</p>
        </Link>

        <Link href="/policy/ci-run-002" className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">🔒 Policy Decisions</h3>
          <p className="text-gray-600 text-sm">Review CI/CD policy evaluations and evidence</p>
        </Link>
      </div>

      {/* System Diagram */}
      <div className="mt-8 bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Closed-Loop Defense Architecture</h2>
        <div className="bg-gray-50 rounded p-4 text-sm font-mono text-gray-700 overflow-x-auto">
          <pre>{`
  ┌─────────────┐      ┌─────────────┐      ┌─────────────┐
  │  Honeypots  │─────>│  AI SBOM    │─────>│     CPG     │
  │   (WM Ep)   │      │   Engine    │      │  (Lineage)  │
  └─────────────┘      └─────────────┘      └─────────────┘
        │                     ▲                      │
        │                     │                      ▼
        │              ┌─────────────┐        ┌─────────────┐
        └─────────────>│     PAD     │<───────│   CI/CD     │
                       │  (Anomaly)  │        │   Policy    │
                       └─────────────┘        └─────────────┘
          `}</pre>
        </div>
      </div>
    </div>
  );
}

