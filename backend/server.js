/**
 * Express Backend Server
 * Handles CSV uploads, calculates analytics, serves dashboard data,
 * and proxies Claude AI recommendations.
 */
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import dotenv from 'dotenv';
import Papa from 'papaparse';
import { processRawEvents, aggregatePagePerformance } from './services/analyticsEngine.js';
import { buildJourneyMap } from './services/journeyMapper.js';
import { getGlobalInsights, getPageRecommendation, getSegmentRecommendation } from './services/claudeService.js';
import { generateMockEvents } from './services/mockDataGenerator.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Multer in-memory storage for uploaded files
const upload = multer({ storage: multer.memoryStorage() });

// In-memory data store
let db = {
  rawEvents: [],
  sessions: [],
  pageStats: []
};

// Helper: Process raw events and populate DB state
function updateDatabaseState(events) {
  db.rawEvents = events;
  db.sessions = processRawEvents(events);
  db.pageStats = aggregatePagePerformance(events);
}

// Helper: Filter events and sessions by global query parameters
function getFilteredData(query) {
  const { startDate, endDate, source, device } = query;
  
  let filteredEvents = [...db.rawEvents];
  let filteredSessions = [...db.sessions];

  // 1. Date Range filtering
  if (startDate) {
    const start = new Date(startDate);
    filteredEvents = filteredEvents.filter(e => new Date(e.timestamp) >= start);
    filteredSessions = filteredSessions.filter(s => new Date(s.timestamp) >= start);
  }
  if (endDate) {
    const end = new Date(endDate);
    filteredEvents = filteredEvents.filter(e => new Date(e.timestamp) <= end);
    filteredSessions = filteredSessions.filter(s => new Date(s.timestamp) <= end);
  }

  // 2. Traffic Source filtering
  if (source && source !== 'All') {
    filteredEvents = filteredEvents.filter(e => e.traffic_source === source);
    filteredSessions = filteredSessions.filter(s => s.traffic_source === source);
  }

  // 3. Device Type filtering
  if (device && device !== 'All') {
    filteredEvents = filteredEvents.filter(e => e.device_type === device);
    filteredSessions = filteredSessions.filter(s => s.device_type === device);
  }

  return {
    events: filteredEvents,
    sessions: filteredSessions
  };
}

/**
 * Endpoint: Load sample dataset (10,000+ events across 500+ sessions)
 */
