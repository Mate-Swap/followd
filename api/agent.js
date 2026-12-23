/**
 * Vercel Serverless Function: /api/agent
 * Connects followd.money's Scout AI builder to Moonshot's Kimi AI API:
 *   1. POST /v1/tools/fetch      -> Reads the submitted company URL as Markdown (optional, SSRF-guarded)
 *   2. POST /v1/tools/search_pro -> Retrieves ranked live web passages & sources (falls back to /tools/search)
 *   3. POST /v1/chat/completions -> Processes everything with Kimi K3.1 Pro using strict JSON Schema output
 *
 * Environment Variables (configure in Vercel -> Project Settings -> Environment Variables):
 *   - KIMI_API_KEY          (required; MOONSHOT_API_KEY also accepted as fallback)
 *   - KIMI_BASE_URL         (optional; default "https://api.moonshot.ai/v1" — use "https://api.moonshot.cn/v1" for CN keys)
 *   - KIMI_MODEL            (optional; default "kimi-k3.1-pro" — or "kimi-k3.1-pro-highspeed" / "kimi-k3")
 *   - KIMI_REASONING_EFFORT (optional; default "low" — supports "low" | "high" | "max")
 *
 * Zero external npm dependencies (uses native Node.js 20+ fetch on Vercel).
 * CommonJS export works out of the box without requiring package.json.
 */

const DEFAULT_BASE_URL = 'https://api.moonshot.ai/v1';
const DEFAULT_MODEL = 'kimi-k3.1-pro';
const ALLOWED_STARTERS = new Set(['capitol', 'jobproof', 'crisis', 'autopilot']);
const ALLOWED_REASONING = new Set(['low', 'high', 'max']);
const DEFAULT_COLORS = ['#7EF2B2', '#8DD8FF', '#FFE66D', '#FFB38A', '#D5B8FF'];

// Strict JSON Schema for Kimi K3.1 Pro / K3 structured output.
const VAULT_JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [
    'agentReply',
    'matchVaultId',
    'matchPct',
    'matchReason',
    'urlClues',
    'appliedNotes',
    'vault'
  ],
  properties: {
    agentReply: { type: 'string' },
    matchVaultId: {
      type: 'string',
      enum: ['capitol', 'jobproof', 'crisis', 'autopilot']
    },
    matchPct: { type: 'integer' },
    matchReason: { type: 'string' },
    urlClues: {
      type: 'array',
      items: { type: 'string' }
    },
    appliedNotes: {
      type: 'array',
      items: { type: 'string' }
    },
    vault: {
      type: 'object',
      additionalProperties: false,
      required: ['name', 'subtitle', 'threat', 'shield', 'tagline', 'ltv', 'assets', 'sim'],
      properties: {
        name: { type: 'string' },
        subtitle: { type: 'string' },
        threat: { type: 'string' },
        shield: { type: 'string' },
        tagline: { type: 'string' },
        ltv: { type: 'number' },
        assets: {
          type: 'array',
          items: {
            type: 'object',
            additionalProperties: false,
            required: ['ticker', 'label', 'pct', 'color'],
            properties: {
              ticker: { type: 'string' },
              label: { type: 'string' },
              pct: { type: 'integer' },
              color: { type: 'string' }
            }
          }
        },
        sim: {
          type: 'object',
          additionalProperties: false,
          required: ['shockMult', 'bankShockMult', 'normalMult', 'bankNormalMult', 'eventText'],
          properties: {
            shockMult: { type: 'number' },
            bankShockMult: { type: 'number' },
            normalMult: { type: 'number' },
            bankNormalMult: { type: 'number' },
            eventText: { type: 'string' }
          }
        }
      }
    }
  }
};

/**
 * Safely reads the JSON request body across Vercel Node runtimes.
 */
async function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string' && req.body.trim()) {
    return JSON.parse(req.body);
  }
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  return raw ? JSON.parse(raw) : {};
}

/**
 * Fetch wrapper with explicit AbortController timeout.
 */
