import React, { useState, useEffect } from 'react';
import { Upload, Calendar, TrendingUp, Mail, Sparkles, AlertCircle, FileText, ShoppingBag, Plus, Trash2, Globe, Users, BarChart3, PenTool, FlaskConical, ChevronDown, Settings, Zap, Target, Copy, Download, Check, Search, Info, ExternalLink } from 'lucide-react';

// Storage helper functions - using localStorage for web deployment
const storage = {
  get(key) {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : null;
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }
};

export default function ClientHub() {
  const [clients, setClients] = useState([]);
  const [activeClientId, setActiveClientId] = useState(null);
  const [activeTab, setActiveTab] = useState('campaigns');
  const [showNewClient, setShowNewClient] = useState(false);
  const [showClientDropdown, setShowClientDropdown] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [researchingNiche, setResearchingNiche] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);

  // File data stored as text (parsed CSV content)
  const [fileData, setFileData] = useState({});

  // Load clients on mount
  useEffect(() => {
    loadClients();
  }, []);

  const loadClients = () => {
    setLoading(true);
    const saved = storage.get('hub-clients');
    if (saved) {
      setClients(saved);
      if (saved.length > 0 && !activeClientId) {
        setActiveClientId(saved[0].id);
      }
    }
    const savedKey = storage.get('hub-api-key');
    if (savedKey) setApiKey(savedKey);
    const savedFileData = storage.get('hub-file-data');
    if (savedFileData) setFileData(savedFileData);
    setLoading(false);
  };

  const saveClients = (updatedClients) => {
    setClients(updatedClients);
    storage.set('hub-clients', updatedClients);
  };

  const saveFileData = (data) => {
    setFileData(data);
    storage.set('hub-file-data', data);
  };

  const saveApiKey = (key) => {
    setApiKey(key);
    storage.set('hub-api-key', key);
  };

  const activeClient = clients.find(c => c.id === activeClientId);

  const addClient = (name, website, niche, productDescription, priceRange, productCount, isConsumable) => {
    const newClient = {
      id: Date.now().toString(),
      name,
      website,
      niche,
      productDescription,
      priceRange, // 'budget', 'mid', 'premium', 'luxury'
      productCount, // approximate number
      isConsumable, // boolean - do customers need to rebuy?
      nicheResearch: null, // Will store web research about the niche
      files: {
        klaviyoCampaigns: null, // Only campaign data, no flows
        shopifyProducts: null,
        shopifyOrders: null
      },
      outputs: {
        campaigns: null,
        reports: null,
        abTests: null,
        copy: null
      },
      lastUpdated: new Date().toISOString()
    };
    const updated = [...clients, newClient];
    saveClients(updated);
    setActiveClientId(newClient.id);
    setShowNewClient(false);
  };

  const updateClient = (clientId, updates) => {
    const updated = clients.map(c => 
      c.id === clientId ? { ...c, ...updates, lastUpdated: new Date().toISOString() } : c
    );
    saveClients(updated);
  };

  const deleteClient = (clientId) => {
    if (confirm('Delete this client and all their data?')) {
      const updated = clients.filter(c => c.id !== clientId);
      saveClients(updated);
      // Clean up file data
      const newFileData = { ...fileData };
      delete newFileData[clientId];
      saveFileData(newFileData);
      if (activeClientId === clientId) {
        setActiveClientId(updated[0]?.id || null);
      }
    }
  };

  const handleFileUpload = async (clientId, fileType, file) => {
    const text = await file.text();
    const newFileData = {
      ...fileData,
      [clientId]: {
        ...(fileData[clientId] || {}),
        [fileType]: text
      }
    };
    saveFileData(newFileData);
    updateClient(clientId, {
      files: {
        ...activeClient.files,
        [fileType]: file.name
      }
    });
  };

  // Research niche using Claude with web search context
  const researchNiche = async () => {
    if (!apiKey) {
      setError('Please add your API key in settings first');
      return;
    }
    if (!activeClient) return;

    setResearchingNiche(true);
    setError('');

    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true'
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 4000,
          system: `You are an expert ecommerce email marketing strategist. Research and analyze the given niche to provide actionable insights for email campaign planning.

Focus on:
1. BUYING PSYCHOLOGY: Why do people buy these products? What problems do they solve? What emotions drive purchases?
2. SEASONALITY: When is the busy season? What holidays/events drive sales? Any monthly patterns?
3. BUYING CYCLE: How often do customers typically rebuy? What's the typical customer journey?
4. CONTENT ANGLES: What educational/value content resonates with this audience?
5. COMPETITOR INSIGHTS: What email strategies work well in this niche?
6. OBJECTIONS: What stops people from buying? How can email address these?

Return your research as a JSON object with these exact keys:
{
  "buyingPsychology": { "motivations": [], "painPoints": [], "emotionalTriggers": [] },
  "seasonality": { "peakMonths": [], "keyHolidays": [], "monthlyPatterns": "" },
  "buyingCycle": { "averageRepurchaseDays": null, "journeyStages": [], "repeatPurchaseRate": "" },
  "contentAngles": [],
  "competitorStrategies": [],
  "commonObjections": [],
  "recommendedEmailFrequency": "",
  "nicheSpecificTips": []
}`,
          messages: [{
            role: 'user',
            content: `Research this ecommerce niche for email marketing:

Niche: ${activeClient.niche}
Product Description: ${activeClient.productDescription}
Website: ${activeClient.website}
Price Range: ${activeClient.priceRange}
Product Count: ~${activeClient.productCount} products
Consumable/Repeat Purchase: ${activeClient.isConsumable ? 'Yes' : 'No'}

Provide comprehensive research that will help plan effective email campaigns for this brand.`
          }]
        })
      });

      const data = await response.json();
      if (data.error) {
        throw new Error(data.error.message);
      }

      const content = data.content[0].text;
      // Extract JSON from response
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const research = JSON.parse(jsonMatch[0]);
        updateClient(activeClientId, { nicheResearch: research });
      }
    } catch (err) {
      setError('Research failed: ' + err.message);
    } finally {
      setResearchingNiche(false);
    }
  };

  // Generate campaign ideas with all the improvements
  const generateCampaignIdeas = async () => {
    if (!apiKey) {
      setError('Please add your API key in settings first');
      return;
    }
    if (!activeClient) return;

    const clientFiles = fileData[activeClientId] || {};
    
    setAnalyzing(true);
    setError('');

    try {
      // Build context about the client
      const clientContext = `
CLIENT PROFILE:
- Name: ${activeClient.name}
- Website: ${activeClient.website}
- Niche: ${activeClient.niche}
- Product Description: ${activeClient.productDescription}
- Price Range: ${activeClient.priceRange}
- Product Count: ~${activeClient.productCount} products
- Consumable/Needs Repurchasing: ${activeClient.isConsumable ? 'Yes - customers need to rebuy' : 'No - typically one-time purchases'}

${activeClient.nicheResearch ? `
NICHE RESEARCH (from web research):
${JSON.stringify(activeClient.nicheResearch, null, 2)}
` : '(No niche research available - recommend running "Research Niche" first)'}
`;

      const campaignData = clientFiles.klaviyoCampaigns ? `
HISTORICAL CAMPAIGN DATA (Campaigns only - no flows):
${clientFiles.klaviyoCampaigns.substring(0, 50000)}
` : '(No campaign data uploaded)';

      const productData = clientFiles.shopifyProducts ? `
PRODUCT CATALOG:
${clientFiles.shopifyProducts.substring(0, 30000)}
` : '(No product data uploaded)';

      const orderData = clientFiles.shopifyOrders ? `
ORDER DATA:
${clientFiles.shopifyOrders.substring(0, 30000)}
` : '(No order data uploaded)';

      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true'
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 8000,
          system: `You are an expert ecommerce email marketing strategist. Generate campaign ideas that balance acquiring first-time buyers AND reconverting existing customers.

CRITICAL RULES:

1. AUDIENCE BALANCE:
   - For stores with LIMITED product range (<20 products) or NON-CONSUMABLE products: Focus 70% on first-time buyer acquisition, 30% on existing customers
   - For stores with WIDE range (50+ products) or CONSUMABLE products: Balance 50/50
   - Always specify the target audience for each campaign

2. CAMPAIGN TYPES - Mix these:
   - VALUE/EDUCATIONAL (50-70% of campaigns): Tips, guides, behind-the-scenes, community content, lifestyle content
   - PROMOTIONAL (30-50%): Sales, offers, new products, urgency-based
   - Soft sells in value content are fine

3. VOLUME vs GRANULAR IDEAS:
   - VOLUME IDEAS: Send to main engaged segment (opened/clicked 60-90 days OR purchased last 30 days). These are your bread and butter.
   - GRANULAR IDEAS: Smaller, targeted segments. Flag these clearly as "GRANULAR - Nice to have, not repeatable at scale"
   - High Revenue Per Recipient on small sends does NOT mean the idea is better - it's just more targeted

4. TIMING INTELLIGENCE:
   - Note which campaigns work best at specific times (beginning/end of month for promotional, holidays, niche-specific seasons)
   - Reference the niche research for seasonality insights

5. REALISTIC EXPECTATIONS:
   - Do NOT include conversion rate predictions - they're too variable
   - Focus on engagement metrics (opens, clicks) and qualitative goals
   - Email's main job is staying TOP OF MIND for when customers ARE ready to buy

6. CUSTOMER PSYCHOLOGY:
   - Get into the customer's head - why do they NEED this product?
   - What problems does it solve? What desires does it fulfill?
   - Use this in campaign messaging angles

7. DATA ANALYSIS (if provided):
   - Look for upgrade paths, accessory attach rates, warranty uptake - these ARE valuable insights
   - Look at WHAT content/subject lines drove engagement, not just revenue
   - Use campaign data ONLY - ignore any flow data if present

Return a JSON object:
{
  "audienceStrategy": {
    "focusRatio": "X% first-time buyers, Y% existing customers",
    "rationale": "Why this ratio for this specific store"
  },
  "volumeCampaigns": [
    {
      "name": "",
      "type": "value|promotional|hybrid",
      "targetAudience": "First-time buyers|Existing customers|All engaged",
      "segment": "Engaged 60-90 days + purchased 30 days",
      "angle": "The psychological hook / customer problem being addressed",
      "description": "",
      "subjectLineIdeas": [],
      "contentOutline": [],
      "bestTiming": "When to send (time of month, season, etc)",
      "frequencyNote": "How often this type can be repeated"
    }
  ],
  "granularCampaigns": [
    {
      "name": "",
      "type": "value|promotional|hybrid",
      "targetAudience": "",
      "segment": "Specific smaller segment",
      "angle": "",
      "description": "",
      "subjectLineIdeas": [],
      "note": "Why this is granular and can't be done at scale"
    }
  ],
  "seasonalOpportunities": [
    {
      "timing": "",
      "opportunity": "",
      "campaignIdea": ""
    }
  ],
  "dataInsights": {
    "upgradePaths": [],
    "accessoryOpportunities": [],
    "engagementPatterns": [],
    "topPerformingAngles": []
  },
  "contentCalendarSuggestion": {
    "weeklyMix": "e.g., 2 value, 1 promotional",
    "monthlyRhythm": "e.g., promotional at start/end of month"
  }
}`,
          messages: [{
            role: 'user',
            content: `Generate comprehensive campaign ideas for this client:

${clientContext}

${campaignData}

${productData}

${orderData}

Remember:
- Balance first-time buyers vs existing customers based on product range and consumability
- Mix value content (50-70%) with promotional (30-50%)
- Flag granular ideas separately from scalable volume ideas
- Focus on customer psychology and why they need these products
- Include timing recommendations
- Do NOT predict conversion rates
- Use ONLY campaign data for analysis, not flows`
          }]
        })
      });

      const data = await response.json();
      if (data.error) {
        throw new Error(data.error.message);
      }

      const content = data.content[0].text;
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const campaigns = JSON.parse(jsonMatch[0]);
        updateClient(activeClientId, {
          outputs: { ...activeClient.outputs, campaigns }
        });
      }
    } catch (err) {
      setError('Analysis failed: ' + err.message);
    } finally {
      setAnalyzing(false);
    }
  };

  // Generate A/B Test recommendations
  const generateABTests = async () => {
    if (!apiKey) {
      setError('Please add your API key in settings first');
      return;
    }

    const clientFiles = fileData[activeClientId] || {};
    
    setAnalyzing(true);
    setError('');

    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true'
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 4000,
          system: `You are an email marketing A/B testing expert. Analyze the campaign data and suggest meaningful tests.

Focus on:
1. Subject line tests (length, personalization, emoji, urgency vs curiosity)
2. Send time tests
3. Content format tests (long vs short, image-heavy vs text)
4. CTA tests
5. Offer structure tests

Return JSON:
{
  "subjectLineTests": [{ "hypothesis": "", "variantA": "", "variantB": "", "expectedLearning": "" }],
  "sendTimeTests": [{ "hypothesis": "", "testStructure": "", "expectedLearning": "" }],
  "contentTests": [{ "hypothesis": "", "description": "", "expectedLearning": "" }],
  "priorityOrder": ["Test names in order of impact"]
}`,
          messages: [{
            role: 'user',
            content: `Generate A/B test recommendations for:

Client: ${activeClient.name}
Niche: ${activeClient.niche}

${clientFiles.klaviyoCampaigns ? `Campaign Data:\n${clientFiles.klaviyoCampaigns.substring(0, 40000)}` : 'No campaign data available'}`
          }]
        })
      });

      const data = await response.json();
      if (data.error) throw new Error(data.error.message);

      const content = data.content[0].text;
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const abTests = JSON.parse(jsonMatch[0]);
        updateClient(activeClientId, {
          outputs: { ...activeClient.outputs, abTests }
        });
      }
    } catch (err) {
      setError('Analysis failed: ' + err.message);
    } finally {
      setAnalyzing(false);
    }
  };

  // Generate copy for a specific campaign
  const [copyPrompt, setCopyPrompt] = useState('');
  const [generatedCopy, setGeneratedCopy] = useState(null);

  const generateCopy = async () => {
    if (!apiKey || !copyPrompt.trim()) {
      setError('Please add API key and describe the campaign');
      return;
    }

    setAnalyzing(true);
    setError('');

    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true'
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 4000,
          system: `You are an expert email copywriter for ecommerce brands. Write compelling email copy that balances value with conversion.

Brand Context:
- Name: ${activeClient.name}
- Niche: ${activeClient.niche}
- Products: ${activeClient.productDescription}
- Price Range: ${activeClient.priceRange}

${activeClient.nicheResearch ? `Customer Psychology: ${JSON.stringify(activeClient.nicheResearch.buyingPsychology)}` : ''}

Guidelines:
- Match the brand's tone (infer from niche)
- Lead with value/benefit, not features
- Include clear but not pushy CTAs
- Write for scanning (short paragraphs, clear hierarchy)
- Include subject line options

Return JSON:
{
  "subjectLines": ["3-5 options"],
  "previewText": "",
  "emailBody": "Full email copy with formatting markers",
  "ctaText": "",
  "notes": "Any strategic notes about the copy"
}`,
          messages: [{
            role: 'user',
            content: copyPrompt
          }]
        })
      });

      const data = await response.json();
      if (data.error) throw new Error(data.error.message);

      const content = data.content[0].text;
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        setGeneratedCopy(JSON.parse(jsonMatch[0]));
      }
    } catch (err) {
      setError('Generation failed: ' + err.message);
    } finally {
      setAnalyzing(false);
    }
  };

  // Generate performance report
  const generateReport = async () => {
    if (!apiKey) {
      setError('Please add your API key in settings first');
      return;
    }

    const clientFiles = fileData[activeClientId] || {};
    if (!clientFiles.klaviyoCampaigns) {
      setError('Please upload campaign data first');
      return;
    }

    setAnalyzing(true);
    setError('');

    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true'
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 6000,
          system: `You are an email marketing analyst. Provide honest, unvarnished reporting on campaign performance. Do NOT sugarcoat poor results.

Analyze CAMPAIGN data only (ignore any flow data).

Key metrics to evaluate:
- Open rates (benchmark: 30-40% for engaged segments)
- Click rates (benchmark: 2-5%)
- Revenue per recipient (context matters - high RPR on small sends is expected)
- Unsubscribe rates (should be <0.3%)
- List growth/churn

Be direct about:
- What's working and should continue
- What's underperforming and needs to change
- Red flags or concerns
- Missed opportunities

Return JSON:
{
  "summary": "2-3 sentence executive summary - be direct",
  "overallHealth": "strong|good|needs improvement|concerning",
  "keyMetrics": {
    "averageOpenRate": "",
    "averageClickRate": "",
    "totalRevenue": "",
    "topCampaign": "",
    "worstCampaign": ""
  },
  "wins": ["What's working well"],
  "concerns": ["Honest assessment of problems"],
  "recommendations": ["Specific action items"],
  "monthOverMonth": "Trend analysis if data allows"
}`,
          messages: [{
            role: 'user',
            content: `Analyze this campaign performance data for ${activeClient.name}:

${clientFiles.klaviyoCampaigns}

Be honest and direct. If performance is poor, say so. The client needs accurate information to make decisions.`
          }]
        })
      });

      const data = await response.json();
      if (data.error) throw new Error(data.error.message);

      const content = data.content[0].text;
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const report = JSON.parse(jsonMatch[0]);
        updateClient(activeClientId, {
          outputs: { ...activeClient.outputs, reports: report }
        });
      }
    } catch (err) {
      setError('Analysis failed: ' + err.message);
    } finally {
      setAnalyzing(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(typeof text === 'object' ? JSON.stringify(text, null, 2) : text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-stone-950 text-stone-100 flex items-center justify-center">
        <div className="text-stone-400">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100">
      {/* Header */}
      <header className="border-b border-stone-800 bg-stone-900/50 backdrop-blur sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Mail className="w-6 h-6 text-amber-500" />
              <h1 className="text-lg font-semibold">Email Agency Hub</h1>
            </div>
            
            {/* Client Selector */}
            {clients.length > 0 && (
              <div className="relative">
                <button
                  onClick={() => setShowClientDropdown(!showClientDropdown)}
                  className="flex items-center gap-2 px-3 py-1.5 bg-stone-800 rounded-lg hover:bg-stone-700 transition"
                >
                  <Globe className="w-4 h-4 text-stone-400" />
                  <span>{activeClient?.name || 'Select Client'}</span>
                  <ChevronDown className="w-4 h-4 text-stone-400" />
                </button>
                
                {showClientDropdown && (
                  <div className="absolute top-full left-0 mt-1 w-64 bg-stone-800 rounded-lg shadow-xl border border-stone-700 py-1 z-50">
                    {clients.map(client => (
                      <button
                        key={client.id}
                        onClick={() => {
                          setActiveClientId(client.id);
                          setShowClientDropdown(false);
                        }}
                        className={`w-full px-3 py-2 text-left hover:bg-stone-700 flex items-center justify-between ${
                          client.id === activeClientId ? 'bg-stone-700' : ''
                        }`}
                      >
                        <span>{client.name}</span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteClient(client.id);
                          }}
                          className="p-1 hover:bg-stone-600 rounded"
                        >
                          <Trash2 className="w-3 h-3 text-stone-400" />
                        </button>
                      </button>
                    ))}
                    <div className="border-t border-stone-700 mt-1 pt-1">
                      <button
                        onClick={() => {
                          setShowNewClient(true);
                          setShowClientDropdown(false);
                        }}
                        className="w-full px-3 py-2 text-left hover:bg-stone-700 flex items-center gap-2 text-amber-500"
                      >
                        <Plus className="w-4 h-4" />
                        Add New Client
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <button
            onClick={() => setShowSettings(!showSettings)}
            className="p-2 hover:bg-stone-800 rounded-lg transition"
          >
            <Settings className="w-5 h-5 text-stone-400" />
          </button>
        </div>
      </header>

      {/* Settings Panel */}
      {showSettings && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowSettings(false)}>
          <div className="bg-stone-900 rounded-xl p-6 w-full max-w-md border border-stone-700" onClick={e => e.stopPropagation()}>
            <h2 className="text-lg font-semibold mb-4">Settings</h2>
            <div>
              <label className="block text-sm text-stone-400 mb-1">Anthropic API Key</label>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => saveApiKey(e.target.value)}
                placeholder="sk-ant-..."
                className="w-full px-3 py-2 bg-stone-800 rounded-lg border border-stone-700 focus:border-amber-500 focus:outline-none"
              />
              <p className="text-xs text-stone-500 mt-1">
                Get your key at console.anthropic.com
              </p>
            </div>
            <button
              onClick={() => setShowSettings(false)}
              className="mt-4 w-full py-2 bg-amber-600 hover:bg-amber-500 rounded-lg transition"
            >
              Save
            </button>
          </div>
        </div>
      )}

      {/* New Client Modal */}
      {showNewClient && (
        <NewClientModal
          onClose={() => setShowNewClient(false)}
          onSave={addClient}
        />
      )}

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-6">
        {error && (
          <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg flex items-center gap-2 text-red-400">
            <AlertCircle className="w-4 h-4" />
            {error}
            <button onClick={() => setError('')} className="ml-auto hover:text-red-300">×</button>
          </div>
        )}

        {clients.length === 0 ? (
          <div className="text-center py-20">
            <Mail className="w-16 h-16 text-stone-700 mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Welcome to Email Agency Hub</h2>
            <p className="text-stone-400 mb-6">Add your first client to get started</p>
            <button
              onClick={() => setShowNewClient(true)}
              className="px-6 py-3 bg-amber-600 hover:bg-amber-500 rounded-lg transition inline-flex items-center gap-2"
            >
              <Plus className="w-5 h-5" />
              Add First Client
            </button>
          </div>
        ) : activeClient ? (
          <>
            {/* Tabs */}
            <div className="flex gap-1 mb-6 border-b border-stone-800 pb-2">
              {[
                { id: 'campaigns', label: 'Campaign Ideas', icon: Sparkles },
                { id: 'reports', label: 'Reports', icon: BarChart3 },
                { id: 'abtests', label: 'A/B Tests', icon: FlaskConical },
                { id: 'copy', label: 'Copywriting', icon: PenTool },
                { id: 'data', label: 'Data & Setup', icon: Upload }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-4 py-2 rounded-lg flex items-center gap-2 transition ${
                    activeTab === tab.id
                      ? 'bg-amber-600 text-white'
                      : 'text-stone-400 hover:bg-stone-800 hover:text-stone-200'
                  }`}
                >
                  <tab.icon className="w-4 h-4" />
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Tab Content */}
            {activeTab === 'data' && (
              <DataSetupTab
                client={activeClient}
                fileData={fileData[activeClientId]}
                onFileUpload={(type, file) => handleFileUpload(activeClientId, type, file)}
                onResearchNiche={researchNiche}
                researching={researchingNiche}
                onUpdateClient={(updates) => updateClient(activeClientId, updates)}
              />
            )}

            {activeTab === 'campaigns' && (
              <CampaignIdeasTab
                client={activeClient}
                onGenerate={generateCampaignIdeas}
                analyzing={analyzing}
                copyToClipboard={copyToClipboard}
                copied={copied}
              />
            )}

            {activeTab === 'reports' && (
              <ReportsTab
                client={activeClient}
                onGenerate={generateReport}
                analyzing={analyzing}
              />
            )}

            {activeTab === 'abtests' && (
              <ABTestsTab
                client={activeClient}
                onGenerate={generateABTests}
                analyzing={analyzing}
              />
            )}

            {activeTab === 'copy' && (
              <CopywritingTab
                client={activeClient}
                copyPrompt={copyPrompt}
                setCopyPrompt={setCopyPrompt}
                generatedCopy={generatedCopy}
                onGenerate={generateCopy}
                analyzing={analyzing}
                copyToClipboard={copyToClipboard}
                copied={copied}
              />
            )}
          </>
        ) : null}
      </main>
    </div>
  );
}

// New Client Modal Component
function NewClientModal({ onClose, onSave }) {
  const [name, setName] = useState('');
  const [website, setWebsite] = useState('');
  const [niche, setNiche] = useState('');
  const [productDescription, setProductDescription] = useState('');
  const [priceRange, setPriceRange] = useState('mid');
  const [productCount, setProductCount] = useState('');
  const [isConsumable, setIsConsumable] = useState(false);

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-stone-900 rounded-xl p-6 w-full max-w-lg border border-stone-700 max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <h2 className="text-lg font-semibold mb-4">Add New Client</h2>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm text-stone-400 mb-1">Client/Brand Name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., RedLight Therapy Co"
              className="w-full px-3 py-2 bg-stone-800 rounded-lg border border-stone-700 focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm text-stone-400 mb-1">Website</label>
            <input
              type="text"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder="https://example.com"
              className="w-full px-3 py-2 bg-stone-800 rounded-lg border border-stone-700 focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm text-stone-400 mb-1">Niche/Industry *</label>
            <input
              type="text"
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
              placeholder="e.g., Red light therapy devices, Health & wellness"
              className="w-full px-3 py-2 bg-stone-800 rounded-lg border border-stone-700 focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm text-stone-400 mb-1">Product Description</label>
            <textarea
              value={productDescription}
              onChange={(e) => setProductDescription(e.target.value)}
              placeholder="Briefly describe what they sell and who their target customer is..."
              rows={3}
              className="w-full px-3 py-2 bg-stone-800 rounded-lg border border-stone-700 focus:border-amber-500 focus:outline-none resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-stone-400 mb-1">Price Range</label>
              <select
                value={priceRange}
                onChange={(e) => setPriceRange(e.target.value)}
                className="w-full px-3 py-2 bg-stone-800 rounded-lg border border-stone-700 focus:border-amber-500 focus:outline-none"
              >
                <option value="budget">Budget (&lt;$50)</option>
                <option value="mid">Mid-range ($50-200)</option>
                <option value="premium">Premium ($200-500)</option>
                <option value="luxury">Luxury ($500+)</option>
              </select>
            </div>

            <div>
              <label className="block text-sm text-stone-400 mb-1">~Product Count</label>
              <input
                type="number"
                value={productCount}
                onChange={(e) => setProductCount(e.target.value)}
                placeholder="e.g., 15"
                className="w-full px-3 py-2 bg-stone-800 rounded-lg border border-stone-700 focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="consumable"
              checked={isConsumable}
              onChange={(e) => setIsConsumable(e.target.checked)}
              className="w-4 h-4 rounded border-stone-600 bg-stone-800 text-amber-500 focus:ring-amber-500"
            />
            <label htmlFor="consumable" className="text-sm text-stone-300">
              Products are consumable / need repurchasing
            </label>
          </div>

          <div className="bg-stone-800/50 rounded-lg p-3 text-sm text-stone-400">
            <Info className="w-4 h-4 inline mr-1" />
            This info helps generate better campaign ideas. Product count and consumability affect the balance between acquiring new customers vs. reconverting existing ones.
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <button
            onClick={onClose}
            className="flex-1 py-2 bg-stone-800 hover:bg-stone-700 rounded-lg transition"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              if (name.trim() && niche.trim()) {
                onSave(name, website, niche, productDescription, priceRange, parseInt(productCount) || 20, isConsumable);
              }
            }}
            disabled={!name.trim() || !niche.trim()}
            className="flex-1 py-2 bg-amber-600 hover:bg-amber-500 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Add Client
          </button>
        </div>
      </div>
    </div>
  );
}

// Data & Setup Tab
function DataSetupTab({ client, fileData, onFileUpload, onResearchNiche, researching, onUpdateClient }) {
  return (
    <div className="space-y-6">
      {/* Client Info Card */}
      <div className="bg-stone-900 rounded-xl p-6 border border-stone-800">
        <h3 className="font-semibold mb-4 flex items-center gap-2">
          <Globe className="w-5 h-5 text-amber-500" />
          Client Profile
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div>
            <span className="text-stone-400">Niche:</span>
            <p className="font-medium">{client.niche}</p>
          </div>
          <div>
            <span className="text-stone-400">Price Range:</span>
            <p className="font-medium capitalize">{client.priceRange}</p>
          </div>
          <div>
            <span className="text-stone-400">Products:</span>
            <p className="font-medium">~{client.productCount}</p>
          </div>
          <div>
            <span className="text-stone-400">Consumable:</span>
            <p className="font-medium">{client.isConsumable ? 'Yes' : 'No'}</p>
          </div>
        </div>
        {client.productDescription && (
          <div className="mt-4 text-sm">
            <span className="text-stone-400">Description:</span>
            <p className="mt-1">{client.productDescription}</p>
          </div>
        )}
      </div>

      {/* Niche Research */}
      <div className="bg-stone-900 rounded-xl p-6 border border-stone-800">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold flex items-center gap-2">
            <Search className="w-5 h-5 text-amber-500" />
            Niche Research
          </h3>
          <button
            onClick={onResearchNiche}
            disabled={researching}
            className="px-4 py-2 bg-amber-600 hover:bg-amber-500 rounded-lg transition disabled:opacity-50 flex items-center gap-2"
          >
            {researching ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Researching...
              </>
            ) : (
              <>
                <Search className="w-4 h-4" />
                {client.nicheResearch ? 'Re-research' : 'Research Niche'}
              </>
            )}
          </button>
        </div>

        {client.nicheResearch ? (
          <div className="space-y-4 text-sm">
            <div>
              <h4 className="text-stone-400 mb-2">Buying Psychology</h4>
              <div className="bg-stone-800/50 rounded-lg p-3 space-y-2">
                <p><strong>Motivations:</strong> {client.nicheResearch.buyingPsychology?.motivations?.join(', ')}</p>
                <p><strong>Pain Points:</strong> {client.nicheResearch.buyingPsychology?.painPoints?.join(', ')}</p>
                <p><strong>Emotional Triggers:</strong> {client.nicheResearch.buyingPsychology?.emotionalTriggers?.join(', ')}</p>
              </div>
            </div>
            <div>
              <h4 className="text-stone-400 mb-2">Seasonality</h4>
              <div className="bg-stone-800/50 rounded-lg p-3 space-y-2">
                <p><strong>Peak Months:</strong> {client.nicheResearch.seasonality?.peakMonths?.join(', ')}</p>
                <p><strong>Key Holidays:</strong> {client.nicheResearch.seasonality?.keyHolidays?.join(', ')}</p>
                <p><strong>Monthly Patterns:</strong> {client.nicheResearch.seasonality?.monthlyPatterns}</p>
              </div>
            </div>
            <div>
              <h4 className="text-stone-400 mb-2">Buying Cycle</h4>
              <div className="bg-stone-800/50 rounded-lg p-3 space-y-2">
                <p><strong>Repeat Purchase Rate:</strong> {client.nicheResearch.buyingCycle?.repeatPurchaseRate}</p>
                <p><strong>Recommended Frequency:</strong> {client.nicheResearch.recommendedEmailFrequency}</p>
              </div>
            </div>
            <div>
              <h4 className="text-stone-400 mb-2">Content Angles</h4>
              <ul className="bg-stone-800/50 rounded-lg p-3 list-disc list-inside">
                {client.nicheResearch.contentAngles?.map((angle, i) => (
                  <li key={i}>{angle}</li>
                ))}
              </ul>
            </div>
          </div>
        ) : (
          <p className="text-stone-400 text-sm">
            Click "Research Niche" to analyze the market and get insights about customer psychology, seasonality, and content strategies.
          </p>
        )}
      </div>

      {/* File Uploads */}
      <div className="bg-stone-900 rounded-xl p-6 border border-stone-800">
        <h3 className="font-semibold mb-4 flex items-center gap-2">
          <Upload className="w-5 h-5 text-amber-500" />
          Data Uploads
        </h3>
        
        <div className="grid md:grid-cols-2 gap-4">
          <FileUploadBox
            label="Klaviyo Campaigns Export"
            description="CSV export of CAMPAIGNS only (not flows)"
            fileName={client.files?.klaviyoCampaigns}
            onUpload={(file) => onFileUpload('klaviyoCampaigns', file)}
            accept=".csv"
          />
          <FileUploadBox
            label="Shopify Products"
            description="CSV export of products"
            fileName={client.files?.shopifyProducts}
            onUpload={(file) => onFileUpload('shopifyProducts', file)}
            accept=".csv"
          />
          <FileUploadBox
            label="Shopify Orders"
            description="CSV export of orders"
            fileName={client.files?.shopifyOrders}
            onUpload={(file) => onFileUpload('shopifyOrders', file)}
            accept=".csv"
          />
        </div>

        <div className="mt-4 p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg text-sm text-amber-200">
          <strong>Important:</strong> For campaign analysis, upload ONLY campaign data from Klaviyo. Do not include flow data as they work very differently.
        </div>
      </div>
    </div>
  );
}

function FileUploadBox({ label, description, fileName, onUpload, accept }) {
  const inputRef = React.useRef();

  return (
    <div 
      className={`border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition ${
        fileName 
          ? 'border-green-500/50 bg-green-500/5' 
          : 'border-stone-700 hover:border-stone-600 hover:bg-stone-800/50'
      }`}
      onClick={() => inputRef.current?.click()}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={(e) => e.target.files?.[0] && onUpload(e.target.files[0])}
        className="hidden"
      />
      {fileName ? (
        <>
          <Check className="w-6 h-6 text-green-500 mx-auto mb-2" />
          <p className="font-medium text-green-400">{fileName}</p>
          <p className="text-xs text-stone-400 mt-1">Click to replace</p>
        </>
      ) : (
        <>
          <Upload className="w-6 h-6 text-stone-400 mx-auto mb-2" />
          <p className="font-medium">{label}</p>
          <p className="text-xs text-stone-400 mt-1">{description}</p>
        </>
      )}
    </div>
  );
}

// Campaign Ideas Tab
function CampaignIdeasTab({ client, onGenerate, analyzing, copyToClipboard, copied }) {
  const campaigns = client.outputs?.campaigns;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Campaign Ideas</h2>
          <p className="text-stone-400 text-sm mt-1">
            Balanced mix of first-time buyer acquisition and existing customer reconversion
          </p>
        </div>
        <button
          onClick={onGenerate}
          disabled={analyzing}
          className="px-4 py-2 bg-amber-600 hover:bg-amber-500 rounded-lg transition disabled:opacity-50 flex items-center gap-2"
        >
          {analyzing ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              {campaigns ? 'Regenerate Ideas' : 'Generate Ideas'}
            </>
          )}
        </button>
      </div>

      {!client.nicheResearch && (
        <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-lg text-amber-200 text-sm">
          <strong>Tip:</strong> Run "Research Niche" in the Data & Setup tab first for better, more targeted campaign ideas based on market research.
        </div>
      )}

      {campaigns ? (
        <div className="space-y-6">
          {/* Audience Strategy */}
          {campaigns.audienceStrategy && (
            <div className="bg-stone-900 rounded-xl p-6 border border-stone-800">
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <Target className="w-5 h-5 text-amber-500" />
                Audience Strategy
              </h3>
              <div className="bg-stone-800/50 rounded-lg p-4">
                <p className="text-lg font-medium text-amber-400">{campaigns.audienceStrategy.focusRatio}</p>
                <p className="text-stone-400 mt-2">{campaigns.audienceStrategy.rationale}</p>
              </div>
            </div>
          )}

          {/* Content Calendar */}
          {campaigns.contentCalendarSuggestion && (
            <div className="bg-stone-900 rounded-xl p-6 border border-stone-800">
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-amber-500" />
                Content Calendar
              </h3>
              <div className="grid md:grid-cols-2 gap-4">
                <div className="bg-stone-800/50 rounded-lg p-4">
                  <p className="text-stone-400 text-sm">Weekly Mix</p>
                  <p className="font-medium mt-1">{campaigns.contentCalendarSuggestion.weeklyMix}</p>
                </div>
                <div className="bg-stone-800/50 rounded-lg p-4">
                  <p className="text-stone-400 text-sm">Monthly Rhythm</p>
                  <p className="font-medium mt-1">{campaigns.contentCalendarSuggestion.monthlyRhythm}</p>
                </div>
              </div>
            </div>
          )}

          {/* Volume Campaigns */}
          {campaigns.volumeCampaigns?.length > 0 && (
            <div className="bg-stone-900 rounded-xl p-6 border border-stone-800">
              <h3 className="font-semibold mb-4 flex items-center gap-2">
                <Zap className="w-5 h-5 text-amber-500" />
                Volume Campaigns
                <span className="text-xs bg-green-500/20 text-green-400 px-2 py-0.5 rounded-full ml-2">
                  Core Strategy
                </span>
              </h3>
              <p className="text-stone-400 text-sm mb-4">
                These can be sent to your main engaged segment (opened/clicked 60-90 days + purchased 30 days)
              </p>
              <div className="space-y-4">
                {campaigns.volumeCampaigns.map((campaign, i) => (
                  <CampaignCard key={i} campaign={campaign} />
                ))}
              </div>
            </div>
          )}

          {/* Granular Campaigns */}
          {campaigns.granularCampaigns?.length > 0 && (
            <div className="bg-stone-900 rounded-xl p-6 border border-stone-800">
              <h3 className="font-semibold mb-4 flex items-center gap-2">
                <Target className="w-5 h-5 text-amber-500" />
                Granular Campaigns
                <span className="text-xs bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded-full ml-2">
                  Nice to Have
                </span>
              </h3>
              <p className="text-stone-400 text-sm mb-4">
                Smaller, targeted segments. These can't be repeated at scale but are good for specific opportunities.
              </p>
              <div className="space-y-4">
                {campaigns.granularCampaigns.map((campaign, i) => (
                  <CampaignCard key={i} campaign={campaign} isGranular />
                ))}
              </div>
            </div>
          )}

          {/* Seasonal Opportunities */}
          {campaigns.seasonalOpportunities?.length > 0 && (
            <div className="bg-stone-900 rounded-xl p-6 border border-stone-800">
              <h3 className="font-semibold mb-4 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-amber-500" />
                Seasonal Opportunities
              </h3>
              <div className="space-y-3">
                {campaigns.seasonalOpportunities.map((opp, i) => (
                  <div key={i} className="bg-stone-800/50 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-amber-400 font-medium">{opp.timing}</span>
                    </div>
                    <p className="text-stone-300">{opp.opportunity}</p>
                    <p className="text-stone-400 text-sm mt-2">→ {opp.campaignIdea}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Data Insights */}
          {campaigns.dataInsights && (
            <div className="bg-stone-900 rounded-xl p-6 border border-stone-800">
              <h3 className="font-semibold mb-4 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-amber-500" />
                Data Insights
              </h3>
              <div className="grid md:grid-cols-2 gap-4">
                {campaigns.dataInsights.upgradePaths?.length > 0 && (
                  <div className="bg-stone-800/50 rounded-lg p-4">
                    <p className="text-stone-400 text-sm mb-2">Upgrade Paths</p>
                    <ul className="space-y-1">
                      {campaigns.dataInsights.upgradePaths.map((path, i) => (
                        <li key={i} className="text-sm">• {path}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {campaigns.dataInsights.topPerformingAngles?.length > 0 && (
                  <div className="bg-stone-800/50 rounded-lg p-4">
                    <p className="text-stone-400 text-sm mb-2">Top Performing Angles</p>
                    <ul className="space-y-1">
                      {campaigns.dataInsights.topPerformingAngles.map((angle, i) => (
                        <li key={i} className="text-sm">• {angle}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Copy All Button */}
          <div className="flex justify-end">
            <button
              onClick={() => copyToClipboard(campaigns)}
              className="px-4 py-2 bg-stone-800 hover:bg-stone-700 rounded-lg transition flex items-center gap-2"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Copied!' : 'Copy All'}
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-stone-900 rounded-xl p-12 border border-stone-800 text-center">
          <Sparkles className="w-12 h-12 text-stone-700 mx-auto mb-4" />
          <p className="text-stone-400">
            Upload campaign data and click "Generate Ideas" to get AI-powered campaign recommendations
          </p>
        </div>
      )}
    </div>
  );
}

function CampaignCard({ campaign, isGranular = false }) {
  const [expanded, setExpanded] = useState(false);

  const typeColors = {
    value: 'bg-blue-500/20 text-blue-400',
    promotional: 'bg-green-500/20 text-green-400',
    hybrid: 'bg-purple-500/20 text-purple-400'
  };

  return (
    <div className="bg-stone-800/50 rounded-lg p-4">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 flex-wrap mb-2">
            <h4 className="font-medium">{campaign.name}</h4>
            <span className={`text-xs px-2 py-0.5 rounded-full ${typeColors[campaign.type] || typeColors.hybrid}`}>
              {campaign.type}
            </span>
            <span className="text-xs bg-stone-700 text-stone-300 px-2 py-0.5 rounded-full">
              {campaign.targetAudience}
            </span>
          </div>
          <p className="text-stone-400 text-sm">{campaign.description}</p>
          {campaign.angle && (
            <p className="text-amber-400/80 text-sm mt-2">
              <strong>Angle:</strong> {campaign.angle}
            </p>
          )}
          {isGranular && campaign.note && (
            <p className="text-amber-500/70 text-xs mt-2 italic">
              ⚠️ {campaign.note}
            </p>
          )}
        </div>
        <button
          onClick={() => setExpanded(!expanded)}
          className="p-1 hover:bg-stone-700 rounded ml-2"
        >
          <ChevronDown className={`w-5 h-5 transition ${expanded ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {expanded && (
        <div className="mt-4 pt-4 border-t border-stone-700 space-y-3">
          {campaign.segment && (
            <div>
              <p className="text-stone-400 text-xs mb-1">Segment</p>
              <p className="text-sm">{campaign.segment}</p>
            </div>
          )}
          {campaign.subjectLineIdeas?.length > 0 && (
            <div>
              <p className="text-stone-400 text-xs mb-1">Subject Line Ideas</p>
              <ul className="space-y-1">
                {campaign.subjectLineIdeas.map((sl, i) => (
                  <li key={i} className="text-sm bg-stone-900 px-2 py-1 rounded">"{sl}"</li>
                ))}
              </ul>
            </div>
          )}
          {campaign.contentOutline?.length > 0 && (
            <div>
              <p className="text-stone-400 text-xs mb-1">Content Outline</p>
              <ul className="space-y-1">
                {campaign.contentOutline.map((item, i) => (
                  <li key={i} className="text-sm">• {item}</li>
                ))}
              </ul>
            </div>
          )}
          {campaign.bestTiming && (
            <div>
              <p className="text-stone-400 text-xs mb-1">Best Timing</p>
              <p className="text-sm">{campaign.bestTiming}</p>
            </div>
          )}
          {campaign.frequencyNote && (
            <div>
              <p className="text-stone-400 text-xs mb-1">Frequency</p>
              <p className="text-sm">{campaign.frequencyNote}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// Reports Tab
function ReportsTab({ client, onGenerate, analyzing }) {
  const report = client.outputs?.reports;

  const healthColors = {
    strong: 'text-green-400 bg-green-500/20',
    good: 'text-blue-400 bg-blue-500/20',
    'needs improvement': 'text-amber-400 bg-amber-500/20',
    concerning: 'text-red-400 bg-red-500/20'
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Performance Report</h2>
          <p className="text-stone-400 text-sm mt-1">Honest, unvarnished analysis of campaign performance</p>
        </div>
        <button
          onClick={onGenerate}
          disabled={analyzing}
          className="px-4 py-2 bg-amber-600 hover:bg-amber-500 rounded-lg transition disabled:opacity-50 flex items-center gap-2"
        >
          {analyzing ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Analyzing...
            </>
          ) : (
            <>
              <BarChart3 className="w-4 h-4" />
              {report ? 'Regenerate Report' : 'Generate Report'}
            </>
          )}
        </button>
      </div>

      {report ? (
        <div className="space-y-6">
          {/* Summary */}
          <div className="bg-stone-900 rounded-xl p-6 border border-stone-800">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold">Executive Summary</h3>
              {report.overallHealth && (
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${healthColors[report.overallHealth]}`}>
                  {report.overallHealth}
                </span>
              )}
            </div>
            <p className="text-stone-300">{report.summary}</p>
          </div>

          {/* Key Metrics */}
          {report.keyMetrics && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {Object.entries(report.keyMetrics).map(([key, value]) => (
                <div key={key} className="bg-stone-900 rounded-xl p-4 border border-stone-800">
                  <p className="text-stone-400 text-sm capitalize">{key.replace(/([A-Z])/g, ' $1').trim()}</p>
                  <p className="text-xl font-semibold mt-1">{value}</p>
                </div>
              ))}
            </div>
          )}

          {/* Wins & Concerns */}
          <div className="grid md:grid-cols-2 gap-6">
            {report.wins?.length > 0 && (
              <div className="bg-stone-900 rounded-xl p-6 border border-stone-800">
                <h3 className="font-semibold mb-3 text-green-400">✓ What's Working</h3>
                <ul className="space-y-2">
                  {report.wins.map((win, i) => (
                    <li key={i} className="text-sm text-stone-300">• {win}</li>
                  ))}
                </ul>
              </div>
            )}
            {report.concerns?.length > 0 && (
              <div className="bg-stone-900 rounded-xl p-6 border border-stone-800">
                <h3 className="font-semibold mb-3 text-red-400">⚠ Concerns</h3>
                <ul className="space-y-2">
                  {report.concerns.map((concern, i) => (
                    <li key={i} className="text-sm text-stone-300">• {concern}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Recommendations */}
          {report.recommendations?.length > 0 && (
            <div className="bg-stone-900 rounded-xl p-6 border border-stone-800">
              <h3 className="font-semibold mb-3">Recommendations</h3>
              <ul className="space-y-2">
                {report.recommendations.map((rec, i) => (
                  <li key={i} className="text-sm text-stone-300 flex items-start gap-2">
                    <span className="text-amber-500 font-bold">{i + 1}.</span>
                    {rec}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-stone-900 rounded-xl p-12 border border-stone-800 text-center">
          <BarChart3 className="w-12 h-12 text-stone-700 mx-auto mb-4" />
          <p className="text-stone-400">
            Upload campaign data and click "Generate Report" for an honest performance analysis
          </p>
        </div>
      )}
    </div>
  );
}

// A/B Tests Tab
function ABTestsTab({ client, onGenerate, analyzing }) {
  const abTests = client.outputs?.abTests;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">A/B Test Recommendations</h2>
          <p className="text-stone-400 text-sm mt-1">Data-driven testing ideas to improve performance</p>
        </div>
        <button
          onClick={onGenerate}
          disabled={analyzing}
          className="px-4 py-2 bg-amber-600 hover:bg-amber-500 rounded-lg transition disabled:opacity-50 flex items-center gap-2"
        >
          {analyzing ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <FlaskConical className="w-4 h-4" />
              {abTests ? 'Regenerate Tests' : 'Generate Tests'}
            </>
          )}
        </button>
      </div>

      {abTests ? (
        <div className="space-y-6">
          {/* Priority Order */}
          {abTests.priorityOrder?.length > 0 && (
            <div className="bg-stone-900 rounded-xl p-6 border border-stone-800">
              <h3 className="font-semibold mb-3">Testing Priority</h3>
              <div className="flex flex-wrap gap-2">
                {abTests.priorityOrder.map((test, i) => (
                  <span key={i} className="px-3 py-1 bg-stone-800 rounded-full text-sm">
                    {i + 1}. {test}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Subject Line Tests */}
          {abTests.subjectLineTests?.length > 0 && (
            <div className="bg-stone-900 rounded-xl p-6 border border-stone-800">
              <h3 className="font-semibold mb-4">Subject Line Tests</h3>
              <div className="space-y-4">
                {abTests.subjectLineTests.map((test, i) => (
                  <div key={i} className="bg-stone-800/50 rounded-lg p-4">
                    <p className="text-amber-400 text-sm mb-2">Hypothesis: {test.hypothesis}</p>
                    <div className="grid md:grid-cols-2 gap-3 my-3">
                      <div className="bg-stone-900 p-3 rounded">
                        <span className="text-xs text-stone-400">Variant A</span>
                        <p className="font-medium">"{test.variantA}"</p>
                      </div>
                      <div className="bg-stone-900 p-3 rounded">
                        <span className="text-xs text-stone-400">Variant B</span>
                        <p className="font-medium">"{test.variantB}"</p>
                      </div>
                    </div>
                    <p className="text-stone-400 text-sm">Expected Learning: {test.expectedLearning}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Content Tests */}
          {abTests.contentTests?.length > 0 && (
            <div className="bg-stone-900 rounded-xl p-6 border border-stone-800">
              <h3 className="font-semibold mb-4">Content Tests</h3>
              <div className="space-y-4">
                {abTests.contentTests.map((test, i) => (
                  <div key={i} className="bg-stone-800/50 rounded-lg p-4">
                    <p className="text-amber-400 text-sm mb-2">Hypothesis: {test.hypothesis}</p>
                    <p className="text-stone-300">{test.description}</p>
                    <p className="text-stone-400 text-sm mt-2">Expected Learning: {test.expectedLearning}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-stone-900 rounded-xl p-12 border border-stone-800 text-center">
          <FlaskConical className="w-12 h-12 text-stone-700 mx-auto mb-4" />
          <p className="text-stone-400">
            Click "Generate Tests" to get A/B testing recommendations
          </p>
        </div>
      )}
    </div>
  );
}

// Copywriting Tab
function CopywritingTab({ client, copyPrompt, setCopyPrompt, generatedCopy, onGenerate, analyzing, copyToClipboard, copied }) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">AI Copywriting</h2>
        <p className="text-stone-400 text-sm mt-1">Generate email copy tailored to this brand</p>
      </div>

      <div className="bg-stone-900 rounded-xl p-6 border border-stone-800">
        <label className="block text-sm text-stone-400 mb-2">Describe the campaign you need copy for:</label>
        <textarea
          value={copyPrompt}
          onChange={(e) => setCopyPrompt(e.target.value)}
          placeholder="e.g., A promotional email for our end of month sale, 20% off all panels. Target existing customers who haven't purchased in 60+ days. Tone should be helpful, not pushy."
          rows={4}
          className="w-full px-3 py-2 bg-stone-800 rounded-lg border border-stone-700 focus:border-amber-500 focus:outline-none resize-none"
        />
        <button
          onClick={onGenerate}
          disabled={analyzing || !copyPrompt.trim()}
          className="mt-3 px-4 py-2 bg-amber-600 hover:bg-amber-500 rounded-lg transition disabled:opacity-50 flex items-center gap-2"
        >
          {analyzing ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Writing...
            </>
          ) : (
            <>
              <PenTool className="w-4 h-4" />
              Generate Copy
            </>
          )}
        </button>
      </div>

      {generatedCopy && (
        <div className="bg-stone-900 rounded-xl p-6 border border-stone-800 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-semibold">Generated Copy</h3>
            <button
              onClick={() => copyToClipboard(generatedCopy)}
              className="px-3 py-1 bg-stone-800 hover:bg-stone-700 rounded-lg transition flex items-center gap-2 text-sm"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Copied!' : 'Copy All'}
            </button>
          </div>

          {generatedCopy.subjectLines?.length > 0 && (
            <div>
              <p className="text-stone-400 text-sm mb-2">Subject Line Options</p>
              <div className="space-y-2">
                {generatedCopy.subjectLines.map((sl, i) => (
                  <div key={i} className="bg-stone-800 px-3 py-2 rounded flex justify-between items-center">
                    <span>"{sl}"</span>
                    <button
                      onClick={() => navigator.clipboard.writeText(sl)}
                      className="p-1 hover:bg-stone-700 rounded"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {generatedCopy.previewText && (
            <div>
              <p className="text-stone-400 text-sm mb-2">Preview Text</p>
              <div className="bg-stone-800 px-3 py-2 rounded">
                {generatedCopy.previewText}
              </div>
            </div>
          )}

          {generatedCopy.emailBody && (
            <div>
              <p className="text-stone-400 text-sm mb-2">Email Body</p>
              <div className="bg-stone-800 px-4 py-3 rounded whitespace-pre-wrap text-sm">
                {generatedCopy.emailBody}
              </div>
            </div>
          )}

          {generatedCopy.ctaText && (
            <div>
              <p className="text-stone-400 text-sm mb-2">CTA</p>
              <div className="inline-block bg-amber-600 px-4 py-2 rounded">
                {generatedCopy.ctaText}
              </div>
            </div>
          )}

          {generatedCopy.notes && (
            <div className="text-stone-400 text-sm border-t border-stone-800 pt-4">
              <strong>Notes:</strong> {generatedCopy.notes}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
