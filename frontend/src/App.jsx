import { useState, useEffect, useCallback } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import PagesAnalysis from './pages/PagesAnalysis';
import PageDetail from './pages/PageDetail';
import JourneyAnalysis from './pages/JourneyAnalysis';
import FunnelAnalysis from './pages/FunnelAnalysis';
import TrafficSources from './pages/TrafficSources';
import AudienceAnalysis from './pages/AudienceAnalysis';
import AIInsights from './pages/AIInsights';
import UploadData from './pages/UploadData';
import Reports from './pages/Reports';
import { checkStatus } from './utils/api';

export default function App() {
  const [status, setStatus] = useState({
    dataLoaded: false,
    eventsCount: 0,
    sessionsCount: 0,
    pagesCount: 0
  });

  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    source: 'All',
    device: 'All'
  });

  const loadStatus = useCallback(async () => {
    try {
      const res = await checkStatus();
      setStatus(res);
    } catch (err) {
      console.error("Failed to load backend status:", err);
    }
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Fixed Sidebar */}
      <Sidebar dataLoaded={status.dataLoaded} eventsCount={status.eventsCount} />

      {/* Main Content Area */}
      <main className="flex-1 pl-[260px] min-h-screen flex flex-col">
        <div className="flex-1 p-8 max-w-7xl w-full mx-auto">
          <Routes>
            <Route path="/" element={<Dashboard dateRange={filters} onDateRangeChange={setFilters} />} />
            <Route path="/pages" element={<PagesAnalysis />} />
            <Route path="/pages/*" element={<PageDetail />} />
            <Route path="/journey" element={<JourneyAnalysis filters={filters} onFiltersChange={setFilters} />} />
            <Route path="/funnel" element={<FunnelAnalysis filters={filters} onFiltersChange={setFilters} />} />
            <Route path="/sources" element={<TrafficSources filters={filters} onFiltersChange={setFilters} />} />
            <Route path="/audience" element={<AudienceAnalysis filters={filters} onFiltersChange={setFilters} />} />
            <Route path="/ai-insights" element={<AIInsights />} />
            <Route path="/upload" element={<UploadData status={status} onStatusChange={loadStatus} />} />
            <Route path="/reports" element={<Reports filters={filters} onFiltersChange={setFilters} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}
