/**
 * followd.money — Client-Side MVP Application Logic
 *
 * Includes:
 *   - ES (default) / PT / EN internationalization (PyME / PME / SME consistent)
 *   - Interactive 1-year $10,000 Backtrack SVG Chart with "vs. No Vault" comparison
 *   - Starter Vaults collectible deck + custom SVG mascots
 *   - Scout AI anti-cyclical agent connected to /api/agent (Kimi AI + Web Search)
 *     with automatic local heuristic demo fallback when running offline
 *   - Bad-Day Stress-Test Simulator with SVG donut chart
 *   - V1 Congress & Lobby PTR disclosure modal
 *   - LocalStorage-persisted Demo Sandbox ("My Vaults" + virtual International Card)
 */

// ---------------------------------------------------------
// 1. GLOBAL STATE (Spanish default per spec)
// ---------------------------------------------------------
const STORAGE_KEY = 'followd_money_mvp_v3';

const state = {
  lang: 'es',
  heroVaultId: 'jobproof',
  btMonthIdx: 12,
  btShowOpposite: true,
  deckFilter: 'all',
  simVaultId: 'jobproof',
  simDeposit: 10000,
  simMode: 'shock',
  signalTab: 'rep',
  activateVaultId: 'capitol',
  activeVaults: [],
  customVaults: [],
  agentMessages: [],
  agentBusy: false,
  agentLastResult: null,
  agentResultTab: 'custom',
  agentMode: 'checking',
  agentModel: null
};

// ---------------------------------------------------------
// 2. TRANSLATIONS (ES / PT / EN — PyME / PME / SME coherent)
// ---------------------------------------------------------
function L(en, es, pt) {
  if (state.lang === 'en') return en;
  if (state.lang === 'pt') return pt;
  return es;
}

const I18N = {
  nav_sub: { es: 'Escudo Anti-Cíclico', pt: 'Escudo Anti-Cíclico', en: 'Anti-Cyclical Shield' },
  nav_why: { es: 'Por qué no un banco', pt: 'Por que não um banco', en: 'Not a bank app' },
  nav_vaults: { es: 'Cofres', pt: 'Cofres', en: 'Vaults' },
  nav_ai: { es: 'Scout IA', pt: 'Scout IA', en: 'Scout AI' },
  nav_sim: { es: 'Simulador', pt: 'Simulador', en: 'Simulator' },
  nav_signals: { es: 'V1 Congreso', pt: 'V1 Congresso', en: 'V1 Congress' },
  nav_faq: { es: 'FAQ', pt: 'FAQ', en: 'FAQ' },
  nav_my_vaults: { es: 'Mis Cofres', pt: 'Meus Cofres', en: 'My Vaults' },

  hero_badge: {
    es: 'NO ES UN ROBO-ADVISOR DE BANCO',
    pt: 'NÃO É UM ROBO-ADVISOR DE BANCO',
    en: 'NOT A BANK APP ROBO-ADVISOR'
  },
  hero_title_1: { es: 'Tu cofre crece', pt: 'Seu cofre cresce', en: 'Your vault grows' },
  hero_title_hl: { es: 'justo cuando', pt: 'justo quando', en: 'right when' },
  hero_title_2: { es: 'tu ingreso sufre.', pt: 'sua renda cai.', en: 'your income takes a hit.' },
  hero_sub: {
    es: 'Cofres de RWA tokenizados diseñados para moverse al revés de tu trabajo, tu PyME o tu moneda — conectados a una Tarjeta Internacional cuyo límite sube cuando más necesitás liquidez.',
    pt: 'Cofres de RWA tokenizados criados para subir quando seu trabalho, sua PME ou sua moeda caem — ligados a um Cartão Internacional cujo limite aumenta quando você mais precisa.',
    en: 'Tokenized RWA vaults built to move inversely to your job, SME, or currency — paired with an International Card whose credit limit expands right when you need extra liquidity.'
  },
  hero_cta_ai: { es: 'Armar mi cofre con IA', pt: 'Montar cofre com IA', en: 'Build vault with AI' },
  hero_cta_deck: { es: 'Ver cofres', pt: 'Ver cofres', en: 'Explore vaults' },
  hero_cta_sim: { es: 'Simular mal día', pt: 'Simular dia ruim', en: 'Simulate bad day' },
  hero_pill_card: { es: '💳 Tarjeta Internacional', pt: '💳 Cartão Internacional', en: '💳 International Card' },
  hero_pill_v1: {
    es: '🏛️ V1 vivo: Trades del Congreso →',
    pt: '🏛️ V1 ao vivo: Trades do Congresso →',
    en: '🏛️ V1 live: Congress Trades →'
  },

  bt_badge: {
    es: 'BACKTRACK REAL 12 MESES · $10,000',
    pt: 'BACKTRACK REAL 12 MESES · $10,000',
    en: '12-MONTH BACKTRACK · $10,000'
  },
  bt_title: {
    es: '¿Qué pasó con $10,000 puestos hace 1 año?',
    pt: 'O que aconteceu com $10,000 há 1 ano?',
    en: 'What happened to $10,000 put in 1 year ago?'
  },
  bt_vs_btn: { es: 'vs. Sin Cofre', pt: 'vs. Sem Cofre', en: 'vs. No Vault' },
  bt_lbl_wealth: { es: 'Valor del Cofre', pt: 'Valor do Cofre', en: 'Vault Wealth' },
  bt_lbl_credit: { es: 'Límite Tarjeta Int.', pt: 'Limite Cartão Int.', en: 'Int. Card Limit' },
  bt_lbl_novault: { es: 'Sin Cofre', pt: 'Sem Cofre', en: 'No Vault' },
  bt_leg_wealth: { es: 'Cofre', pt: 'Cofre', en: 'Vault' },
  bt_leg_credit: { es: 'Límite Tarjeta', pt: 'Limite Cartão', en: 'Card Limit' },
  bt_leg_opp: { es: 'Escenario Opuesto', pt: 'Cenário Oposto', en: 'Opposite Scenario' },
  bt_hint: { es: 'Tocá un mes para inspeccionar', pt: 'Toque um mês para ver', en: 'Tap any month to inspect' },
  bt_disclaimer: {
    es: "* Backtest ilustrativo Dic '25 → Dic '26 (incluye caídas reales). No garantiza rendimientos futuros.",
    pt: "* Backtest ilustrativo Dez '25 → Dez '26 (inclui quedas reais). Não garante retornos futuros.",
    en: "* Illustrative backtest Dec '25 → Dec '26 (real drawdowns included). Not a guarantee of future returns."
  },
  bt_open_congress: { es: 'Ver PTRs →', pt: 'Ver PTRs →', en: 'Open PTRs →' },

  vs_badge: { es: 'LA GRAN DIFERENCIA', pt: 'A GRANDE DIFERENÇA', en: 'THE BIG DIFFERENCE' },
  vs_title: {
    es: 'Esto NO es un robo-advisor de app bancaria.',
    pt: 'Isto NÃO é um robo-advisor de app bancário.',
    en: 'This is NOT a bank app robo-advisor.'
  },
  vs_sub: {
    es: 'Los robo-advisors tradicionales compran la misma canasta 60/40 aburrida para todos — sin importar si la IA amenaza tu trabajo o si tu moneda se devalúa.',
    pt: 'Robo-advisors tradicionais compram a mesma cesta 60/40 genérica para todo mundo — sem ligar se a IA ameaça seu emprego ou se sua moeda desvaloriza.',
    en: 'Traditional bank app robo-advisors buy the same generic 60/40 basket for everyone — ignoring whether AI threatens your paycheck or FX shocks squeeze your SME.'
  },
  vs_old_tag: { es: '😴 APP BANCARIA CLÁSICA', pt: '😴 APP BANCÁRIO CLÁSSICO', en: '😴 CLASSIC BANK APP' },
  vs_old_sub: { es: 'PRO-CÍCLICA', pt: 'PRÓ-CÍCLICA', en: 'PRO-CYCLICAL' },
  vs_old_title: {
    es: 'Te prestan con sol y te cortan bajo la lluvia',
    pt: 'Emprestam no sol e cortam na chuva',
    en: 'Lends in sunshine, cuts you in the storm'
  },
  vs_old_1: {
    es: 'Mismo portafolio genérico 60/40 que no entiende de qué vivís.',
    pt: 'Mesma carteira 60/40 genérica que ignora sua fonte de renda.',
    en: 'Same generic 60/40 portfolio blind to how you earn money.'
  },
  vs_old_2: {
    es: 'Si tu sector cae, tus inversiones caen al mismo tiempo.',
    pt: 'Se seu setor cai, seus investimentos caem juntos.',
    en: 'When your industry dips, your investments drop right alongside it.'
  },
  vs_old_3: {
    es: 'Cuando necesitás liquidez, el banco te baja el límite de la tarjeta.',
    pt: 'Quando precisa de caixa, o banco reduz o limite do cartão.',
    en: 'Right when you need cash, banks slash your credit card limit.'
  },
  vs_old_result: {
    es: 'Resultado: te quedás sin ingresos Y sin crédito al mismo tiempo.',
    pt: 'Resultado: você fica sem renda E sem crédito ao mesmo tempo.',
    en: 'Result: your income AND your credit line shrink at the exact same moment.'
  },
  vs_new_sub: { es: 'ANTI-CÍCLICO', pt: 'ANTI-CÍCLICO', en: 'ANTI-CYCLICAL' },
  vs_new_title: {
    es: 'Tu escudo sube cuando tu ingreso se frena',
    pt: 'Seu escudo sobe quando sua renda cai',
    en: 'Your shield rises when your income slows'
  },
  vs_new_1: {
    es: 'Activos tokenizados elegidos para ganar cuando tu amenaza golpea.',
    pt: 'Ativos tokenizados escolhidos para subir quando sua ameaça bate.',
    en: 'Tokenized assets curated to rise when your real-world threat hits.'
  },
  vs_new_2: {
    es: 'LTV de 80% a 95% que define el límite de tu Tarjeta Internacional.',
    pt: 'LTV de 80% a 95% que define o limite do seu Cartão Internacional.',
    en: '80%–95% LTV that directly unlocks your International Card credit limit.'
  },
  vs_new_3: {
    es: 'Si el colateral sube en la crisis, tu límite se expande automáticamente.',
    pt: 'Se o colateral sobe na crise, seu limite expande automaticamente.',
    en: 'When collateral rises during a downturn, your spending limit expands automatically.'
  },
  vs_new_result: {
    es: 'Resultado: liquidez extra en tu Tarjeta Internacional justo cuando más la necesitás.',
    pt: 'Resultado: liquidez extra no seu Cartão Internacional na hora que mais precisa.',
    en: 'Result: extra International Card liquidity right when hard times hit.'
  },

  deck_badge: { es: 'MAZO INICIAL · 4 PERFILES', pt: 'DECK INICIAL · 4 PERFIS', en: 'STARTER DECK · 4 PROFILES' },
  deck_title: { es: 'Elegí tu Cofre de Riqueza', pt: 'Escolha seu Cofre de Riqueza', en: 'Pick Your Wealth Vault' },
  deck_sub: {
    es: 'Cada carta muestra tu amenaza real, qué activos la contrarrestan y cuánto crédito desbloquea tu Tarjeta Internacional (LTV).',
    pt: 'Cada carta mostra sua ameaça real, os ativos que a protegem e quanto crédito libera no seu Cartão Internacional (LTV).',
    en: 'Each card shows your real-world threat, the assets built to counter it, and how much International Card credit it unlocks (LTV).'
  },
  deck_spv_note: {
    es: '* SPV*: exposiciones privadas ilustrativas (ej. Anthropic, SpaceX/xAI) sujetas a disponibilidad de emisores y vehículos elegibles. SGOVc / IVVc representan ETFs tokenizados de corta duración / S&P 500.',
    pt: '* SPV*: exposições privadas ilustrativas (ex. Anthropic, SpaceX/xAI) sujeitas à disponibilidade de emissores e veículos elegíveis. SGOVc / IVVc representam ETFs tokenizados de curta duração / S&P 500.',
    en: '* SPV*: illustrative pre-IPO exposures (e.g., Anthropic, SpaceX/xAI) subject to issuer and vehicle availability. SGOVc / IVVc denote tokenized short-duration T-Bill / S&P 500 ETFs.'
  },

  ai_title: {
    es: 'Scout IA: Tu Arquitecto Anti-Cíclico',
    pt: 'Scout IA: Seu Arquiteto Anti-Cíclico',
    en: 'Scout AI: Your Anti-Cyclical Architect'
  },
  ai_status: { es: 'ONLINE · DEMO', pt: 'ONLINE · DEMO', en: 'ONLINE · DEMO' },
  ai_sub: {
    es: 'Contale de qué vivís, cuál es tu mayor costo o pegá la URL de tu empresa. Analiza tus riesgos y arma un cofre anti-cíclico a medida (y te recomienda tu mejor cofre inicial).',
    pt: 'Conte com o que você trabalha, seu maior custo ou cole a URL da sua empresa. Ele analisa seus riscos e monta um cofre anti-cíclico sob medida (e indica o melhor cofre inicial).',
    en: 'Tell it how you earn, your biggest cost, or paste your company URL. It maps your risks into a custom anti-cyclical vault (plus matches your best starter vault).'
  },
  ai_reset: { es: 'Reiniciar chat', pt: 'Reiniciar chat', en: 'Reset chat' },
  ai_scout_name: { es: 'Scout IA', pt: 'Scout IA', en: 'Scout AI' },
  ai_scout_role: { es: '· Estratega de riesgos', pt: '· Estrategista de riscos', en: '· Risk strategist' },
  ai_url_ph: {
    es: 'https://tuempresa.com.ar o github.com/tu-proyecto',
    pt: 'https://suaempresa.com.br ou github.com/seu-projeto',
    en: 'https://yourcompany.com or github.com/your-project'
  },
  ai_url_btn: { es: 'Analizar URL →', pt: 'Analisar URL →', en: 'Scan URL →' },
  ai_try_label: { es: 'Probá un perfil rápido:', pt: 'Teste um perfil rápido:', en: 'Try a quick profile:' },
  ai_chat_ph: {
    es: 'Ej: Soy dev backend en Argentina, cobro en ARS y mi mayor miedo es la IA...',
    pt: 'Ex: Sou dev no Brasil, faturo em BRL e meu maior medo é a IA...',
    en: 'Ex: I am a backend dev facing AI automation and SaaS compute inflation...'
  },
  ai_send_btn: { es: 'Enviar', pt: 'Enviar', en: 'Send' },
  ai_mvp_note: {
    es: '* Motor heurístico local en modo demo MVP: simula el análisis conversacional e inspección básica de dominio/URL sin realizar scraping externo. No constituye asesoramiento financiero.',
    pt: '* Motor heurístico local em modo demo MVP: simula a análise conversacional e leitura básica de domínio/URL sem scraping externo. Não constitui aconselhamento financeiro.',
    en: '* Local heuristic MVP engine: simulates conversational risk profiling and domain/URL insights without live external scraping. Not financial advice.'
  },
  ai_mvp_note_live: {
    es: '* Conectado en vivo a Kimi AI (Web Search + URL Fetch + LLM) vía tu clave segura en Vercel. Las asignaciones no constituyen asesoramiento financiero.',
    pt: '* Conectado ao vivo à Kimi AI (Web Search + URL Fetch + LLM) via sua chave segura na Vercel. As alocações não constituem aconselhamento financeiro.',
    en: '* Powered live by Kimi AI (Web Search + URL Fetch + LLM) via your server-side Vercel key. Allocations are informational, not financial advice.'
  },
  ai_sources_label: {
    es: 'Fuentes web consultadas (Kimi Search)',
    pt: 'Fontes web consultadas (Kimi Search)',
    en: 'Live web sources (Kimi Search)'
  },

  sim_badge: { es: 'SIMULADOR DE MAL DÍA', pt: 'SIMULADOR DE DIA RUIM', en: 'BAD-DAY SIMULATOR' },
  sim_title: {
    es: 'Probá qué pasa cuando golpea la tormenta',
    pt: 'Veja o que acontece quando a tempestade bate',
    en: 'Test what happens when a bad day hits'
  },
  sim_sub: {
    es: 'Compará el crédito de tu Tarjeta Internacional contra lo que haría un banco tradicional si tu sector se frena.',
    pt: 'Compare o crédito do seu Cartão Internacional contra o que um banco tradicional faria se seu setor desacelerar.',
    en: 'Compare your International Card limit against what a traditional bank would do during a downturn.'
  },
  sim_select_vault: { es: '1. Elegí el cofre', pt: '1. Escolha o cofre', en: '1. Pick a vault' },
  sim_deposit_lbl: { es: '2. Colateral inicial', pt: '2. Colateral inicial', en: '2. Starting collateral' },
  sim_scenario_lbl: { es: '3. Escenario', pt: '3. Cenário', en: '3. Scenario' },
  sim_normal: { es: 'Año normal', pt: 'Ano normal', en: 'Normal year' },
  sim_shock: { es: '¡Mal día!', pt: 'Dia ruim!', en: 'Income wrecked!' },
  sim_activate_cta: {
    es: 'Activar este cofre en modo demo',
    pt: 'Ativar este cofre no modo demo',
    en: 'Activate this vault (demo)'
  },
  sim_bar_followd: {
    es: '⚡ followd.money — Límite Tarjeta Internacional',
    pt: '⚡ followd.money — Limite Cartão Internacional',
    en: '⚡ followd.money — International Card Limit'
  },
  sim_bar_bank: {
    es: '🏦 Banco tradicional (recorte pro-cíclico)',
    pt: '🏦 Banco tradicional (corte pró-cíclico)',
    en: '🏦 Traditional bank (pro-cyclical cut)'
  },
  sim_diff_label: { es: 'Liquidez extra vs. banco:', pt: 'Liquidez extra vs. banco:', en: 'Extra liquidity vs. bank:' },

  faq_title: {
    es: 'Preguntas sin letra chica aburrida',
    pt: 'Perguntas sem letras miúdas chatas',
    en: 'FAQ without boring fine print'
  },
  footer_tag: {
    es: 'Cofres anti-cíclicos + Tarjeta Internacional.',
    pt: 'Cofres anti-cíclicos + Cartão Internacional.',
    en: 'Anti-cyclical vaults + International Card.'
  },
  footer_legal_1: {
    es: 'Aviso legal: followd.money NO es una institución financiera, banco ni agente de valores; es una empresa de software.',
    pt: 'Aviso legal: followd.money NÃO é uma instituição financeira, banco ou corretora; é uma empresa de software.',
    en: 'Legal notice: followd.money is NOT a financial institution, bank, or broker-dealer; it is a software company.'
  },
  footer_legal_2: {
    es: 'Los activos digitales y tokenizados son volátiles y su uso queda exclusivamente bajo el riesgo de cada usuario. Nada en este sitio constituye asesoramiento financiero, legal o impositivo. Los datos históricos y simulaciones son ilustrativos y no garantizan resultados futuros.',
    pt: 'Ativos digitais e tokenizados são voláteis e seu uso ocorre exclusivamente sob risco do usuário. Nada neste site constitui aconselhamento financeiro, legal ou tributário. Backtests e simulações são ilustrativos e não garantem retornos futuros.',
    en: 'Digital and tokenized assets are volatile and their use is strictly at the user’s own risk. Nothing on this site constitutes financial, legal, or tax advice. Historical backtests and simulations are illustrative and do not guarantee future performance.'
  },
  footer_legal_3: {
    es: 'El servicio está limitado estrictamente a ciudadanos/personas elegibles NO residentes ni ciudadanos de Estados Unidos, en cumplimiento con los Términos y Condiciones de los activos y commodities tokenizados emitidos por Coinbase, Backed Assets (JE) Limited, Tether y demás emisores correspondientes.',
    pt: 'O serviço é estritamente limitado a cidadãos/pessoas elegíveis NÃO cidadãos nem residentes nos Estados Unidos, conforme os Termos e Condições dos ativos e commodities tokenizados emitidos por Coinbase, Backed Assets (JE) Limited, Tether e demais emissores.',
    en: 'Servicing is strictly limited to eligible non-US citizens/persons in accordance with the Terms & Conditions of tokenized assets and commodities issued by Coinbase, Backed Assets (JE) Limited, Tether, and other respective issuers.'
  },

  sig_badge: { es: 'V1 LIVE PROOF · FOLLOWD.MONEY', pt: 'V1 LIVE PROOF · FOLLOWD.MONEY', en: 'V1 LIVE PROOF · FOLLOWD.MONEY' },
  sig_title: { es: '🏛️ Radar del Congreso y Lobby de EE. UU.', pt: '🏛️ Radar do Congresso e Lobby dos EUA', en: '🏛️ US Congress & Lobby Radar' },
  sig_sub: {
    es: 'Sin humo ni influencers: reportes públicos obligatorios (Periodic Transaction Reports dentro de 45 días y Lobbying Disclosure Act) mapeados a activos tokenizados.',
    pt: 'Sem papo furado: relatórios públicos obrigatórios (Periodic Transaction Reports em 45 dias e Lobbying Disclosure Act) mapeados para ativos tokenizados.',
    en: 'No influencers, no hype: mandatory public filings (Periodic Transaction Reports within 45 days and Lobbying Disclosure Act) mapped to tokenized assets.'
  },
  sig_rep: { es: 'Republicanos', pt: 'Republicanos', en: 'Republicans' },
  sig_dem: { es: 'Demócratas', pt: 'Democratas', en: 'Democrats' },
  sig_col_actor: { es: 'Congresista / Lobby', pt: 'Parlamentar / Lobby', en: 'Lawmaker / Lobby' },
  sig_col_ticker: { es: 'Ticker', pt: 'Ticker', en: 'Ticker' },
  sig_col_action: { es: 'Mov.', pt: 'Mov.', en: 'Action' },
  sig_col_size: { es: 'Rango / Gasto', pt: 'Faixa / Gasto', en: 'Size / Spend' },
  sig_col_date: { es: 'Reporte', pt: 'Data', en: 'Filed' },
  sig_note: {
    es: '* Backtest hipotético basado en reportes públicos PTR/LDA. Datos de muestra para la demo MVP; no es consejo financiero.',
    pt: '* Backtest hipotético baseado em relatórios públicos PTR/LDA. Dados ilustrativos para o MVP; não é recomendação.',
    en: '* Hypothetical backtest based on public PTR/LDA filings. Sample MVP feed; not financial advice.'
  },
  sig_activate_cap: { es: 'Activar Cofre Capitolio →', pt: 'Ativar Cofre Capitólio →', en: 'Activate Capitol Vault →' },

  act_ltv_lbl: { es: 'LTV de Tarjeta Internacional:', pt: 'LTV do Cartão Internacional:', en: 'International Card LTV:' },
  act_dep_lbl: { es: 'Depósito inicial simulado (USD)', pt: 'Depósito inicial simulado (USD)', en: 'Simulated starting deposit (USD)' },
  act_limit_est: { es: 'Límite estimado Tarjeta Internacional:', pt: 'Limite estimado Cartão Internacional:', en: 'Est. International Card limit:' },
  act_email_lbl: { es: 'Email para lista prioritaria (opcional)', pt: 'E-mail para lista prioritária (opcional)', en: 'Waitlist email (optional)' },
  act_consent: {
    es: 'Confirmo que NO soy ciudadano ni residente de EE. UU., entiendo que followd.money es una empresa de software (no un banco) y que los activos tokenizados (Coinbase, Backed Assets (JE) Limited, Tether, etc.) conllevan riesgo y volatilidad.',
    pt: 'Confirmo que NÃO sou cidadão nem residente nos EUA, entendo que followd.money é uma empresa de software (não um banco) e que ativos tokenizados (Coinbase, Backed Assets (JE) Limited, Tether, etc.) envolvem risco e volatilidade.',
    en: 'I confirm I am NOT a US citizen or resident, understand followd.money is a software company (not a bank), and acknowledge tokenized assets (Coinbase, Backed Assets (JE) Limited, Tether, etc.) carry risk and volatility.'
  },
  act_confirm_btn: { es: 'Emitir Tarjeta Internacional Demo →', pt: 'Emitir Cartão Internacional Demo →', en: 'Issue Demo International Card →' },

  mv_title: { es: '🎒 Mis Cofres y Tarjeta Internacional', pt: '🎒 Meus Cofres e Cartão Internacional', en: '🎒 My Vaults & International Card' },
  mv_reset_session: { es: 'Borrar sesión demo', pt: 'Limpar sessão demo', en: 'Clear demo session' },
  btn_close: { es: 'Cerrar', pt: 'Fechar', en: 'Close' }
};