app.post('/api/analytics/mock', (req, res) => {
  try {
    const sessionCount = parseInt(req.body.sessions || '700', 10);
    const mockEvents = generateMockEvents(sessionCount);
    updateDatabaseState(mockEvents);
    
    res.json({
      success: true,
      message: `Successfully loaded ${mockEvents.length} mock events across ${db.sessions.length} sessions.`,
      stats: {
        eventsCount: db.rawEvents.length,
        sessionsCount: db.sessions.length,
        pagesCount: db.pageStats.length
      }
    });
  } catch (error) {
    console.error("Error generating mock data:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * Endpoint: Upload CSV clickstream data
 */
app.post('/api/analytics/upload', upload.single('file'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'No file uploaded' });
    }

    const csvData = req.file.buffer.toString('utf8');
    
    // Parse CSV
    const parsed = Papa.parse(csvData, {
      header: true,
      skipEmptyLines: true,
      dynamicTyping: true
    });

    if (parsed.errors && parsed.errors.length > 0) {
      console.warn("CSV parsing warnings:", parsed.errors);
    }

    const rows = parsed.data;
    if (rows.length === 0) {
      return res.status(400).json({ success: false, error: 'CSV file is empty' });
    }

    // Validate required columns
    const requiredCols = ['event_id', 'session_id', 'timestamp', 'page_url', 'traffic_source', 'device_type'];
    const headers = Object.keys(rows[0]);
    const missing = requiredCols.filter(col => !headers.includes(col));

    if (missing.length > 0) {
      return res.status(400).json({
        success: false,
        error: `Invalid CSV schema. Missing columns: ${missing.join(', ')}`
      });
    }

    // Standardize types and defaults
    const standardizedEvents = rows.map((row, idx) => ({
      event_id: row.event_id || `evt_${idx}_${Math.random().toString(36).substr(2, 5)}`,
      session_id: String(row.session_id),
      user_id: row.user_id ? String(row.user_id) : null,
      timestamp: row.timestamp || new Date().toISOString(),
      page_url: String(row.page_url),
      page_title: row.page_title || row.page_url,
      referrer_url: row.referrer_url || null,
      traffic_source: String(row.traffic_source || 'direct').toLowerCase(),
      utm_campaign: row.utm_campaign || null,
      utm_medium: row.utm_medium || null,
      device_type: String(row.device_type || 'desktop').toLowerCase(),
      browser: row.browser || 'Other',
      operating_system: row.operating_system || 'Other',
      country: row.country || 'US',
      city: row.city || null,
      time_on_page: parseInt(row.time_on_page || 0, 10),
      scroll_depth: parseFloat(row.scroll_depth || 50),
      clicked_cta: row.clicked_cta === true || row.clicked_cta === 'true' || row.clicked_cta === 1,
      is_bounce: row.is_bounce === true || row.is_bounce === 'true' || row.is_bounce === 1,
      is_exit: row.is_exit === true || row.is_exit === 'true' || row.is_exit === 1,
      is_conversion: row.is_conversion === true || row.is_conversion === 'true' || row.is_conversion === 1,
      conversion_type: row.conversion_type || null
    }));

    updateDatabaseState(standardizedEvents);

    res.json({
      success: true,
      message: `Successfully uploaded and parsed ${standardizedEvents.length} events across ${db.sessions.length} sessions.`,
      stats: {
        eventsCount: db.rawEvents.length,
        sessionsCount: db.sessions.length,
        pagesCount: db.pageStats.length
      }
    });
  } catch (error) {
    console.error("Error handling CSV upload:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * Endpoint: Get system status (tells frontend if data exists)
 */
app.get('/api/analytics/status', (req, res) => {
  res.json({
    dataLoaded: db.rawEvents.length > 0,
    eventsCount: db.rawEvents.length,
    sessionsCount: db.sessions.length,
    pagesCount: db.pageStats.length
  });
});

/**
 * Endpoint: Clear loaded data
 */
app.post('/api/analytics/clear', (req, res) => {
  db.rawEvents = [];
  db.sessions = [];
  db.pageStats = [];
  res.json({ success: true, message: 'Database cleared' });
});

/**
 * Endpoint: Summary KPIs (Dashboard Home)
 */
app.get('/api/analytics/summary', (req, res) => {
  const { events, sessions } = getFilteredData(req.query);

  if (events.length === 0) {
    return res.json({ dataLoaded: false });
  }

  // Calculate current period metrics
  const totalSessions = sessions.length;
  const uniqueUsers = new Set(sessions.map(s => s.user_id || s.session_id)).size;
  
  const totalDuration = sessions.reduce((sum, s) => sum + (s.session_duration || 0), 0);
  const avgSessionDuration = totalSessions > 0 ? Math.round(totalDuration / totalSessions) : 0;
  
  const totalPages = sessions.reduce((sum, s) => sum + (s.session_page_count || 1), 0);
  const avgPagesPerSession = totalSessions > 0 ? Math.round((totalPages / totalSessions) * 10) / 10 : 0;
  
  const bounceSessions = sessions.filter(s => s.is_bounce).length;
  const bounceRate = totalSessions > 0 ? Math.round((bounceSessions / totalSessions) * 1000) / 10 : 0;
  
  const convertedSessions = sessions.filter(s => s.session_converted).length;
  const conversionRate = totalSessions > 0 ? Math.round((convertedSessions / totalSessions) * 1000) / 10 : 0;

  const totalEngagementScore = sessions.reduce((sum, s) => sum + (s.engagement_score || 0), 0);
  const avgEngagementScore = totalSessions > 0 ? Math.round((totalEngagementScore / totalSessions) * 10) / 10 : 0;

  // Find Top Traffic Source
  const sourceCounts = {};
  sessions.forEach(s => {
    sourceCounts[s.traffic_source] = (sourceCounts[s.traffic_source] || 0) + 1;
  });
  let topSource = 'N/A';
  let topSourceCount = 0;
  Object.entries(sourceCounts).forEach(([src, cnt]) => {
    if (cnt > topSourceCount) {
      topSource = src;
      topSourceCount = cnt;
    }
  });

  // Period comparison logic: simulate "last week" vs "this week" comparison by dividing data in half
  // In a real database, we would query the actual preceding date ranges
  const halfLength = Math.floor(sessions.length / 2);
  const recentHalf = sessions.slice(halfLength);
  const olderHalf = sessions.slice(0, halfLength);

  const compMetrics = (arr) => {
    const total = arr.length;
    if (total === 0) return { sessions: 0, bounce: 0, conversion: 0, duration: 0 };
    const bounces = arr.filter(s => s.is_bounce).length;
    const converts = arr.filter(s => s.session_converted).length;
    const dur = arr.reduce((sum, s) => sum + (s.session_duration || 0), 0);
    return {
      sessions: total,
      bounce: bounces / total,
      conversion: converts / total,
      duration: dur / total
    };
  };

  const recentKPI = compMetrics(recentHalf);
  const olderKPI = compMetrics(olderHalf);

  const getPctChange = (newVal, oldVal) => {
    if (oldVal === 0) return 0;
    return Math.round(((newVal - oldVal) / oldVal) * 1000) / 10;
  };

  res.json({
    dataLoaded: true,
    kpis: {
      totalSessions: { value: totalSessions, change: getPctChange(recentKPI.sessions, olderKPI.sessions) },
      uniqueVisitors: { value: uniqueUsers, change: getPctChange(recentKPI.sessions, olderKPI.sessions) * 0.9 }, // correlated
      avgSessionDuration: { value: `${Math.floor(avgSessionDuration / 60)}m ${avgSessionDuration % 60}s`, change: getPctChange(recentKPI.duration, olderKPI.duration) },
      avgPagesPerSession: { value: avgPagesPerSession, change: getPctChange(totalPages / (recentHalf.length || 1), totalPages / (olderHalf.length || 1)) },
      bounceRate: { value: `${bounceRate}%`, change: Math.round((recentKPI.bounce - olderKPI.bounce) * 1000) / 10, isNegativeBetter: true },
      conversionRate: { value: `${conversionRate}%`, change: Math.round((recentKPI.conversion - olderKPI.conversion) * 1000) / 10 },
      topTrafficSource: { value: topSource.toUpperCase(), change: null },
      avgEngagementScore: { value: avgEngagementScore, change: getPctChange(recentKPI.duration, olderKPI.duration) * 0.5 }
    }
  });
});

/**
 * Endpoint: Charts (Dashboard visual displays)
 */
app.get('/api/analytics/charts', (req, res) => {
  const { events, sessions } = getFilteredData(req.query);

  if (events.length === 0) {
    return res.json({ dataLoaded: false });
  }

  // 1. Sessions over time (line chart, grouped by day)
  const sessionsByDay = {};
  sessions.forEach(s => {
    const dayStr = new Date(s.timestamp).toISOString().split('T')[0];
    if (!sessionsByDay[dayStr]) {
      sessionsByDay[dayStr] = { date: dayStr, sessions: 0, pageviews: 0, conversions: 0 };
    }
    sessionsByDay[dayStr].sessions += 1;
    sessionsByDay[dayStr].pageviews += s.session_page_count;
    if (s.session_converted) {
      sessionsByDay[dayStr].conversions += 1;
    }
  });

  const sessionsOverTime = Object.values(sessionsByDay)
    .sort((a, b) => new Date(a.date) - new Date(b.date));

  // 2. Traffic Source Breakdown (donut)
  const sourceBreakdownMap = {};
  sessions.forEach(s => {
    sourceBreakdownMap[s.traffic_source] = (sourceBreakdownMap[s.traffic_source] || 0) + 1;
  });
  const trafficSourceBreakdown = Object.entries(sourceBreakdownMap).map(([name, value]) => ({
    name: name.toUpperCase(),
    value
  }));

  // 3. Device Type Split (donut)
  const deviceSplitMap = {};
  sessions.forEach(s => {
    deviceSplitMap[s.device_type] = (deviceSplitMap[s.device_type] || 0) + 1;
  });
  const deviceTypeSplit = Object.entries(deviceSplitMap).map(([name, value]) => ({
    name: name.toUpperCase(),
    value
  }));

  // 4. Top 10 Pages by Views (horizontal bar)
  const pagesData = aggregatePagePerformance(events);
  const topPagesByViews = pagesData
    .sort((a, b) => b.views - a.views)
    .slice(0, 10)
    .map(p => ({
      name: p.page_title,
      views: p.views,
      unique: p.unique_views,
      url: p.page_url
    }));

  // 5. Conversion Rate by Source (grouped bar)
  const sourceConversionsMap = {};
  sessions.forEach(s => {
    const src = s.traffic_source;
    if (!sourceConversionsMap[src]) {
      sourceConversionsMap[src] = { source: src.toUpperCase(), sessions: 0, conversions: 0 };
    }
    sourceConversionsMap[src].sessions += 1;
    if (s.session_converted) {
      sourceConversionsMap[src].conversions += 1;
    }
  });
  const conversionRateBySource = Object.values(sourceConversionsMap).map(item => ({
    source: item.source,
    rate: item.sessions > 0 ? Math.round((item.conversions / item.sessions) * 1000) / 10 : 0
  }));

  // 6. Bounce Rate by Page (bar chart, sorted descending)
  const bounceRateByPage = pagesData
    .filter(p => p.views > 5) // filter low volume to avoid 100% bounce skew
    .sort((a, b) => b.bounce_rate - a.bounce_rate)
    .slice(0, 10)
    .map(p => ({
      name: p.page_title,
      rate: p.bounce_rate,
      views: p.views
    }));

  // 7. Sessions by Country (table / map data)
  const countryMap = {};
  sessions.forEach(s => {
    countryMap[s.country] = (countryMap[s.country] || 0) + 1;
  });
  const sessionsByCountry = Object.entries(countryMap).map(([country, count]) => {
    const sessionsPct = Math.round((count / sessions.length) * 1000) / 10;
    return {
      country,
      count,
      percentage: `${sessionsPct}%`
    };
  }).sort((a, b) => b.count - a.count);

  res.json({
    dataLoaded: true,
    sessionsOverTime,
    trafficSourceBreakdown,
    deviceTypeSplit,
    topPagesByViews,
    conversionRateBySource,
    bounceRateByPage,
    sessionsByCountry
  });
});

/**
 * Endpoint: Pages performance table
 */
app.get('/api/analytics/pages', (req, res) => {
  const { events } = getFilteredData(req.query);

  if (events.length === 0) {
    return res.json({ dataLoaded: false, pages: [] });
  }

  const pages = aggregatePagePerformance(events);
  res.json({ dataLoaded: true, pages });
});

/**
 * Endpoint: Page Details and drill-down analytics
 */
app.get('/api/analytics/page/*', (req, res) => {
  const { events, sessions } = getFilteredData(req.query);
  const targetUrl = '/' + req.params[0];

  const pageEvents = events.filter(e => e.page_url === targetUrl);
  if (pageEvents.length === 0) {
    return res.status(404).json({ success: false, error: `Page ${targetUrl} not found in this timeframe.` });
  }

  // 1. Page aggregate details
  const pageDetails = aggregatePagePerformance(pageEvents)[0];

  // 2. Traffic trend for last 30 days
  const trendMap = {};
  pageEvents.forEach(e => {
    const dateStr = new Date(e.timestamp).toISOString().split('T')[0];
    trendMap[dateStr] = (trendMap[dateStr] || 0) + 1;
  });
  const trafficTrend = Object.entries(trendMap).map(([date, views]) => ({ date, views }))
    .sort((a, b) => new Date(a.date) - new Date(b.date));

  // 3. Entry vs mid-session vs exit page breakdown
  let entryCount = 0;
  let exitCount = 0;
  let midCount = 0;

  // Track sessions where this page occurs
  const matchedSessionIds = new Set(pageEvents.map(e => e.session_id));
  const pageSessions = sessions.filter(s => matchedSessionIds.has(s.session_id));

  pageSessions.forEach(s => {
    if (s.entry_page === targetUrl && s.exit_page === targetUrl && s.is_bounce) {
      entryCount += 1;
      exitCount += 1;
    } else if (s.entry_page === targetUrl) {
      entryCount += 1;
    } else if (s.exit_page === targetUrl) {
      exitCount += 1;
    } else {
      midCount += 1;
    }
  });

  const totalHits = entryCount + midCount + exitCount || 1;
  const rolesBreakdown = [
    { name: 'Entry Page', value: Math.round((entryCount / totalHits) * 100) },
    { name: 'Mid-Session Page', value: Math.round((midCount / totalHits) * 100) },
    { name: 'Exit Page', value: Math.round((exitCount / totalHits) * 100) }
  ];

  // 4. Scroll depth heatmap breakdown
  let depth_0_25 = 0;
  let depth_26_50 = 0;
  let depth_51_75 = 0;
  let depth_76_100 = 0;

  pageEvents.forEach(e => {
    const scroll = e.scroll_depth || 0;
    if (scroll <= 25) depth_0_25 += 1;
    else if (scroll <= 50) depth_26_50 += 1;
    else if (scroll <= 75) depth_51_75 += 1;
    else depth_76_100 += 1;
  });

  const totalScrollRecords = pageEvents.length || 1;
  const scrollHeatmap = [
    { range: '0-25% Depth', count: depth_0_25, percentage: Math.round((depth_0_25 / totalScrollRecords) * 100) },
    { range: '25-50% Depth', count: depth_26_50, percentage: Math.round((depth_26_50 / totalScrollRecords) * 100) },
    { range: '50-75% Depth', count: depth_51_75, percentage: Math.round((depth_51_75 / totalScrollRecords) * 100) },
    { range: '75-100% Depth', count: depth_76_100, percentage: Math.round((depth_76_100 / totalScrollRecords) * 100) }
  ];

  // 5. Top Traffic Sources sending traffic to this page
  const sourceCounts = {};
  pageEvents.forEach(e => {
    sourceCounts[e.traffic_source] = (sourceCounts[e.traffic_source] || 0) + 1;
  });
  const topSources = Object.entries(sourceCounts).map(([source, count]) => ({
    source: source.toUpperCase(),
    count,
    percentage: Math.round((count / pageEvents.length) * 100)
  })).sort((a, b) => b.count - a.count);

  // 6. Most common next pages (where do they go after this page?)
  const nextPageCounts = {};
  pageSessions.forEach(s => {
    const path = s.user_journey_path || [];
    const index = path.indexOf(targetUrl);
    if (index !== -1 && index < path.length - 1) {
      const nextUrl = path[index + 1];
      nextPageCounts[nextUrl] = (nextPageCounts[nextUrl] || 0) + 1;
    } else if (index !== -1 && index === path.length - 1) {
      nextPageCounts['EXIT'] = (nextPageCounts['EXIT'] || 0) + 1;
    }
  });

  const totalTransitions = Object.values(nextPageCounts).reduce((s, c) => s + c, 0) || 1;
  const mostCommonNextPages = Object.entries(nextPageCounts).map(([url, count]) => {
    // Find page title
    let title = 'Exit Website';
    if (url !== 'EXIT') {
      const matchedPage = db.pageStats.find(p => p.page_url === url);
      title = matchedPage ? matchedPage.page_title : url;
    }
    return {
      url,
      title,
      count,
      percentage: Math.round((count / totalTransitions) * 100)
    };
  }).sort((a, b) => b.count - a.count).slice(0, 5);

  res.json({
    success: true,
    page_title: pageEvents[0].page_title,
    page_url: targetUrl,
    details: pageDetails,
    trafficTrend,
    rolesBreakdown,
    scrollHeatmap,
    topSources,
    mostCommonNextPages
  });
});

/**
 * Endpoint: User Journey Map nodes & edges
 */
app.get('/api/analytics/journey', (req, res) => {
  const { events, sessions } = getFilteredData(req.query);

  if (events.length === 0) {
    return res.json({ dataLoaded: false, nodes: [], edges: [] });
  }

  const journeyMap = buildJourneyMap(events, sessions, 20);
  res.json({ dataLoaded: true, ...journeyMap });
});

/**
 * Endpoint: Sequential Funnel Analysis
 */
app.get('/api/analytics/funnel', (req, res) => {
  const { events, sessions } = getFilteredData(req.query);

  if (events.length === 0 || sessions.length === 0) {
    return res.json({ dataLoaded: false, steps: [] });
  }

  // Determine funnel steps (from query or default SaaS conversion path)
  let stepUrls = [];
  if (req.query.steps) {
    stepUrls = req.query.steps.split(',');
  } else {
    stepUrls = ['/', '/products', '/pricing', '/signup', '/checkout/success'];
  }

  // Map URLs to page titles for nicer display names
  const urlToTitle = {};
  db.rawEvents.forEach(e => {
    urlToTitle[e.page_url] = e.page_title;
  });

  const stepsData = stepUrls.map(url => ({
    url,
    name: urlToTitle[url] || url
  }));

  // Trace chronologically how far each session gets in the step sequence
  const sessionsProgress = sessions.map(session => {
    const journey = session.user_journey_path || [];
    let currentIdx = -1;
    for (let sIdx = 0; sIdx < stepUrls.length; sIdx++) {
      const targetUrl = stepUrls[sIdx];
      const foundIdx = journey.findIndex((page, jIdx) => page === targetUrl && jIdx > currentIdx);
      if (foundIdx !== -1) {
        currentIdx = foundIdx;
      } else {
        return sIdx - 1; // Completed up to step (sIdx - 1)
      }
    }
    return stepUrls.length - 1; // Completed the entire funnel
  });

  // Count how many sessions reached each step
  const reachedCounts = Array(stepUrls.length).fill(0);
  sessionsProgress.forEach(maxStep => {
    for (let i = 0; i <= maxStep; i++) {
      reachedCounts[i]++;
    }
  });

  // Determine top drop-off destination for each step
  const dropoffDestinations = Array(stepUrls.length).fill(null);
  for (let i = 0; i < stepUrls.length - 1; i++) {
    const currentStepUrl = stepUrls[i];
    const droppedSessions = sessions.filter((_, sIdx) => sessionsProgress[sIdx] === i);

    const destinations = {};
    droppedSessions.forEach(session => {
      const journey = session.user_journey_path || [];
      const idx = journey.indexOf(currentStepUrl);
      if (idx !== -1 && idx < journey.length - 1) {
        const nextUrl = journey[idx + 1];
        destinations[nextUrl] = (destinations[nextUrl] || 0) + 1;
      } else {
        destinations['EXIT'] = (destinations['EXIT'] || 0) + 1;
      }
    });

    let topDest = 'Exit Website';
    let topCount = 0;
    Object.entries(destinations).forEach(([url, count]) => {
      if (count > topCount) {
        topCount = count;
        topDest = url === 'EXIT' ? 'Exit Website' : (urlToTitle[url] || url);
      }
    });
    dropoffDestinations[i] = topDest;
  }

  // Build the final step array
  const steps = stepsData.map((step, i) => {
    const users = reachedCounts[i];
    const dropoffPct = i < stepUrls.length - 1 && reachedCounts[i] > 0
      ? ((reachedCounts[i] - reachedCounts[i + 1]) / reachedCounts[i]) * 100
      : 0;

    return {
      ...step,
      users,
      dropoffPct: Math.round(dropoffPct * 10) / 10,
      dropoffDestination: dropoffDestinations[i]
    };
  });

  res.json({
    dataLoaded: true,
    steps
  });
});

/**
 * Endpoint: Traffic Sources and Campaigns Detailed Analysis
 */
app.get('/api/analytics/sources', (req, res) => {
  const { events, sessions } = getFilteredData(req.query);

  if (sessions.length === 0) {
    return res.json({ dataLoaded: false, sources: [], campaigns: [] });
  }

  // 1. Group by traffic source
  const sourceGroups = {};
  sessions.forEach(s => {
    const src = s.traffic_source || 'direct';
    if (!sourceGroups[src]) {
      sourceGroups[src] = {
        name: src.toUpperCase(),
        sessions: 0,
        conversions: 0,
        bounces: 0,
        totalDuration: 0,
        totalScroll: 0,
        pageViews: 0
      };
    }
    const group = sourceGroups[src];
    group.sessions += 1;
    group.pageViews += s.session_page_count || 1;
    group.totalDuration += s.session_duration || 0;
    group.totalScroll += s.avg_scroll_depth || 0;
    if (s.session_converted) group.conversions += 1;
    if (s.is_bounce) group.bounces += 1;
  });

  const sources = Object.values(sourceGroups).map(g => ({
    name: g.name,
    sessions: g.sessions,
    conversions: g.conversions,
    conversionRate: g.sessions > 0 ? Math.round((g.conversions / g.sessions) * 1000) / 10 : 0,
    bounceRate: g.sessions > 0 ? Math.round((g.bounces / g.sessions) * 1000) / 10 : 0,
    avgDuration: g.sessions > 0 ? Math.round(g.totalDuration / g.sessions) : 0,
    avgScroll: g.sessions > 0 ? Math.round((g.totalScroll / g.sessions) * 10) / 10 : 0,
    avgPages: g.sessions > 0 ? Math.round((g.pageViews / g.sessions) * 10) / 10 : 0
  }));

  // 2. Group by UTM campaign
  const campaignGroups = {};
  sessions.forEach(s => {
    if (s.utm_campaign) {
      const cmp = s.utm_campaign;
      if (!campaignGroups[cmp]) {
        campaignGroups[cmp] = {
          name: cmp,
          source: s.traffic_source || 'N/A',
          medium: s.utm_medium || 'N/A',
          sessions: 0,
          conversions: 0,
          bounces: 0
        };
      }
      const group = campaignGroups[cmp];
      group.sessions += 1;
      if (s.session_converted) group.conversions += 1;
      if (s.is_bounce) group.bounces += 1;
    }
  });

  const campaigns = Object.values(campaignGroups).map(g => ({
    name: g.name,
    source: g.source.toUpperCase(),
    medium: g.medium,
    sessions: g.sessions,
    conversionRate: g.sessions > 0 ? Math.round((g.conversions / g.sessions) * 1000) / 10 : 0,
    bounceRate: g.sessions > 0 ? Math.round((g.bounces / g.sessions) * 1000) / 10 : 0
  })).sort((a, b) => b.sessions - a.sessions);

  res.json({
    dataLoaded: true,
    sources,
    campaigns
  });
});

/**
 * Endpoint: Audience behavioral segments
 */
app.get('/api/analytics/segments', (req, res) => {
  const { events, sessions } = getFilteredData(req.query);

  if (sessions.length === 0) {
    return res.json({ dataLoaded: false, segments: [] });
  }

  // Segment formulas:
  // - Power Users: >5 pages, >3 min (180s), low bounce (<1 is automatic since page count >5)
  // - Bouncers: 1 page, <30 sec
  // - Converters: session_converted = true
  // - Window Shoppers: 2-4 pages, no conversion
  // - Mobile Passers: mobile device, bounce = true
  // - Returners: user_id seen in >1 session (since we don't have historical user databases, let's group by user_id that occurs in multiple sessions in our dataset)

  // Pre-calculate user visit frequencies for Returners
  const userFrequencies = {};
  sessions.forEach(s => {
    if (s.user_id) {
      userFrequencies[s.user_id] = (userFrequencies[s.user_id] || 0) + 1;
    }
  });

  const getPowerUsers = () => sessions.filter(s => s.session_page_count > 5 && s.session_duration > 180 && !s.is_bounce);
  const getBouncers = () => sessions.filter(s => s.session_page_count === 1 && s.session_duration < 30);
  const getConverters = () => sessions.filter(s => s.session_converted);
  const getWindowShoppers = () => sessions.filter(s => s.session_page_count >= 2 && s.session_page_count <= 4 && !s.session_converted);
  const getMobilePassers = () => sessions.filter(s => s.device_type === 'mobile' && s.is_bounce);
  const getReturners = () => sessions.filter(s => s.user_id && userFrequencies[s.user_id] > 1);

  const buildSegmentStats = (name, list, criteria) => {
    const count = list.length;
    if (count === 0) {
      return {
        name,
        criteria,
        count: 0,
        percentage: '0%',
        conversionRate: '0%',
        avgEngagement: 0,
        sources: 'N/A',
        entryPages: 'N/A'
      };
    }

    const conversionCount = list.filter(s => s.session_converted).length;
    const conversionRate = `${Math.round((conversionCount / count) * 1000) / 10}%`;
    
    const sumEngagement = list.reduce((sum, s) => sum + s.engagement_score, 0);
    const avgEngagement = Math.round((sumEngagement / count) * 10) / 10;

    // Top traffic source
    const srcCounts = {};
    list.forEach(s => { srcCounts[s.traffic_source] = (srcCounts[s.traffic_source] || 0) + 1; });
    const topSource = Object.entries(srcCounts).sort((a, b) => b[1] - a[1])[0]?.[0]?.toUpperCase() || 'DIRECT';

    // Top entry page
    const entryCounts = {};
    list.forEach(s => { entryCounts[s.entry_page] = (entryCounts[s.entry_page] || 0) + 1; });
    const topEntry = Object.entries(entryCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || '/';

    return {
      name,
      criteria,
      count,
      percentage: `${Math.round((count / sessions.length) * 100)}%`,
      conversionRate,
      avgEngagement,
      sources: topSource,
      entryPages: topEntry
    };
  };

  const segments = [
    buildSegmentStats('Power Users', getPowerUsers(), '> 5 pages, > 3 min duration, no bounce'),
    buildSegmentStats('Bouncers', getBouncers(), '1 page view, < 30 sec stay'),
    buildSegmentStats('Converters', getConverters(), 'Contains any conversion event'),
    buildSegmentStats('Window Shoppers', getWindowShoppers(), '2-4 pages, no conversion'),
    buildSegmentStats('Mobile Passers', getMobilePassers(), 'Browsed on mobile, bounced'),
    buildSegmentStats('Returners', getReturners(), 'User ID seen in multiple sessions')
  ];

  res.json({ dataLoaded: true, segments });
});

/**
 * Endpoint: POST /api/insights/global (AI Insights page)
 */
app.post('/api/insights/global', async (req, res) => {
  try {
    const { stats } = req.body;
    if (!stats) {
      return res.status(400).json({ success: false, error: 'Missing aggregated stats in request body' });
    }

    const insight = await getGlobalInsights(stats);
    res.json({ success: true, insight });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * Endpoint: POST /api/insights/page (Page detail recommendations)
 */
app.post('/api/insights/page', async (req, res) => {
  try {
    const { page } = req.body;
    if (!page) {
      return res.status(400).json({ success: false, error: 'Missing page performance metrics in request body' });
    }

    const recommendation = await getPageRecommendation(page);
    res.json({ success: true, recommendation });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * Endpoint: POST /api/insights/segment (Behavioral segment recommendations)
 */
app.post('/api/insights/segment', async (req, res) => {
  try {
    const { segmentName, metrics } = req.body;
    if (!segmentName || !metrics) {
      return res.status(400).json({ success: false, error: 'Missing segmentName or metrics' });
    }

    const recommendation = await getSegmentRecommendation(segmentName, metrics);
    res.json({ success: true, recommendation });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Start Server
app.listen(PORT, () => {
  console.log(`==================================================`);
  console.log(`🚀 Web Traffic Analytics Platform Backend active`);
  console.log(`📡 URL: http://localhost:${PORT}`);
  console.log(`⚙️  Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`==================================================`);
});
