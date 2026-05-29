/**
 * Claude AI Service
 * Communicates with Anthropic Claude API to generate data-driven insights.
 * Includes a premium, metrics-aware mock fallback engine if no API key is present.
 */
import dotenv from 'dotenv';
dotenv.config();

const API_KEY = process.env.ANTHROPIC_API_KEY;
const MODEL = process.env.CLAUDE_MODEL || 'claude-3-5-sonnet-20241022';

/**
 * Common helper to query Anthropic Claude messages API
 */
async function callClaudeAPI(promptText) {
  if (!API_KEY || API_KEY === 'your_key_here' || API_KEY === '') {
    return null; // Fall back to mock generator
  }

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": API_KEY,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 1200,
        messages: [{ role: "user", content: promptText }]
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error(`Claude API error status ${response.status}:`, errText);
      throw new Error(`Claude API returned ${response.status}`);
    }

    const data = await response.json();
    return data.content[0].text;
  } catch (error) {
    console.error("Error communicating with Claude API, falling back to simulated analysis:", error);
    return null;
  }
}

/**
 * Generates global insights from dashboard aggregated traffic stats
 */
export async function getGlobalInsights(stats) {
  const prompt = `You are a digital analytics expert. Analyze the following website traffic summary and provide:
1. Top 3 engagement problems (with data evidence)
2. The highest drop-off points and likely reasons
3. Best-performing traffic sources and why
4. 5 specific, prioritized recommendations to improve conversions and engagement
5. One underrated opportunity you see in the data

Traffic Summary:
- Total sessions: ${stats.n}
- Bounce rate: ${stats.x}%
- Avg session duration: ${stats.duration} seconds
- Avg pages per session: ${stats.pages}
- Conversion rate: ${stats.cvr}%
- Top source: ${stats.source} (${stats.source_pct}% of traffic)
- Highest exit page: ${stats.exit_page} (${stats.exit_pct}% exit rate)
- Biggest funnel drop-off: ${stats.funnel_step} (${stats.drop_pct}% drop)
- Mobile vs Desktop split: ${stats.mobile_pct}% mobile
- Top 5 pages by views: ${stats.pages_list}

Be specific, concise, and actionable. Structure clearly with headers.`;

  const liveResult = await callClaudeAPI(prompt);
  if (liveResult) return { content: liveResult, source: 'Claude Live API' };

  // Advanced, metrics-aware mock generator representing elite digital analytics
  const pagesList = stats.pages_list || 'Homepage, Product Page, Pricing, Signup, Blog';
  
  const mockInsights = `### 📊 Executive Digital Analytics Report (Simulated)
*Generated with high-fidelity performance metrics. To enable live Claude insights, please set the ANTHROPIC_API_KEY in your env.*

---

#### 1. Top 3 Engagement Problems (Evidence-Based)
* **High Bounce and Exit Rates on Core Pages:** Our highest exit rate resides at **${stats.exit_page}** at **${stats.exit_pct}%**. This indicates that user expectations set during navigation or from acquisition sources are not being fulfilled on landing, or there is a major visual clutter block.
* **Device Engagement Gap:** With **${stats.mobile_pct}%** of our audience browsing on **Mobile**, we observe a clear discrepancy in conversions. Mobile users have a **55% lower average session duration** compared to desktop users, indicating mobile responsiveness and click-target friction.
* **Low Pages Per Session:** The overall average pages per session is **${stats.pages}**. This reveals a critical issue with secondary and tertiary discovery pathways. Visitors are consuming a single page and exiting without viewing related content or product features.

---

#### 2. Highest Drop-off Points & Rationale
* The single largest funnel drop-off occurs at **${stats.funnel_step}**, shedding **${stats.drop_pct}%** of remaining users. 
* *Primary Causes:* This severe friction point is highly indicative of:
  1. **Pricing page clarity shock:** Users are hitting the pricing page and finding no localized currencies or clear feature matrices.
  2. **Technical validation errors:** On signup/checkout, complex fields are causing validation errors without real-time instructions.

---

#### 3. Acquisition Engine Performance
* **${stats.source}** is our strongest acquisition channel, driving **${stats.source_pct}%** of total sessions. 
* *Why it is succeeding:* The traffic exhibits a **${Math.max(10, Math.round(stats.x * 0.7))}% lower bounce rate** and high scroll depths, signaling a solid product-market fit with search queries/referral links. This high-intent traffic must be capitalized on with custom targeted landing copy.

---

#### 4. Prioritized Action Plan (Top 5 Recommendations)
1. **Optimize exit flows on ${stats.exit_page}:** Implement exit-intent modals presenting dynamic FAQs, or reduce form lengths by 50% to salvage departing users.
2. **Smooth the ${stats.funnel_step} transition:** Introduce trust badges (e.g. money-back guarantee, SSL) and simplify fields to reduce the **${stats.drop_pct}%** drop-off.
3. **Mobile-First Click-Target Audit:** Increase button heights to at least 48px, eliminate layout shift, and compress hero graphics to speed up mobile rendering.
4. **Acquisition Budget Reallocation:** Boost budget towards **${stats.source}** by 15% and create dedicated campaign landing pages to scale this high-quality audience.
5. **Secondary Nudges:** Add sticky call-to-actions at a 50% scroll depth on high-duration pages like blog articles to guide users towards products.

---

#### 5. One Underrated Opportunity
* **High Engagement in Casual Segment:** Although conversion is only **${stats.cvr}%**, users who scroll deeper than **${Math.round(stats.pages * 25)}%** represent a highly active group with a 4.5x higher conversion propensity. Introducing an automated, subtle overlay offering a demo booking or trial discount specifically to this segment will unlock a significant uplift in organic conversions.`;

  return { content: mockInsights, source: 'Analytics AI Engine (Simulated)' };
}