// ---------------------------------------------------------
// 3. CUSTOM INLINE SVG MASCOTS (Moomin x Pokémon vibes)
// ---------------------------------------------------------
function getMascotSvg(vaultId) {
  if (vaultId === 'capitol') {
    return `<svg viewBox="0 0 80 80" class="w-16 h-16 mascot-bob" aria-hidden="true">
      <ellipse cx="40" cy="68" rx="22" ry="5" fill="#1E1B18" opacity="0.12"/>
      <path d="M22 44 C20 26, 60 26, 58 44 L56 60 C56 64, 24 64, 24 60 Z" fill="#FFFFFF" stroke="#1E1B18" stroke-width="3"/>
      <path d="M20 28 C20 14, 60 14, 60 28 Z" fill="#D5B8FF" stroke="#1E1B18" stroke-width="3"/>
      <rect x="14" y="26" width="52" height="7" rx="3.5" fill="#FFE66D" stroke="#1E1B18" stroke-width="2.5"/>
      <circle cx="32" cy="44" r="3" fill="#1E1B18"/>
      <circle cx="48" cy="44" r="3" fill="#1E1B18"/>
      <path d="M35 52 Q40 56 45 52" fill="none" stroke="#1E1B18" stroke-width="2.8" stroke-linecap="round"/>
      <circle cx="26" cy="49" r="3" fill="#FFB38A" opacity="0.8"/>
      <circle cx="54" cy="49" r="3" fill="#FFB38A" opacity="0.8"/>
    </svg>`;
  }
  if (vaultId === 'jobproof') {
    return `<svg viewBox="0 0 80 80" class="w-16 h-16 mascot-bob" aria-hidden="true">
      <ellipse cx="40" cy="68" rx="22" ry="5" fill="#1E1B18" opacity="0.12"/>
      <path d="M22 28 L16 14 L30 22 Z" fill="#8DD8FF" stroke="#1E1B18" stroke-width="3" stroke-linejoin="round"/>
      <path d="M58 28 L64 14 L50 22 Z" fill="#8DD8FF" stroke="#1E1B18" stroke-width="3" stroke-linejoin="round"/>
      <rect x="18" y="22" width="44" height="40" rx="18" fill="#8DD8FF" stroke="#1E1B18" stroke-width="3"/>
      <rect x="23" y="34" width="14" height="10" rx="4" fill="#FFFFFF" stroke="#1E1B18" stroke-width="2.5"/>
      <rect x="43" y="34" width="14" height="10" rx="4" fill="#FFFFFF" stroke="#1E1B18" stroke-width="2.5"/>
      <line x1="37" y1="39" x2="43" y2="39" stroke="#1E1B18" stroke-width="2.5"/>
      <circle cx="30" cy="39" r="2.2" fill="#1E1B18"/>
      <circle cx="50" cy="39" r="2.2" fill="#1E1B18"/>
      <path d="M34 52 Q40 56 46 52" fill="none" stroke="#1E1B18" stroke-width="2.8" stroke-linecap="round"/>
    </svg>`;
  }
  if (vaultId === 'crisis') {
    return `<svg viewBox="0 0 80 80" class="w-16 h-16 mascot-bob" aria-hidden="true">
      <ellipse cx="40" cy="68" rx="22" ry="5" fill="#1E1B18" opacity="0.12"/>
      <path d="M18 32 C18 14, 62 14, 62 32 L58 60 C58 64, 22 64, 22 60 Z" fill="#FFE66D" stroke="#1E1B18" stroke-width="3"/>
      <path d="M40 16 L44 26 L36 26 Z" fill="#FFB38A" stroke="#1E1B18" stroke-width="2.2" stroke-linejoin="round"/>
      <circle cx="32" cy="41" r="3" fill="#1E1B18"/>
      <circle cx="48" cy="41" r="3" fill="#1E1B18"/>
      <path d="M35 49 Q40 53 45 49" fill="none" stroke="#1E1B18" stroke-width="2.8" stroke-linecap="round"/>
      <rect x="25" y="54" width="30" height="8" rx="4" fill="#7EF2B2" stroke="#1E1B18" stroke-width="2.2"/>
    </svg>`;
  }
  if (vaultId === 'autopilot') {
    return `<svg viewBox="0 0 80 80" class="w-16 h-16 mascot-bob" aria-hidden="true">
      <ellipse cx="40" cy="68" rx="22" ry="5" fill="#1E1B18" opacity="0.12"/>
      <path d="M39 21 C39 10, 50 9, 53 15 C46 19, 41 21, 39 21 Z" fill="#109457" stroke="#1E1B18" stroke-width="2.5" stroke-linejoin="round"/>
      <circle cx="40" cy="42" r="22" fill="#7EF2B2" stroke="#1E1B18" stroke-width="3"/>
      <circle cx="32" cy="40" r="3" fill="#1E1B18"/>
      <circle cx="48" cy="40" r="3" fill="#1E1B18"/>
      <path d="M34 49 Q40 54 46 49" fill="none" stroke="#1E1B18" stroke-width="2.8" stroke-linecap="round"/>
      <circle cx="24" cy="46" r="3.2" fill="#FFB38A"/>
      <circle cx="56" cy="46" r="3.2" fill="#FFB38A"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 80 80" class="w-16 h-16 mascot-bob" aria-hidden="true">
    <ellipse cx="40" cy="68" rx="22" ry="5" fill="#1E1B18" opacity="0.12"/>
    <circle cx="40" cy="40" r="22" fill="#FFB38A" stroke="#1E1B18" stroke-width="3"/>
    <path d="M40 11 L43 19 L51 19 L45 24 L47 32 L40 27 L33 32 L35 24 L29 19 L37 19 Z" fill="#FFE66D" stroke="#1E1B18" stroke-width="2"/>
    <circle cx="32" cy="42" r="3" fill="#1E1B18"/>
    <circle cx="48" cy="42" r="3" fill="#1E1B18"/>
    <path d="M34 51 Q40 55 46 51" fill="none" stroke="#1E1B18" stroke-width="2.8" stroke-linecap="round"/>
  </svg>`;
}

// ---------------------------------------------------------
// 4. STARTER VAULTS + 12-MONTH BACKTRACK DATA (13 points)
// ---------------------------------------------------------
const BT_MONTHS = [
  { es: "Dic '25", pt: "Dez '25", en: "Dec '25", short: "D'25" },
  { es: "Ene '26", pt: "Jan '26", en: "Jan '26", short: "E" },
  { es: "Feb '26", pt: "Fev '26", en: "Feb '26", short: "F" },
  { es: "Mar '26", pt: "Mar '26", en: "Mar '26", short: "M" },
  { es: "Abr '26", pt: "Abr '26", en: "Apr '26", short: "A" },
  { es: "May '26", pt: "Mai '26", en: "May '26", short: "M" },
  { es: "Jun '26", pt: "Jun '26", en: "Jun '26", short: "J" },
  { es: "Jul '26", pt: "Jul '26", en: "Jul '26", short: "J" },
  { es: "Ago '26", pt: "Ago '26", en: "Aug '26", short: "A" },
  { es: "Sep '26", pt: "Set '26", en: "Sep '26", short: "S" },
  { es: "Oct '26", pt: "Out '26", en: "Oct '26", short: "O" },
  { es: "Nov '26", pt: "Nov '26", en: "Nov '26", short: "N" },
  { es: "Dic '26", pt: "Dez '26", en: "Dec '26", short: "D'26" }
];

const VAULTS = [
  {
    id: 'capitol',
    category: 'policy',
    ltv: 0.80,
    bgClass: 'bg-lilac/40',
    pillClass: 'bg-lilac',
    name: { es: 'Cofre Capitolio', pt: 'Cofre Capitólio', en: 'The Capitol Vault' },
    subtitle: {
      es: 'Insider Político EE. UU. · PTRs Congreso',
      pt: 'Insider Político EUA · PTRs Congresso',
      en: 'US Political Insider · Congress PTRs'
    },
    threat: {
      es: 'Cambios regulatorios, aranceles y leyes sorpresa',
      pt: 'Mudanças regulatórias, tarifas e leis surpresa',
      en: 'Sudden regulation shifts, tariffs & policy shocks'
    },
    shield: {
      es: 'Sigue compras/ventas declaradas del Congreso y Lobby',
      pt: 'Segue compras/vendas declaradas do Congresso e Lobby',
      en: 'Tracks disclosed US Congress & Lobby trades'
    },
    tagline: {
      es: 'Nuestra V1 viva en followd.money: convertí el ruido político en un escudo con Tarjeta Internacional.',
      pt: 'Nossa V1 ao vivo no followd.money: transforme ruído político em escudo com Cartão Internacional.',
      en: 'Our live V1 at followd.money: turn political cycles into a shield backed by an International Card.'
    },
    assets: [
      { ticker: 'PTR-TECH', label: 'Congress Tech Picks', pct: 35, color: '#D5B8FF' },
      { ticker: 'PTR-DEF', label: 'Defense & Infra', pct: 25, color: '#8DD8FF' },
      { ticker: 'PTR-HLTH', label: 'Healthcare / Lobby', pct: 20, color: '#FFB38A' },
      { ticker: 'SGOVc', label: '2M T-Bill ETF', pct: 20, color: '#7EF2B2' }
    ],
    sim: {
      shockMult: 1.19,
      bankShockMult: 0.42,
      normalMult: 1.07,
      bankNormalMult: 0.72,
      eventText: {
        es: 'Se aprueba un paquete regulatorio inesperado: las acciones vinculadas a comités clave suben y expanden tu límite de Tarjeta Internacional.',
        pt: 'Um pacote regulatório inesperado é aprovado: ações ligadas a comitês-chave sobem e ampliam o limite do seu Cartão Internacional.',
        en: 'A surprise regulatory bill passes: committee-favored equities rally and expand your International Card limit.'
      }
    },
    backtrack: {
      wealth:  [10000, 10180, 10390, 10220, 10540, 10810, 11020, 11180, 11050, 11320, 11590, 11780, 11940],
      noVault: [10000, 9890,  9740,  9580,  9350,  9120,  8940,  8810,  8690,  8520,  8410,  8310,  8240],
      note: {
        es: 'Backtest ilustrativo de 12m siguiendo PTRs públicos vs. posicionamiento contrario al ciclo regulatorio.',
        pt: 'Backtest ilustrativo de 12m seguindo PTRs públicos vs. aposta oposta ao ciclo regulatório.',
        en: 'Illustrative 12m PTR backtest vs. betting on the opposite political/policy outcome.'
      },
      events: {
        0: { es: 'Inicio con $10,000 repartidos entre sectores clave declarados en PTRs.', pt: 'Início com $10,000 nos setores-chave declarados em PTRs.', en: 'Start with $10,000 across key disclosed PTR sectors.' },
        3: { es: 'Volatilidad arancelaria golpea al bando opuesto (-4.2%); el cofre defiende con T-Bills.', pt: 'Volatilidade tarifária bate no lado oposto (-4.2%); o cofre segura com T-Bills.', en: 'Tariff noise hits the opposite trade (-4.2%); T-Bill buffer cushions the vault.' },
        6: { es: 'Contratos de defensa e infraestructura impulsan el cofre a $11,020.', pt: 'Contratos de defesa e infraestrutura levam o cofre a $11,020.', en: 'Defense and infrastructure awards lift the vault to $11,020.' },
        10: { es: 'Rebalanceo tras reportes trimestrales de Lobby amplía tu límite a $9,272.', pt: 'Rebalanceamento pós-relatórios de Lobby amplia seu limite para $9,272.', en: 'Post-filing Lobby rebalance lifts your card limit to $9,272.' },
        12: { es: 'Cierre 12m: Cofre $11,940 (+19.4%) vs. apuesta política opuesta $8,240 (-17.6%).', pt: 'Fim 12m: Cofre $11,940 (+19.4%) vs. aposta oposta $8,240 (-17.6%).', en: '12m finish: Vault $11,940 (+19.4%) vs. opposite policy bet $8,240 (-17.6%).' }
      }
    }
  },
  {
    id: 'jobproof',
    category: 'tech',
    ltv: 0.80,
    bgClass: 'bg-sky/40',
    pillClass: 'bg-sky',
    name: { es: 'Cofre Anti-Despido IA', pt: 'Cofre Anti-Demissão IA', en: 'The Job-Proof Vault' },
    subtitle: {
      es: 'Para Devs & Tech · Si la IA te reemplaza, te paga',
      pt: 'Para Devs & Tech · Se a IA te trocar, ela paga',
      en: 'For Software Devs · If AI takes your job, it pays'
    },
    threat: {
      es: 'Automatización con IA y recortes de sueldos tech',
      pt: 'Automação por IA e cortes salariais em tech',
      en: 'AI code automation, layoffs & compute inflation'
    },
    shield: {
      es: 'Exposición a NVIDIA + labs líderes (Anthropic / xAI)',
      pt: 'Exposição a NVIDIA + labs líderes (Anthropic / xAI)',
      en: 'Long NVIDIA + frontier AI labs (Anthropic / SpaceX-xAI)'
    },
    tagline: {
      es: 'Si las máquinas hacen tu código más barato, los dueños del cómputo financian tu Tarjeta Internacional.',
      pt: 'Se as máquinas barateiam seu código, os donos da computação financiam seu Cartão Internacional.',
      en: 'If AI models compress dev salaries, the compute winners expand your International Card limit.'
    },
    assets: [
      { ticker: 'NVDA', label: 'NVIDIA (Tokenized)', pct: 40, color: '#7EF2B2' },
      { ticker: 'ANT*', label: 'Anthropic (SPV*)', pct: 35, color: '#8DD8FF' },
      { ticker: 'SPCX*', label: 'SpaceX / xAI (SPV*)', pct: 25, color: '#D5B8FF' }
    ],
    sim: {
      shockMult: 1.28,
      bankShockMult: 0.32,
      normalMult: 1.09,
      bankNormalMult: 0.72,
      eventText: {
        es: 'Un boom de agentes de código recorta tu tarifa freelance: tu exposición a IA/hardware dispara el colateral y suma liquidez a tu Tarjeta Internacional.',
        pt: 'Um boom de agentes de código reduz seu freela: sua posição em IA/hardware dispara o colateral e expande seu Cartão Internacional.',
        en: 'An autonomous coding wave cuts dev billing rates: AI & compute collateral surges, expanding your International Card runway.'
      }
    },
    backtrack: {
      wealth:  [10000, 10290, 10640, 10310, 10780, 11140, 11490, 11260, 11680, 12050, 12340, 12590, 12800],
      noVault: [10000, 9650,  9320,  8980,  8540,  8120,  7850,  7590,  7310,  7060,  6820,  6600,  6400],
      note: {
        es: 'Refleja NVDA cayendo ~22% YoY en tramos volátiles compensado por rondas privadas de Anthropic/SpaceX-xAI (SPV*) vs. pérdida de ingreso tech sin cobertura.',
        pt: 'Mostra NVDA oscilando (-22% em trechos) compensada por ganhos em Anthropic/SpaceX-xAI (SPV*) vs. perda de renda tech sem proteção.',
        en: 'Shows real NVDA swings (-22% drawdown periods) offset by Anthropic & SpaceX/xAI (SPV*) vs. unhedged AI layoff/rate-cut burn.'
      },
      events: {
        0: { es: 'Inicio $10,000: 40% NVDA, 35% Anthropic (SPV*), 25% SpaceX/xAI (SPV*).', pt: 'Início $10,000: 40% NVDA, 35% Anthropic (SPV*), 25% SpaceX/xAI (SPV*).', en: 'Start $10,000: 40% NVDA, 35% Anthropic (SPV*), 25% SpaceX/xAI (SPV*).' },
        3: { es: 'Corrección de chips golpea NVDA, pero las rondas privadas de IA sostienen el cofre.', pt: 'Correção de chips derruba NVDA, mas rodadas privadas de IA seguram o cofre.', en: 'Chip pullback hits NVDA, while private AI markups keep the vault afloat.' },
        7: { es: 'Nuevos agentes reducen horas facturables; sin cofre caés a $7,590.', pt: 'Novos agentes cortam horas faturáveis; sem cofre você cai a $7,590.', en: 'Coding agents squeeze dev hours; unhedged scenario falls to $7,590.' },
        12: { es: 'Cierre 12m: Cofre $12,800 (+28.0%) con $10,240 de límite vs. $6,400 (-36.0%) sin cobertura.', pt: 'Fim 12m: Cofre $12,800 (+28.0%) com $10,240 de limite vs. $6,400 (-36.0%) sem cofre.', en: '12m finish: Vault $12,800 (+28.0%) with $10,240 card limit vs. $6,400 (-36.0%) unhedged.' }
      }
    }
  },
  {
    id: 'crisis',
    category: 'em',
    ltv: 0.85,
    bgClass: 'bg-butter/55',
    pillClass: 'bg-butter',
    name: { es: 'Cofre Anti-Crisis EM', pt: 'Cofre Anti-Crise EM', en: 'Crisis-Proof Vault' },
    subtitle: {
      es: 'Anti-exposición Mercados Emergentes',
      pt: 'Anti-exposição Mercados Emergentes',
      en: 'Emerging Market Anti-Exposure'
    },
    threat: {
      es: 'Devaluación local, inflación y corralitos bancarios',
      pt: 'Desvalorização local, inflação e travas bancárias',
      en: 'Local currency devaluations, inflation & capital controls'
    },
    shield: {
      es: 'T-Bills EE. UU. (2M) + Oro (XAUT) + Bitcoin',
      pt: 'T-Bills EUA (2M) + Ouro (XAUT) + Bitcoin',
      en: 'Tokenized 2M US T-Bills + Gold (XAUT) + Bitcoin'
    },
    tagline: {
      es: 'Blindaje en activos duros fuera de tu banco local, listo para usar en todo el mundo con 85% LTV.',
      pt: 'Blindagem em ativos fortes fora do banco local, pronta para uso global com 85% LTV.',
      en: 'Hard-asset armor outside local banks, spendable worldwide at 85% LTV.'
    },
    assets: [
      { ticker: 'SGOVc', label: 'Coinbase/BLK 2M T-Bill', pct: 50, color: '#7EF2B2' },
      { ticker: 'XAUT', label: 'Tether Gold', pct: 30, color: '#FFE66D' },
      { ticker: 'BTC', label: 'Bitcoin', pct: 20, color: '#FFB38A' }
    ],
    sim: {
      shockMult: 1.14,
      bankShockMult: 0.30,
      normalMult: 1.06,
      bankNormalMult: 0.68,
      eventText: {
        es: 'Salto cambiario y cepo local: el Oro y los T-Bills suben en moneda local mientras tu Tarjeta Internacional mantiene poder de compra global.',
        pt: 'Choque cambial local: Ouro e T-Bills protegem seu patrimônio enquanto o Cartão Internacional mantém poder de compra global.',
        en: 'Local FX shock hits: T-Bills and Gold preserve dollar value while your International Card keeps global spending alive.'
      }
    },
    backtrack: {
      wealth:  [10000, 10120, 9640, 9210, 9050, 9320, 8990, 8720, 8860, 8590, 8380, 8290, 8475],
      noVault: [10000, 9810,  8240, 7420, 6980, 7360, 6510, 6080, 6290, 5690, 5210, 4980, 5150],
      note: {
        es: 'Ejemplo honesto del drawdown cripto 2026: BTC puro cayó -48.5%, mientras T-Bills + Oro amortiguaron 33 puntos (-15.3%).',
        pt: 'Exemplo honesto da queda cripto 2026: BTC puro caiu -48.5%, enquanto T-Bills + Ouro seguraram 33 pontos (-15.3%).',
        en: 'Honest 2026 crypto drawdown replay: pure BTC fell -48.5%, while T-Bills + Gold cushioned 33 points (-15.3%).'
      },
      events: {
        0: { es: 'Inicio $10,000: 50% T-Bills (SGOVc), 30% Oro (XAUT), 20% BTC.', pt: 'Início $10,000: 50% T-Bills (SGOVc), 30% Ouro (XAUT), 20% BTC.', en: 'Start $10,000: 50% T-Bills (SGOVc), 30% Gold (XAUT), 20% BTC.' },
        2: { es: 'Fuerte corrección en BTC (-17.6%): el oro y las letras evitan el golpe.', pt: 'Forte queda no BTC (-17.6%): ouro e letras seguram o impacto.', en: 'Sharp BTC drawdown (-17.6%): Gold and T-Bills dampen the drop.' },
        7: { es: 'Invierno cripto profundo: BTC puro en $6,080 vs. cofre en $8,720.', pt: 'Inverno cripto: BTC puro em $6,080 vs. cofre em $8,720.', en: 'Deep crypto slump: pure BTC at $6,080 vs. vault at $8,720.' },
        12: { es: 'Cierre 12m: Cofre $8,475 (-15.3%) vs. BTC puro $5,150 (-48.5%) — +$3,325 protegidos.', pt: 'Fim 12m: Cofre $8,475 (-15.3%) vs. BTC puro $5,150 (-48.5%) — +$3,325 protegidos.', en: '12m finish: Vault $8,475 (-15.3%) vs. pure BTC $5,150 (-48.5%) — +$3,325 cushioned.' }
      }
    }
  },
  {
    id: 'autopilot',
    category: 'em',
    ltv: 0.95,
    bgClass: 'bg-mint/45',
    pillClass: 'bg-mint',
    name: { es: 'Tesorería PyME 95', pt: 'Tesouraria PME 95', en: 'Autopilot Treasury (SME 95)' },
    subtitle: {
      es: 'Normalización PyME · Liquidez casi total',
      pt: 'Normalização PME · Liquidez quase total',
      en: 'SME Normalization · Max liquidity'
    },
    threat: {
      es: 'Tu PyME pierde competitividad vs. productividad EE. UU. y USD',
      pt: 'Sua PME perde competitividade vs. produtividade EUA e USD',
      en: 'Local SME eroded by US productivity (+3–4.9%) & stronger USD'
    },
    shield: {
      es: 'T-Bills 2M (SGOVc) + S&P 500 tokenizado (IVVc)',
      pt: 'T-Bills 2M (SGOVc) + S&P 500 tokenizado (IVVc)',
      en: 'Tokenized 2M T-Bills (SGOVc) + S&P 500 (IVVc)'
    },
    tagline: {
      es: 'Para PyMEs que necesitan usar el 95% de su caja hoy en Tarjeta Internacional sin quedar atrás del dólar ni del S&P.',
      pt: 'Para PMEs que precisam usar 95% do caixa hoje no Cartão Internacional sem perder para o dólar nem o S&P.',
      en: 'Built for SMEs needing 95% working-capital access on an International Card while riding US productivity.'
    },
    assets: [
      { ticker: 'SGOVc', label: 'Coinbase/BLK 2M T-Bill', pct: 65, color: '#7EF2B2' },
      { ticker: 'IVVc', label: 'Coinbase/BLK S&P 500', pct: 35, color: '#8DD8FF' }
    ],
    sim: {
      shockMult: 1.09,
      bankShockMult: 0.45,
      normalMult: 1.06,
      bankNormalMult: 0.74,
      eventText: {
        es: 'El dólar sube y la productividad de EE. UU. acelera sobre tu margen local: tu caja en S&P 500 + T-Bills sostiene tu límite al 95% LTV.',
        pt: 'O dólar sobe e a produtividade dos EUA aperta sua margem local: seu caixa em S&P 500 + T-Bills sustenta seu limite em 95% LTV.',
        en: 'USD climbs and US productivity compresses local SME margins: S&P 500 + T-Bills preserve your 95% LTV spending line.'
      }
    },
    backtrack: {
      wealth:  [10000, 10055, 10110, 10040, 10145, 10210, 10285, 10315, 10360, 10410, 10445, 10485, 10518],
      noVault: [10000, 9870,  9730,  9590,  9480,  9340,  9220,  9080,  8960,  8840,  8710,  8590,  8490],
      note: {
        es: 'Basado en USD/ARS (+11.8% a ~15% anual) + aceleración de productividad EE. UU. (>3% a 4.9% anualizado BLS) ≈ ~15–20% de erosión PyME sin cobertura.',
        pt: 'Baseado em valorização do USD (~12%–15% a.a.) + produtividade EUA (>3% a 4.9% BLS) ≈ ~15–20% de erosão PME sem proteção.',
        en: 'Grounded in USD/ARS appreciation (~12–15% YoY) + US productivity surge (+3% to +4.9% BLS annualized) ≈ ~15–20% unhedged SME wealth erosion.'
      },
      events: {
        0: { es: 'Inicio $10,000 de caja PyME: 65% SGOVc + 35% IVVc (95% LTV).', pt: 'Início $10,000 de caixa PME: 65% SGOVc + 35% IVVc (95% LTV).', en: 'Start $10,000 SME treasury: 65% SGOVc + 35% IVVc (95% LTV).' },
        4: { es: 'El dólar gana terreno y encarece insumos; el S&P compensa la brecha.', pt: 'O dólar sobe e encarece insumos; o S&P compensa a diferença.', en: 'Stronger USD squeezes local inputs; S&P 500 offsets the gap.' },
        8: { es: 'Productividad EE. UU. sobre 3% anual castiga a la PyME no dolarizada.', pt: 'Produtividade EUA acima de 3% pressiona PMEs locais sem proteção.', en: 'US productivity >3% YoY erodes unhedged local SME competitiveness.' },
        12: { es: 'Cierre 12m: Cofre $10,518 (+5.2%, $9,992 límite) vs. caja local $8,490 (-15.1%).', pt: 'Fim 12m: Cofre $10,518 (+5.2%, $9,992 limite) vs. caixa local $8,490 (-15.1%).', en: '12m finish: Vault $10,518 (+5.2%, $9,992 limit) vs. unhedged SME cash $8,490 (-15.1%).' }
      }
    }
  }
];

// Sample V1 Congress / Lobby PTR disclosures for the modal
const SIGNAL_FEEDS = {
  rep: [
    { actor: 'M. McCaul (R-TX)', ticker: 'NVDA', action: 'BUY', size: '$250k–$500k', date: '18 Dic' },
    { actor: 'T. Tuberville (R-AL)', ticker: 'LMT', action: 'BUY', size: '$100k–$250k', date: '14 Dic' },
    { actor: 'D. Crenshaw (R-TX)', ticker: 'XOM', action: 'BUY', size: '$50k–$100k', date: '11 Dic' },
    { actor: 'M. Green (R-TN)', ticker: 'MSFT', action: 'BUY', size: '$100k–$250k', date: '08 Dic' }
  ],
  dem: [
    { actor: 'N. Pelosi (D-CA)', ticker: 'NVDA', action: 'CALL', size: '$1M–$5M', date: '16 Dic' },
    { actor: 'R. Khanna (D-CA)', ticker: 'AMZN', action: 'BUY', size: '$50k–$100k', date: '12 Dic' },
    { actor: 'D. Goldman (D-NY)', ticker: 'META', action: 'BUY', size: '$100k–$250k', date: '09 Dic' },
    { actor: 'J. Gottheimer (D-NJ)', ticker: 'GOOGL', action: 'BUY', size: '$15k–$50k', date: '04 Dic' }
  ],
  lobby: [
    { actor: 'Defense Tech Coalition', ticker: 'PLTR', action: 'LDA↑', size: '$4.2M Q4', date: '17 Dic' },
    { actor: 'Pharma Access Group', ticker: 'LLY', action: 'LDA↑', size: '$6.8M Q4', date: '13 Dic' },
    { actor: 'AI Compute Alliance', ticker: 'TSM', action: 'LDA↑', size: '$3.5M Q4', date: '10 Dic' },
    { actor: 'US Energy Council', ticker: 'CVX', action: 'LDA↑', size: '$5.1M Q4', date: '05 Dic' }
  ]
};

const FAQS = [
  {
    q: {
      es: '¿Por qué dicen que NO es un robo-advisor de app bancaria?',
      pt: 'Por que dizem que NÃO é um robo-advisor de app bancário?',
      en: 'Why do you say this is NOT a bank app robo-advisor?'
    },
    a: {
      es: 'Porque un robo-advisor tradicional invierte a todos en una canasta genérica 60/40 sin mirar tu riesgo real. followd.money arma un cofre anti-cíclico diseñado para subir justo cuando tu trabajo, PyME o moneda local se complica — y te da liquidez inmediata vía Tarjeta Internacional.',
      pt: 'Porque um robo-advisor tradicional coloca todo mundo numa cesta 60/40 genérica sem olhar seu risco real. O followd.money monta um cofre anti-cíclico feito para subir justo quando seu trabalho, PME ou moeda local aperta — com liquidez imediata via Cartão Internacional.',
      en: 'Traditional bank app robo-advisors put everyone into the same generic 60/40 basket blind to your actual income risk. followd.money builds a counter-cyclical vault meant to gain right when your job, SME, or local currency gets hit — unlocking instant liquidity via an International Card.'
    }
  },
  {
    q: {
      es: '¿Qué significa exactamente LTV (80%, 85%, 95%)?',
      pt: 'O que significa exatamente LTV (80%, 85%, 95%)?',
      en: 'What does LTV (80%, 85%, 95%) mean?'
    },
    a: {
      es: 'LTV (Loan-to-Value) define cuánto límite de crédito tenés disponible en tu Tarjeta Internacional respecto al valor de tu cofre. Ejemplo: $10,000 en un cofre de 95% LTV habilitan hasta $9,500 de límite sin vender tus activos.',
      pt: 'LTV (Loan-to-Value) define quanto limite de crédito você tem no Cartão Internacional sobre o valor do cofre. Ex: $10,000 em um cofre 95% LTV liberam até $9,500 de limite sem vender seus ativos.',
      en: 'LTV (Loan-to-Value) determines how much credit line sits on your International Card relative to your vault value. Example: $10,000 in a 95% LTV vault unlocks up to $9,500 without selling your collateral.'
    }
  },
  {
    q: {
      es: '¿Cómo funciona Scout IA cuando pego la URL de mi empresa?',
      pt: 'Como funciona o Scout IA quando colo a URL da minha empresa?',
      en: 'How does Scout AI work when I paste my company URL?'
    },
    a: {
      es: 'En Vercel con KIMI_API_KEY activa, nuestro backend (/api/agent) lee tu web y consulta búsquedas en vivo con Kimi Web Search para detectar tu modelo de negocio, competencia y riesgos macro — y luego sintetiza tu cofre anti-cíclico. Si probás offline, corre un motor demo local.',
      pt: 'Na Vercel com KIMI_API_KEY ativa, nosso backend (/api/agent) lê seu site e faz buscas ao vivo via Kimi Web Search para mapear seu modelo de negócio e riscos macro — montando seu cofre sob medida. Offline, roda um motor demo local.',
      en: 'When deployed on Vercel with KIMI_API_KEY set, our /api/agent endpoint fetches your site and runs live Kimi Web Search to identify business risks and macro headwinds — then builds a bespoke vault. In offline previews, it uses a fast local demo engine.'
    }
  },
  {
    q: {
      es: '¿followd.money custodia mi dinero o es un banco?',
      pt: 'O followd.money custodia meu dinheiro ou é um banco?',
      en: 'Does followd.money hold my funds or act as a bank?'
    },
    a: {
      es: 'No. followd.money es una empresa de software, no una institución financiera. Los activos tokenizados son emitidos por terceros (Coinbase, Backed Assets (JE) Limited, Tether, etc.) bajo sus propios términos y solo para personas elegibles no estadounidenses.',
      pt: 'Não. O followd.money é uma empresa de software, não uma instituição financeira. Os ativos tokenizados são emitidos por terceiros (Coinbase, Backed Assets (JE) Limited, Tether, etc.) sob seus termos e apenas para pessoas elegíveis fora dos EUA.',
      en: 'No. followd.money is a software company, not a financial institution. Tokenized assets are issued by third parties (Coinbase, Backed Assets (JE) Limited, Tether, etc.) under their own T&Cs strictly for eligible non-US persons.'
    }
  }
];

// ---------------------------------------------------------
// 5. UTILITY HELPERS (Sanitization, Formatting, Storage)
// ---------------------------------------------------------
function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeHttpUrl(raw) {
  if (!raw || typeof raw !== 'string') return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') return parsed.href;
  } catch (err) {
    return null;
  }
  return null;
}

