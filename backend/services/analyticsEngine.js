/**
 * Analytics Engine Service
 * Processes raw events, aggregates them into sessions, computes derived fields,
 * and calculates engagement metrics per page and session.
 */

/**
 * Calculates the engagement score (0-100) for a session based on weighted signals:
 * - Session duration (25%): >5 min (300s) = max; <30s = 0; linear scale
 * - Pages per session (20%): >5 pages = max; 1 page = 0; linear scale
 * - Scroll depth (20%): >80% avg = max; <20% = 0; linear scale
 * - CTA click (15%): Any CTA click in session = 15 points
 * - Conversion (15%): Any conversion in session = 15 points
 * - Non-Bounce reward (5%): >1 page views = 5 points; 1 page (bounce) = 0 points
 */
export function calculateEngagementScore(session) {
  let score = 0;

  // 1. Session Duration (25% - max 25 pts)
  const duration = session.session_duration || 0;
  if (duration >= 300) {
    score += 25;
  } else if (duration > 30) {
    score += 25 * ((duration - 30) / (300 - 30));
  }

  // 2. Pages per Session (20% - max 20 pts)
  const pageCount = session.session_page_count || 1;
  if (pageCount >= 5) {
    score += 20;
  } else if (pageCount > 1) {
    score += 20 * ((pageCount - 1) / (5 - 1));
  }

  // 3. Avg Scroll Depth (20% - max 20 pts)
  const scroll = session.avg_scroll_depth || 0;
  if (scroll >= 80) {
    score += 20;
  } else if (scroll > 20) {
    score += 20 * ((scroll - 20) / (80 - 20));
  }

  // 4. CTA Click (15% - max 15 pts)
  if (session.clicked_cta) {
    score += 15;
  }

  // 5. Conversion (15% - max 15 pts)
  if (session.session_converted) {
    score += 15;
  }

  // 6. Non-Bounce (5% - max 5 pts)
  const isBounce = pageCount === 1;
  if (!isBounce) {
    score += 5;
  }

  // Ensure score is bounded between 0 and 100
  const finalScore = Math.max(0, Math.min(100, score));
  return Math.round(finalScore * 10) / 10; // Round to 1 decimal place
}

/**
 * Returns the engagement label based on the numerical score:
 * - 0–25: Passive
 * - 26–50: Casual
 * - 51–75: Engaged
 * - 76–100: Highly Engaged
 */
export function getEngagementLabel(score) {
  if (score <= 25) return 'Passive';
  if (score <= 50) return 'Casual';
  if (score <= 75) return 'Engaged';
  return 'Highly Engaged';
}

/**
 * Aggregates raw event records into sessions and computes derived fields.
 * @param {Array} events - Array of raw event objects
 * @returns {Array} List of session objects with derived metrics
 */
export function processRawEvents(events) {
  if (!events || events.length === 0) return [];

  // Group events by session_id
  const sessionsMap = {};

  events.forEach(event => {
    const sessionId = event.session_id;
    if (!sessionsMap[sessionId]) {
      sessionsMap[sessionId] = [];
    }
    sessionsMap[sessionId].push(event);
  });

  const sessions = [];

  Object.entries(sessionsMap).forEach(([sessionId, sessionEvents]) => {
    // Sort events by timestamp ascending to trace the journey
    sessionEvents.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

    const firstEvent = sessionEvents[0];
    const lastEvent = sessionEvents[sessionEvents.length - 1];

    // Compute basic session details
    const pageCount = sessionEvents.length;
    const isBounce = pageCount === 1;
    const sessionConverted = sessionEvents.some(e => 
      e.is_conversion === true || 
      e.is_conversion === 'true' || 
      e.is_conversion === 1 ||
      (typeof e.is_conversion === 'string' && e.is_conversion.toLowerCase() === 'true')
    );
    const clickedCta = sessionEvents.some(e => 
      e.clicked_cta === true || 
      e.clicked_cta === 'true' || 
      e.clicked_cta === 1 ||
      (typeof e.clicked_cta === 'string' && e.clicked_cta.toLowerCase() === 'true')
    );

    // Sum time on page for all pages in session
    // Note: time_on_page for last page might be 0, which is normal for exit pages
    const sessionDuration = sessionEvents.reduce((sum, e) => sum + parseInt(e.time_on_page || 0, 10), 0);

    // Average scroll depth
    const totalScroll = sessionEvents.reduce((sum, e) => sum + parseFloat(e.scroll_depth || 0), 0);
    const avgScrollDepth = totalScroll / pageCount;

    // User journey path (ordered page urls)
    const userJourneyPath = sessionEvents.map(e => e.page_url);

    // Entry and Exit pages
    const entryPage = firstEvent.page_url;
    const exitPage = lastEvent.page_url;

    // Construct preliminary session object
    const session = {
      session_id: sessionId,
      user_id: firstEvent.user_id,
      timestamp: firstEvent.timestamp,
      device_type: firstEvent.device_type,
      browser: firstEvent.browser,
      operating_system: firstEvent.operating_system,
      traffic_source: firstEvent.traffic_source,
      utm_campaign: firstEvent.utm_campaign,
      utm_medium: firstEvent.utm_medium,
      country: firstEvent.country,
      city: firstEvent.city,
      session_duration: sessionDuration,
      session_page_count: pageCount,
      session_converted: sessionConverted,
      entry_page,
      exit_page,
      avg_scroll_depth: avgScrollDepth,
      clicked_cta: clickedCta,
      user_journey_path,
      is_bounce: isBounce,
    };

    // Calculate engagement score
    session.engagement_score = calculateEngagementScore(session);
    session.engagement_label = getEngagementLabel(session.engagement_score);

    sessions.push(session);
  });

  return sessions;
}

