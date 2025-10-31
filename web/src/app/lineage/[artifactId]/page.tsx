'use client';

import { use } from 'react';
import Link from 'next/link';
import useSWR from 'swr';
import dynamic from 'next/dynamic';

const ForceGraph2D = dynamic(() => import('react-force-graph-2d'), { ssr: false });

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export default function LineagePage({ params }: { params: Promise<{ artifactId: string }> }) {
  const { artifactId } = use(params);
  const { data: graph, error } = useSWR(
    `http://localhost:3003/cpg/lineage/${artifactId}`,
    fetcher
  );

  const graphData = graph ? {
    nodes: graph.nodes.map((n: any) => ({
      id: n.id,
      name: n.type,
      val: 10,
      color: n.trustScore > 0.6 ? '#10b981' : n.trustScore > 0.4 ? '#f59e0b' : '#ef4444',
      ...n,
    })),
    links: graph.edges.map((e: any) => ({
      source: e.from,
      target: e.to,
      label: e.relation,
      color: e.trustScore > 0.6 ? '#10b981' : e.trustScore > 0.4 ? '#f59e0b' : '#ef4444',
      ...e,
    })),
  } : null;

  return (
    <div className="min-h-screen p-8">
      <div className="mb-6">
        <Link href="/" className="text-blue-600 hover:underline">← Back to Dashboard</Link>
      </div>

      <header className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          📊 Code Provenance Graph
        </h1>
        <p className="text-gray-600">Artifact: {artifactId}</p>
      </header>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
          Failed to load lineage. Make sure the CPG service is running.
        </div>
      )}

      {graphData && (
        <>
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <div className="text-sm text-gray-600">Nodes</div>
                <div className="text-2xl font-bold text-gray-900">{graphData.nodes.length}</div>
              </div>
              <div>
                <div className="text-sm text-gray-600">Edges</div>
                <div className="text-2xl font-bold text-gray-900">{graphData.links.length}</div>
              </div>
              <div>
                <div className="text-sm text-gray-600">Avg Trust</div>
                <div className="text-2xl font-bold text-gray-900">
                  {(graphData.nodes.reduce((s: number, n: any) => s + n.trustScore, 0) / graphData.nodes.length).toFixed(2)}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6 mb-6" style={{ height: '500px' }}>
            <ForceGraph2D
              graphData={graphData}
              nodeLabel={(node: any) => `${node.type}: ${node.fingerprint} (trust: ${node.trustScore.toFixed(2)})`}
              nodeAutoColorBy="type"
              linkLabel={(link: any) => link.relation}
              linkDirectionalArrowLength={6}
              linkDirectionalArrowRelPos={1}
              linkCurvature={0.2}
              backgroundColor="#ffffff"
            />
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold mb-4">Node Details</h3>
            <div className="space-y-2">
              {graphData.nodes.map((node: any) => (
                <div key={node.id} className="flex items-center justify-between border-b pb-2">
                  <div>
                    <span className="font-semibold text-gray-900">{node.type}</span>
                    <span className="text-gray-500 text-sm ml-2 font-mono">{node.fingerprint}</span>
                  </div>
                  <span className={`px-3 py-1 rounded text-sm font-semibold ${
                    node.trustScore > 0.6 ? 'bg-green-100 text-green-800' :
                    node.trustScore > 0.4 ? 'bg-yellow-100 text-yellow-800' :
                    'bg-red-100 text-red-800'
                  }`}>
                    {node.trustScore.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {!graphData && !error && (
        <div className="bg-white rounded-lg shadow p-12 text-center text-gray-500">
          Loading graph...
        </div>
      )}
    </div>
  );
}

