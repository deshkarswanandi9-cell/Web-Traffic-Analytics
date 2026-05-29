/**
 * Mock Data Generator Service
 * Generates 10,000 to 20,000 realistic page view events spanning the last 30 days.
 * Implements realistic SaaS user journeys, device ratios, conversion rates, and timing.
 */

// Unique pages list with titles and URLs
const PAGES = {
  HOME: { url: '/', title: 'Homepage' },
  PRODUCTS: { url: '/products', title: 'Products Catalog' },
  ANALYTICS: { url: '/products/analytics', title: 'Analytics Feature' },
  JOURNEYS: { url: '/products/journeys', title: 'Journeys Feature' },
  FUNNELS: { url: '/products/funnels', title: 'Funnels Feature' },
  PRICING: { url: '/pricing', title: 'Pricing Plans' },
  BLOG: { url: '/blog', title: 'Blog Home' },
  BLOG_1: { url: '/blog/why-analytics-matters', title: 'Why Web Analytics Matters' },
  BLOG_2: { url: '/blog/conversion-optimization-tips', title: '5 Conversion Rate Optimization Tips' },
  BLOG_3: { url: '/blog/google-analytics-alternatives', title: 'Modern Google Analytics Alternatives' },
  BLOG_4: { url: '/blog/funnel-drop-off-secrets', title: 'Secrets to Reducing Funnel Drop-offs' },
  ABOUT: { url: '/about', title: 'About Us' },
  CONTACT: { url: '/contact', title: 'Contact Support' },
  DOCS: { url: '/docs', title: 'Documentation Hub' },
  SIGNUP: { url: '/signup', title: 'Create Account' },
  REGISTER: { url: '/signup/register', title: 'Profile Registration' },
  VERIFY: { url: '/signup/verify', title: 'Verify Email' },
  CHECKOUT: { url: '/checkout', title: 'Billing Checkout' },
  SUCCESS: { url: '/checkout/success', title: 'Subscription Activated' },
  DASHBOARD: { url: '/dashboard', title: 'User Dashboard' }
};