/**
 * Aggregates statistics per page URL
 * @param {Array} events - Array of raw event objects
 * @returns {Array} List of page performance metrics
 */
export function aggregatePagePerformance(events) {
  if (!events || events.length === 0) return [];

  const pageStats = {};

  events.forEach(event => {
    const url = event.page_url;
    if (!pageStats[url]) {
      pageStats[url] = {
        page_title: event.page_title || url,
        page_url: url,
        views: 0,
        unique_sessions: new Set(),
        total_time: 0,
        total_scroll: 0,
        cta_clicks: 0,
        conversions: 0,
        entries: 0,
        exits: 0,
        events: []
      };
    }

    const stat = pageStats[url];
    stat.views += 1;
    stat.unique_sessions.add(event.session_id);
    stat.total_time += parseInt(event.time_on_page || 0, 10);
    stat.total_scroll += parseFloat(event.scroll_depth || 0);
    
    if (event.clicked_cta === true || event.clicked_cta === 'true' || event.clicked_cta === 1) {
      stat.cta_clicks += 1;
    }
    
    if (event.is_conversion === true || event.is_conversion === 'true' || event.is_conversion === 1) {
      stat.conversions += 1;
    }

    if (event.is_bounce === true || event.is_bounce === 'true' || event.is_bounce === 1) {
      // Bounces count as entry and exit for this page
      stat.entries += 1;
      stat.exits += 1;
    } else {
      // Check if it's explicitly marked as exit
      if (event.is_exit === true || event.is_exit === 'true' || event.is_exit === 1) {
        stat.exits += 1;
      }
      // Note: we'll refine entries/exits using session data
    }
    
    stat.events.push(event);
  });

  // Refine entries and exits using session boundaries
  const sessionsMap = {};
  events.forEach(e => {
    if (!sessionsMap[e.session_id]) sessionsMap[e.session_id] = [];
    sessionsMap[e.session_id].push(e);
  });

  // Clear the approximate entry/exit counters
  Object.values(pageStats).forEach(s => {
    s.entries = 0;
    s.exits = 0;
  });

  Object.values(sessionsMap).forEach(sessionEvents => {
    sessionEvents.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
    
    // First page is entry
    const entryUrl = sessionEvents[0].page_url;
    if (pageStats[entryUrl]) {
      pageStats[entryUrl].entries += 1;
    }

    // Last page is exit
    const exitUrl = sessionEvents[sessionEvents.length - 1].page_url;
    if (pageStats[exitUrl]) {
      pageStats[exitUrl].exits += 1;
    }
  });

  // Convert to array and finalize calculations
  return Object.values(pageStats).map(stat => {
    const views = stat.views;
    const uniqueViews = stat.unique_sessions.size;

    return {
      page_title: stat.page_title,
      page_url: stat.page_url,
      views: views,
      unique_views: uniqueViews,
      avg_time_on_page: Math.round((stat.total_time / views) * 10) / 10,
      avg_scroll_depth: Math.round((stat.total_scroll / views) * 10) / 10,
      cta_click_rate: Math.round((stat.cta_clicks / views) * 1000) / 10, // %
      conversion_rate: Math.round((stat.conversions / views) * 1000) / 10, // %
      bounce_rate: Math.round((stat.entries > 0 ? (stat.unique_sessions.size === 1 && stat.views === 1 ? 100 : (stat.views - stat.entries) / stat.entries * 10) : 0) * 10) / 10, // approximate or standard exit/bounce
      // Standard Bounce Rate = (bounces from page) / (entries to page)
      // Since a bounce means the session entered on this page and exit right away without clicking anything else,
      // let's calculate actual bounces per page using sessions that enter on this page and have length = 1
      bounce_count: Object.values(sessionsMap).filter(se => se[0].page_url === stat.page_url && se.length === 1).length,
      exit_rate: Math.round((stat.exits / views) * 1000) / 10, // %
    };
  }).map(page => {
    // Add real bounce rate: (bounces starting here) / (entries starting here)
    const entries = page.views; // fallback or entries
    // Let's compute actual bounce count again:
    const pageEntries = Object.values(sessionsMap).filter(se => se[0].page_url === page.page_url).length;
    const pageBounces = Object.values(sessionsMap).filter(se => se[0].page_url === page.page_url && se.length === 1).length;
    
    page.bounce_rate = pageEntries > 0 ? Math.round((pageBounces / pageEntries) * 1000) / 10 : 0;
    return page;
  });
}
