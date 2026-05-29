import { useState } from 'react';
import { Upload, FileText, Database, ShieldAlert, Sparkles, Trash2, CheckCircle2 } from 'lucide-react';
import { uploadCSV, loadMockData, clearData } from '../utils/api';

export default function UploadData({ status, onStatusChange }) {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [mockLoading, setMockLoading] = useState(false);
  const [clearLoading, setClearLoading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile.name.endsWith('.csv')) {
        setFile(droppedFile);
      } else {
        alert("Please upload a CSV file only.");
      }
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!file) return;
    setLoading(true);
    setUploadResult(null);
    try {
      const res = await uploadCSV(file);
      if (res.success) {
        setUploadResult({ success: true, message: res.message });
        setFile(null);
        onStatusChange(); // refresh layout status counts
      } else {
        setUploadResult({ success: false, error: res.error });
      }
    } catch (err) {
      setUploadResult({ success: false, error: err.message || "Failed to upload file." });
    } finally {
      setLoading(false);
    }
  };

  const handleLoadMock = async () => {
    setMockLoading(true);
    setUploadResult(null);
    try {
      const res = await loadMockData(800); // load 800 mock sessions
      if (res.success) {
        setUploadResult({ success: true, message: res.message });
        onStatusChange();
      } else {
        setUploadResult({ success: false, error: res.error });
      }
    } catch (err) {
      setUploadResult({ success: false, error: err.message || "Failed to generate mock data." });
    } finally {
      setMockLoading(false);
    }
  };

  const handleClearDatabase = async () => {
    if (!window.confirm("Are you sure you want to clear the entire dataset? This cannot be undone.")) return;
    setClearLoading(true);
    setUploadResult(null);
    try {
      const res = await clearData();
      if (res.success) {
        setUploadResult({ success: true, message: "Database cleared successfully." });
        onStatusChange();
      }
    } catch (err) {
      setUploadResult({ success: false, error: err.message || "Failed to clear database." });
    } finally {
      setClearLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-slate-900">Upload Data</h1>
        <p className="text-sm text-slate-500 mt-0.5">Import clickstream tracking logs or initialize a test environment</p>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Upload CSV & Load Mock */}
        <div className="lg:col-span-2 space-y-6">
          {/* Upload Card */}
          <div className="glass-card p-6">
            <h3 className="text-base font-bold text-slate-800 mb-4 flex items-center gap-2">
              <Upload size={18} className="text-sky-500" />
              Upload Clickstream Log
            </h3>
            
            <form onSubmit={handleUploadSubmit} className="space-y-4">
              <div 
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center transition-all cursor-pointer relative ${
                  dragActive ? 'border-sky-500 bg-sky-50/50' : 'border-slate-200 hover:border-slate-300 bg-slate-50/30'
                }`}
              >
                <input 
                  type="file" 
                  id="csv-file-input"
                  accept=".csv"
                  onChange={handleFileChange}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
                
                <FileText size={36} className={`mb-3 ${file ? 'text-sky-500' : 'text-slate-400'}`} />
                {file ? (
                  <div className="text-center">
                    <p className="text-sm font-semibold text-slate-800">{file.name}</p>
                    <p className="text-xs text-slate-500 mt-1">{(file.size / 1024).toFixed(1)} KB</p>
                  </div>
                ) : (
                  <div className="text-center">
                    <p className="text-sm font-semibold text-slate-700">Drag and drop your clickstream CSV here</p>
                    <p className="text-xs text-slate-400 mt-1">Or click to select a file from your device</p>
                  </div>
                )}
              </div>

              {/* Schema Details */}
              <div className="bg-slate-50 border border-slate-100 rounded-xl p-4">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <ShieldAlert size={12} className="text-amber-500" />
                  Required Schema Structure
                </p>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Your CSV must include the following header columns: 
                  <code className="bg-white border border-slate-200 rounded px-1 py-0.5 ml-1 font-mono text-[10px] text-slate-700">
                    event_id, session_id, timestamp, page_url, traffic_source, device_type
                  </code>
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={!file || loading}
                  className="flex-1 bg-sky-500 hover:bg-sky-600 text-white font-semibold py-2.5 px-4 rounded-xl text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {loading ? 'Uploading & Parsing...' : 'Import CSV Log'}
                </button>
                {file && (
                  <button
                    type="button"
                    onClick={() => setFile(null)}
                    className="border border-slate-200 hover:bg-slate-50 text-slate-600 font-semibold py-2.5 px-4 rounded-xl text-sm transition-colors"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Sandbox Mock Data Card */}
          <div className="glass-card p-6 bg-gradient-to-br from-white to-sky-50/10">
            <h3 className="text-base font-bold text-slate-800 mb-2 flex items-center gap-2">
              <Sparkles size={18} className="text-amber-500" />
              Sandbox Environment
            </h3>
            <p className="text-sm text-slate-500 mb-4 leading-relaxed">
              Don't have a dataset ready? Generate an instant simulated dataset representing a modern SaaS platform. 
              Produces 10,000+ realistic events, structured user journeys, device metrics, and conversions.
            </p>
            <button
              onClick={handleLoadMock}
              disabled={mockLoading || loading}
              className="bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2.5 px-4 rounded-xl text-sm transition-colors flex items-center justify-center gap-2"
            >
              {mockLoading ? 'Generating events...' : 'Load Simulated Dataset'}
            </button>
          </div>
        </div>

        {/* Right Column: Current Status & Data Controls */}
        <div className="space-y-6">
          {/* Status Panel */}
          <div className="glass-card p-6">
            <h3 className="text-base font-bold text-slate-800 mb-4 flex items-center gap-2">
              <Database size={18} className="text-sky-500" />
              Database Status
            </h3>

            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <span className="text-sm text-slate-500">Status</span>
                <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                  status.dataLoaded ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-500'
                }`}>
                  {status.dataLoaded ? 'ACTIVE DATASET' : 'NO DATA LOADED'}
                </span>
              </div>
              
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <span className="text-sm text-slate-500">Event Records</span>
                <span className="text-sm font-bold text-slate-800">{status.eventsCount?.toLocaleString() ?? 0}</span>
              </div>

              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <span className="text-sm text-slate-500">Sessions</span>
                <span className="text-sm font-bold text-slate-800">{status.sessionsCount?.toLocaleString() ?? 0}</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-500">Tracked URLs</span>
                <span className="text-sm font-bold text-slate-800">{status.pagesCount?.toLocaleString() ?? 0}</span>
              </div>
            </div>

            {status.dataLoaded && (
              <div className="mt-6 pt-6 border-t border-slate-100">
                <button
                  onClick={handleClearDatabase}
                  disabled={clearLoading}
                  className="w-full border border-red-200 hover:bg-red-50 text-red-500 font-semibold py-2 rounded-xl text-sm transition-colors flex items-center justify-center gap-2"
                >
                  <Trash2 size={14} />
                  Clear Loaded Data
                </button>
              </div>
            )}
          </div>

          {/* Feedback messages */}
          {uploadResult && (
            <div className={`p-4 rounded-xl border flex gap-3 ${
              uploadResult.success ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-800'
            }`}>
              {uploadResult.success ? (
                <CheckCircle2 size={20} className="text-emerald-500 shrink-0 mt-0.5" />
              ) : (
                <ShieldAlert size={20} className="text-red-500 shrink-0 mt-0.5" />
              )}
              <div>
                <p className="text-xs font-bold uppercase tracking-wider">
                  {uploadResult.success ? "Success" : "Error"}
                </p>
                <p className="text-sm mt-0.5 leading-relaxed">
                  {uploadResult.success ? uploadResult.message : uploadResult.error}
                </p>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