async function fetchWithTimeout(url, options, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Validates and normalizes a user-supplied URL to http/https while blocking local/private SSRF targets.
 */
function sanitizeTargetUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  let candidate = rawUrl.trim();
  if (!candidate || candidate.length > 300) return null;
  if (!/^https?:\/\//i.test(candidate)) {
    candidate = 'https://' + candidate;
  }

  let parsed;
  try {
    parsed = new URL(candidate);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
  const host = parsed.hostname.toLowerCase();
  if (!host || !host.includes('.')) return null;

  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host === '[::1]' ||
    host.includes('::ffff:127.') ||
    host.startsWith('10.') ||
    host.startsWith('192.168.') ||
    host.startsWith('169.254.') ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
  ) {
    return null;
  }

  return {
    href: parsed.href,
    domain: host.replace(/^www\./, '')
  };
}

/**
 * Extracts the first plausible domain/URL inside freeform chat text.
 */
function extractUrlFromText(text) {
  if (!text || typeof text !== 'string') return null;
  const match = text.match(
    /\b(?:https?:\/\/)?(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com\.ar|com\.br|com\.mx|com\.co|com\.uy|co\.uk|com|io|ai|dev|app|tech|shop|store|xyz|eth|gov|mil|org|net|ar|br|mx|cl|co|uy|pe|es|pt|uk|eu)\b(?:\/[^\s]*)?/i
  );
  if (!match) return null;
  const cleaned = match[0].replace(/[.,;:!?)'"]+$/, '');
  return sanitizeTargetUrl(cleaned);
}

/**
 * Ensures any returned external link starts with http:// or https://.
 */
function safeExternalUrl(raw) {
  if (!raw || typeof raw !== 'string') return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') return parsed.href;
  } catch {
    return null;
  }
  return null;
}

/**
 * Calls Moonshot's URL Fetch tool (/v1/tools/fetch) to read a company website as Markdown.
 */
async function callKimiFetchUrl(baseUrl, apiKey, targetHref) {
  const res = await fetchWithTimeout(
    `${baseUrl}/tools/fetch`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({ url: targetHref })
    },
    8000
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    const err = new Error(`URL fetch HTTP ${res.status}: ${errText.slice(0, 200)}`);
    err.status = res.status;
    err.rawBody = errText;
    throw err;
  }

  const data = await res.json();
  return {
    url: safeExternalUrl(data.url) || targetHref,
    title: String(data.title || '').slice(0, 200),
    markdown: String(data.markdown || '').slice(0, 4500)
  };
}

/**
 * Calls Moonshot's Web Search Pro (/v1/tools/search_pro) and falls back to Basic (/v1/tools/search).
 */
async function callKimiWebSearch(baseUrl, apiKey, textQuery) {
  const cleanQuery = String(textQuery || '').trim().slice(0, 240);
  if (!cleanQuery) return { endpointUsed: 'none', results: [] };

  try {
    const res = await fetchWithTimeout(
      `${baseUrl}/tools/search_pro`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          text_query: cleanQuery,
          limit: 5,
          timeout_seconds: 7
        })
      },
      8000
    );

    if (res.ok) {
      const data = await res.json();
      const rawResults = Array.isArray(data.search_results) ? data.search_results : [];
      if (rawResults.length > 0) {
        return {
          endpointUsed: 'search_pro',
          results: rawResults
            .map((r) => ({
              title: String(r.title || '').slice(0, 180),
              url: safeExternalUrl(r.url),
              siteName: String(r.site_name || '').slice(0, 80),
              date: String(r.date || '').slice(0, 40),
              snippet: String(r.snippet || '').slice(0, 420),
              chunks: Array.isArray(r.chunks)
                ? r.chunks
                    .slice(0, 2)
                    .map((c) => String(c && c.text ? c.text : '').slice(0, 480))
                    .filter(Boolean)
                : []
            }))
            .filter((r) => r.url)
        };
      }
    } else if (res.status === 401 || res.status === 403) {
      const authErr = new Error(`Kimi auth failed (${res.status})`);
      authErr.status = res.status;
      throw authErr;
    }
  } catch (err) {
    if (err.status === 401 || err.status === 403) throw err;
  }

  const basicRes = await fetchWithTimeout(
    `${baseUrl}/tools/search`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        text_query: cleanQuery,
        limit: 5,
        timeout_seconds: 6,
        include_content: false
      })
    },
    7000
  );

  if (!basicRes.ok) {
    const errText = await basicRes.text().catch(() => '');
    const err = new Error(`Web search HTTP ${basicRes.status}: ${errText.slice(0, 200)}`);
    err.status = basicRes.status;
    throw err;
  }

  const basicData = await basicRes.json();
  const basicList = Array.isArray(basicData.search_results) ? basicData.search_results : [];
  return {
    endpointUsed: 'search',
    results: basicList
      .map((r) => ({
        title: String(r.title || '').slice(0, 180),
        url: safeExternalUrl(r.url),
        siteName: String(r.site_name || '').slice(0, 80),
        date: String(r.date || '').slice(0, 40),
        snippet: String(r.snippet || '').slice(0, 420),
        chunks: []
      }))
      .filter((r) => r.url)
  };
}

