import { useState, useRef, useCallback } from 'react';
import { ZoomIn, ZoomOut, RotateCcw, Target, TrendingDown } from 'lucide-react';

const NODE_W = 150;
const NODE_H = 60;
const COL_GAP = 200;
const ROW_GAP = 120;

function layoutNodes(nodes) {
  // Group by type for layered layout
  const order = { entry: 0, mid: 1, exit: 2, conversion: 3 };
  const groups = { 0: [], 1: [], 2: [], 3: [] };
  nodes.forEach(n => {
    const g = order[n.type] ?? 1;
    groups[g].push(n);
  });

  const positioned = {};
  let yOffset = 40;
  [0, 1, 2, 3].forEach(row => {
    const grp = groups[row];
    if (!grp.length) return;
    const totalW = grp.length * NODE_W + (grp.length - 1) * COL_GAP;
    let xStart = -totalW / 2;
    grp.forEach((n, i) => {
      positioned[n.id] = {
        ...n,
        x: xStart + i * (NODE_W + COL_GAP),
        y: yOffset,
      };
    });
    yOffset += ROW_GAP + NODE_H;
  });
  return positioned;
}

const NODE_COLORS = {
  entry: { fill: '#10B981', stroke: '#059669', text: '#fff' },
  exit: { fill: '#EF4444', stroke: '#DC2626', text: '#fff' },
  conversion: { fill: '#F59E0B', stroke: '#D97706', text: '#fff' },
  mid: { fill: '#0EA5E9', stroke: '#0284C7', text: '#fff' },
};

