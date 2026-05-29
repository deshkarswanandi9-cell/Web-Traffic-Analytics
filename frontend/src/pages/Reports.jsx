import { useState, useEffect, useCallback } from 'react';
import Papa from 'papaparse';
import { Download, FileSpreadsheet, Eye, Settings, Table, ChevronRight } from 'lucide-react';
import GlobalFilters from '../components/GlobalFilters';
import { fetchPages, fetchSources, fetchSegments } from '../utils/api';

const REPORT_TYPES = [
  { id: 'pages', label: 'Pages Performance Summary', desc: 'Detailed view of views, scroll depths, bounce rates, and CTA clicks.' },
  { id: 'sources', label: 'Acquisition Channels Summary', desc: 'Summary of session volumes, durations, and conversion rates per traffic source.' },
  { id: 'segments', label: 'Audience Cohorts Breakdown', desc: 'Key performance metrics for each pre-defined behavioral user segment.' }
];

export default function Reports({ filters, onFiltersChange }) {
  const [reportType, setReportType] = useState('pages');
  const [exportFormat, setExportFormat] = useState('csv'); // 'csv' | 'json'
  const [previewData, setPreviewData] = useState([]);
  const [fullData, setFullData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const compileReport = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      let data = [];
      if (reportType === 'pages') {
        const res = await fetchPages(filters);
        data = res.pages || [];
      } else if (reportType === 'sources') {
        const res = await fetchSources(filters);
        data = res.sources || [];
      } else if (reportType === 'segments') {
        const res = await fetchSegments(filters);
        data = res.segments || [];
      }
      
      setFullData(data);
      setPreviewData(data.slice(0, 10));
    } catch (err) {
      console.error(err);
      setError("Failed to compile report data.");
    } finally {
      setLoading(false);
    }
  }, [reportType, filters]);

  useEffect(() => {
    compileReport();
  }, [compileReport]);

  const handleDownload = () => {
    if (fullData.length === 0) return;
    
    let contentBlob;
    let fileName = `PulseTraffic_${reportType}_report`;

    if (exportFormat === 'json') {
      const jsonStr = JSON.stringify(fullData, null, 2);
      contentBlob = new Blob([jsonStr], { type: 'application/json;charset=utf-8;' });
      fileName += '.json';
    } else {
      const csvStr = Papa.unparse(fullData);
      contentBlob = new Blob([csvStr], { type: 'text/csv;charset=utf-8;' });
      fileName += '.csv';
    }

    const url = URL.createObjectURL(contentBlob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getHeaders = () => {
    if (previewData.length === 0) return [];
    return Object.keys(previewData[0]);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Download className="text-sky-500" size={20} />
            Data Reports & Exports
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">Generate, preview, and download customized performance tables for reporting</p>
        </div>
        <GlobalFilters filters={filters} onFiltersChange={onFiltersChange} />
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Configurations Card */}
        <div className="glass-card p-6 space-y-6">
          <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <Settings size={14} className="text-sky-500" />
            Report Configuration
          </h3>

          {/* Report Type Selector */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Report Dataset</label>
            {REPORT_TYPES.map((type) => (
              <button
                key={type.id}
                onClick={() => setReportType(type.id)}
                className={`w-full text-left p-3.5 rounded-xl border text-xs transition-all ${
                  reportType === type.id 
                    ? 'border-sky-500 bg-sky-50/20 text-slate-800' 
                    : 'border-slate-100 hover:border-slate-200 text-slate-500 bg-white'
                }`}
              >
                <p className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
                  <Table size={13} className={reportType === type.id ? 'text-sky-500' : 'text-slate-400'} />
                  {type.label}
                </p>
                <p className="mt-1 leading-relaxed text-slate-400">{type.desc}</p>
              </button>
            ))}
          </div>

          {/* Export Format Selector */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Export Format</label>
            <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-xl">
              {['csv', 'json'].map((f) => (
                <button
                  key={f}
                  onClick={() => setExportFormat(f)}
                  className={`py-1.5 px-3 rounded-lg text-xs font-bold transition-all uppercase ${
                    exportFormat === f ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={handleDownload}
            disabled={loading || fullData.length === 0}
            className="w-full bg-sky-500 hover:bg-sky-600 text-white font-semibold py-2.5 rounded-xl text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-sm"
          >
            <Download size={14} />
            Export Full Dataset ({exportFormat.toUpperCase()})
          </button>
        </div>

        {/* Preview Output Table Card */}
        <div className="lg:col-span-2 glass-card p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2">
              <Eye size={14} className="text-sky-500" />
              Dataset Live Preview
            </h3>

            {loading ? (
              <div className="space-y-3">
                <div className="skeleton-loader h-[40px] rounded-lg" />
                <div className="skeleton-loader h-[200px] rounded-lg" />
              </div>
            ) : error ? (
              <div className="p-8 text-center text-red-500 bg-red-50/50 rounded-xl border border-red-200">{error}</div>
            ) : previewData.length === 0 ? (
              <div className="p-12 text-center text-slate-500 bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
                <FileSpreadsheet className="mx-auto text-slate-400 mb-3" size={32} />
                <p className="font-semibold text-slate-700">No report data compiled.</p>
                <p className="text-xs text-slate-400 mt-1">Please make sure database has loaded events.</p>
              </div>
            ) : (
              <div className="overflow-x-auto border border-slate-100 rounded-xl">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="bg-slate-50 text-slate-500 font-bold uppercase border-b border-slate-100">
                      {getHeaders().map((h) => (
                        <th key={h} className="py-3 px-4 font-mono text-[10px]">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {previewData.map((row, idx) => (
                      <tr key={idx} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/50 font-medium text-slate-600">
                        {getHeaders().map((h) => (
                          <td key={h} className="py-2.5 px-4 font-mono text-[10px] truncate max-w-[150px]">
                            {typeof row[h] === 'object' && row[h] !== null ? JSON.stringify(row[h]) : String(row[h] ?? '—')}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {!loading && previewData.length > 0 && (
            <div className="mt-4 pt-4 border-t border-slate-100 flex justify-between items-center text-xs text-slate-400">
              <span>Showing first 10 of {fullData.length} records.</span>
              <span className="flex items-center gap-1">
                Refine by Cohort in Page Header <ChevronRight size={10} />
              </span>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