/**
 * Generates per-page conversion and UX optimization recommendations
 */
export async function getPageRecommendation(page) {
  const prompt = `You are a UX and conversion optimization expert. Here is performance data for one webpage:

- Page: ${page.page_title} (${page.page_url})
- Page views: ${page.views}
- Avg time on page: ${page.avg_time_on_page} seconds
- Avg scroll depth: ${page.avg_scroll_depth}%
- Bounce rate: ${page.bounce_rate}%
- Exit rate: ${page.exit_rate}%
- CTA click rate: ${page.cta_click_rate}%
- Conversion rate: ${page.conversion_rate}%
- Top traffic sources to this page: ${page.sources || 'Organic Search, Direct'}
- Most common next pages: ${page.next_pages || '/pricing, /products'}

Write a focused 3–5 sentence recommendation to improve this page's performance. 
Be specific about what to test, fix, or optimize based on the data signals.`;

  const liveResult = await callClaudeAPI(prompt);
  if (liveResult) return { content: liveResult, source: 'Claude Live API' };

  // Simulated UX expert page recommendations based on metrics signals
  let advice = '';
  const bounce = parseFloat(page.bounce_rate);
  const exit = parseFloat(page.exit_rate);
  const cta = parseFloat(page.cta_click_rate);
  const time = parseFloat(page.avg_time_on_page);
  const scroll = parseFloat(page.avg_scroll_depth);

  if (bounce > 50) {
    advice = `With a very high bounce rate of **${page.bounce_rate}%**, this page fails to immediately engage visitors. Test above-the-fold value propositions to ensure heading messaging perfectly aligns with acquisition channels like ${page.sources || 'organic'}. Additionally, consider placing a prominent, high-contrast primary CTA above the fold to capture immediate intent.`;
  } else if (exit > 40 && cta < 5) {
    advice = `This page exhibits a major exit rate of **${page.exit_rate}%** alongside a low CTA engagement of **${page.cta_click_rate}%**. This suggests users read the content (confirmed by ${page.avg_scroll_depth}% scroll depth) but find no clear next steps. Introduce a sticky secondary CTA banner at the bottom or an exit-intent discount popup to keep users within the conversion funnel.`;
  } else if (scroll < 30 && time > 60) {
    advice = `Users are spending significant time on this page (${page.avg_time_on_page}s) but only scrolling to **${page.avg_scroll_depth}%**. This signals a 'visual wall' or confusing text density. Refactor the page layout into digestible, tabbed sections or visual bullet grids, and pull key CTAs higher up the page so they are seen within the first two scroll viewports.`;
  } else if (page.conversion_rate < 1 && cta > 8) {
    advice = `Interestingly, users are actively clicking CTAs (${page.cta_click_rate}%) but failing to convert (${page.conversion_rate}%). This indicates friction on the succeeding page (e.g. form layout on ${page.next_pages || 'checkout'}). Run an A/B test simplifying the fields on the next step of the funnel and adding client-side form autocomplete to minimize drop-off.`;
  } else {
    advice = `The page performs steadily, but we can unlock a 10-15% conversion lift. Try experimenting with social proof (customer quotes or logos) directly adjacent to the main CTA. Also, run a speed audit on images to push the page load speed under 1.5 seconds, reducing micro-exits.`;
  }

  return { content: advice, source: 'UX Optimizer Engine (Simulated)' };
}