// State-machine transitions (Markov Chain) for realistic user flow
const TRANSITIONS = {
  [PAGES.HOME.url]: [
    { url: PAGES.PRODUCTS.url, weight: 0.35 },
    { url: PAGES.PRICING.url, weight: 0.25 },
    { url: PAGES.BLOG.url, weight: 0.15 },
    { url: PAGES.ABOUT.url, weight: 0.10 },
    { url: PAGES.CONTACT.url, weight: 0.05 },
    { url: 'EXIT', weight: 0.10 }
  ],
  [PAGES.PRODUCTS.url]: [
    { url: PAGES.ANALYTICS.url, weight: 0.25 },
    { url: PAGES.JOURNEYS.url, weight: 0.20 },
    { url: PAGES.FUNNELS.url, weight: 0.15 },
    { url: PAGES.PRICING.url, weight: 0.25 },
    { url: PAGES.HOME.url, weight: 0.05 },
    { url: 'EXIT', weight: 0.10 }
  ],
  [PAGES.ANALYTICS.url]: [
    { url: PAGES.PRICING.url, weight: 0.40 },
    { url: PAGES.PRODUCTS.url, weight: 0.20 },
    { url: PAGES.JOURNEYS.url, weight: 0.10 },
    { url: 'EXIT', weight: 0.30 }
  ],
  [PAGES.JOURNEYS.url]: [
    { url: PAGES.PRICING.url, weight: 0.40 },
    { url: PAGES.PRODUCTS.url, weight: 0.20 },
    { url: PAGES.FUNNELS.url, weight: 0.10 },
    { url: 'EXIT', weight: 0.30 }
  ],
  [PAGES.FUNNELS.url]: [
    { url: PAGES.PRICING.url, weight: 0.40 },
    { url: PAGES.PRODUCTS.url, weight: 0.20 },
    { url: PAGES.ANALYTICS.url, weight: 0.10 },
    { url: 'EXIT', weight: 0.30 }
  ],
  [PAGES.BLOG.url]: [
    { url: PAGES.BLOG_1.url, weight: 0.20 },
    { url: PAGES.BLOG_2.url, weight: 0.20 },
    { url: PAGES.BLOG_3.url, weight: 0.20 },
    { url: PAGES.BLOG_4.url, weight: 0.20 },
    { url: PAGES.PRODUCTS.url, weight: 0.10 },
    { url: 'EXIT', weight: 0.10 }
  ],
  [PAGES.BLOG_1.url]: [
    { url: PAGES.BLOG.url, weight: 0.30 },
    { url: PAGES.PRODUCTS.url, weight: 0.25 },
    { url: PAGES.PRICING.url, weight: 0.15 },
    { url: 'EXIT', weight: 0.30 }
  ],
  [PAGES.BLOG_2.url]: [
    { url: PAGES.BLOG.url, weight: 0.30 },
    { url: PAGES.PRODUCTS.url, weight: 0.25 },
    { url: PAGES.PRICING.url, weight: 0.15 },
    { url: 'EXIT', weight: 0.30 }
  ],
  [PAGES.BLOG_3.url]: [
    { url: PAGES.BLOG.url, weight: 0.30 },
    { url: PAGES.PRODUCTS.url, weight: 0.25 },
    { url: PAGES.PRICING.url, weight: 0.15 },
    { url: 'EXIT', weight: 0.30 }
  ],
  [PAGES.BLOG_4.url]: [
    { url: PAGES.BLOG.url, weight: 0.30 },
    { url: PAGES.PRODUCTS.url, weight: 0.25 },
    { url: PAGES.PRICING.url, weight: 0.15 },
    { url: 'EXIT', weight: 0.30 }
  ],
  [PAGES.PRICING.url]: [
    { url: PAGES.SIGNUP.url, weight: 0.45 },
    { url: PAGES.PRODUCTS.url, weight: 0.15 },
    { url: PAGES.HOME.url, weight: 0.10 },
    { url: 'EXIT', weight: 0.30 }
  ],
  [PAGES.SIGNUP.url]: [
    { url: PAGES.REGISTER.url, weight: 0.70 },
    { url: PAGES.PRICING.url, weight: 0.10 },
    { url: 'EXIT', weight: 0.20 }
  ],
  [PAGES.REGISTER.url]: [
    { url: PAGES.VERIFY.url, weight: 0.80 },
    { url: 'EXIT', weight: 0.20 }
  ],
  [PAGES.VERIFY.url]: [
    { url: PAGES.CHECKOUT.url, weight: 0.50 },
    { url: PAGES.DASHBOARD.url, weight: 0.30 },
    { url: 'EXIT', weight: 0.20 }
  ],
  [PAGES.CHECKOUT.url]: [
    { url: PAGES.SUCCESS.url, weight: 0.70 },
    { url: PAGES.PRICING.url, weight: 0.10 },
    { url: 'EXIT', weight: 0.20 }
  ],
  [PAGES.SUCCESS.url]: [
    { url: PAGES.DASHBOARD.url, weight: 0.80 },
    { url: 'EXIT', weight: 0.20 }
  ],
  [PAGES.DASHBOARD.url]: [
    { url: PAGES.DOCS.url, weight: 0.40 },
    { url: PAGES.HOME.url, weight: 0.10 },
    { url: 'EXIT', weight: 0.50 }
  ],
  [PAGES.DOCS.url]: [
    { url: PAGES.DASHBOARD.url, weight: 0.30 },
    { url: 'EXIT', weight: 0.70 }
  ],
  [PAGES.ABOUT.url]: [
    { url: PAGES.HOME.url, weight: 0.50 },
    { url: PAGES.PRODUCTS.url, weight: 0.30 },
    { url: 'EXIT', weight: 0.20 }
  ],
  [PAGES.CONTACT.url]: [
    { url: PAGES.HOME.url, weight: 0.60 },
    { url: 'EXIT', weight: 0.40 }
  ]
};

// Selection helper using weights
function chooseWeighted(options) {
  const rand = Math.random();
  let cumulative = 0;
  for (const option of options) {
    cumulative += option.weight;
    if (rand < cumulative) {
      return option.url || option.value;
    }
  }
  return options[options.length - 1].url || options[options.length - 1].value;
}