function fmtUsd(num) {
  const n = Math.round(Number(num) || 0);
  return '$' + n.toLocaleString('en-US');
}

function getAllVaults() {
  return [...VAULTS, ...state.customVaults];
}

function getVaultById(id) {
  return getAllVaults().find((v) => v.id === id) || VAULTS[0];
}

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById('toastBanner');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2800);
}

function copyTextSafe(text) {
  if (!text) return;
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    showToast(L('Copied to clipboard!', '¡Copiado al portapapeles!', 'Copiado!'));
  } catch (err) {
    showToast(L('Copy manually: ', 'Copiá manualmente: ', 'Copie manualmente: ') + text);
  }
}

function savePersistedState() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        lang: state.lang,
        activeVaults: state.activeVaults,
        customVaults: state.customVaults.slice(-6)
      })
    );
  } catch (err) {
    // Ignore storage errors inside restricted iframes or private mode
  }
}

function loadPersistedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed && ['es', 'pt', 'en'].includes(parsed.lang)) state.lang = parsed.lang;
    if (parsed && Array.isArray(parsed.activeVaults)) state.activeVaults = parsed.activeVaults;
    if (parsed && Array.isArray(parsed.customVaults)) state.customVaults = parsed.customVaults;
  } catch (err) {
    // Ignore malformed or blocked storage
  }
}

