/**
 * Journey Mapper Service
 * Computes transition matrices, builds node-link nodes and edges,
 * and traces the most common paths to conversion or drop-off.
 */

export function buildJourneyMap(events, sessions, maxNodes = 20) {
  if (!events || events.length === 0) return { nodes: [], edges: [], conversionPath: [] };

  // 1. Count page views and unique sessions per page
  const pageMetrics = {};
  events.forEach(event => {
    const url = event.page_url;
    if (!pageMetrics[url]) {
      pageMetrics[url] = {
        id: url,
        title: event.page_title || url,
        views: 0,
        entries: 0,
        exits: 0,
        conversions: 0,
      };
    }
    pageMetrics[url].views += 1;
    
    if (event.is_conversion === true || event.is_conversion === 'true' || event.is_conversion === 1) {
      pageMetrics[url].conversions += 1;
    }
  });

  // Count entry and exit counts per page from sessions
  sessions.forEach(session => {
    if (session.entry_page && pageMetrics[session.entry_page]) {
      pageMetrics[session.entry_page].entries += 1;
    }
    if (session.exit_page && pageMetrics[session.exit_page]) {
      pageMetrics[session.exit_page].exits += 1;
    }
  });

  // 2. Select the top pages by views to keep the journey map readable (top maxNodes)
  const sortedPages = Object.values(pageMetrics)
    .sort((a, b) => b.views - a.views)
    .slice(0, maxNodes);

  const topNodeIds = new Set(sortedPages.map(p => p.id));

  // 3. Compute transitions (edges) between the top pages
  const transitions = {};
  
  sessions.forEach(session => {
    const path = session.user_journey_path || [];
    for (let i = 0; i < path.length - 1; i++) {
      const source = path[i];
      const target = path[i + 1];

      // Only count transitions if both pages are in our top nodes
      if (topNodeIds.has(source) && topNodeIds.has(target)) {
        const key = `${source}-->${target}`;
        if (!transitions[key]) {
          transitions[key] = {
            source,
            target,
            count: 0
          };
        }
        transitions[key].count += 1;
      }
    }
  });

  // Calculate transition rates
  const edges = Object.values(transitions).map(edge => {
    const sourceViews = pageMetrics[edge.source].views;
    return {
      id: `${edge.source}-${edge.target}`,
      source: edge.source,
      target: edge.target,
      value: edge.count,
      percentage: sourceViews > 0 ? Math.round((edge.count / sourceViews) * 100) : 0
    };
  });

  // 4. Color code and label nodes
  const nodes = sortedPages.map(page => {
    // Classify node type
    let type = 'mid'; // Default middle stage
    
    // Higher entries ratio -> entry page
    const entryRatio = page.entries / (page.views || 1);
    const exitRatio = page.exits / (page.views || 1);

    if (page.conversions > 0) {
      type = 'conversion'; // Gold
    } else if (entryRatio > 0.4) {
      type = 'entry'; // Green
    } else if (exitRatio > 0.4) {
      type = 'exit'; // Red
    }

    return {
      id: page.id,
      title: page.title,
      views: page.views,
      entries: page.entries,
      exits: page.exits,
      conversions: page.conversions,
      type
    };
  });

  // 5. Trace "Most Common Path to Conversion"
  // Find all conversion sessions and extract the most frequent full path
  const conversionSessions = sessions.filter(s => s.session_converted);
  const conversionPathCounts = {};
  
  conversionSessions.forEach(s => {
    // Simplify path by keeping only top nodes and removing consecutive duplicates
    const filteredPath = (s.user_journey_path || [])
      .filter(p => topNodeIds.has(p))
      .reduce((acc, current) => {
        if (acc.length === 0 || acc[acc.length - 1] !== current) {
          acc.push(current);
        }
        return acc;
      }, []);

    if (filteredPath.length >= 2) {
      const pathKey = filteredPath.join(' -> ');
      conversionPathCounts[pathKey] = (conversionPathCounts[pathKey] || 0) + 1;
    }
  });

  const sortedConversionPaths = Object.entries(conversionPathCounts)
    .sort((a, b) => b[1] - a[1]);

  const mostCommonConversionPath = sortedConversionPaths.length > 0 
    ? sortedConversionPaths[0][0].split(' -> ') 
    : [];

  // 6. Trace "Most Common Drop-off Path"
  // Find sessions that did not convert and exited on a high-dropoff node
  const dropoffSessions = sessions.filter(s => !s.session_converted);
  const dropoffPathCounts = {};

  dropoffSessions.forEach(s => {
    const filteredPath = (s.user_journey_path || [])
      .filter(p => topNodeIds.has(p))
      .reduce((acc, current) => {
        if (acc.length === 0 || acc[acc.length - 1] !== current) {
          acc.push(current);
        }
        return acc;
      }, []);

    if (filteredPath.length >= 2) {
      const pathKey = filteredPath.join(' -> ');
      dropoffPathCounts[pathKey] = (dropoffPathCounts[pathKey] || 0) + 1;
    }
  });

  const sortedDropoffPaths = Object.entries(dropoffPathCounts)
    .sort((a, b) => b[1] - a[1]);

  const mostCommonDropoffPath = sortedDropoffPaths.length > 0
    ? sortedDropoffPaths[0][0].split(' -> ')
    : [];

  return {
    nodes,
    edges,
    mostCommonConversionPath,
    mostCommonDropoffPath
  };
}