// Generate an ID
function uuid() {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

/**
 * Generates realistic clickstream events list
 */
export function generateMockEvents(sessionCount = 700) {
  const events = [];
  const startDay = 30; // 30 days ago
  const now = new Date();

  // Traffic Source distribution: 35% organic, 25% direct, 20% paid, 12% social, 8% email
  const sources = [
    { value: 'organic', weight: 0.35 },
    { value: 'direct', weight: 0.25 },
    { value: 'paid', weight: 0.20 },
    { value: 'social', weight: 0.12 },
    { value: 'email', weight: 0.08 }
  ];

  // Device Split: 55% desktop, 35% mobile, 10% tablet
  const devices = [
    { value: 'desktop', weight: 0.55 },
    { value: 'mobile', weight: 0.35 },
    { value: 'tablet', weight: 0.10 }
  ];

  // Browsers based on device
  const browsersMap = {
    desktop: [
      { value: 'Chrome', weight: 0.60 },
      { value: 'Safari', weight: 0.15 },
      { value: 'Firefox', weight: 0.13 },
      { value: 'Edge', weight: 0.10 },
      { value: 'Other', weight: 0.02 }
    ],
    mobile: [
      { value: 'Safari', weight: 0.45 },
      { value: 'Chrome', weight: 0.45 },
      { value: 'Firefox', weight: 0.05 },
      { value: 'Other', weight: 0.05 }
    ],
    tablet: [
      { value: 'Safari', weight: 0.65 },
      { value: 'Chrome', weight: 0.30 },
      { value: 'Other', weight: 0.05 }
    ]
  };

  // OS by device
  const osMap = {
    desktop: [
      { value: 'Windows', weight: 0.55 },
      { value: 'macOS', weight: 0.35 },
      { value: 'Linux', weight: 0.10 }
    ],
    mobile: [
      { value: 'iOS', weight: 0.50 },
      { value: 'Android', weight: 0.50 }
    ],
    tablet: [
      { value: 'iOS', weight: 0.70 },
      { value: 'Android', weight: 0.30 }
    ]
  };

  // Country distributions (ISO)
  const countries = [
    { value: 'US', weight: 0.45 },
    { value: 'GB', weight: 0.15 },
    { value: 'DE', weight: 0.10 },
    { value: 'CA', weight: 0.08 },
    { value: 'IN', weight: 0.07 },
    { value: 'AU', weight: 0.05 },
    { value: 'FR', weight: 0.05 },
    { value: 'BR', weight: 0.05 }
  ];

  const citiesMap = {
    US: [{ value: 'New York', weight: 0.3 }, { value: 'San Francisco', weight: 0.25 }, { value: 'Chicago', weight: 0.2 }, { value: 'Austin', weight: 0.25 }],
    GB: [{ value: 'London', weight: 0.6 }, { value: 'Manchester', weight: 0.2 }, { value: 'Edinburgh', weight: 0.2 }],
    DE: [{ value: 'Berlin', weight: 0.4 }, { value: 'Munich', weight: 0.3 }, { value: 'Frankfurt', weight: 0.3 }],
    CA: [{ value: 'Toronto', weight: 0.5 }, { value: 'Vancouver', weight: 0.3 }, { value: 'Montreal', weight: 0.2 }],
    IN: [{ value: 'Bangalore', weight: 0.4 }, { value: 'Mumbai', weight: 0.3 }, { value: 'Delhi', weight: 0.3 }],
    AU: [{ value: 'Sydney', weight: 0.5 }, { value: 'Melbourne', weight: 0.4 }, { value: 'Brisbane', weight: 0.1 }],
    FR: [{ value: 'Paris', weight: 0.6 }, { value: 'Lyon', weight: 0.2 }, { value: 'Marseille', weight: 0.2 }],
    BR: [{ value: 'São Paulo', weight: 0.5 }, { value: 'Rio de Janeiro', weight: 0.3 }, { value: 'Brasília', weight: 0.2 }]
  };

  // UTM Campaigns (nullable)
  const campaigns = [
    { value: 'spring_sale_2026', weight: 0.3 },
    { value: 'product_launch', weight: 0.3 },
    { value: 'newsletter_weekly', weight: 0.2 },
    { value: 'retargeting_leads', weight: 0.2 }
  ];

  const mediums = {
    paid: 'cpc',
    social: 'social_post',
    email: 'email_newsletter'
  };

  // Generate sessions
  for (let s = 0; s < sessionCount; s++) {
    const sessionId = `sess_${uuid().substring(0, 12)}`;
    const userId = Math.random() > 0.3 ? `usr_${uuid().substring(0, 10)}` : null; // nullable users

    // Assign session-level attributes
    const source = chooseWeighted(sources);
    const device = chooseWeighted(devices);
    const browser = chooseWeighted(browsersMap[device]);
    const os = chooseWeighted(osMap[device]);
    const country = chooseWeighted(countries);
    const city = chooseWeighted(citiesMap[country]);

    let utmCampaign = null;
    let utmMedium = null;
    if (['paid', 'social', 'email'].includes(source) && Math.random() > 0.2) {
      utmCampaign = chooseWeighted(campaigns);
      utmMedium = mediums[source] || 'referral';
    }

    // Set realistic timestamp: span last 30 days
    // Business peak mid-week (Tues/Wed/Thurs represent higher densities)
    let sessionDate = new Date(now.getTime());
    const daysAgo = Math.random() * startDay;
    sessionDate.setDate(sessionDate.getDate() - daysAgo);

    // Apply weekly variation: peak mid-week (Tues = 2, Wed = 3, Thurs = 4)
    const dayOfWeek = sessionDate.getDay();
    let probabilityMultiplier = 1.0;
    if (dayOfWeek === 0 || dayOfWeek === 6) probabilityMultiplier = 0.65; // weekend drop
    else if ([2, 3, 4].includes(dayOfWeek)) probabilityMultiplier = 1.25; // mid-week peak

    if (Math.random() > probabilityMultiplier) {
      // Shift session date randomly to redistribute traffic
      sessionDate.setDate(sessionDate.getDate() + (Math.random() > 0.5 ? 1 : -1));
    }

    // Daily peak curves: peak between 9 AM - 5 PM
    const hour = Math.floor(Math.random() * 24);
    let hourMultiplier = 1.0;
    if (hour >= 9 && hour <= 17) hourMultiplier = 1.4;
    else if (hour >= 0 && hour <= 6) hourMultiplier = 0.3; // night drop off

    if (Math.random() > hourMultiplier) {
      // Shift hour
      sessionDate.setHours((hour + 12) % 24);
    } else {
      sessionDate.setHours(hour);
    }
    sessionDate.setMinutes(Math.floor(Math.random() * 60));
    sessionDate.setSeconds(Math.floor(Math.random() * 60));

    // Determine initial page
    let currentPage = PAGES.HOME.url;
    const entryRand = Math.random();
    if (entryRand < 0.3) currentPage = PAGES.BLOG.url;
    else if (entryRand < 0.45) currentPage = PAGES.PRODUCTS.url;
    else if (entryRand < 0.50) currentPage = PAGES.PRICING.url;

    let sessionActive = true;
    let pageSequence = 1;
    let sessionTimeTracker = new Date(sessionDate.getTime());

    while (sessionActive) {
      const pageInfo = Object.values(PAGES).find(p => p.url === currentPage) || PAGES.HOME;
      const isFirst = pageSequence === 1;

      // Realistic time spent on page: Blog pages longer (1.5-4 min), pricing intermediate (30s-2 min), checkouts faster (20-60s)
      let timeSpent = 0;
      if (currentPage.startsWith('/blog/')) {
        timeSpent = Math.floor(60 + Math.random() * 180); // 1-4 mins
      } else if (currentPage === PAGES.BLOG.url) {
        timeSpent = Math.floor(15 + Math.random() * 45);
      } else if (currentPage === PAGES.PRICING.url) {
        timeSpent = Math.floor(20 + Math.random() * 100);
      } else if (currentPage === PAGES.CHECKOUT.url) {
        timeSpent = Math.floor(30 + Math.random() * 90);
      } else if (currentPage === PAGES.HOME.url) {
        timeSpent = Math.floor(10 + Math.random() * 50);
      } else {
        timeSpent = Math.floor(15 + Math.random() * 60);
      }

      // Apply bounce/short-stay penalty for Bouncers (single page, <30s)
      const isSinglePageSession = !TRANSITIONS[currentPage] || Math.random() < 0.15;
      if (isFirst && isSinglePageSession) {
        timeSpent = Math.floor(5 + Math.random() * 20); // 5-25 seconds stay
      }

      // Scroll depth: Blog & Docs scroll further; Pricing varies; Bounce is low (10-30%)
      let scrollDepth = 0;
      if (isFirst && isSinglePageSession) {
        scrollDepth = Math.round(10 + Math.random() * 20); // 10-30%
      } else if (currentPage.startsWith('/blog/') || currentPage.startsWith('/docs')) {
        scrollDepth = Math.round(55 + Math.random() * 40); // 55-95%
      } else if (currentPage === PAGES.HOME.url || currentPage === PAGES.PRODUCTS.url) {
        scrollDepth = Math.round(40 + Math.random() * 40);
      } else {
        scrollDepth = Math.round(30 + Math.random() * 55);
      }
      scrollDepth = Math.max(5, Math.min(100, scrollDepth));

      // Clicked CTA: high on pricing/products, low on blog
      let clickedCta = false;
      if (currentPage === PAGES.PRICING.url && Math.random() > 0.45) clickedCta = true;
      else if (currentPage.startsWith('/products') && Math.random() > 0.6) clickedCta = true;
      else if (currentPage === PAGES.SIGNUP.url && Math.random() > 0.2) clickedCta = true;
      else if (Math.random() > 0.88) clickedCta = true;

      // Conversions: Success Page triggers Subscription conversion, verify page triggers signup, etc.
      let isConversion = false;
      let conversionType = null;

      if (currentPage === PAGES.SUCCESS.url) {
        isConversion = true;
        conversionType = 'purchase';
      } else if (currentPage === PAGES.VERIFY.url) {
        isConversion = true;
        conversionType = 'signup';
      } else if (currentPage === PAGES.CONTACT.url && clickedCta && Math.random() > 0.5) {
        isConversion = true;
        conversionType = 'demo_request';
      } else if (currentPage.startsWith('/docs') && clickedCta && Math.random() > 0.7) {
        isConversion = true;
        conversionType = 'download';
      }

      // Build event record
      const eventRecord = {
        event_id: `evt_${uuid().substring(0, 15)}`,
        session_id: sessionId,
        user_id: userId,
        timestamp: sessionTimeTracker.toISOString(),
        page_url: currentPage,
        page_title: pageInfo.title,
        referrer_url: isFirst ? (source === 'direct' ? null : `https://www.google.com/search?q=web+traffic+analytics`) : events[events.length - 1].page_url,
        traffic_source: source,
        utm_campaign: utmCampaign,
        utm_medium: utmMedium,
        device_type: device,
        browser,
        operating_system: os,
        country,
        city,
        time_on_page: timeSpent,
        scroll_depth: scrollDepth,
        clicked_cta: clickedCta,
        is_bounce: isFirst && isSinglePageSession,
        is_exit: false, // determined dynamically at processing or exit
        is_conversion: isConversion,
        conversion_type: conversionType
      };

      events.push(eventRecord);

      // Determine next stage
      const pageTransitions = TRANSITIONS[currentPage];
      if (isSinglePageSession || !pageTransitions) {
        sessionActive = false;
      } else {
        const nextTarget = chooseWeighted(pageTransitions);
        if (nextTarget === 'EXIT') {
          sessionActive = false;
        } else {
          // Increment time for next page
          sessionTimeTracker = new Date(sessionTimeTracker.getTime() + timeSpent * 1000);
          currentPage = nextTarget;
          pageSequence += 1;
        }
      }
    }

    // Set exit true on the very last event of the session
    const lastSessionIndex = events.length - 1;
    if (lastSessionIndex >= 0 && events[lastSessionIndex].session_id === sessionId) {
      events[lastSessionIndex].is_exit = true;
    }
  }

  // Sort all events globally by timestamp to represent natural clickstream flow
  events.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

  return events;
}
