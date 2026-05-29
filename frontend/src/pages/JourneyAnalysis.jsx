import { useState, useEffect, useCallback } from 'react';
import JourneyMap from '../components/JourneyMap';
import GlobalFilters from '../components/GlobalFilters';
import { fetchJourney } from '../utils/api';
import { GitBranch, Layers, Info } from 'lucide-react';

export default function JourneyAnalysis({ filters, onFiltersChange }) {
  const [journeyData, setJourneyData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadJourney = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchJourney(filters);
      if (!data.dataLoaded) {
        setJourneyData(null);
      } else {
        setJourneyData(data);
      }
      setError(null);
    } catch (err) {
      console.error(err);
      setError("Failed to fetch user journey map.");
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadJourney();
  }, [loadJourney]);

  const hasData = journeyData && journeyData.nodes && journeyData.nodes.length > 0;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <GitBranch className="text-sky-500" size={20} />
            User Journey Map
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">Visualize the flow of traffic and discover where visitors drop off or convert</p>
        </div>
        <GlobalFilters filters={filters} onFiltersChange={onFiltersChange} />
      </div>

      {loading ? (
        <div className="skeleton-loader h-[500px] rounded-xl" />
      ) : error ? (
        <div className="glass-card p-8 text-center text-red-500">{error}</div>
      ) : !hasData ? (
        <div className="glass-card p-12 text-center text-slate-500">
          <Layers className="mx-auto text-slate-400 mb-3" size={32} />
          <p className="font-semibold text-slate-800">No journey data available</p>
          <p className="text-xs text-slate-400 mt-1">Please load or upload a dataset in the Upload section.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Main Map */}
          <div className="glass-card p-6">
            <JourneyMap
              nodes={journeyData.nodes}
              edges={journeyData.edges}
              mostCommonConversionPath={journeyData.mostCommonConversionPath}
              mostCommonDropoffPath={journeyData.mostCommonDropoffPath}
              loading={loading}
            />
          </div>

          {/* Details Tables */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Top Node Transitions */}
            <div className="glass-card p-6">
              <h3 className="text-sm font-semibold text-slate-800 mb-4 flex items-center gap-2">
                <Layers size={14} className="text-sky-500" />
                Tracked Page Views in Journey
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-slate-600">
                  <thead>
                    <tr className="border-b border-slate-100 text-left text-xs font-semibold text-slate-400 uppercase">
                      <th className="pb-2">Page Title</th>
                      <th className="pb-2">Type</th>
                      <th className="pb-2 text-right">Views</th>
                      <th className="pb-2 text-right">Entries</th>
                      <th className="pb-2 text-right">Exits</th>
                    </tr>
                  </thead>
                  <tbody>
                    {journeyData.nodes.slice(0, 8).map((node) => (
                      <tr key={node.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/50">
                        <td className="py-2.5 font-medium text-slate-700">
                          <div>
                            <p className="text-slate-800 text-sm leading-none">{node.title}</p>
                            <p className="text-[10px] text-slate-400 font-mono mt-1">{node.id}</p>
                          </div>
                        </td>
                        <td className="py-2.5">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            node.type === 'entry' ? 'bg-emerald-50 text-emerald-600' :
                            node.type === 'exit' ? 'bg-red-50 text-red-500' :
                            node.type === 'conversion' ? 'bg-amber-50 text-amber-600' : 'bg-sky-50 text-sky-600'
                          }`}>
                            {node.type?.toUpperCase()}
                          </span>
                        </td>
                        <td className="py-2.5 text-right font-semibold text-slate-800">{node.views?.toLocaleString()}</td>
                        <td className="py-2.5 text-right">{node.entries?.toLocaleString()}</td>
                        <td className="py-2.5 text-right text-slate-400">{node.exits?.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Edge details / Transition volumes */}
            <div className="glass-card p-6">
              <h3 className="text-sm font-semibold text-slate-800 mb-4 flex items-center gap-2">
                <Info size={14} className="text-purple-500" />
                Key Navigation Transitions
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-slate-600">
                  <thead>
                    <tr className="border-b border-slate-100 text-left text-xs font-semibold text-slate-400 uppercase">
                      <th className="pb-2">Source Page</th>
                      <th className="pb-2">→ Target Page</th>
                      <th className="pb-2 text-right">Transitions</th>
                      <th className="pb-2 text-right">Conversion Rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {journeyData.edges
                      .sort((a, b) => b.value - a.value)
                      .slice(0, 8)
                      .map((edge) => {
                        const srcNode = journeyData.nodes.find(n => n.id === edge.source);
                        const tgtNode = journeyData.nodes.find(n => n.id === edge.target);
                        return (
                          <tr key={edge.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/50">
                            <td className="py-2.5 font-medium text-slate-800">{srcNode?.title || edge.source}</td>
                            <td className="py-2.5 text-slate-600">→ {tgtNode?.title || edge.target}</td>
                            <td className="py-2.5 text-right font-semibold text-slate-800">{edge.value?.toLocaleString()}</td>
                            <td className="py-2.5 text-right font-medium text-emerald-600">{edge.percentage}%</td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