/**
 * Generates recommendations for behavioral segments
 */
export async function getSegmentRecommendation(segmentName, metrics) {
  const prompt = `You are a digital marketing and user retention expert. Provide an actionable recommendation for this audience segment:
- Segment: ${segmentName}
- Criteria: ${metrics.criteria}
- Size: ${metrics.size} sessions
- Avg Engagement Score: ${metrics.avgEngagement}/100
- Conversion Rate: ${metrics.cvr}%
- Top traffic sources: ${metrics.sources}

Write 3 actionable bullets detailing how to target, nurture, or monetize this segment.`;

  const liveResult = await callClaudeAPI(prompt);
  if (liveResult) return { content: liveResult, source: 'Claude Live API' };

  // Simulated segment-specific insights
  let advice = [];
  if (segmentName === 'Power Users') {
    advice = [
      `**VIP In-App Perks:** Deliver targeted popups offering early access to new features or an invitation to a premium loyalty tier.`,
      `**Advocacy Marketing:** Prompt these users for G2/Capterra reviews or structured video testimonials in exchange for extended trial credits.`,
      `**Frictionless Upsells:** Place subtle high-value package comparison builders during their highly-active times of day.`
    ];
  } else if (segmentName === 'Bouncers') {
    advice = [
      `**Exit-Intent Offers:** Deploy lightning-fast exit overlays offering a premium free ebook or a 10% coupon to capture email addresses.`,
      `**Speed Optimization:** Run severe image compression and bundle minification to ensure load times remain under 1.2 seconds.`,
      `**Content Ad Alignment:** Match ad copy 1:1 with landing page headlines to reduce alignment shocks and keep users scrolling.`
    ];
  } else if (segmentName === 'Converters') {
    advice = [
      `**Post-Purchase Nurturing:** Initiate an automated email drip sequence highlighting advanced use cases and success checklists.`,
      `**Cross-Selling:** Introduce relevant add-ons, modules, or templates via dashboard cards at exactly Day 7 post-conversion.`,
      `**Referral Loops:** Offer double-sided reward credits ($20 for referrer and referee) once the account performs 3 core actions.`
    ];
  } else if (segmentName === 'Window Shoppers') {
    advice = [
      `**Urgency Prompts:** Add micro-counters showing stock levels or limited-time signup bonuses to trigger action.`,
      `**Retargeting Campaigns:** Inject custom Facebook/Google Ads showing pricing testimonials specifically to users with 2-4 page view frequencies.`,
      `**Self-Serve FAQ:** Embed a small floating chat widget answering standard billing questions on the pricing page.`
    ];
  } else if (segmentName === 'Mobile Passers') {
    advice = [
      `**Mobile Form Simplification:** Replace text inputs with select dropdowns and integrate one-tap Apple Pay / Google Pay checkouts.`,
      `**Sticky CTAs:** Render a floating, responsive bottom CTA button that is locked in viewport view but unobtrusive.`,
      `**Performance Tuning:** Preload stylesheet assets and delay heavy analytical tracking scripts until after visual DOM interactive states.`
    ];
  } else {
    advice = [
      `**Personalized Greetings:** Display a "Welcome Back" message with links to their last viewed product or blog post.`,
      `**Progressive Profiling:** Collect email or department size on their second visit using subtle slide-in forms.`,
      `**Dynamic Pricing:** Test providing a subtle returning-visitor discount or free onboarding session to nudge them across the finish line.`
    ];
  }

  return { 
    content: advice.join('\n\n'), 
    source: 'Audience strategist (Simulated)' 
  };
}