/**
 * Ensures asset percentages are positive integers summing strictly to 100.
 */
function normalizeAssets(rawAssets) {
  if (!Array.isArray(rawAssets) || rawAssets.length === 0) {
    return [
      { ticker: 'SGOVc', label: '2M T-Bill ETF', pct: 50, color: '#7EF2B2' },
      { ticker: 'IVVc', label: 'S&P 500 ETF', pct: 30, color: '#8DD8FF' },
      { ticker: 'XAUT', label: 'Tether Gold', pct: 20, color: '#FFE66D' }
    ];
  }

  const cleaned = rawAssets.slice(0, 5).map((a, idx) => ({
    ticker: String(a.ticker || 'RWA').toUpperCase().replace(/[^A-Z0-9.-]/g, '').slice(0, 10) || 'RWA',
    label: String(a.label || 'Tokenized Asset').slice(0, 40),
    pct: Math.max(1, Math.round(Number(a.pct) || 0)),
    color: /^#[0-9a-fA-F]{6}$/.test(String(a.color || ''))
      ? String(a.color)
      : DEFAULT_COLORS[idx % DEFAULT_COLORS.length]
  }));

  const sum = cleaned.reduce((acc, a) => acc + a.pct, 0) || 100;
  let running = 0;
  cleaned.forEach((a, idx) => {
    if (idx === cleaned.length - 1) {
      a.pct = Math.max(5, 100 - running);
    } else {
      a.pct = Math.max(5, Math.round((a.pct / sum) * 100));
      running += a.pct;
    }
  });

  const finalSum = cleaned.reduce((acc, a) => acc + a.pct, 0);
  if (finalSum !== 100) cleaned[0].pct = Math.max(5, cleaned[0].pct + (100 - finalSum));
  return cleaned;
}

function clampNum(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function makeSafeVaultId(name) {
  const slug = String(name || 'custom')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 22);
  return 'ai_kimi_' + (slug || 'shield');
}

function parseStructuredJson(rawContent) {
  if (typeof rawContent !== 'string' || !rawContent.trim()) {
    throw new Error('Empty LLM response content');
  }
  const trimmed = rawContent.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced && fenced[1]) return JSON.parse(fenced[1].trim());
    const first = trimmed.indexOf('{');
    const last = trimmed.lastIndexOf('}');
    if (first >= 0 && last > first) return JSON.parse(trimmed.slice(first, last + 1));
    throw new Error('Could not parse structured JSON from Kimi response');
  }
}

