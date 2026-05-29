const API_BASE = '/api';

async function request(path, options = {}) {
  try {
    const res = await fetch(`${API_BASE}${path}`, options);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  } catch (err) {
    console.error(`API error at ${path}:`, err);
    throw err;
  }
}

function buildQuery(params = {}) {
  const q = Object.entries(params)
    .filter(([, v]) => v !== null && v !== undefined && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&');
  return q ? `?${q}` : '';
}

export const checkStatus = () => request('/analytics/status');
export const fetchSummary = (params) => request(`/analytics/summary${buildQuery(params)}`);
export const fetchCharts = (params) => request(`/analytics/charts${buildQuery(params)}`);
export const fetchPages = (params) => request(`/analytics/pages${buildQuery(params)}`);
export const fetchPageDetail = (pageUrl, params) =>
  request(`/analytics/page${pageUrl}${buildQuery(params)}`);
export const fetchJourney = (params) => request(`/analytics/journey${buildQuery(params)}`);
export const fetchFunnel = (params) => request(`/analytics/funnel${buildQuery(params)}`);
export const fetchSources = (params) => request(`/analytics/sources${buildQuery(params)}`);
export const fetchSegments = (params) => request(`/analytics/segments${buildQuery(params)}`);
export const clearData = () => request('/analytics/clear', { method: 'POST' });
export const loadMockData = (sessions = 700) =>
  request('/analytics/mock', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessions }),
  });
export const uploadCSV = (file) => {
  const fd = new FormData();
  fd.append('file', file);
  return request('/analytics/upload', { method: 'POST', body: fd });
};
export const getGlobalInsights = (stats) =>
  request('/insights/global', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ stats }),
  });
export const getPageInsight = (page) =>
  request('/insights/page', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ page }),
  });
export const getSegmentInsight = (segmentName, metrics) =>
  request('/insights/segment', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ segmentName, metrics }),
  });