// ---------------------------------------------------------
// 6. LANGUAGE & TRANSLATION ENGINE
// ---------------------------------------------------------
function applyTranslations() {
  document.documentElement.lang = state.lang;
  document.title = L(
    'followd.money — Anti-Cyclical Wealth Vaults + International Card',
    'followd.money — Cofres Anti-Cíclicos + Tarjeta Internacional',
    'followd.money — Cofres Anti-Cíclicos + Cartão Internacional'
  );

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (I18N[key] && I18N[key][state.lang] !== undefined) {
      el.textContent = I18N[key][state.lang];
    }
  });

  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    const key = el.getAttribute('data-i18n-placeholder');
    if (I18N[key] && I18N[key][state.lang] !== undefined) {
      el.setAttribute('placeholder', I18N[key][state.lang]);
    }
  });

  ['es', 'pt', 'en'].forEach((code) => {
    const btn = document.getElementById(`lang-${code}`);
    if (!btn) return;
    btn.className = code === state.lang
      ? 'px-2 py-1 rounded-lg transition bg-ink text-paper'
      : 'px-2 py-1 rounded-lg transition text-ink/70 hover:text-ink';
  });

  renderMarquee();
  updateAgentStatusBadge();
}

function setLanguage(code) {
  if (!['es', 'pt', 'en'].includes(code)) return;
  state.lang = code;
  savePersistedState();
  applyTranslations();
  renderHeroBacktrack();
  renderDeckFilters();
  renderVaultsGrid();
  renderSimulator();
  renderSignalsTable();
  renderFaqs();
  renderAgentQuickChips();
  renderAgentChat();
  renderAgentResultPanel();
  updateWalletButtonUI();
}

function renderMarquee() {
  const track = document.getElementById('marqueeTrack');
  if (!track) return;
  const items = [
    L('🛡️ NO BANK APP ROBO-ADVISOR', '🛡️ NO ES ROBO-ADVISOR BANCARIO', '🛡️ NÃO É ROBO-ADVISOR BANCÁRIO'),
    L('⚡ ANTI-CYCLICAL VAULTS', '⚡ COFRES ANTI-CÍCLICOS', '⚡ COFRES ANTI-CÍCLICOS'),
    L('💳 INTERNATIONAL CARD · LTV 80–95%', '💳 TARJETA INTERNACIONAL · LTV 80–95%', '💳 CARTÃO INTERNACIONAL · LTV 80–95%'),
    L('🤖 AI INCOME-RISK ARCHITECT', '🤖 ARQUITECTO IA DE RIESGOS', '🤖 ARQUITETO IA DE RISCOS'),
    L('🏛️ V1 LIVE: US CONGRESS TRADES', '🏛️ V1 VIVO: TRADES CONGRESO EE. UU.', '🏛️ V1 AO VIVO: TRADES CONGRESSO EUA'),
    L('🌎 BUILT FOR EM & SMEs', '🌎 HECHO PARA EM Y PYMES', '🌎 FEITO PARA EM E PMES')
  ];
  const onePass = items
    .map((txt) => `<span class="inline-flex items-center gap-3 whitespace-nowrap">${escapeHtml(txt)}<span class="w-2 h-2 rounded-full bg-ink inline-block"></span></span>`)
    .join('');
  track.innerHTML = onePass + onePass;
}

// ---------------------------------------------------------
// 7. HERO 1-YEAR $10,000 BACKTRACK CHART
// ---------------------------------------------------------
function selectHeroVault(id) {
  state.heroVaultId = id;
  state.btMonthIdx = 12;
  renderHeroBacktrack();
}

function selectBacktrackPoint(idx) {
  state.btMonthIdx = Math.max(0, Math.min(12, Number(idx)));
  renderHeroBacktrack();
}

function toggleOppositeLine() {
  state.btShowOpposite = !state.btShowOpposite;
  renderHeroBacktrack();
}

function renderHeroBacktrack() {
  const vault = VAULTS.find((v) => v.id === state.heroVaultId) || VAULTS[1];
  const tabsEl = document.getElementById('btTabs');
  if (tabsEl) {
    tabsEl.innerHTML = VAULTS.map((v) => {
      const active = v.id === vault.id;
      return `<button type="button" onclick="selectHeroVault('${v.id}')" class="neo-btn rounded-xl px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-display font-bold ${active ? 'bg-ink text-butter' : 'bg-cream text-ink'}">${escapeHtml(v.name[state.lang])}</button>`;
    }).join('');
  }

  const wSeries = vault.backtrack.wealth;
  const cSeries = wSeries.map((val) => Math.round(val * vault.ltv));
  const oSeries = vault.backtrack.noVault;

  const idx = state.btMonthIdx;
  const wVal = wSeries[idx];
  const cVal = cSeries[idx];
  const oVal = oSeries[idx];
  const wPct = ((wVal - 10000) / 100).toFixed(1);
  const oPct = ((oVal - 10000) / 100).toFixed(1);
  const cBase = cSeries[0];
  const cDiff = cVal - cBase;
  const shieldGap = wVal - oVal;

  const setTxt = (id, txt) => {
    const el = document.getElementById(id);
    if (el) el.textContent = txt;
  };

  setTxt('btWealthVal', fmtUsd(wVal));
  setTxt('btWealthDelta', `${wPct >= 0 ? '+' : ''}${wPct}%`);
  const wDeltaEl = document.getElementById('btWealthDelta');
  if (wDeltaEl) {
    wDeltaEl.className = `text-[11px] font-mono font-bold ${wVal >= 10000 ? 'text-mintDark' : 'text-coralDark'}`;
  }

  setTxt('btCreditVal', fmtUsd(cVal));
  setTxt('btCreditDelta', `${cDiff >= 0 ? '+' : ''}${fmtUsd(cDiff)}`);

  setTxt('btOppositeVal', fmtUsd(oVal));
  setTxt('btOppositeDelta', `${oPct >= 0 ? '+' : ''}${oPct}%`);

  setTxt('btEventMonth', BT_MONTHS[idx][state.lang]);
  let eventKey = idx;
  const keys = Object.keys(vault.backtrack.events).map(Number).sort((a, b) => a - b);
  if (!vault.backtrack.events[eventKey]) {
    eventKey = keys.filter((k) => k <= idx).pop() ?? 0;
  }
  setTxt('btEventText', vault.backtrack.events[eventKey][state.lang]);
  setTxt('btGapPill', `${L('Shield', 'Escudo', 'Escudo')}: ${shieldGap >= 0 ? '+' : ''}${fmtUsd(shieldGap)}`);
  setTxt('btSourceNote', `* ${vault.backtrack.note[state.lang]}`);

  const oppLeg = document.getElementById('btLegOpposite');
  if (oppLeg) oppLeg.style.opacity = state.btShowOpposite ? '1' : '0.35';
  const oppBtn = document.getElementById('btToggleOppositeBtn');
  if (oppBtn) {
    oppBtn.className = `neo-btn rounded-xl px-3 py-1.5 text-xs font-bold flex items-center gap-1.5 ${
      state.btShowOpposite ? 'bg-coral/25 hover:bg-coral/40' : 'bg-cream text-ink/60'
    }`;
  }

  const congShortcut = document.getElementById('btSignalsShortcut');
  if (congShortcut) congShortcut.classList.toggle('hidden', vault.id !== 'capitol');

  // Responsive SVG Dual-Line Chart
  const container = document.getElementById('btChartContainer');
  if (!container) return;

  const W = 640;
  const H = 235;
  const padL = 48;
  const padR = 54;
  const padT = 18;
  const padB = 30;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const allVals = state.btShowOpposite ? [...wSeries, ...cSeries, ...oSeries] : [...wSeries, ...cSeries];
  const rawMin = Math.min(...allVals);
  const rawMax = Math.max(...allVals);
  const minY = Math.floor((rawMin - 400) / 500) * 500;
  const maxY = Math.ceil((rawMax + 500) / 500) * 500;
  const spanY = Math.max(1000, maxY - minY);

  const xPos = (i) => padL + (i / 12) * innerW;
  const yPos = (v) => padT + innerH - ((v - minY) / spanY) * innerH;
  const pathOf = (arr) => arr.map((v, i) => `${i === 0 ? 'M' : 'L'} ${xPos(i).toFixed(1)} ${yPos(v).toFixed(1)}`).join(' ');

  const wealthPath = pathOf(wSeries);
  const creditPath = pathOf(cSeries);
  const oppPath = pathOf(oSeries);

  const ribbonPoints = state.btShowOpposite
    ? [
        ...wSeries.map((v, i) => `${xPos(i).toFixed(1)},${yPos(v).toFixed(1)}`),
        ...[...oSeries].reverse().map((v, i) => `${xPos(12 - i).toFixed(1)},${yPos(v).toFixed(1)}`)
      ].join(' ')
    : '';

  const gridLines = [0, 0.33, 0.66, 1]
    .map((t) => {
      const val = Math.round(minY + t * spanY);
      const y = yPos(val).toFixed(1);
      return `
        <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#1E1B18" stroke-opacity="0.12" stroke-dasharray="4 4"/>
        <text x="${padL - 8}" y="${Number(y) + 4}" text-anchor="end" fill="#1E1B18" fill-opacity="0.6" font-size="10" font-family="JetBrains Mono, monospace" font-weight="700">$${(val / 1000).toFixed(1)}k</text>
      `;
    })
    .join('');

  const hitStep = innerW / 12;
  const hitCols = BT_MONTHS.map((m, i) => {
    const x = xPos(i);
    const isSel = i === idx;
    return `
      ${i % 2 === 0 || isSel ? `<text x="${x.toFixed(1)}" y="${H - 8}" text-anchor="middle" fill="${isSel ? '#1E1B18' : 'rgba(30,27,24,0.55)'}" font-size="${isSel ? '10.5' : '9.5'}" font-family="JetBrains Mono, monospace" font-weight="${isSel ? '800' : '600'}">${m.short}</text>` : ''}
      <rect x="${(x - hitStep / 2).toFixed(1)}" y="${padT}" width="${hitStep.toFixed(1)}" height="${innerH + 22}" fill="transparent" pointer-events="all" style="cursor:pointer" onclick="selectBacktrackPoint(${i})"/>
    `;
  }).join('');

  const selX = xPos(idx).toFixed(1);
  const endX = (xPos(12) + 6).toFixed(1);

  container.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" class="w-full h-auto select-none" role="img" aria-label="12 month backtrack chart">
      ${gridLines}
      ${state.btShowOpposite ? `<polygon points="${ribbonPoints}" fill="#7EF2B2" fill-opacity="0.24"/>` : ''}
      <line x1="${selX}" y1="${padT}" x2="${selX}" y2="${padT + innerH}" stroke="#1E1B18" stroke-width="1.5" stroke-dasharray="3 3" stroke-opacity="0.45"/>
      <line x1="${padL}" y1="${yPos(10000).toFixed(1)}" x2="${W - padR}" y2="${yPos(10000).toFixed(1)}" stroke="#1E1B18" stroke-width="1.2" stroke-opacity="0.3"/>

      ${state.btShowOpposite ? `<path d="${oppPath}" fill="none" stroke="#C93838" stroke-width="2.6" stroke-dasharray="6 4" stroke-linecap="round"/>` : ''}
      <path d="${creditPath}" fill="none" stroke="#2D9CDB" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${wealthPath}" fill="none" stroke="#109457" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>

      <text x="${endX}" y="${yPos(wSeries[12]).toFixed(1)}" fill="#109457" font-size="10" font-family="JetBrains Mono, monospace" font-weight="800" dominant-baseline="middle">$${(wSeries[12] / 1000).toFixed(1)}k</text>
      ${state.btShowOpposite ? `<text x="${endX}" y="${yPos(oSeries[12]).toFixed(1)}" fill="#C93838" font-size="10" font-family="JetBrains Mono, monospace" font-weight="800" dominant-baseline="middle">$${(oSeries[12] / 1000).toFixed(1)}k</text>` : ''}

      ${state.btShowOpposite ? `<circle cx="${selX}" cy="${yPos(oVal).toFixed(1)}" r="5" fill="#FF7A7A" stroke="#1E1B18" stroke-width="2"/>` : ''}
      <circle cx="${selX}" cy="${yPos(cVal).toFixed(1)}" r="5" fill="#8DD8FF" stroke="#1E1B18" stroke-width="2"/>
      <circle cx="${selX}" cy="${yPos(wVal).toFixed(1)}" r="6.5" fill="#7EF2B2" stroke="#1E1B18" stroke-width="2.5"/>

      ${hitCols}
    </svg>
  `;
}

// ---------------------------------------------------------
// 8. SVG DONUT CHART HELPER
// ---------------------------------------------------------
function renderDonutSvg(assets, centerTop, centerBottom) {
  const r = 46;
  const cx = 64;
  const cy = 64;
  const circ = 2 * Math.PI * r;
  let offset = 0;

  const slices = assets
    .map((a) => {
      const frac = Math.max(0.01, (Number(a.pct) || 0) / 100);
      const dash = frac * circ;
      const svg = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${escapeHtml(a.color || '#7EF2B2')}" stroke-width="22" stroke-dasharray="${dash.toFixed(2)} ${circ.toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})"/>`;
      offset += dash;
      return svg;
    })
    .join('');

  return `
    <svg viewBox="0 0 128 128" class="w-full h-full">
      <circle cx="${cx}" cy="${cy}" r="${r + 11}" fill="#FFF8EE" stroke="#1E1B18" stroke-width="3"/>
      ${slices}
      <circle cx="${cx}" cy="${cy}" r="${r - 11}" fill="#FFFFFF" stroke="#1E1B18" stroke-width="3"/>
      <text x="${cx}" y="${cy - 4}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-weight="800" font-size="14" fill="#1E1B18">${escapeHtml(centerTop)}</text>
      <text x="${cx}" y="${cy + 13}" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="9" fill="#1E1B18" opacity="0.65">${escapeHtml(centerBottom)}</text>
    </svg>
  `;
}

// ---------------------------------------------------------
// 9. STARTER VAULTS DECK
// ---------------------------------------------------------
function setDeckFilter(filter) {
  state.deckFilter = filter;
  renderDeckFilters();
  renderVaultsGrid();
}

function renderDeckFilters() {
  const el = document.getElementById('deckFilters');
  if (!el) return;
  const filters = [
    { id: 'all', label: L('All', 'Todos', 'Todos') },
    { id: 'policy', label: L('Politics', 'Política', 'Política') },
    { id: 'tech', label: L('Tech & AI', 'Tech e IA', 'Tech e IA') },
    { id: 'em', label: L('EM & SME', 'EM y PyME', 'EM e PME') }
  ];
  if (state.customVaults.length > 0) {
    filters.push({ id: 'custom', label: L('🤖 My AI Vaults', '🤖 Mis IA', '🤖 Meus IA') });
  }
  el.innerHTML = filters
    .map((f) => {
      const active = state.deckFilter === f.id;
      return `<button type="button" onclick="setDeckFilter('${f.id}')" class="neo-btn rounded-xl px-3.5 py-1.5 text-xs font-display font-bold ${active ? 'bg-ink text-butter' : 'bg-paper text-ink'}">${f.label}</button>`;
    })
    .join('');
}