function extractKimiErrorInfo(status, rawBody) {
  let type = 'kimi_error';
  let message = `Kimi API returned HTTP ${status}.`;
  try {
    const parsed = JSON.parse(rawBody);
    if (parsed && parsed.error) {
      type = parsed.error.type || parsed.error.code || type;
      message = parsed.error.message || message;
    }
  } catch {
    if (rawBody) message = rawBody.slice(0, 240);
  }

  if (status === 401) {
    message = 'Invalid KIMI_API_KEY or mismatched region (use api.moonshot.ai for platform.kimi.ai keys, api.moonshot.cn for CN keys).';
  } else if (type === 'exceeded_current_quota_error') {
    message = 'Kimi account balance insufficient or voucher expired (K3.1 Pro requires at least $1 top-up).';
  } else if (status === 429) {
    message = 'Kimi API rate limit reached. Please retry in a few seconds.';
  }

  return { type, message: String(message).slice(0, 260) };
}

function buildSearchQuery(userText, targetDomain, lang) {
  const yearTag = '2026';
  if (targetDomain && userText) {
    return `${targetDomain} ${userText.slice(0, 80)} business model competitors macro risks ${yearTag}`;
  }
  if (targetDomain) {
    return `${targetDomain} company products business model industry risks ${yearTag}`;
  }
  const suffix =
    lang === 'es'
      ? 'riesgos macro sector inflacion cobertura 2026'
      : lang === 'pt'
      ? 'riscos macro setor cambio protecao 2026'
      : 'macro headwinds sector risk drivers 2026';
  return `${userText.slice(0, 140)} ${suffix}`;
}