export default function JourneyMap({ nodes = [], edges = [], mostCommonConversionPath = [], mostCommonDropoffPath = [], loading = false }) {
  const [transform, setTransform] = useState({ x: 0, y: 0, scale: 1 });
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState(null);
  const [highlightMode, setHighlightMode] = useState(null); // 'conversion' | 'dropoff' | null
  const [tooltip, setTooltip] = useState(null);
  const svgRef = useRef();

  const positionedNodes = layoutNodes(nodes);

  // Compute SVG viewBox bounds
  const allNodes = Object.values(positionedNodes);
  const minX = allNodes.length ? Math.min(...allNodes.map(n => n.x)) - 40 : -400;
  const maxX = allNodes.length ? Math.max(...allNodes.map(n => n.x + NODE_W)) + 40 : 400;
  const minY = allNodes.length ? Math.min(...allNodes.map(n => n.y)) - 40 : -100;
  const maxY = allNodes.length ? Math.max(...allNodes.map(n => n.y + NODE_H)) + 60 : 500;
  const svgW = maxX - minX || 800;
  const svgH = maxY - minY || 600;

  const activePath = highlightMode === 'conversion' ? mostCommonConversionPath : highlightMode === 'dropoff' ? mostCommonDropoffPath : [];

  const isEdgeHighlighted = (edge) => {
    if (!activePath.length) return false;
    for (let i = 0; i < activePath.length - 1; i++) {
      if (activePath[i] === edge.source && activePath[i + 1] === edge.target) return true;
    }
    return false;
  };

  const isNodeHighlighted = (nodeId) => activePath.includes(nodeId);

  // Mouse handlers for pan
  const onMouseDown = useCallback((e) => {
    if (e.button !== 0) return;
    setDragging(true);
    setDragStart({ x: e.clientX - transform.x, y: e.clientY - transform.y });
  }, [transform]);

  const onMouseMove = useCallback((e) => {
    if (!dragging || !dragStart) return;
    setTransform(t => ({ ...t, x: e.clientX - dragStart.x, y: e.clientY - dragStart.y }));
  }, [dragging, dragStart]);

  const onMouseUp = () => setDragging(false);

  const onWheel = useCallback((e) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    setTransform(t => ({ ...t, scale: Math.max(0.3, Math.min(3, t.scale * delta)) }));
  }, []);

  if (loading) {
    return <div className="skeleton-loader rounded-xl" style={{ height: 500 }} />;
  }

  if (!nodes.length) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-slate-400">
        <GitBranchIcon />
        <p className="mt-3 text-sm">No journey data available</p>
      </div>
    );
  }

  return (
    <div className="relative">
      {/* Toolbar */}
      <div className="flex items-center gap-2 mb-3 flex-wrap">
        <button
          onClick={() => setHighlightMode(m => m === 'conversion' ? null : 'conversion')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
            highlightMode === 'conversion' ? 'bg-amber-500 text-white' : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
          }`}
        >
          <Target size={12} /> Most Common Conversion Path
        </button>
        <button
          onClick={() => setHighlightMode(m => m === 'dropoff' ? null : 'dropoff')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
            highlightMode === 'dropoff' ? 'bg-red-500 text-white' : 'bg-red-50 text-red-600 hover:bg-red-100'
          }`}
        >
          <TrendingDown size={12} /> Most Common Drop-off Path
        </button>
        <div className="flex items-center gap-1 ml-auto">
          <button onClick={() => setTransform(t => ({ ...t, scale: Math.min(3, t.scale * 1.2) }))}
            className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center transition-colors">
            <ZoomIn size={14} className="text-slate-600" />
          </button>
          <button onClick={() => setTransform(t => ({ ...t, scale: Math.max(0.3, t.scale * 0.8) }))}
            className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center transition-colors">
            <ZoomOut size={14} className="text-slate-600" />
          </button>
          <button onClick={() => setTransform({ x: 0, y: 0, scale: 1 })}
            className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center transition-colors">
            <RotateCcw size={14} className="text-slate-600" />
          </button>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-3 ml-2 text-xs text-slate-500">
          {[['Entry','#10B981'], ['Mid','#0EA5E9'], ['Exit','#EF4444'], ['Conversion','#F59E0B']].map(([l,c]) => (
            <span key={l} className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ background: c }} />
              {l}
            </span>
          ))}
        </div>
      </div>

      {/* Canvas */}
      <div
        className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50/50 cursor-grab active:cursor-grabbing"
        style={{ height: 500 }}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
        onWheel={onWheel}
      >
        <svg
          ref={svgRef}
          width="100%"
          height="100%"
          style={{ userSelect: 'none' }}
        >
          <defs>
            <marker id="arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
              <path d="M0,0 L0,6 L8,3 z" fill="#94A3B8" />
            </marker>
            <marker id="arrow-gold" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
              <path d="M0,0 L0,6 L8,3 z" fill="#F59E0B" />
            </marker>
            <marker id="arrow-red" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
              <path d="M0,0 L0,6 L8,3 z" fill="#EF4444" />
            </marker>
            <filter id="glow">
              <feGaussianBlur stdDeviation="3" result="coloredBlur" />
              <feMerge><feMergeNode in="coloredBlur" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>

          <g transform={`translate(${transform.x + 400} ${transform.y + 60}) scale(${transform.scale})`}>
            {/* Edges */}
            {edges.map(edge => {
              const src = positionedNodes[edge.source];
              const tgt = positionedNodes[edge.target];
              if (!src || !tgt) return null;

              const x1 = src.x + NODE_W / 2;
              const y1 = src.y + NODE_H;
              const x2 = tgt.x + NODE_W / 2;
              const y2 = tgt.y;
              const cx = (x1 + x2) / 2;
              const cy1 = y1 + 30;
              const cy2 = y2 - 30;

              const highlighted = isEdgeHighlighted(edge);
              const edgeColor = highlightMode === 'conversion' && highlighted ? '#F59E0B'
                : highlightMode === 'dropoff' && highlighted ? '#EF4444'
                : '#CBD5E1';
              const strokeW = Math.max(1, Math.min(6, edge.value / 10));
              const markerId = highlightMode === 'conversion' && highlighted ? 'arrow-gold'
                : highlightMode === 'dropoff' && highlighted ? 'arrow-red'
                : 'arrow';

              return (
                <g key={edge.id}>
                  <path
                    d={`M${x1},${y1} C${x1},${cy1} ${x2},${cy2} ${x2},${y2}`}
                    fill="none"
                    stroke={edgeColor}
                    strokeWidth={highlighted ? strokeW + 2 : strokeW}
                    markerEnd={`url(#${markerId})`}
                    opacity={highlightMode && !highlighted ? 0.2 : 0.8}
                    filter={highlighted ? 'url(#glow)' : undefined}
                  />
                  {edge.percentage > 0 && (
                    <text
                      x={cx} y={(y1 + y2) / 2}
                      textAnchor="middle"
                      fontSize="9"
                      fill={highlighted ? edgeColor : '#94A3B8'}
                      fontWeight={highlighted ? 'bold' : 'normal'}
                    >
                      {edge.percentage}%
                    </text>
                  )}
                </g>
              );
            })}

            {/* Nodes */}
            {Object.values(positionedNodes).map(node => {
              const colors = NODE_COLORS[node.type] || NODE_COLORS.mid;
              const highlighted = isNodeHighlighted(node.id);
              const maxViews = Math.max(...nodes.map(n => n.views), 1);
              const scaleW = NODE_W * (0.8 + 0.4 * (node.views / maxViews));
              const xOffset = (scaleW - NODE_W) / 2;

              return (
                <g key={node.id}
                  transform={`translate(${node.x - xOffset},${node.y})`}
                  onMouseEnter={(e) => setTooltip({ node, x: e.clientX, y: e.clientY })}
                  onMouseLeave={() => setTooltip(null)}
                  style={{ cursor: 'pointer' }}
                  opacity={highlightMode && !highlighted ? 0.3 : 1}
                  filter={highlighted ? 'url(#glow)' : undefined}
                >
                  <rect
                    width={scaleW} height={NODE_H}
                    rx="10" ry="10"
                    fill={colors.fill}
                    stroke={highlighted ? '#fff' : colors.stroke}
                    strokeWidth={highlighted ? 2.5 : 1}
                  />
                  <text x={scaleW / 2} y={NODE_H / 2 - 6} textAnchor="middle" fontSize="11" fontWeight="bold" fill={colors.text}>
                    {node.title.length > 18 ? node.title.slice(0, 18) + '…' : node.title}
                  </text>
                  <text x={scaleW / 2} y={NODE_H / 2 + 10} textAnchor="middle" fontSize="10" fill={colors.text} opacity="0.85">
                    {node.views.toLocaleString()} views
                  </text>
                </g>
              );
            })}
          </g>
        </svg>

        {/* Tooltip */}
        {tooltip && (
          <div
            className="absolute z-20 bg-slate-900 text-white text-xs rounded-xl p-3 shadow-xl pointer-events-none"
            style={{ left: tooltip.x + 12, top: tooltip.y - 60 }}
          >
            <p className="font-bold mb-1">{tooltip.node.title}</p>
            <p className="text-slate-300">{tooltip.node.id}</p>
            <div className="mt-1.5 grid grid-cols-2 gap-x-4 gap-y-0.5 text-slate-300">
              <span>Views: <strong className="text-white">{tooltip.node.views.toLocaleString()}</strong></span>
              <span>Entries: <strong className="text-white">{tooltip.node.entries}</strong></span>
              <span>Exits: <strong className="text-white">{tooltip.node.exits}</strong></span>
              <span>Conversions: <strong className="text-amber-400">{tooltip.node.conversions}</strong></span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function GitBranchIcon() {
  return (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="6" y1="3" x2="6" y2="15"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><circle cx="6" cy="6" r="3"/>
      <path d="M18 9a9 9 0 0 1-9 9"/>
    </svg>
  );
}