function renderVaultsGrid() {
  const grid = document.getElementById('vaultsGrid');
  if (!grid) return;

  const list = getAllVaults().filter((v) => state.deckFilter === 'all' || v.category === state.deckFilter);

  grid.innerHTML = list
    .map((v) => {
      const ltvPct = Math.round(v.ltv * 100);
      const isCapitol = v.id === 'capitol';
      const assetPills = v.assets
        .map((a) => `<span class="inline-flex items-center gap-1 rounded-full border border-ink bg-paper px-2 py-0.5 text-[10px] font-mono font-bold"><span class="w-2 h-2 rounded-full border border-ink" style="background:${escapeHtml(a.color)}"></span>${escapeHtml(a.ticker)} ${a.pct}%</span>`)
        .join('');

      return `
        <article class="neo-card neo-card-hover foil-card rounded-[28px] ${v.bgClass || 'bg-butter/40'} p-5 flex flex-col gap-3.5">
          <div class="flex items-start justify-between gap-2">
            <div class="rounded-2xl border-2 border-ink bg-paper p-1.5 shadow-[2px_2px_0px_#1E1B18]">
              ${getMascotSvg(v.id)}
            </div>
            <div class="flex flex-col items-end gap-1">
              <span class="neo-pill bg-ink text-butter rounded-full px-3 py-1 text-xs font-mono">LTV ${ltvPct}%</span>
              ${v.category === 'custom' ? `<span class="neo-pill bg-paper rounded-full px-2 py-0.5 text-[9px] font-mono">AI CUSTOM</span>` : ''}
            </div>
          </div>

          <div>
            <h3 class="font-display font-bold text-xl leading-tight text-ink">${escapeHtml(v.name[state.lang])}</h3>
            <p class="text-[11px] font-bold text-ink/70 mt-0.5">${escapeHtml(v.subtitle[state.lang])}</p>
          </div>

          <div class="space-y-2 text-[11.5px] leading-snug">
            <div class="rounded-xl border-2 border-ink bg-coral/25 px-2.5 py-2">
              <div class="text-[9.5px] font-mono font-extrabold uppercase text-coralDark">${L('THREAT', 'AMENAZA', 'AMEAÇA')}</div>
              <div class="font-bold text-ink">${escapeHtml(v.threat[state.lang])}</div>
            </div>
            <div class="rounded-xl border-2 border-ink bg-paper px-2.5 py-2">
              <div class="text-[9.5px] font-mono font-extrabold uppercase text-mintDark">${L('SHIELD', 'ESCUDO', 'ESCUDO')}</div>
              <div class="font-bold text-ink">${escapeHtml(v.shield[state.lang])}</div>
            </div>
          </div>

          <div class="flex flex-wrap gap-1">${assetPills}</div>

          <div class="mt-auto pt-2 flex flex-col gap-2">
            ${isCapitol ? `
              <button type="button" onclick="openSignalsModal()" class="w-full neo-btn bg-butter text-ink rounded-xl py-2 text-xs font-display font-bold flex items-center justify-center gap-1.5">
                <span>🏛️</span><span>${L('Congress Feed (V1)', 'Trades del Congreso (V1)', 'Feed do Congresso (V1)')}</span>
              </button>
            ` : ''}
            <div class="grid grid-cols-2 gap-2">
              <button type="button" onclick="jumpToSimulator('${escapeHtml(v.id)}')" class="neo-btn bg-paper rounded-xl py-2 text-xs font-bold">
                ⚡ ${L('Simulate', 'Simular', 'Simular')}
              </button>
              <button type="button" onclick="openActivateModal('${escapeHtml(v.id)}')" class="neo-btn bg-ink text-butter rounded-xl py-2 text-xs font-display font-bold">
                ${L('Activate →', 'Activar →', 'Ativar →')}
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');
}

function jumpToSimulator(vaultId) {
  state.simVaultId = vaultId;
  state.simMode = 'shock';
  renderSimulator();
  const el = document.getElementById('simulator');
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ---------------------------------------------------------
// 10. SCOUT AI AGENT (LIVE KIMI AI ON VERCEL + DEMO FALLBACK)
// ---------------------------------------------------------
function stripAccents(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function countMatches(re, str) {
  if (!str) return 0;
  const flags = re.flags.includes('g') ? re.flags : re.flags + 'g';
  const matches = str.match(new RegExp(re.source, flags));
  return matches ? matches.length : 0;
}

function getQuickProfiles() {
  return [
    {
      id: 'dev',
      label: L('💻 Backend Dev (AI risk)', '💻 Dev Backend (riesgo IA)', '💻 Dev Backend (risco IA)'),
      text: L(
        'I am a backend software developer earning in USD; my biggest fear is AI replacing engineering jobs and rising compute costs.',
        'Soy desarrollador backend, gano en ARS/USD y mi mayor miedo es que la IA reemplace mi trabajo.',
        'Sou desenvolvedor backend no Brasil e meu maior medo é a IA substituir parte do meu trabalho.'
      )
    },
    {
      id: 'retail',
      label: L('🏪 Local Retail SME', '🏪 PyME Retail ARS', '🏪 PME Varejo BRL'),
      text: L(
        'I own a local brick-and-mortar retail SME competing against e-commerce giants and US productivity inflation.',
        'Tengo una PyME de retail físico en Argentina, facturo en ARS y me comen los gigantes de e-commerce y el dólar.',
        'Tenho uma PME de varejo físico no Brasil, faturando em BRL contra gigantes de e-commerce.'
      )
    },
    {
      id: 'agri',
      label: L('🌾 Soybean Farmer', '🌾 Productor de Soja', '🌾 Produtor de Soja'),
      text: L(
        'I run a soybean farm in the Pampas; a severe drought can wipe out my local harvest volume.',
        'Soy productor de soja en Argentina; una sequía local puede destruir mi cosecha de este año.',
        'Sou produtor de soja; uma seca regional pode destruir minha safra anual.'
      )
    },
    {
      id: 'oil',
      label: L('🛢️ Oil Operator', '🛢️ Productor de Petróleo', '🛢️ Operador de Petróleo'),
      text: L(
        'Independent crude oil producer exposed to a barrel price crash below breakeven.',
        'Empresa petrolera independiente expuesta a una caída fuerte del precio del barril WTI.',
        'Produtor independente de petróleo exposto a queda brusca do barril.'
      )
    },
    {
      id: 'ai_saas',
      label: L('🚀 AI Startup SaaS', '🚀 Startup IA SaaS', '🚀 Startup IA SaaS'),
      text: L(
        'B2B AI SaaS startup spending 40% of costs on GPU cloud inference and API tokens.',
        'Startup SaaS de IA que gasta 40% de sus costos en GPUs, nube e inferencia de modelos.',
        'Startup SaaS de IA que gasta 40% dos custos em GPUs e inferência em nuvem.'
      )
    },
    {
      id: 'policy',
      label: L('🏛️ Policy-Exposed Biz', '🏛️ Sector Regulado', '🏛️ Setor Regulado'),
      text: L(
        'Fintech company sensitive to sudden US Congress regulations, tariffs and compliance laws.',
        'Empresa fintech expuesta a cambios regulatorios, aranceles y decisiones del Congreso de EE. UU.',
        'Fintech sensível a regulações, tarifas e leis do Congresso dos EUA.'
      )
    }
  ];
}

function extractDomainFromText(text) {
  if (!text || typeof text !== 'string') return null;
  const m = text.match(/\b(?:https?:\/\/)?(?:www\.)?([a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com\.ar|com\.br|com\.mx|com\.co|com\.uy|co\.uk|com|io|ai|dev|app|tech|shop|store|xyz|eth|gov|mil|org|net|ar|br|mx|cl|co|uy|pe|es|pt|uk|eu))\b/i);
  return m ? m[1].toLowerCase() : null;
}

function updateAgentStatusBadge() {
  const pill = document.getElementById('agentStatusPill');
  const dot = document.getElementById('agentStatusDot');
  const txt = document.getElementById('agentStatusText');
  const note = document.getElementById('agentMvpNote');
  if (!pill || !dot || !txt) return;

  if (state.agentMode === 'live') {
    pill.className = 'inline-flex items-center gap-1.5 rounded-full bg-mint border-2 border-ink px-2.5 py-0.5 text-[10px] font-mono font-extrabold uppercase';
    dot.className = 'w-2 h-2 rounded-full bg-mintDark animate-pulse';
    txt.textContent = L('LIVE · KIMI AI', 'EN VIVO · KIMI IA', 'AO VIVO · KIMI IA');
    if (note && I18N.ai_mvp_note_live) note.textContent = I18N.ai_mvp_note_live[state.lang];
  } else {
    pill.className = 'inline-flex items-center gap-1.5 rounded-full bg-butter border-2 border-ink px-2.5 py-0.5 text-[10px] font-mono font-extrabold uppercase';
    dot.className = 'w-2 h-2 rounded-full bg-ink';
    txt.textContent = L('ONLINE · DEMO', 'ONLINE · DEMO', 'ONLINE · DEMO');
    if (note && I18N.ai_mvp_note) note.textContent = I18N.ai_mvp_note[state.lang];
  }
}

async function checkAgentBackendStatus() {
  if (window.location.protocol === 'file:' || window.location.protocol === 'blob:') {
    state.agentMode = 'demo';
    updateAgentStatusBadge();
    return;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch('/api/agent', { method: 'GET', signal: controller.signal });
    if (!res.ok) {
      state.agentMode = 'demo';
      console.warn(`[Scout AI] /api/agent GET returned HTTP ${res.status}. Verify api/agent.js sits inside the /api folder on GitHub/Vercel. Using local demo mode.`);
    } else {
      const data = await res.json();
      if (data && data.ok && data.configured) {
        state.agentMode = 'live';
        state.agentModel = data.model || 'kimi-k3.1-pro';
        console.info(`[Scout AI] Live Kimi AI enabled (${state.agentModel} @ ${data.baseUrlHost}).`);
      } else {
        state.agentMode = 'demo';
        console.warn('[Scout AI] /api/agent is reachable, but KIMI_API_KEY is not configured (add it in Vercel Env Vars and Redeploy). Using local demo mode.');
      }
    }
  } catch (err) {
    state.agentMode = 'demo';
    console.warn('[Scout AI] Could not reach /api/agent; using local demo mode.', err && err.message ? err.message : '');
  } finally {
    clearTimeout(timer);
    updateAgentStatusBadge();
  }
}

function initAgentChat() {
  renderAgentQuickChips();
  if (state.agentMessages.length === 0) {
    state.agentMessages.push({ role: 'agent', kind: 'welcome' });
  }
  renderAgentChat();
  renderAgentResultPanel();
}

function resetAgentChat() {
  state.agentMessages = [{ role: 'agent', kind: 'welcome' }];
  state.agentLastResult = null;
  state.agentResultTab = 'custom';
  state.agentBusy = false;
  const uIn = document.getElementById('agentUrlInput');
  const cIn = document.getElementById('agentChatInput');
  if (uIn) uIn.value = '';
  if (cIn) cIn.value = '';
  renderAgentChat();
  renderAgentResultPanel();
  showToast(L('Chat reset!', '¡Chat reiniciado!', 'Chat reiniciado!'));
}

function renderAgentQuickChips() {
  const wrap = document.getElementById('agentQuickChips');
  if (!wrap) return;
  wrap.innerHTML = getQuickProfiles()
    .map((p, i) => `<button type="button" onclick="useQuickProfile(${i})" class="neo-btn bg-paper hover:bg-butter rounded-full px-2.5 py-1 text-[11px] font-bold">${escapeHtml(p.label)}</button>`)
    .join('');
}

function useQuickProfile(idx) {
  if (state.agentBusy) return;
  const item = getQuickProfiles()[idx];
  if (!item) return;
  processAgentTurn(item.text, '', { isPreset: true, presetId: item.id });
}

function submitAgentUrl() {
  if (state.agentBusy) return;
  const el = document.getElementById('agentUrlInput');
  if (!el) return;
  const raw = el.value.trim();
  if (!raw) {
    showToast(L('Paste a company URL first.', 'Pegá la URL de tu empresa primero.', 'Cole a URL da sua empresa primeiro.'));
    return;
  }
  el.value = '';
  processAgentTurn('', raw);
}

function submitAgentMessage() {
  if (state.agentBusy) return;
  const el = document.getElementById('agentChatInput');
  if (!el) return;
  const text = el.value.trim();
  if (!text) return;
  el.value = '';
  processAgentTurn(text, '');
}

function switchAgentResultTab(tab) {
  state.agentResultTab = tab === 'starter' ? 'starter' : 'custom';
  renderAgentResultPanel();
}

// Local heuristic fallback engine (used offline / before KIMI_API_KEY is set on Vercel)
function runAiProfileAnalysis(rawText, explicitUrl, presetId) {
  const normText = stripAccents(rawText || '');
  const domain = explicitUrl
    ? explicitUrl.replace(/^https?:\/\//i, '').replace(/^www\./i, '').split('/')[0].toLowerCase()
    : extractDomainFromText(rawText);

  const isArDomain = !!domain && /\.ar$/i.test(domain);
  const isBrDomain = !!domain && /\.br$/i.test(domain);
  const isEmDomain = !!domain && /\.(?:ar|br|mx|co|cl|pe|uy|bo|py|ec|ve)$/i.test(domain);
  const isDevDomain = !!domain && /\.(?:dev|ai|io|tech|app)$/i.test(domain);
  const isRetailDomain = !!domain && /\.(?:shop|store)$/i.test(domain);
  const isGovDomain = !!domain && /\.(?:gov|mil)$/i.test(domain);

  const scores = {
    agri:
      countMatches(/\b(?:soja|soya|soybeans?|agrobusiness|agronegocios?|agropecuari[a-z]*|agricult[a-z]*|agro|farm(?:er|ers|ing|land)?|cosechas?|sequias?|droughts?|secas?|geadas?|heladas?|safras?|trigo|maiz|corn|wheat|granos?|grains?|pampas?|harvests?|campo\s+(?:argentino|brasilero|agricola|rural))\b/g, normText) * 2 +
      countMatches(/\bsoy\s+(?:beans?|farm|farmer|farmers|crop|crops|harvest|producer|grower|prices?|etf|futures|oil|meal)\b|\b(?:grow|farm|produce|export|plant|harvest|sell)\s+soy\b/g, normText) * 3,
    oil:
      countMatches(/\b(?:oil|petrol[a-z]*|crude|crudo|wti|brent|barril[a-z]*|barrels?|opec|opep|drilling|fracking|vaca\s+muerta|permian|hydrocarbons?|hidrocarburos?|natural\s+gas|gas\s+(?:natural|producer|field|well|price)|energy\s+producer|combustible[s]?)\b/g, normText) * 2,
    retail:
      countMatches(/\b(?:retail[a-z]*|e-?commerce|ecommerce|marketplace|brick-and-mortar|dtc|varejo|comercio|tiendas?|lojas?|shops?|stores?|mercado\s+libre|amazon|local\s+(?:retail|shop|store|merchant|business|commerce))\b/g, normText) * 2 +
      (isRetailDomain ? 4 : 0),
    dev:
      countMatches(/\b(?:devs?|developers?|desarrollador[a-z]*|desenvolvedor[a-z]*|software|programador[a-z]*|programmers?|backend|frontend|fullstack|full-stack|devops|coders?|coding|ai|ia|saas|gpus?|compute|computo|computacao|inferencia|inference|cloud|nube|nuvem|llms?|api\s+tokens?|tokens?)\b/g, normText) * 2 +
      (isDevDomain ? 4 : 0),
    policy:
      countMatches(/\b(?:politic[a-z]*|congress|congreso|congresso|senate|senado|capitol[a-z]*|tariffs?|arancel[a-z]*|tarifas?|regulat[a-z]*|regulac[a-z]*|regulament[a-z]*|regulatori[a-z]*|fintech|lobby[a-z]*|compliance|lawmakers?|legislat[a-z]*|leyes|leis|elections?|eleccion[a-z]*|eleico[a-z]*)\b/g, normText) * 2 +
      (isGovDomain ? 4 : 0)
  };

  const hasEm =
    isEmDomain ||
    /\b(?:ars|brl|mxn|cop|clp|uyu|argentin[a-z]*|brasil|brazil|colombia|chile|peru|uruguay|mexico|latam|devalua[a-z]*|desvaloriz[a-z]*|inflac[a-z]*|inflat[a-z]*|cepo|corralito|pymes?|pmes?|smes?|emergent[a-z]*|emerging|dolar|dollar)\b/.test(normText);
  const wantsSafe =
    /\b(?:conservador[a]?|conservativ[a-z]*|safe|safety|segura|seguro|bajo\s+riesgo|baixo\s+risco|low\s+risk|t-?bills?|sgovc?|ltv\s+alto|high\s+ltv|alta\s+liquidez|max\s+liquidity|treasury|tesoreria|tesouraria)\b/.test(normText);

  let winner = 'em_sme';
  if (presetId === 'dev' || presetId === 'ai_saas') {
    winner = 'dev';
  } else if (presetId === 'retail') {
    winner = 'retail';
  } else if (presetId === 'agri') {
    winner = 'agri';
  } else if (presetId === 'oil') {
    winner = 'oil';
  } else if (presetId === 'policy') {
    winner = 'policy';
  } else {
    let bestScore = 0;
    Object.keys(scores).forEach((key) => {
      if (scores[key] > bestScore) {
        bestScore = scores[key];
        winner = key;
      }
    });
  }

  const urlInsight = domain
    ? {
        domain,
        clues: [
          {
            es: isArDomain ? 'Riesgo ARS/LatAm' : isBrDomain ? 'Riesgo BRL/LatAm' : isEmDomain ? 'Riesgo FX/LatAm' : 'Dominio analizado',
            pt: isBrDomain ? 'Risco BRL/LatAm' : isArDomain ? 'Risco ARS/LatAm' : isEmDomain ? 'Risco FX/LatAm' : 'Domínio analisado',
            en: isArDomain ? 'ARS/LatAm FX risk' : isBrDomain ? 'BRL/LatAm FX risk' : isEmDomain ? 'EM FX risk' : 'Domain scanned'
          },
          {
            es: winner === 'dev' ? 'Sector Tech/IA' : winner === 'retail' ? 'Comercio/Retail' : winner === 'agri' ? 'Sector Agro' : winner === 'oil' ? 'Energía/Petróleo' : winner === 'policy' ? 'Sector Regulado' : 'Exposición macro',
            pt: winner === 'dev' ? 'Setor Tech/IA' : winner === 'retail' ? 'Varejo/E-com' : winner === 'agri' ? 'Setor Agro' : winner === 'oil' ? 'Energia/Petróleo' : winner === 'policy' ? 'Setor Regulado' : 'Exposição macro',
            en: winner === 'dev' ? 'Tech/AI sector' : winner === 'retail' ? 'Retail/DTC' : winner === 'agri' ? 'Agribusiness' : winner === 'oil' ? 'Energy/Crude' : winner === 'policy' ? 'Policy-sensitive' : 'Macro exposure'
          }
        ]
      }
    : null;

  let customVault;
  let matchVaultId = 'autopilot';
  let matchPct = 86;
  const appliedNotes = [];

  if (winner === 'agri') {
    matchVaultId = 'crisis';
    matchPct = 82;
    customVault = {
      id: 'ai_agri_custom',
      category: 'custom',
      ltv: 0.85,
      bgClass: 'bg-mint/45',
      pillClass: 'bg-mint',
      name: { es: 'Cofre Cosecha Blindada', pt: 'Cofre Safra Blindada', en: 'Harvest Shield Vault' },
      subtitle: { es: 'Anti-sequía · Commodities globales', pt: 'Anti-seca · Commodities globais', en: 'Drought Hedge · Global Ag ETFs' },
      threat: { es: 'Sequía o helada local reduce tu cosecha física', pt: 'Seca ou geada reduz sua safra física', en: 'Regional drought destroys local harvest volume' },
      shield: { es: 'Long SOYB/DBA + T-Bills (SGOVc) + Oro (XAUT)', pt: 'Long SOYB/DBA + T-Bills (SGOVc) + Ouro (XAUT)', en: 'Long SOYB/DBA + 2M T-Bills (SGOVc) + Gold (XAUT)' },
      tagline: { es: 'Si cae la oferta local y sube el precio global de granos, tu Tarjeta Internacional gana crédito extra.', pt: 'Se a oferta cai e o preço global sobe, seu Cartão Internacional ganha crédito extra.', en: 'When regional drought spikes global grain prices, your International Card credit expands.' },
      assets: [
        { ticker: 'SOYB', label: 'Soybean ETF', pct: 45, color: '#FFE66D' },
        { ticker: 'SGOVc', label: '2M T-Bill ETF', pct: 35, color: '#7EF2B2' },
        { ticker: 'XAUT', label: 'Tether Gold', pct: 20, color: '#FFB38A' }
      ],
      sim: {
        shockMult: 1.24,
        bankShockMult: 0.34,
        normalMult: 1.06,
        bankNormalMult: 0.72,
        eventText: { es: 'Una sequía regional recorta tu rinde, pero el precio global de la soja sube y expande tu límite.', pt: 'Uma seca reduz sua safra, mas a soja sobe no mercado global e amplia seu limite.', en: 'Drought cuts local yield, global soy prices jump and expand your International Card limit.' }
      }
    };
    appliedNotes.push(L('Commodity inverse hedge', 'Cobertura inversa agro', 'Proteção inversa agro'));
  } else if (winner === 'oil') {
    matchVaultId = 'crisis';
    matchPct = 79;
    customVault = {
      id: 'ai_oil_custom',
      category: 'custom',
      ltv: 0.80,
      bgClass: 'bg-peach/45',
      pillClass: 'bg-peach',
      name: { es: 'Cofre Barril Inverso', pt: 'Cofre Barril Inverso', en: 'Inverse Crude Vault' },
      subtitle: { es: 'Cobertura caída de precio WTI', pt: 'Proteção queda do preço WTI', en: 'Oil price crash hedge' },
      threat: { es: 'Caída del crudo debajo del breakeven', pt: 'Queda do petróleo abaixo do breakeven', en: 'Crude oil crash below extraction breakeven' },
      shield: { es: 'Inverse Energy (SCO) + SGOVc + Oro', pt: 'Inverse Energy (SCO) + SGOVc + Ouro', en: 'Inverse Crude (SCO) + SGOVc + Gold' },
      tagline: { es: 'Cuando el barril cae, la pata inversa se aprecia para cubrir nómina y operación.', pt: 'Quando o barril cai, a posição inversa sobe para cobrir custos.', en: 'When crude collapses, inverse energy exposure appreciates to fund operations.' },
      assets: [
        { ticker: 'SCO', label: 'Inverse Crude ETF', pct: 35, color: '#FF7A7A' },
        { ticker: 'SGOVc', label: '2M T-Bill ETF', pct: 45, color: '#7EF2B2' },
        { ticker: 'XAUT', label: 'Tether Gold', pct: 20, color: '#FFE66D' }
      ],
      sim: {
        shockMult: 1.21,
        bankShockMult: 0.28,
        normalMult: 1.05,
        bankNormalMult: 0.70,
        eventText: { es: 'Sobreoferta global derrumba el barril; SCO sube y expande la Tarjeta Internacional.', pt: 'Excesso de oferta derruba o barril; SCO sobe e amplia o Cartão Internacional.', en: 'Global glut sinks WTI crude; inverse sleeve rallies to unlock card liquidity.' }
      }
    };
    appliedNotes.push(L('Short energy sleeve', 'Pata inversa energía', 'Posição inversa energia'));
  } else if (winner === 'retail') {
    matchVaultId = 'autopilot';
    matchPct = 88;
    customVault = {
      id: 'ai_retail_custom',
      category: 'custom',
      ltv: 0.85,
      bgClass: 'bg-sky/40',
      pillClass: 'bg-sky',
      name: { es: 'Cofre Anti-Gigantes Retail', pt: 'Cofre Anti-Gigantes Varejo', en: 'Main-Street Counter Vault' },
      subtitle: { es: 'Retail físico vs. gigantes e-commerce', pt: 'Varejo físico vs. gigantes e-com', en: 'Physical retail vs. e-commerce giants' },
      threat: { es: 'Pérdida de tráfico ante Amazon/Mercado Libre + FX', pt: 'Perda de vendas para gigantes e-com + câmbio', en: 'Foot-traffic loss to mega e-commerce + FX drag' },
      shield: { es: 'AMZN + MELI + T-Bills (SGOVc)', pt: 'AMZN + MELI + T-Bills (SGOVc)', en: 'AMZN + MELI + 2M T-Bills (SGOVc)' },
      tagline: { es: 'Si tu competencia online captura el mercado, sus acciones pagan tu capital de trabajo.', pt: 'Se o e-commerce leva seus clientes, as ações deles financiam seu giro.', en: 'If e-commerce giants capture your foot traffic, their stock rally funds your inventory.' },
      assets: [
        { ticker: 'MELI', label: 'Mercado Libre', pct: 30, color: '#FFE66D' },
        { ticker: 'AMZN', label: 'Amazon', pct: 30, color: '#8DD8FF' },
        { ticker: 'SGOVc', label: '2M T-Bill ETF', pct: 40, color: '#7EF2B2' }
      ],
      sim: {
        shockMult: 1.18,
        bankShockMult: 0.38,
        normalMult: 1.07,
        bankNormalMult: 0.72,
        eventText: { es: 'Las ventas online desplazan tu local físico: AMZN y MELI suben y amplían tu crédito.', pt: 'Vendas online crescem sobre a loja física: AMZN e MELI sobem e ampliam seu limite.', en: 'Consumers shift online: AMZN & MELI climb to expand your working-capital card.' }
      }
    };
    appliedNotes.push(L('Competitor equity hedge', 'Cobertura en competidores', 'Hedge em concorrentes'));
  } else if (winner === 'dev') {
    const isAiSaas = presetId === 'ai_saas' || /\b(?:gpu|gpus|compute|computo|inference|inferencia|saas|tokens)\b/.test(normText);
    matchVaultId = 'jobproof';
    matchPct = 92;
    customVault = {
      id: isAiSaas ? 'ai_saas_custom' : 'ai_dev_custom',
      category: 'custom',
      ltv: wantsSafe ? 0.90 : 0.80,
      bgClass: 'bg-sky/40',
      pillClass: 'bg-sky',
      name: isAiSaas
        ? { es: 'Cofre SaaS · Inflación GPU', pt: 'Cofre SaaS · Inflação GPU', en: 'AI SaaS Compute Shield' }
        : { es: 'Cofre Dev + Cómputo IA', pt: 'Cofre Dev + Computação IA', en: 'Dev Compute Shield' },
      subtitle: isAiSaas
        ? { es: 'Cobertura de costos GPU e inferencia', pt: 'Proteção contra custo de GPU e IA', en: 'Cloud GPU & inference cost hedge' }
        : { es: 'Anti-reemplazo IA e inflación GPU', pt: 'Anti-substituição IA e custo GPU', en: 'AI layoff & GPU inflation hedge' },
      threat: isAiSaas
        ? { es: 'Suba de GPUs, nube y tokens de inferencia comprime márgenes', pt: 'Alta de GPUs, nuvem e tokens aperta margens', en: 'GPU scarcity & API token spikes crush SaaS margins' }
        : { es: 'Automatización de código, caída de tarifas o suba de GPUs', pt: 'Automação de código, queda salarial ou alta de GPUs', en: 'Code automation, tech layoffs & cloud GPU inflation' },
      shield: hasEm && !isAiSaas
        ? { es: 'NVDA + Anthropic (SPV*) + SGOVc', pt: 'NVDA + Anthropic (SPV*) + SGOVc', en: 'NVDA + Anthropic (SPV*) + SGOVc' }
        : { es: 'NVDA + Anthropic (SPV*) + SpaceX/xAI (SPV*)', pt: 'NVDA + Anthropic (SPV*) + SpaceX/xAI (SPV*)', en: 'NVDA + Anthropic (SPV*) + SpaceX/xAI (SPV*)' },
      tagline: { es: 'Si los modelos y GPUs se vuelven más caros y reemplazan horas dev, este cofre te respalda.', pt: 'Se os modelos e GPUs sobem e substituem horas dev, este cofre te protege.', en: 'If AI labs and GPUs squeeze dev income or margins, this vault offsets the blow.' },
      assets: hasEm && !isAiSaas
        ? [
            { ticker: 'NVDA', label: 'NVIDIA', pct: 35, color: '#7EF2B2' },
            { ticker: 'ANT*', label: 'Anthropic (SPV*)', pct: 30, color: '#8DD8FF' },
            { ticker: 'SGOVc', label: '2M T-Bill ETF', pct: 35, color: '#FFE66D' }
          ]
        : [
            { ticker: 'NVDA', label: 'NVIDIA', pct: 40, color: '#7EF2B2' },
            { ticker: 'ANT*', label: 'Anthropic (SPV*)', pct: 35, color: '#8DD8FF' },
            { ticker: 'SPCX*', label: 'SpaceX/xAI (SPV*)', pct: 25, color: '#D5B8FF' }
          ],
      sim: {
        shockMult: 1.25,
        bankShockMult: 0.32,
        normalMult: 1.08,
        bankNormalMult: 0.72,
        eventText: { es: 'Escasez de chips e IA agresiva golpean ingresos tech: tu cofre AI/hardware expande tu límite.', pt: 'Escassez de chips e IA forte afetam renda tech: seu cofre expande o limite.', en: 'Compute inflation and AI automation hit tech wages: hardware/AI collateral expands your card.' }
      }
    };
    if (hasEm && !isAiSaas) appliedNotes.push(L('Added T-Bills for EM FX', 'Sumé T-Bills por riesgo FX', 'Adicionei T-Bills p/ câmbio'));
    if (isAiSaas) appliedNotes.push(L('Compute cost hedge', 'Cobertura costo cómputo/GPU', 'Proteção custo GPU'));
  } else if (winner === 'policy') {
    matchVaultId = 'capitol';
    matchPct = 91;
    customVault = {
      id: 'ai_policy_custom',
      category: 'custom',
      ltv: 0.80,
      bgClass: 'bg-lilac/40',
      pillClass: 'bg-lilac',
      name: { es: 'Cofre Escudo Regulatorio', pt: 'Cofre Escudo Regulatório', en: 'Policy Shield Vault' },
      subtitle: { es: 'Alineado con PTRs del Congreso EE. UU.', pt: 'Alinhado aos PTRs do Congresso EUA', en: 'US Congress PTR-aligned hedge' },
      threat: { es: 'Leyes sorpresa, aranceles y cambios regulatorios', pt: 'Leis surpresa, tarifas e mudanças regulatórias', en: 'Surprise bills, tariffs & regulatory swings' },
      shield: { es: 'PTR Tech + Defensa + T-Bills', pt: 'PTR Tech + Defesa + T-Bills', en: 'Congress Tech + Defense + T-Bills' },
      tagline: { es: 'Transformá la volatilidad política en liquidez de Tarjeta Internacional.', pt: 'Transforme volatilidade política em liquidez no Cartão Internacional.', en: 'Turn legislative volatility into International Card liquidity.' },
      assets: [
        { ticker: 'PTR-TECH', label: 'Congress Tech', pct: 35, color: '#D5B8FF' },
        { ticker: 'PTR-DEF', label: 'Defense Picks', pct: 30, color: '#8DD8FF' },
        { ticker: 'SGOVc', label: '2M T-Bill ETF', pct: 35, color: '#7EF2B2' }
      ],
      sim: {
        shockMult: 1.19,
        bankShockMult: 0.41,
        normalMult: 1.07,
        bankNormalMult: 0.72,
        eventText: { es: 'Cambios regulatorios favorecen sectores con mayor lobby; tu límite crece.', pt: 'Mudanças regulatórias puxam setores de lobby; seu limite cresce.', en: 'Policy pivots favor heavily lobbied sectors; your credit limit expands.' }
      }
    };
    appliedNotes.push(L('Congress PTR tracking', 'Seguimiento PTR Congreso', 'Tracking PTR Congresso'));
  } else {
    matchVaultId = hasEm ? 'autopilot' : 'crisis';
    matchPct = 88;
    customVault = {
      id: 'ai_macro_custom',
      category: 'custom',
      ltv: wantsSafe || hasEm ? 0.90 : 0.85,
      bgClass: 'bg-mint/45',
      pillClass: 'bg-mint',
      name: { es: 'Cofre Normalizador PyME', pt: 'Cofre Normalizador PME', en: 'SME Shield Vault' },
      subtitle: { es: 'Anti-devaluación y productividad EE. UU.', pt: 'Anti-desvalorização e produtividade EUA', en: 'FX & US productivity hedge' },
      threat: { es: 'Inflación local, USD fuerte y caída de márgenes PyME', pt: 'Inflação local, USD forte e queda de margem PME', en: 'Local inflation, strong USD & SME margin squeeze' },
      shield: { es: 'T-Bills 2M (SGOVc) + S&P 500 (IVVc) + Oro', pt: 'T-Bills 2M (SGOVc) + S&P 500 (IVVc) + Ouro', en: '2M T-Bills (SGOVc) + S&P 500 (IVVc) + Gold' },
      tagline: { es: 'Mantené tu caja en activos duros con liquidez alta en tu Tarjeta Internacional.', pt: 'Mantenha seu caixa em ativos fortes com alta liquidez no Cartão Internacional.', en: 'Keep operating cash in hard USD-linked assets with instant card liquidity.' },
      assets: [
        { ticker: 'SGOVc', label: '2M T-Bill ETF', pct: 55, color: '#7EF2B2' },
        { ticker: 'IVVc', label: 'S&P 500 ETF', pct: 30, color: '#8DD8FF' },
        { ticker: 'XAUT', label: 'Tether Gold', pct: 15, color: '#FFE66D' }
      ],
      sim: {
        shockMult: 1.12,
        bankShockMult: 0.42,
        normalMult: 1.06,
        bankNormalMult: 0.72,
        eventText: { es: 'Sube el dólar y los costos locales; tu cofre protege tu capital de trabajo.', pt: 'Dólar e custos locais sobem; seu cofre protege seu giro.', en: 'FX jumps and local costs spike; your vault shields operating capital.' }
      }
    };
  }

  if (wantsSafe) {
    customVault.ltv = Math.min(0.95, Math.max(customVault.ltv, 0.90));
    appliedNotes.push(L('Higher LTV safety tune', 'Ajuste seguro LTV alto', 'Ajuste seguro LTV alto'));
  }

  const idx = state.customVaults.findIndex((c) => c.id === customVault.id);
  if (idx >= 0) state.customVaults[idx] = customVault;
  else state.customVaults.push(customVault);
  savePersistedState();
  renderDeckFilters();

  return {
    customVault,
    matchVaultId,
    matchPct,
    matchReason: customVault.tagline,
    urlInsight,
    appliedNotes,
    sources: [],
    agentReply: '',
    poweredBy: 'demo',
    isRefinement: !presetId && state.agentMessages.filter((m) => m.role === 'user').length > 1
  };
}

function adaptKimiResponseToResult(data, isRefinement) {
  const v = data.vault || {};
  const makeTri = (str) => ({ es: String(str || ''), pt: String(str || ''), en: String(str || '') });
  const bgPalette = {
    capitol: { bg: 'bg-lilac/40', pill: 'bg-lilac' },
    jobproof: { bg: 'bg-sky/40', pill: 'bg-sky' },
    crisis: { bg: 'bg-butter/50', pill: 'bg-butter' },
    autopilot: { bg: 'bg-mint/40', pill: 'bg-mint' }
  };
  const theme = bgPalette[data.matchVaultId] || bgPalette.autopilot;
  const customId = String(v.id || 'ai_kimi_custom').replace(/[^a-z0-9_]/gi, '_');

  const customVault = {
    id: customId,
    category: 'custom',
    ltv: Number(v.ltv) || 0.85,
    bgClass: theme.bg,
    pillClass: theme.pill,
    name: makeTri(v.name || 'Custom Shield Vault'),
    subtitle: makeTri(v.subtitle || 'Kimi AI Custom Vault'),
    threat: makeTri(v.threat || ''),
    shield: makeTri(v.shield || ''),
    tagline: makeTri(v.tagline || ''),
    assets: Array.isArray(v.assets) ? v.assets : [],
    sim: {
      shockMult: v.sim && Number(v.sim.shockMult) ? Number(v.sim.shockMult) : 1.15,
      bankShockMult: v.sim && Number(v.sim.bankShockMult) ? Number(v.sim.bankShockMult) : 0.38,
      normalMult: v.sim && Number(v.sim.normalMult) ? Number(v.sim.normalMult) : 1.06,
      bankNormalMult: v.sim && Number(v.sim.bankNormalMult) ? Number(v.sim.bankNormalMult) : 0.70,
      eventText: makeTri(v.sim && v.sim.eventText ? v.sim.eventText : '')
    }
  };

  const existingIdx = state.customVaults.findIndex((c) => c.id === customId);
  if (existingIdx >= 0) state.customVaults[existingIdx] = customVault;
  else state.customVaults.push(customVault);
  savePersistedState();
  renderDeckFilters();

  const urlInsight = data.urlInsight && data.urlInsight.domain
    ? {
        domain: String(data.urlInsight.domain),
        title: String(data.urlInsight.title || ''),
        clues: Array.isArray(data.urlInsight.clues) ? data.urlInsight.clues.map((c) => makeTri(c)) : []
      }
    : null;

  return {
    customVault,
    matchVaultId: ['capitol', 'jobproof', 'crisis', 'autopilot'].includes(data.matchVaultId) ? data.matchVaultId : 'autopilot',
    matchPct: Number(data.matchPct) || 84,
    matchReason: makeTri(data.matchReason || ''),
    urlInsight,
    appliedNotes: Array.isArray(data.appliedNotes) ? data.appliedNotes : [],
    sources: Array.isArray(data.sources) ? data.sources : [],
    agentReply: String(data.agentReply || ''),
    poweredBy: 'kimi',
    model: data.model || state.agentModel || 'kimi-k3.1-pro',
    searchEndpoint: data.searchEndpoint || '',
    isRefinement: Boolean(isRefinement)
  };
}

async function callKimiAgentApi(text, explicitUrl, opts) {
  const isPreset = Boolean(opts && opts.isPreset);
  const presetId = opts && opts.presetId ? String(opts.presetId) : '';
  const history = isPreset
    ? []
    : state.agentMessages
        .filter((m) => m.role === 'user' || m.kind === 'result')
        .slice(-6)
        .map((m) => ({
          role: m.role,
          text: m.role === 'user'
            ? m.text
            : (m.result && m.result.agentReply ? m.result.agentReply : (m.result ? m.result.customVault.name[state.lang] : ''))
        }));

  const currentProfile = !isPreset && state.agentLastResult
    ? {
        name: state.agentLastResult.customVault.name[state.lang],
        threat: state.agentLastResult.customVault.threat[state.lang],
        ltv: state.agentLastResult.customVault.ltv,
        assets: state.agentLastResult.customVault.assets.map((a) => ({ ticker: a.ticker, pct: a.pct }))
      }
    : null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 56000);
  try {
    const res = await fetch('/api/agent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        lang: state.lang,
        text: text || '',
        url: explicitUrl || '',
        resetContext: isPreset,
        presetId,
        history,
        currentProfile
      }),
      signal: controller.signal
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok && data.ok, status: res.status, data };
  } finally {
    clearTimeout(timer);
  }
}

async function processAgentTurn(text, explicitUrl, opts) {
  const isPreset = Boolean(opts && opts.isPreset);
  const presetId = opts && opts.presetId ? String(opts.presetId) : '';
  try {
    state.agentBusy = true;
    const userDisplay = explicitUrl
      ? `🌐 ${explicitUrl.replace(/^https?:\/\//i, '')}`
      : text;
    const priorTurns = state.agentMessages.filter((m) => m.role === 'user').length;
    state.agentMessages.push({ role: 'user', text: userDisplay });
    state.agentMessages.push({
      role: 'agent',
      kind: 'typing',
      hasUrl: !!explicitUrl || !!extractDomainFromText(text),
      liveMode: state.agentMode === 'live'
    });
    renderAgentChat();

    const sendBtn = document.getElementById('agentSendBtn');
    if (sendBtn) sendBtn.disabled = true;

    let apiErrorNotice = null;
    let result = null;

    if (window.location.protocol !== 'file:' && window.location.protocol !== 'blob:' && state.agentMode !== 'demo') {
      try {
        const resp = await callKimiAgentApi(text, explicitUrl, { isPreset, presetId });
        if (resp.ok) {
          state.agentMode = 'live';
          state.agentModel = resp.data.model || state.agentModel;
          updateAgentStatusBadge();
          result = adaptKimiResponseToResult(resp.data, !isPreset && priorTurns > 0);
        } else if (resp.status === 404 || resp.status === 405 || resp.status === 503) {
          state.agentMode = 'demo';
          updateAgentStatusBadge();
          console.warn(`[Scout AI] /api/agent POST returned HTTP ${resp.status}. Falling back to local demo engine.`, resp.data);
        } else {
          apiErrorNotice = resp.data && resp.data.message
            ? String(resp.data.message)
            : L('Kimi API error — showing local demo fallback.', 'Error de Kimi API — mostrando respaldo demo local.', 'Erro na Kimi API — exibindo fallback demo local.');
        }
      } catch (netErr) {
        if (netErr && netErr.name === 'AbortError') {
          apiErrorNotice = L('Kimi AI timed out — showing local demo fallback.', 'Kimi IA tardó demasiado — mostrando respaldo local.', 'Kimi IA expirou — exibindo fallback local.');
        } else {
          state.agentMode = 'demo';
          updateAgentStatusBadge();
        }
      }
    }

    state.agentMessages = state.agentMessages.filter((m) => m.kind !== 'typing');

    if (!result) {
      await new Promise((resolve) => setTimeout(resolve, 420));
      result = runAiProfileAnalysis(text, explicitUrl, presetId);
      result.poweredBy = 'demo';
    }

    state.agentLastResult = result;
    state.agentResultTab = 'custom';
    if (apiErrorNotice) {
      state.agentMessages.push({ role: 'agent', kind: 'error', text: apiErrorNotice });
    }
    state.agentMessages.push({ role: 'agent', kind: 'result', result });
    state.agentBusy = false;
    if (sendBtn) sendBtn.disabled = false;
    renderAgentChat();
    renderAgentResultPanel();
    renderVaultsGrid();
  } catch (err) {
    console.error('Agent turn error:', err);
    state.agentBusy = false;
    state.agentMessages = state.agentMessages.filter((m) => m.kind !== 'typing');
    const sendBtn = document.getElementById('agentSendBtn');
    if (sendBtn) sendBtn.disabled = false;
    renderAgentChat();
  }
}

function renderAgentChat() {
  const feed = document.getElementById('agentChatFeed');
  if (!feed) return;

  feed.innerHTML = state.agentMessages
    .map((m) => {
      if (m.role === 'user') {
        return `
          <div class="flex justify-end">
            <div class="max-w-[88%] rounded-2xl rounded-br-sm border-2 border-ink bg-butter px-3.5 py-2.5 text-xs sm:text-sm font-bold leading-snug shadow-[2px_2px_0px_#1E1B18]">
              ${escapeHtml(m.text)}
            </div>
          </div>`;
      }

      if (m.kind === 'welcome') {
        return `
          <div class="flex justify-start">
            <div class="max-w-[92%] rounded-2xl rounded-bl-sm border-2 border-ink bg-cream px-3.5 py-3 text-xs sm:text-sm font-medium leading-relaxed shadow-[2px_2px_0px_#1E1B18] space-y-1">
              <p><strong>${L('Hey! I’m Scout AI.', '¡Hola! Soy Scout IA.', 'Oi! Eu sou o Scout IA.')}</strong></p>
              <p>${L(
                'Tell me what you do for a living, your currency, or paste your company URL above. I will design a custom anti-cyclical vault that grows when your income takes a hit.',
                'Contame de qué vivís, en qué moneda cobrás o pegá la URL de tu empresa arriba. Te armo un cofre anti-cíclico que sube justo cuando tu ingreso se complica.',
                'Conte com o que você trabalha, sua moeda ou cole a URL da sua empresa acima. Eu monto um cofre anti-cíclico que sobe quando sua renda cai.'
              )}</p>
            </div>
          </div>`;
      }

      if (m.kind === 'typing') {
        const msg = m.liveMode
          ? (m.hasUrl
              ? L('Kimi is fetching URL + running live web search…', 'Kimi está leyendo la URL + buscando en la web…', 'Kimi está lendo a URL + buscando na web…')
              : L('Kimi Web Search + K3.1 Pro analyzing risks…', 'Kimi Web Search + K3.1 Pro analizando riesgos…', 'Kimi Web Search + K3.1 Pro analisando riscos…'))
          : (m.hasUrl
              ? L('Inspecting URL & mapping inverse RWAs…', 'Analizando URL y buscando RWAs inversos…', 'Analisando URL e mapeando RWAs inversos…')
              : L('Analyzing income risks & counter-cyclical shield…', 'Analizando tu riesgo de ingreso y escudo…', 'Analisando seu risco de renda e escudo…'));
        return `
          <div class="flex justify-start">
            <div class="rounded-2xl rounded-bl-sm border-2 border-ink bg-cream px-3.5 py-2.5 text-xs font-bold flex items-center gap-2.5">
              <span class="inline-flex items-center gap-1"><span class="ai-dot"></span><span class="ai-dot"></span><span class="ai-dot"></span></span>
              <span>${msg}</span>
            </div>
          </div>`;
      }

      if (m.kind === 'error') {
        return `
          <div class="flex justify-start">
            <div class="max-w-[92%] rounded-2xl rounded-bl-sm border-2 border-ink bg-coral/25 px-3.5 py-2.5 text-xs font-bold text-ink leading-snug">
              ⚠️ ${escapeHtml(m.text)}
            </div>
          </div>`;
      }

      const r = m.result;
      const starter = getVaultById(r.matchVaultId);
      const isKimi = r.poweredBy === 'kimi';
      const notesHtml = r.appliedNotes && r.appliedNotes.length
        ? `<div class="pt-1 flex flex-wrap gap-1">${r.appliedNotes.map((n) => `<span class="inline-block rounded-full bg-butter border border-ink px-2 py-0.5 text-[10px] font-bold">✦ ${escapeHtml(n)}</span>`).join('')}</div>`
        : '';
      const domainBadge = r.urlInsight
        ? `<span class="inline-block rounded-full bg-sky/50 border border-ink px-2 py-0.5 text-[10px] font-mono font-bold mb-1 mr-1">🌐 ${escapeHtml(r.urlInsight.domain)}</span>`
        : '';
      const engineBadge = isKimi
        ? `<span class="inline-block rounded-full bg-mint border border-ink px-2 py-0.5 text-[10px] font-mono font-bold mb-1">⚡ ${escapeHtml(r.model || 'kimi')}</span>`
        : '';
      const mainCopy = isKimi && r.agentReply
        ? `<p>${escapeHtml(r.agentReply)}</p>`
        : `<p><strong>${r.isRefinement ? L('Updated your shield!', '¡Actualicé tu escudo!', 'Atualizei seu escudo!') : L('I spotted your main risk:', 'Detecté tu riesgo principal:', 'Identifiquei seu risco principal:')}</strong> ${escapeHtml(r.customVault.threat[state.lang])}.</p>`;
      const sourcesHtml = isKimi && Array.isArray(r.sources) && r.sources.length
        ? `<div class="pt-1.5 flex flex-wrap gap-1">${r.sources.slice(0, 4).map((s) => {
            const href = safeHttpUrl(s.url);
            if (!href) return '';
            const label = (s.siteName || s.title || 'source').slice(0, 22);
            return `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 rounded-full bg-paper hover:bg-butter border border-ink px-2 py-0.5 text-[10px] font-mono font-bold transition">↗ ${escapeHtml(label)}</a>`;
          }).join('')}</div>`
        : '';

      return `
        <div class="flex justify-start">
          <div class="max-w-[92%] rounded-2xl rounded-bl-sm border-2 border-ink bg-cream px-3.5 py-3 text-xs sm:text-sm font-medium leading-relaxed shadow-[2px_2px_0px_#1E1B18] space-y-1.5">
            <div>${domainBadge}${engineBadge}</div>
            ${mainCopy}
            <p>✨ <strong>${escapeHtml(r.customVault.name[state.lang])}</strong> (LTV ${Math.round(r.customVault.ltv * 100)}%) ${L('pairs with', 'o tu mejor cofre inicial es', 'ou seu melhor cofre inicial é')} <strong>${escapeHtml(starter.name[state.lang])}</strong> (${r.matchPct}% match).</p>
            ${notesHtml}
            ${sourcesHtml}
            <p class="text-[11px] text-ink/65 pt-0.5">${L('Add more details anytime (currency, biggest expense, risk level) to tune it!', 'Sumá más datos cuando quieras (moneda, gasto clave, nivel de riesgo) para afinarlo.', 'Envie mais detalhes (moeda, maior custo, perfil de risco) para refinar!')}</p>
          </div>
        </div>`;
    })
    .join('');

  feed.scrollTop = feed.scrollHeight;
}

function renderAgentResultPanel() {
  const panel = document.getElementById('agentResultPanel');
  if (!panel) return;

  if (!state.agentLastResult) {
    panel.innerHTML = `
      <div class="flex-1 flex flex-col items-center justify-center text-center gap-3 p-4">
        <div class="w-20 h-20 rounded-3xl border-[3px] border-ink bg-butter/60 shadow-[3px_3px_0px_#1E1B18] flex items-center justify-center">
          ${getMascotSvg('custom')}
        </div>
        <h3 class="font-display font-bold text-xl text-ink">${L('Your Custom Vault Blueprint', 'Tu Cofre a Medida aparece acá', 'Seu Cofre Sob Medida aparece aqui')}</h3>
        <p class="text-xs sm:text-sm font-medium text-ink/70 max-w-xs">${L('Send a message or scan your company URL on the left to generate an anti-cyclical RWA basket + starter vault match.', 'Mandá un mensaje o pegá la URL de tu empresa a la izquierda para generar tu canasta anti-cíclica + tu mejor cofre inicial.', 'Envie uma mensagem ou cole a URL da empresa ao lado para gerar seu cofre anti-cíclico + melhor cofre inicial.')}</p>
      </div>
      <div class="grid grid-cols-3 gap-2 text-center text-[10px] font-bold">
        <div class="rounded-xl border-2 border-ink bg-paper p-2">1. ${L('Describe income', 'Describí ingresos', 'Descreva renda')}</div>
        <div class="rounded-xl border-2 border-ink bg-paper p-2">2. ${L('Scan URL', 'Pegá URL', 'Cole URL')}</div>
        <div class="rounded-xl border-2 border-ink bg-paper p-2">3. ${L('Activate', 'Activá', 'Ative')}</div>
      </div>`;
    return;
  }

  const r = state.agentLastResult;
  const isCustom = state.agentResultTab === 'custom';
  const activeVault = isCustom ? r.customVault : getVaultById(r.matchVaultId);
  const limit10k = Math.round(10000 * activeVault.ltv);
  const isKimi = r.poweredBy === 'kimi';

  const urlStrip = r.urlInsight ? `
    <div class="rounded-xl border-2 border-ink bg-sky/25 px-3 py-2 text-[11px] flex flex-wrap items-center gap-1.5">
      <span class="font-mono font-bold">🌐 ${escapeHtml(r.urlInsight.domain)}</span>
      ${r.urlInsight.clues.map((c) => `<span class="rounded-full bg-paper border border-ink px-2 py-0.5 font-bold">${escapeHtml(c[state.lang])}</span>`).join('')}
    </div>` : '';

  const webSourcesStrip = isKimi && Array.isArray(r.sources) && r.sources.length ? `
    <div class="rounded-xl border-2 border-ink bg-paper p-2.5 space-y-1.5">
      <div class="text-[10px] font-extrabold uppercase tracking-wider text-ink/65">🔎 ${escapeHtml(I18N.ai_sources_label[state.lang])}</div>
      <div class="flex flex-wrap gap-1.5">
        ${r.sources.slice(0, 5).map((s) => {
          const href = safeHttpUrl(s.url);
          if (!href) return '';
          const label = (s.siteName || s.title || href).slice(0, 26);
          return `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 rounded-full bg-cream hover:bg-butter border border-ink px-2 py-0.5 text-[10px] font-mono font-bold transition">${s.kind === 'fetch' ? '📄' : '↗'} ${escapeHtml(label)}</a>`;
        }).join('')}
      </div>
    </div>` : '';

  const assetLegend = activeVault.assets
    .map((a) => `<span class="inline-flex items-center gap-1 rounded-full border border-ink bg-paper px-2 py-0.5 text-[10px] font-mono font-bold"><span class="w-2 h-2 rounded-full border border-ink" style="background:${escapeHtml(a.color)}"></span>${escapeHtml(a.ticker)} ${a.pct}%</span>`)
    .join('');

  panel.innerHTML = `
    <div class="space-y-3">
      <div class="grid grid-cols-2 gap-2">
        <button type="button" onclick="switchAgentResultTab('custom')" class="neo-btn rounded-xl py-2 text-xs font-display font-bold ${isCustom ? 'bg-ink text-butter' : 'bg-paper text-ink'}">
          ✨ ${L('Custom AI Vault', 'Cofre IA a Medida', 'Cofre IA Sob Medida')}
        </button>
        <button type="button" onclick="switchAgentResultTab('starter')" class="neo-btn rounded-xl py-2 text-xs font-display font-bold ${!isCustom ? 'bg-ink text-butter' : 'bg-paper text-ink'}">
          🃏 ${L('Starter Match', 'Mejor Inicial', 'Melhor Inicial')} (${r.matchPct}%)
        </button>
      </div>

      ${urlStrip}

      <div class="rounded-2xl border-2 border-ink bg-paper p-3.5 space-y-3">
        <div class="flex items-center gap-3">
          <div class="w-20 h-20 shrink-0">
            ${renderDonutSvg(activeVault.assets, Math.round(activeVault.ltv * 100) + '%', 'LTV')}
          </div>
          <div class="min-w-0 flex-1 space-y-1">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="neo-pill bg-butter rounded-full px-2 py-0.5 text-[10px] font-mono">LTV ${Math.round(activeVault.ltv * 100)}%</span>
              ${!isCustom
                ? `<span class="neo-pill bg-mint rounded-full px-2 py-0.5 text-[10px] font-mono">${r.matchPct}% match</span>`
                : `<span class="neo-pill ${isKimi ? 'bg-mint' : 'bg-paper'} rounded-full px-2 py-0.5 text-[10px] font-mono">${isKimi ? 'KIMI LIVE' : 'AI CUSTOM'}</span>`}
            </div>
            <h3 class="font-display font-bold text-lg leading-tight text-ink">${escapeHtml(activeVault.name[state.lang])}</h3>
            <p class="text-[11px] font-medium text-ink/70 leading-snug">${escapeHtml(activeVault.subtitle[state.lang])}</p>
          </div>
        </div>

        <div class="grid sm:grid-cols-2 gap-2 text-[11px]">
          <div class="rounded-xl border border-ink bg-coral/20 p-2">
            <div class="text-[9px] font-mono font-extrabold uppercase text-coralDark">${L('THREAT', 'AMENAZA', 'AMEAÇA')}</div>
            <div class="font-bold leading-snug">${escapeHtml(activeVault.threat[state.lang])}</div>
          </div>
          <div class="rounded-xl border border-ink bg-mint/30 p-2">
            <div class="text-[9px] font-mono font-extrabold uppercase text-mintDark">${L('SHIELD', 'ESCUDO', 'ESCUDO')}</div>
            <div class="font-bold leading-snug">${escapeHtml(activeVault.shield[state.lang])}</div>
          </div>
        </div>

        <div class="flex flex-wrap gap-1">${assetLegend}</div>

        <div class="rounded-xl border-2 border-ink bg-sky/35 px-3 py-2 flex items-center justify-between gap-2 text-xs font-bold">
          <span>${L('Est. Int. Card on $10k:', 'Tarjeta Int. con $10k:', 'Cartão Int. com $10k:')}</span>
          <span class="font-mono text-base font-extrabold text-ink">${fmtUsd(limit10k)}</span>
        </div>

        ${webSourcesStrip}
      </div>
    </div>

    <div class="grid grid-cols-2 gap-2 pt-1">
      <button type="button" onclick="jumpToSimulator('${escapeHtml(activeVault.id)}')" class="neo-btn bg-paper rounded-xl py-2.5 text-xs font-bold">
        ⚡ ${L('Simulate', 'Simular', 'Simular')}
      </button>
      <button type="button" onclick="openActivateModal('${escapeHtml(activeVault.id)}')" class="neo-btn bg-mint rounded-xl py-2.5 text-xs font-display font-bold">
        ${L('Activate Vault →', 'Activar Cofre →', 'Ativar Cofre →')}
      </button>
    </div>`;
}

// ---------------------------------------------------------
// 11. BAD-DAY STRESS-TEST SIMULATOR
// ---------------------------------------------------------
function setSimVault(id) {
  state.simVaultId = id;
  renderSimulator();
}

function setSimDeposit(val) {
  state.simDeposit = Number(val) || 10000;
  const range = document.getElementById('simDepositRange');
  if (range) range.value = String(Math.min(50000, Math.max(1000, state.simDeposit)));
  renderSimulator();
}

function onSimDepositInput(val) {
  state.simDeposit = Number(val) || 10000;
  renderSimulator();
}

function setSimMode(mode) {
  state.simMode = mode === 'normal' ? 'normal' : 'shock';
  renderSimulator();
}

function renderSimulator() {
  const vault = getVaultById(state.simVaultId);
  const btnsEl = document.getElementById('simVaultButtons');
  if (btnsEl) {
    btnsEl.innerHTML = getAllVaults()
      .map((v) => {
        const active = v.id === vault.id;
        return `<button type="button" onclick="setSimVault('${escapeHtml(v.id)}')" class="neo-btn rounded-xl px-2.5 py-1.5 text-[11px] font-display font-bold ${active ? 'bg-ink text-butter' : 'bg-cream text-ink'}">${escapeHtml(v.name[state.lang])}</button>`;
      })
      .join('');
  }

  const depRead = document.getElementById('simDepositReadout');
  if (depRead) depRead.textContent = fmtUsd(state.simDeposit);

  const nBtn = document.getElementById('simModeNormal');
  const sBtn = document.getElementById('simModeShock');
  if (nBtn && sBtn) {
    if (state.simMode === 'normal') {
      nBtn.className = 'neo-btn rounded-xl py-2.5 px-3 text-xs sm:text-sm font-display font-bold bg-butter text-ink';
      sBtn.className = 'neo-btn rounded-xl py-2.5 px-3 text-xs sm:text-sm font-display font-bold bg-cream text-ink';
    } else {
      nBtn.className = 'neo-btn rounded-xl py-2.5 px-3 text-xs sm:text-sm font-display font-bold bg-cream text-ink';
      sBtn.className = 'neo-btn rounded-xl py-2.5 px-3 text-xs sm:text-sm font-display font-bold bg-coral text-paper';
    }
  }

  const isShock = state.simMode === 'shock';
  const mult = isShock ? vault.sim.shockMult : vault.sim.normalMult;
  const bankMult = isShock ? vault.sim.bankShockMult : vault.sim.bankNormalMult;
  const followdLimit = Math.round(state.simDeposit * mult * vault.ltv);
  const bankLimit = Math.round(state.simDeposit * bankMult);
  const maxBar = Math.max(followdLimit, bankLimit, state.simDeposit, 1);

  const donutWrap = document.getElementById('simDonutWrap');
  if (donutWrap) donutWrap.innerHTML = renderDonutSvg(vault.assets, Math.round(vault.ltv * 100) + '%', 'LTV');

  const titleEl = document.getElementById('simVaultTitle');
  if (titleEl) titleEl.textContent = vault.name[state.lang];
  const ltvEl = document.getElementById('simLtvPill');
  if (ltvEl) ltvEl.textContent = `LTV ${Math.round(vault.ltv * 100)}%`;

  const evEl = document.getElementById('simEventText');
  if (evEl) {
    evEl.textContent = isShock
      ? `⛈️ ${vault.sim.eventText[state.lang]}`
      : `☀️ ${L('Calm year: your tokenized RWA collateral earns steady yield while your International Card line sits ready.', 'Año tranquilo: tu colateral tokenizado rinde mientras tu Tarjeta Internacional queda lista.', 'Ano calmo: seu colateral tokenizado rende enquanto seu Cartão Internacional fica pronto.')}`;
  }

  const legEl = document.getElementById('simAssetLegend');
  if (legEl) {
    legEl.innerHTML = vault.assets
      .map((a) => `<span class="inline-flex items-center gap-1 rounded-full border border-ink bg-paper px-2 py-0.5 text-[10px] font-mono font-bold"><span class="w-2 h-2 rounded-full border border-ink" style="background:${escapeHtml(a.color)}"></span>${escapeHtml(a.ticker)} ${a.pct}%</span>`)
      .join('');
  }

  const fValEl = document.getElementById('simFollowdVal');
  const bValEl = document.getElementById('simBankVal');
  const dValEl = document.getElementById('simDiffVal');
  const fBar = document.getElementById('simFollowdBar');
  const bBar = document.getElementById('simBankBar');

  if (fValEl) fValEl.textContent = fmtUsd(followdLimit);
  if (bValEl) bValEl.textContent = fmtUsd(bankLimit);
  if (dValEl) dValEl.textContent = `+${fmtUsd(Math.max(0, followdLimit - bankLimit))}`;
  if (fBar) fBar.style.width = `${Math.min(100, Math.round((followdLimit / maxBar) * 100))}%`;
  if (bBar) bBar.style.width = `${Math.min(100, Math.round((bankLimit / maxBar) * 100))}%`;
}

// ---------------------------------------------------------
// 12. V1 CONGRESS SIGNALS MODAL
// ---------------------------------------------------------
function openSignalsModal() {
  renderSignalsTable();
  openModal('signalsModal');
}

function setSignalTab(tab) {
  state.signalTab = tab;
  document.querySelectorAll('[data-sig-tab]').forEach((btn) => {
    const active = btn.getAttribute('data-sig-tab') === tab;
    btn.className = `neo-btn rounded-xl px-3 py-1.5 text-xs font-bold ${active ? 'bg-ink text-paper' : 'bg-cream text-ink'}`;
  });
  renderSignalsTable();
}

function renderSignalsTable() {
  const body = document.getElementById('signalsTableBody');
  if (!body) return;
  const rows = SIGNAL_FEEDS[state.signalTab] || SIGNAL_FEEDS.rep;
  body.innerHTML = rows
    .map(
      (r) => `
      <tr class="hover:bg-paper/60 transition">
        <td class="px-3.5 py-2.5 font-bold">${escapeHtml(r.actor)}</td>
        <td class="px-3.5 py-2.5 font-mono font-extrabold"><span class="rounded-md bg-paper border border-ink px-1.5 py-0.5">${escapeHtml(r.ticker)}</span></td>
        <td class="px-3.5 py-2.5"><span class="rounded-full bg-mint border border-ink px-2 py-0.5 text-[10px] font-mono font-bold">${escapeHtml(r.action)}</span></td>
        <td class="px-3.5 py-2.5 font-mono text-xs">${escapeHtml(r.size)}</td>
        <td class="px-3.5 py-2.5 text-xs text-ink/65">${escapeHtml(r.date)}</td>
      </tr>`
    )
    .join('');
}

// ---------------------------------------------------------
// 13. MODALS, ONBOARDING & MY VAULTS DASHBOARD
// ---------------------------------------------------------
function openModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add('hidden');
  document.body.style.overflow = '';
}

function toggleMobileMenu(force) {
  const m = document.getElementById('mobileMenu');
  if (!m) return;
  if (typeof force === 'boolean') m.classList.toggle('hidden', !force);
  else m.classList.toggle('hidden');
}

function openActivateModal(vaultId) {
  state.activateVaultId = vaultId || 'capitol';
  const v = getVaultById(state.activateVaultId);
  const nameEl = document.getElementById('actVaultName');
  const ltvEl = document.getElementById('actVaultLtv');
  const tagEl = document.getElementById('actVaultTagline');
  const errEl = document.getElementById('actErrorMsg');
  const chkEl = document.getElementById('actConsentCheck');
  if (nameEl) nameEl.textContent = v.name[state.lang];
  if (ltvEl) ltvEl.textContent = `${Math.round(v.ltv * 100)}%`;
  if (tagEl) tagEl.textContent = v.tagline[state.lang];
  if (errEl) errEl.classList.add('hidden');
  if (chkEl) chkEl.checked = false;
  updateActivatePreview();
  openModal('activateModal');
}

function updateActivatePreview() {
  const v = getVaultById(state.activateVaultId);
  const inp = document.getElementById('actDepositInput');
  const prev = document.getElementById('actCreditPreview');
  const dep = Math.max(0, Number(inp ? inp.value : 10000) || 0);
  if (prev) prev.textContent = fmtUsd(Math.round(dep * v.ltv));
}

function confirmActivateVault() {
  const chk = document.getElementById('actConsentCheck');
  const err = document.getElementById('actErrorMsg');
  const depInp = document.getElementById('actDepositInput');
  const emailInp = document.getElementById('actEmailInput');

  if (!chk || !chk.checked) {
    if (err) {
      err.textContent = L('Please confirm non-US eligibility and issuer risk terms.', 'Confirmá que no sos residente de EE. UU. y aceptás los términos.', 'Confirme a elegibilidade fora dos EUA e os termos.');
      err.classList.remove('hidden');
    }
    return;
  }

  const dep = Math.max(500, Number(depInp ? depInp.value : 10000) || 10000);
  const v = getVaultById(state.activateVaultId);
  const creditLimit = Math.round(dep * v.ltv);
  const last4 = String(Math.floor(1000 + Math.random() * 9000));

  state.activeVaults.unshift({
    uid: 'dv_' + Date.now() + '_' + Math.floor(Math.random() * 999),
    vaultId: v.id,
    name: v.name[state.lang],
    deposit: dep,
    ltv: v.ltv,
    creditLimit,
    spent: 0,
    frozen: false,
    email: emailInp ? emailInp.value.trim() : '',
    cardNumber: `4921 •••• •••• ${last4}`,
    fullDemoNumber: `4921 8840 2026 ${last4}`
  });

  savePersistedState();
  updateWalletButtonUI();
  closeModal('activateModal');
  showToast(L('Demo International Card issued!', '¡Tarjeta Internacional demo emitida!', 'Cartão Internacional demo emitido!'));
  renderMyVaults();
  openModal('myVaultsModal');
}

function handleWalletButtonClick() {
  if (state.activeVaults.length === 0) {
    openActivateModal('jobproof');
  } else {
    renderMyVaults();
    openModal('myVaultsModal');
  }
}

function updateWalletButtonUI() {
  const badge = document.getElementById('navVaultCountBadge');
  if (!badge) return;
  if (state.activeVaults.length > 0) {
    badge.textContent = String(state.activeVaults.length);
    badge.classList.remove('hidden');
  } else {
    badge.classList.add('hidden');
  }
}

function renderMyVaults() {
  const body = document.getElementById('myVaultsBody');
  if (!body) return;
  if (state.activeVaults.length === 0) {
    body.innerHTML = `<div class="rounded-2xl border-2 border-dashed border-ink p-8 text-center text-sm font-bold text-ink/70">${L('No demo vaults yet. Pick one from the deck or Scout AI!', 'Todavía no activaste cofres demo. ¡Elegí uno del mazo o armalo con Scout IA!', 'Nenhum cofre demo ainda. Escolha um no deck ou no Scout IA!')}</div>`;
    return;
  }

  body.innerHTML = state.activeVaults
    .map((dv) => {
      const avail = Math.max(0, dv.creditLimit - dv.spent);
      return `
        <div class="rounded-[22px] border-[3px] border-ink ${dv.frozen ? 'bg-cream opacity-80' : 'bg-mint/35'} p-4 space-y-3 shadow-[3px_3px_0px_#1E1B18]">
          <div class="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div class="font-display font-bold text-lg text-ink">${escapeHtml(dv.name)}</div>
              <div class="text-[11px] font-mono font-bold text-ink/70">${L('Deposit', 'Depósito', 'Depósito')}: ${fmtUsd(dv.deposit)} · LTV ${Math.round(dv.ltv * 100)}%</div>
            </div>
            <span class="neo-pill ${dv.frozen ? 'bg-coral/40' : 'bg-butter'} rounded-full px-2.5 py-0.5 text-[10px] font-mono">
              ${dv.frozen ? L('FROZEN', 'CONGELADA', 'BLOQUEADO') : L('ACTIVE', 'ACTIVA', 'ATIVO')}
            </span>
          </div>

          <div class="rounded-2xl border-2 border-ink bg-ink text-paper p-3.5 flex flex-col gap-2">
            <div class="flex items-center justify-between text-[10px] font-mono text-butter">
              <span>FOLLOWD.MONEY · INT. CARD</span>
              <button type="button" onclick="copyTextSafe('${escapeHtml(dv.fullDemoNumber)}')" class="underline hover:text-mint">${L('Copy #', 'Copiar #', 'Copiar #')}</button>
            </div>
            <div class="font-mono font-bold tracking-widest text-sm sm:text-base">${escapeHtml(dv.cardNumber)}</div>
            <div class="flex items-center justify-between text-xs font-mono">
              <span>${L('Available:', 'Disponible:', 'Disponível:')} <strong class="text-mint">${fmtUsd(avail)}</strong></span>
              <span class="text-paper/65">${L('Spent:', 'Gastado:', 'Gasto:')} ${fmtUsd(dv.spent)}</span>
            </div>
          </div>

          <div class="flex flex-wrap gap-2">
            <button type="button" onclick="testSwipeDemoVault('${escapeHtml(dv.uid)}')" ${dv.frozen ? 'disabled' : ''} class="neo-btn bg-sky rounded-xl px-3 py-1.5 text-xs font-bold">
              💳 ${L('Test -$250 swipe', 'Probar gasto -$250', 'Testar -$250')}
            </button>
            <button type="button" onclick="toggleFreezeDemoVault('${escapeHtml(dv.uid)}')" class="neo-btn bg-butter rounded-xl px-3 py-1.5 text-xs font-bold">
              ${dv.frozen ? L('☀️ Unfreeze', '☀️ Descongelar', '☀️ Desbloquear') : L('❄️ Freeze', '❄️ Congelar', '❄️ Bloquear')}
            </button>
            <button type="button" onclick="deleteDemoVault('${escapeHtml(dv.uid)}')" class="neo-btn bg-paper text-coralDark rounded-xl px-3 py-1.5 text-xs font-bold ml-auto">
              🗑️
            </button>
          </div>
        </div>`;
    })
    .join('');
}

function testSwipeDemoVault(uid) {
  const dv = state.activeVaults.find((x) => x.uid === uid);
  if (!dv || dv.frozen) return;
  if (dv.creditLimit - dv.spent < 250) {
    showToast(L('Not enough available credit!', '¡Crédito disponible insuficiente!', 'Limite insuficiente!'));
    return;
  }
  dv.spent += 250;
  savePersistedState();
  renderMyVaults();
  showToast(L('Simulated $250 International Card swipe!', '¡Consumo demo de $250 en Tarjeta Internacional!', 'Compra demo de $250 aprovada!'));
}

function toggleFreezeDemoVault(uid) {
  const dv = state.activeVaults.find((x) => x.uid === uid);
  if (!dv) return;
  dv.frozen = !dv.frozen;
  savePersistedState();
  renderMyVaults();
  showToast(dv.frozen ? L('Card frozen', 'Tarjeta congelada', 'Cartão bloqueado') : L('Card active again', 'Tarjeta activa nuevamente', 'Cartão ativo'));
}

function deleteDemoVault(uid) {
  state.activeVaults = state.activeVaults.filter((x) => x.uid !== uid);
  savePersistedState();
  updateWalletButtonUI();
  renderMyVaults();
  showToast(L('Demo vault removed.', 'Cofre demo eliminado.', 'Cofre demo removido.'));
}

function disconnectDemoWallet() {
  state.activeVaults = [];
  savePersistedState();
  updateWalletButtonUI();
  renderMyVaults();
  showToast(L('Demo session cleared.', 'Sesión demo borrada.', 'Sessão demo limpa.'));
}

// ---------------------------------------------------------
// 14. FAQ ACCORDION
// ---------------------------------------------------------
function renderFaqs() {
  const wrap = document.getElementById('faqList');
  if (!wrap) return;
  wrap.innerHTML = FAQS.map(
    (item, i) => `
    <div class="neo-card-sm rounded-2xl bg-paper overflow-hidden">
      <button type="button" onclick="toggleFaq(${i})" class="w-full px-5 py-4 text-left flex items-center justify-between gap-3 font-display font-bold text-base sm:text-lg text-ink hover:bg-butter/25 transition">
        <span>${escapeHtml(item.q[state.lang])}</span>
        <span id="faqIcon-${i}" class="font-mono text-xl shrink-0">+</span>
      </button>
      <div id="faqAns-${i}" class="hidden px-5 pb-4 text-xs sm:text-sm font-medium text-ink/80 leading-relaxed border-t-2 border-ink/10 pt-3">
        ${escapeHtml(item.a[state.lang])}
      </div>
    </div>`
  ).join('');
}

function toggleFaq(idx) {
  const ans = document.getElementById(`faqAns-${idx}`);
  const icon = document.getElementById(`faqIcon-${idx}`);
  if (!ans || !icon) return;
  const isHidden = ans.classList.contains('hidden');
  ans.classList.toggle('hidden', !isHidden);
  icon.textContent = isHidden ? '−' : '+';
}

// ---------------------------------------------------------
// 15. INITIALIZATION
// ---------------------------------------------------------
function initApp() {
  try {
    loadPersistedState();
    applyTranslations();
    renderHeroBacktrack();
    renderDeckFilters();
    renderVaultsGrid();
    renderSimulator();
    renderSignalsTable();
    renderFaqs();
    updateWalletButtonUI();
    initAgentChat();
    checkAgentBackendStatus();
  } catch (err) {
    console.error('Initialization error:', err);
  }
}

// Explicitly bind inline event handlers to window (guards against module/wrapper scopes)
Object.assign(window, {
  setLanguage,
  toggleMobileMenu,
  handleWalletButtonClick,
  openSignalsModal,
  setSignalTab,
  selectHeroVault,
  selectBacktrackPoint,
  toggleOppositeLine,
  setDeckFilter,
  jumpToSimulator,
  resetAgentChat,
  useQuickProfile,
  submitAgentUrl,
  submitAgentMessage,
  switchAgentResultTab,
  setSimVault,
  setSimDeposit,
  onSimDepositInput,
  setSimMode,
  openModal,
  closeModal,
  openActivateModal,
  updateActivatePreview,
  confirmActivateVault,
  copyTextSafe,
  testSwipeDemoVault,
  toggleFreezeDemoVault,
  deleteDemoVault,
  disconnectDemoWallet,
  toggleFaq
});

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}