module.exports = async function handler(req, res) {
  const apiKey = (process.env.KIMI_API_KEY || process.env.MOONSHOT_API_KEY || '').trim();
  const baseUrl = (process.env.KIMI_BASE_URL || DEFAULT_BASE_URL).trim().replace(/\/+$/, '');
  const model = (process.env.KIMI_MODEL || DEFAULT_MODEL).trim();
  const envEffort = (process.env.KIMI_REASONING_EFFORT || 'low').trim().toLowerCase();
  const reasoningEffort = ALLOWED_REASONING.has(envEffort) ? envEffort : 'low';

  let baseUrlHost = 'api.moonshot.ai';
  try {
    baseUrlHost = new URL(baseUrl).host;
  } catch {
    baseUrlHost = 'invalid-url';
  }

  if (req.method === 'GET') {
    return res.status(200).json({
      ok: true,
      provider: 'kimi',
      configured: Boolean(apiKey),
      model,
      baseUrlHost
    });
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ ok: false, error: 'method_not_allowed' });
  }

  if (!apiKey) {
    return res.status(503).json({
      ok: false,
      error: 'missing_api_key',
      message: 'KIMI_API_KEY is not configured in Vercel Environment Variables.'
    });
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch {
    return res.status(400).json({ ok: false, error: 'invalid_json', message: 'Invalid JSON request body.' });
  }

  const lang = ['es', 'pt', 'en'].includes(body.lang) ? body.lang : 'es';
  const userText = String(body.text || '').trim().slice(0, 1500);
  const explicitTarget = sanitizeTargetUrl(body.url);
  const inlineTarget = !explicitTarget ? extractUrlFromText(userText) : null;
  const targetUrl = explicitTarget || inlineTarget;

  if (!userText && !targetUrl) {
    return res.status(400).json({
      ok: false,
      error: 'empty_input',
      message: 'Provide an income/company description or a valid URL.'
    });
  }

  const resetContext = Boolean(body.resetContext);
  const presetId = typeof body.presetId === 'string' ? body.presetId.trim().slice(0, 24) : '';
  const history = !resetContext && Array.isArray(body.history)
    ? body.history
        .slice(-6)
        .map((h) => ({
          role: h && h.role === 'user' ? 'user' : 'assistant',
          text: String(h && h.text ? h.text : '').slice(0, 400)
        }))
        .filter((h) => h.text)
    : [];

  const previousBlueprint =
    !resetContext && body.currentProfile && typeof body.currentProfile === 'object'
      ? JSON.stringify(body.currentProfile).slice(0, 900)
      : '';

  const searchQuery = buildSearchQuery(userText, targetUrl ? targetUrl.domain : '', lang);
  const [fetchOutcome, searchOutcome] = await Promise.allSettled([
    targetUrl ? callKimiFetchUrl(baseUrl, apiKey, targetUrl.href) : Promise.resolve(null),
    callKimiWebSearch(baseUrl, apiKey, searchQuery)
  ]);

  let fetchedPage = null;
  let fetchError = null;
  if (fetchOutcome.status === 'fulfilled') {
    fetchedPage = fetchOutcome.value;
  } else if (fetchOutcome.reason) {
    fetchError = String(fetchOutcome.reason.message || 'fetch_failed').slice(0, 160);
    // Kimi /tools/fetch returns 403 security_risk for blocked websites — do not treat that as an auth error
    const isSecurityBlock = /security_risk/i.test(String(fetchOutcome.reason.rawBody || fetchError));
    if (fetchOutcome.reason.status === 401 || (fetchOutcome.reason.status === 403 && !isSecurityBlock)) {
      const info = extractKimiErrorInfo(fetchOutcome.reason.status, fetchOutcome.reason.rawBody || fetchError);
      return res.status(fetchOutcome.reason.status).json({
        ok: false,
        error: info.type,
        message: info.message
      });
    }
  }

  let searchBundle = { endpointUsed: 'none', results: [] };
  if (searchOutcome.status === 'fulfilled' && searchOutcome.value) {
    searchBundle = searchOutcome.value;
  } else if (searchOutcome.reason) {
    if (searchOutcome.reason.status === 401 || searchOutcome.reason.status === 403) {
      const info = extractKimiErrorInfo(searchOutcome.reason.status, searchOutcome.reason.message || '');
      return res.status(searchOutcome.reason.status).json({
        ok: false,
        error: info.type,
        message: info.message
      });
    }
  }

  const searchContextText = searchBundle.results.length
    ? searchBundle.results
        .map((r, i) => {
          const chunkBlock = r.chunks.length ? `\n  Key passages: ${r.chunks.join(' | ')}` : '';
          return `[Source ${i + 1}] ${r.title} (${r.siteName || 'web'}${r.date ? `, ${r.date}` : ''})\n  URL: ${r.url}\n  Snippet: ${r.snippet}${chunkBlock}`;
        })
        .join('\n\n')
    : 'No live web search results were returned for this query.';

  const fetchedContextText = fetchedPage
    ? `Title: ${fetchedPage.title || targetUrl.domain}\nURL: ${fetchedPage.url}\nMarkdown excerpt:\n${fetchedPage.markdown}`
    : targetUrl
    ? `Direct URL fetch unavailable (${fetchError || 'no extractable content'}); rely on web search results for ${targetUrl.domain}.`
    : 'No company URL provided.';

  const langLabel =
    lang === 'es'
      ? 'Spanish (Rioplatense/LatAm friendly, use "PyME" for SME)'
      : lang === 'pt'
      ? 'Portuguese (Brazil friendly, use "PME" for SME)'
      : 'English (use "SME", never "PyME")';

  const systemPrompt = [
    'You are Scout AI, the anti-cyclical wealth vault strategist for followd.money.',
    'Core product rule: followd.money pairs anti-cyclical tokenized Real-World Asset (RWA) vaults with an International Card credit line (LTV 75%-95%).',
    'NEVER recommend a generic bank robo-advisor 60/40 portfolio. Always select assets designed to move INVERSELY (negatively correlated or counter-weight) to the user\'s core business threat, paycheck risk, input costs, FX exposure, or regulatory risk.',
    'Terminology rules:',
    '- Always write ALL user-facing text in ' + langLabel + '.',
    '- NEVER mention "Visa" (say "International Card" / "Tarjeta Internacional" / "Cartão Internacional").',
    '- NEVER mention "Revolut".',
    '- Ground your risk analysis in the LIVE fetched website and web search passages provided below. Reference concrete facts or risks you actually saw—do not invent fake stats.',
    '- Watch out for Spanish false friends: "soy" in Spanish means "I am" (NOT soybeans/agriculture!). Base your hedge strictly on the user\'s actual occupation, company, and risks.',
    '- Mark private pre-IPO allocations (e.g., Anthropic, SpaceX/xAI) with "(SPV*)" and keep weights as integers summing to 100 across 3-4 assets.',
    '- Use realistic tokenized/ETF tickers (e.g., SGOVc for 0-3M T-Bills, IVVc for S&P 500, XAUT for Tether Gold, BTC, NVDA, TSM, SMH, MELI, AMZN, SOYB, DBA, USO, XLE, SCO, META, GOOGL, PTR-TECH, PTR-HLTH, PTR-ENRG).',
    '- Pick the closest starter vault matchVaultId from: "capitol" (US Congress PTR / policy risk, 80% LTV), "jobproof" (software dev / AI disruption, 80% LTV), "crisis" (EM devaluation / crypto drawdown, 85% LTV), "autopilot" (SME / US productivity normalization, 95% LTV).',
    '- Set realistic simulator multipliers: shockMult (e.g. 1.07 to 1.28), bankShockMult (0.25 to 0.48), normalMult (1.04 to 1.10), bankNormalMult (0.65 to 0.74).',
    '- Palette hex colors to choose from: #7EF2B2, #8DD8FF, #FFE66D, #FFB38A, #D5B8FF, #FF7A7A.',
    '- Return strictly valid JSON matching the provided schema.'
  ].join('\n');

  const userPrompt = [
    `Active UI Language: ${lang}`,
    presetId ? `Selected Preset Profile: ${presetId} (treat as a fresh standalone user profile)` : '',
    `User Message: ${userText || '(URL scan request)'}`,
    `Submitted Company Domain: ${targetUrl ? targetUrl.domain : 'none'}`,
    previousBlueprint ? `Previous Vault Blueprint (refine if user adds constraints): ${previousBlueprint}` : '',
    history.length
      ? `Recent Conversation:\n${history.map((m) => `${m.role.toUpperCase()}: ${m.text}`).join('\n')}`
      : '',
    '--- FETCHED COMPANY WEBSITE ---',
    fetchedContextText,
    '--- LIVE WEB SEARCH RESULTS (Kimi Web Search) ---',
    searchContextText,
    '--- TASK ---',
    'Output the structured anti-cyclical vault JSON. Keep agentReply concise (2-4 crisp sentences), clear, and tailored to the user\'s risks.'
  ]
    .filter(Boolean)
    .join('\n\n');

  // Note: DO NOT pass temperature on Kimi K3 / K3.1 Pro — it is fixed at 1.0.
  const llmPayload = {
    model,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ],
    max_completion_tokens: 12000,
    reasoning_effort: reasoningEffort,
    response_format: {
      type: 'json_schema',
      json_schema: {
        name: 'anti_cyclical_vault',
        strict: true,
        schema: VAULT_JSON_SCHEMA
      }
    }
  };

  let llmRes;
  try {
    llmRes = await fetchWithTimeout(
      `${baseUrl}/chat/completions`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`
        },
        body: JSON.stringify(llmPayload)
      },
      38000
    );
  } catch (err) {
    return res.status(504).json({
      ok: false,
      error: 'kimi_timeout',
      message: `Kimi LLM request timed out (${err.message}). Try setting KIMI_MODEL=kimi-k3.1-pro-highspeed.`
    });
  }

  const rawLlmText = await llmRes.text();
  if (!llmRes.ok) {
    const info = extractKimiErrorInfo(llmRes.status, rawLlmText);
    return res.status(llmRes.status >= 400 && llmRes.status < 600 ? llmRes.status : 502).json({
      ok: false,
      error: info.type,
      message: info.message
    });
  }

  let completion;
  try {
    completion = JSON.parse(rawLlmText);
  } catch {
    return res.status(502).json({ ok: false, error: 'invalid_upstream_json', message: 'Unexpected response from Kimi API.' });
  }

  const choice = completion && Array.isArray(completion.choices) ? completion.choices[0] : null;
  if (choice && choice.finish_reason === 'length') {
    return res.status(502).json({
      ok: false,
      error: 'output_truncated',
      message: 'Kimi output hit the completion token limit before finishing JSON. Try KIMI_REASONING_EFFORT=low.'
    });
  }
  const content = choice && choice.message ? choice.message.content : '';
  if (!content) {
    const reason = choice ? choice.finish_reason : 'unknown';
    return res.status(502).json({
      ok: false,
      error: 'empty_llm_content',
      message: `Kimi returned empty content (finish_reason=${reason}). Try KIMI_REASONING_EFFORT=low or KIMI_MODEL=kimi-k3.1-pro-highspeed.`
    });
  }

  let parsed;
  try {
    parsed = parseStructuredJson(content);
  } catch {
    return res.status(502).json({
      ok: false,
      error: 'json_parse_failed',
      message: 'Kimi response did not match the vault JSON schema.'
    });
  }

  const vRaw = parsed.vault || {};
  const assets = normalizeAssets(vRaw.assets);
  const ltv = Number(clampNum(vRaw.ltv, 0.75, 0.95, 0.85).toFixed(2));
  const matchVaultId = ALLOWED_STARTERS.has(parsed.matchVaultId) ? parsed.matchVaultId : 'autopilot';
  const matchPct = Math.round(clampNum(parsed.matchPct, 50, 99, 82));
  const vaultName = String(vRaw.name || 'Custom Shield Vault').slice(0, 60);
  const customId = makeSafeVaultId(vaultName);

  const simRaw = vRaw.sim || {};
  const sim = {
    shockMult: Number(clampNum(simRaw.shockMult, 1.02, 1.35, 1.15).toFixed(3)),
    bankShockMult: Number(clampNum(simRaw.bankShockMult, 0.2, 0.55, 0.38).toFixed(3)),
    normalMult: Number(clampNum(simRaw.normalMult, 1.01, 1.15, 1.06).toFixed(3)),
    bankNormalMult: Number(clampNum(simRaw.bankNormalMult, 0.55, 0.8, 0.7).toFixed(3)),
    eventText: String(simRaw.eventText || 'Counter-cyclical shock activates the hedge sleeve.').slice(0, 260)
  };

  const sources = [];
  const seenUrls = new Set();
  if (fetchedPage && fetchedPage.url && !seenUrls.has(fetchedPage.url)) {
    seenUrls.add(fetchedPage.url);
    sources.push({
      title: fetchedPage.title || targetUrl.domain,
      url: fetchedPage.url,
      siteName: targetUrl.domain,
      kind: 'fetch'
    });
  }
  for (const r of searchBundle.results) {
    if (r.url && !seenUrls.has(r.url)) {
      seenUrls.add(r.url);
      sources.push({
        title: r.title || r.siteName || r.url,
        url: r.url,
        siteName: r.siteName || '',
        date: r.date || '',
        kind: searchBundle.endpointUsed
      });
    }
  }

  return res.status(200).json({
    ok: true,
    poweredBy: 'kimi',
    model: completion.model || model,
    searchEndpoint: searchBundle.endpointUsed,
    fetchedUrl: fetchedPage ? fetchedPage.url : null,
    agentReply: String(parsed.agentReply || '').slice(0, 900),
    matchVaultId,
    matchPct,
    matchReason: String(parsed.matchReason || '').slice(0, 320),
    appliedNotes: Array.isArray(parsed.appliedNotes)
      ? parsed.appliedNotes.slice(0, 4).map((n) => String(n).slice(0, 90))
      : [],
    urlInsight: targetUrl
      ? {
          domain: targetUrl.domain,
          title: fetchedPage ? fetchedPage.title : '',
          clues: Array.isArray(parsed.urlClues)
            ? parsed.urlClues.slice(0, 4).map((c) => String(c).slice(0, 48))
            : []
        }
      : null,
    sources: sources.slice(0, 6),
    vault: {
      id: customId,
      name: vaultName,
      subtitle: String(vRaw.subtitle || 'Kimi AI Custom Vault').slice(0, 80),
      threat: String(vRaw.threat || '').slice(0, 180),
      shield: String(vRaw.shield || '').slice(0, 180),
      tagline: String(vRaw.tagline || '').slice(0, 220),
      ltv,
      assets,
      sim
    }
  });
};