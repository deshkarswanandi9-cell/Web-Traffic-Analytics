import { useState, useEffect, useCallback } from 'react';
import FunnelChart from '../components/FunnelChart';
import GlobalFilters from '../components/GlobalFilters';
import { fetchFunnel, fetchPages } from '../utils/api';
import { Filter, Settings, Play, Plus, X, Layers } from 'lucide-react';

const PRESETS = [
  {
    name: 'SaaS Subscription Purchase',
    description: 'Tracks progression from homepage to catalog, pricing, registration, and subscription success.',
    steps: ['/', '/products', '/pricing', '/signup', '/checkout/success']
  },
  {
    name: 'Feature Discovery to Pricing',
    description: 'Tracks homepage to catalog and feature sub-pages to pricing plans.',
    steps: ['/', '/products', '/products/analytics', '/pricing']
  },
  {
    name: 'Blog Reading to Signup',
    description: 'Tracks user entry on blog hub to articles, plans, and final account creation.',
    steps: ['/blog', '/blog/why-analytics-matters', '/pricing', '/signup']
  }
];

export default function FunnelAnalysis({ filters, onFiltersChange }) {
  const [funnelData, setFunnelData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Custom Funnel state
  const [availableUrls, setAvailableUrls] = useState([]);
  const [selectedPresetIndex, setSelectedPresetIndex] = useState(0);
  const [mode, setMode] = useState('preset'); // 'preset' | 'custom'
  const [customSteps, setCustomSteps] = useState(['/', '/products', '/pricing']);
  const [selectedUrlToAdd, setSelectedUrlToAdd] = useState('');

  // Fetch all pages for the custom funnel step selector
  useEffect(() => {
    fetchPages({})
      .then(res => {
        if (res.dataLoaded && res.pages) {
          setAvailableUrls(res.pages.map(p => p.page_url));
          if (res.pages.length > 0) setSelectedUrlToAdd(res.pages[0].page_url);
        }
      })
      .catch(console.error);
  }, []);

  const loadFunnel = useCallback(async () => {
    setLoading(true);
    try {
      const activeSteps = mode === 'preset' 
        ? PRESETS[selectedPresetIndex].steps 
        : customSteps;
        
      const res = await fetchFunnel({
        ...filters,
        steps: activeSteps.join(',')
      });
      
      if (res.dataLoaded) {
        setFunnelData(res.steps || []);
      } else {
        setFunnelData([]);
      }
      setError(null);
    } catch (err) {
      console.error(err);
      setError("Failed to calculate funnel.");
    } finally {
      setLoading(false);
    }
  }, [filters, mode, selectedPresetIndex, customSteps]);

  useEffect(() => {
    loadFunnel();
  }, [loadFunnel]);

  const addCustomStep = () => {
    if (!selectedUrlToAdd) return;
    if (customSteps.includes(selectedUrlToAdd)) {
      alert("This page is already in your funnel.");
      return;
    }
    setCustomSteps([...customSteps, selectedUrlToAdd]);
  };

  const removeCustomStep = (index) => {
    const updated = [...customSteps];
    updated.splice(index, 1);
    setCustomSteps(updated);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Filter className="text-sky-500" size={20} />
            Funnel Analysis
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">Analyze page-by-page conversions and drop-offs along specific pathways</p>
        </div>
        <GlobalFilters filters={filters} onFiltersChange={onFiltersChange} />
      </div>

      {/* Control Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Control Card */}
        <div className="glass-card p-6 space-y-6">
          <div>
            <h3 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-1.5">
              <Settings size={14} className="text-sky-500" />
              Funnel Mode
            </h3>
            <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-xl">
              <button 
                onClick={() => setMode('preset')}
                className={`py-1.5 px-3 rounded-lg text-xs font-semibold transition-all ${
                  mode === 'preset' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'
                }`}
              >
                Presets
              </button>
              <button 
                onClick={() => setMode('custom')}
                className={`py-1.5 px-3 rounded-lg text-xs font-semibold transition-all ${
                  mode === 'custom' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'
                }`}
              >
                Custom Funnel
              </button>
            </div>
          </div>

          {mode === 'preset' ? (
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Available Presets</h4>
              {PRESETS.map((preset, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedPresetIndex(idx)}
                  className={`w-full text-left p-3.5 rounded-xl border text-xs transition-all ${
                    selectedPresetIndex === idx 
                      ? 'border-sky-500 bg-sky-50/30 text-slate-800 font-medium' 
                      : 'border-slate-100 hover:border-slate-200 text-slate-500 bg-white'
                  }`}
                >
                  <p className="font-bold text-slate-800 text-sm">{preset.name}</p>
                  <p className="mt-1 leading-relaxed">{preset.description}</p>
                  <div className="mt-2.5 flex flex-wrap gap-1 font-mono text-[9px]">
                    {preset.steps.map((s, sIdx) => (
                      <span key={s} className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-600">
                        {sIdx > 0 ? '→ ' : ''}{s}
                      </span>
                    ))}
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Configure Custom Steps</h4>
              
              <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                {customSteps.map((step, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-100 text-xs">
                    <div className="flex items-center gap-2 font-medium text-slate-700 min-w-0">
                      <span className="w-5 h-5 rounded-full bg-slate-200 text-[10px] font-bold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <span className="font-mono truncate">{step}</span>
                    </div>
                    <button 
                      onClick={() => removeCustomStep(idx)}
                      disabled={customSteps.length <= 2}
                      className="text-slate-400 hover:text-red-500 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex gap-2">
                <select
                  value={selectedUrlToAdd}
                  onChange={e => setSelectedUrlToAdd(e.target.value)}
                  className="flex-1 custom-input text-xs"
                >
                  {availableUrls.map(url => (
                    <option key={url} value={url}>{url}</option>
                  ))}
                </select>
                <button
                  onClick={addCustomStep}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 p-2.5 rounded-lg transition-colors flex items-center justify-center shrink-0"
                >
                  <Plus size={16} />
                </button>
              </div>

              <button
                onClick={loadFunnel}
                disabled={customSteps.length < 2 || loading}
                className="w-full bg-sky-500 hover:bg-sky-600 text-white font-semibold py-2.5 rounded-xl text-xs transition-colors flex items-center justify-center gap-1.5"
              >
                <Play size={12} />
                Calculate Custom Funnel
              </button>
            </div>
          )}
        </div>

        {/* Right Output Chart Card */}
        <div className="lg:col-span-2 glass-card p-6">
          <h3 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2">
            <Layers size={14} className="text-sky-500" />
            Funnel Visualizations
          </h3>
          
          {loading ? (
            <div className="space-y-4">
              <div className="skeleton-loader h-[320px] rounded-xl" />
            </div>
          ) : error ? (
            <div className="p-8 text-center text-red-500 bg-red-50/50 rounded-xl border border-red-200">{error}</div>
          ) : funnelData.length === 0 ? (
            <div className="p-12 text-center text-slate-500">
              <p className="font-semibold text-slate-700">No events matched this cohort.</p>
              <p className="text-xs text-slate-400 mt-1">Please try widening the date range or selecting other filter combinations.</p>
            </div>
          ) : (
            <FunnelChart steps={funnelData} loading={loading} />
          )}
        </div>

      </div>
    </div>
  );
}
