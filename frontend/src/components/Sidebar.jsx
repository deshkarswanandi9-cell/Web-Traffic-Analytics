import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, FileText, GitBranch, Filter, Globe,
  Users, Sparkles, Upload, Download, BarChart3, Circle
} from 'lucide-react';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { to: '/pages', label: 'Pages', icon: FileText },
  { to: '/journey', label: 'Journey Map', icon: GitBranch },
  { to: '/funnel', label: 'Funnel Analysis', icon: Filter },
  { to: '/sources', label: 'Traffic Sources', icon: Globe },
  { to: '/audience', label: 'Audience', icon: Users },
  { to: '/ai-insights', label: 'AI Insights', icon: Sparkles },
  { to: '/upload', label: 'Upload Data', icon: Upload },
  { to: '/reports', label: 'Reports', icon: Download },
];

export default function Sidebar({ dataLoaded, eventsCount }) {
  return (
    <aside className="fixed left-0 top-0 h-screen w-[260px] flex flex-col z-50"
      style={{ background: '#0F172A', borderRight: '1px solid rgba(255,255,255,0.06)' }}>
      {/* Logo */}
      <div className="flex items-center gap-3 px-6 py-5 border-b border-white/5">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center"
          style={{ background: 'linear-gradient(135deg,#0EA5E9,#8B5CF6)' }}>
          <BarChart3 size={16} className="text-white" />
        </div>
        <div>
          <span className="text-white font-bold text-base tracking-tight">TrafficPulse</span>
          <p className="text-slate-500 text-[10px] font-medium mt-0.5">Analytics Platform</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-4 px-3">
        {NAV_ITEMS.map(({ to, label, icon: Icon, exact }) => (
          <NavLink
            key={to}
            to={to}
            end={exact}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg mb-0.5 text-sm font-medium transition-all duration-150 group ${
                isActive
                  ? 'bg-sky-500/15 text-white border-l-2 border-sky-500 pl-[10px]'
                  : 'text-slate-400 hover:text-white hover:bg-white/5 border-l-2 border-transparent'
              }`
            }
          >
            <Icon size={16} className="shrink-0" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Status Footer */}
      <div className="px-4 py-4 border-t border-white/5">
        <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg bg-white/5">
          <Circle
            size={8}
            className={dataLoaded ? 'text-emerald-400 fill-emerald-400' : 'text-red-400 fill-red-400'}
          />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-slate-300">
              {dataLoaded ? 'Data Loaded' : 'No Data'}
            </p>
            <p className="text-[11px] text-slate-500 truncate">
              {dataLoaded ? `${eventsCount?.toLocaleString()} events` : 'Upload or load sample'}
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}
