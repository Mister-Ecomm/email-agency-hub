import React, { useState, useEffect, useRef } from 'react';
import { Upload, Calendar, TrendingUp, Mail, Sparkles, AlertCircle, FileText, ShoppingBag, Plus, Trash2, Globe, Users, BarChart3, PenTool, FlaskConical, ChevronDown, Settings, Zap, Target, Copy, Download, Check, Image, X, Printer, ArrowUp, ArrowDown, Minus, DollarSign, Eye, MousePointer, TrendingDown } from 'lucide-react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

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
  const [showApiKey, setShowApiKey] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);

  // File data stored separately (can't persist File objects)
  const [fileData, setFileData] = useState({});
  
  // Email screenshots for A/B test analysis
  const [emailScreenshots, setEmailScreenshots] = useState([]);
  
  // Report data
  const [reportData, setReportData] = useState(null);
  const [reportPeriod, setReportPeriod] = useState('30'); // days
  const [generatingReport, setGeneratingReport] = useState(false);
  const reportRef = useRef(null);
  
  // Agency branding
  const [agencyBranding, setAgencyBranding] = useState({
    name: '',
    logo: null,
    primaryColor: '#f59e0b' // default amber
  });
  
  // Copywriter state
  const [copyType, setCopyType] = useState('flow'); // 'flow' or 'campaign'
  const [flowType, setFlowType] = useState('');
  const [flowEmailNumber, setFlowEmailNumber] = useState('1');
  const [flowEmailCount, setFlowEmailCount] = useState('3'); // total emails in sequence
  const [includeSMS, setIncludeSMS] = useState(false);
  const [campaignType, setCampaignType] = useState('');
  const [campaignTopic, setCampaignTopic] = useState('');
  const [copyContext, setCopyContext] = useState('');
  const [emailStyle, setEmailStyle] = useState('designed'); // 'designed' or 'text-based'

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
    
    const savedBranding = storage.get('hub-agency-branding');
    if (savedBranding) setAgencyBranding(savedBranding);
    
    setLoading(false);
  };

  const saveClients = (updatedClients) => {
    setClients(updatedClients);
    storage.set('hub-clients', updatedClients);
  };

  const saveApiKey = (key) => {
    setApiKey(key);
    storage.set('hub-api-key', key);
  };

  const updateBranding = (updates) => {
    const newBranding = { ...agencyBranding, ...updates };
    setAgencyBranding(newBranding);
    storage.set('hub-agency-branding', newBranding);
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files[0];
    if (file && file.type.startsWith('image/')) {
      readFileAsBase64(file).then(base64 => {
        updateBranding({ logo: `data:${file.type};base64,${base64}` });
      });
    }
  };

  const addClient = (name, website, brandGuidelines) => {
    const newClient = {
      id: Date.now().toString(),
      name,
      website,
      brandGuidelines,
      files: {
        klaviyoCampaigns: null,
        klaviyoProfiles: null,
        klaviyoFlows: null,
        shopifySales: null,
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
    const updated = clients.filter(c => c.id !== clientId);
    saveClients(updated);
    if (activeClientId === clientId) {
      setActiveClientId(updated.length > 0 ? updated[0].id : null);
    }
  };

  const handleFileUpload = (e, fileType) => {
    const file = e.target.files[0];
    if (file && file.type === 'text/csv') {
      // Store file data in memory
      setFileData(prev => ({
        ...prev,
        [`${activeClientId}-${fileType}`]: file
      }));
      // Store filename in client record
      const client = clients.find(c => c.id === activeClientId);
      if (client) {
        updateClient(activeClientId, {
          files: { ...client.files, [fileType]: file.name }
        });
      }
      setError('');
    } else {
      setError('Please upload a CSV file');
    }
  };

  const readFileAsText = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target.result);
      reader.onerror = reject;
      reader.readAsText(file);
    });
  };

  const readFileAsBase64 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const base64 = e.target.result.split(',')[1];
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const handleScreenshotUpload = async (e) => {
    const files = Array.from(e.target.files);
    const newScreenshots = [];
    
    for (const file of files) {
      if (file.type.startsWith('image/') || file.type === 'application/pdf') {
        const base64 = await readFileAsBase64(file);
        newScreenshots.push({
          name: file.name,
          type: file.type,
          base64
        });
      }
    }
    
    setEmailScreenshots(prev => [...prev, ...newScreenshots]);
  };

  const removeScreenshot = (index) => {
    setEmailScreenshots(prev => prev.filter((_, i) => i !== index));
  };

  // Report Generation
  const generateReport = async () => {
    if (!currentClient) return;
    
    const flowDataFile = fileData[`${activeClientId}-klaviyoFlows`];
    const campaignDataFile = fileData[`${activeClientId}-klaviyoCampaigns`];
    
    if (!flowDataFile && !campaignDataFile) {
      setError('Please upload Klaviyo Flow or Campaign data to generate a report');
      return;
    }
    
    setGeneratingReport(true);
    setError('');
    
    try {
      const periodDays = parseInt(reportPeriod);
      const now = new Date();
      const periodStart = new Date(now.getTime() - periodDays * 24 * 60 * 60 * 1000);
      const previousPeriodStart = new Date(periodStart.getTime() - periodDays * 24 * 60 * 60 * 1000);
      const yearAgoStart = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
      const yearAgoPeriodEnd = new Date(yearAgoStart.getTime() + periodDays * 24 * 60 * 60 * 1000);
      
      let flowMetrics = { current: {}, previous: {}, yearAgo: {} };
      let campaignMetrics = { current: {}, previous: {}, yearAgo: {} };
      let dailyData = [];
      let flowBreakdown = {};
      let emailBreakdown = [];
      
      // Parse Flow Data
      if (flowDataFile) {
        const flowData = await readFileAsText(flowDataFile);
        const lines = flowData.split('\n').filter(line => line.trim());
        const headerIndex = lines.findIndex(line => line.includes('Flow Name') && line.includes('Delivered'));
        
        if (headerIndex !== -1) {
          const dataLines = lines.slice(headerIndex + 1);
          const dailyTotals = {};
          
          for (const line of dataLines) {
            const parts = line.match(/(".*?"|[^,]+)(?=\s*,|\s*$)/g);
            if (!parts || parts.length < 20) continue;
            
            const clean = (s) => s?.replace(/^"|"$/g, '').trim() || '';
            const num = (s) => parseFloat(clean(s)) || 0;
            
            const dateStr = clean(parts[0]);
            const dateParts = dateStr.split('/');
            if (dateParts.length !== 3) continue;
            
            const rowDate = new Date(
              parseInt(dateParts[2]),
              parseInt(dateParts[0]) - 1,
              parseInt(dateParts[1])
            );
            
            const flowName = clean(parts[2]);
            const emailName = clean(parts[4]);
            const status = clean(parts[10]);
            const delivered = num(parts[11]);
            const opens = num(parts[12]);
            const openRate = num(parts[13]);
            const clicks = num(parts[14]);
            const clickRate = num(parts[15]);
            const orders = num(parts[16]);
            const orderRate = num(parts[17]);
            const revenue = num(parts[18]);
            const rpr = num(parts[19]);
            
            if (status !== 'live' || delivered === 0) continue;
            
            // Determine which period this belongs to
            let period = null;
            if (rowDate >= periodStart && rowDate <= now) {
              period = 'current';
            } else if (rowDate >= previousPeriodStart && rowDate < periodStart) {
              period = 'previous';
            } else if (rowDate >= yearAgoStart && rowDate <= yearAgoPeriodEnd) {
              period = 'yearAgo';
            }
            
            if (period) {
              if (!flowMetrics[period].delivered) {
                flowMetrics[period] = { delivered: 0, opens: 0, clicks: 0, orders: 0, revenue: 0 };
              }
              flowMetrics[period].delivered += delivered;
              flowMetrics[period].opens += opens;
              flowMetrics[period].clicks += clicks;
              flowMetrics[period].orders += orders;
              flowMetrics[period].revenue += revenue;
            }
            
            // Current period flow breakdown
            if (period === 'current') {
              if (!flowBreakdown[flowName]) {
                flowBreakdown[flowName] = { delivered: 0, opens: 0, clicks: 0, orders: 0, revenue: 0 };
              }
              flowBreakdown[flowName].delivered += delivered;
              flowBreakdown[flowName].opens += opens;
              flowBreakdown[flowName].clicks += clicks;
              flowBreakdown[flowName].orders += orders;
              flowBreakdown[flowName].revenue += revenue;
              
              // Daily totals for chart
              const dateKey = rowDate.toISOString().split('T')[0];
              if (!dailyTotals[dateKey]) {
                dailyTotals[dateKey] = { date: dateKey, flowRevenue: 0, campaignRevenue: 0, delivered: 0 };
              }
              dailyTotals[dateKey].flowRevenue += revenue;
              dailyTotals[dateKey].delivered += delivered;
            }
          }
          
          dailyData = Object.values(dailyTotals).sort((a, b) => a.date.localeCompare(b.date));
        }
      }
      
      // Parse Campaign Data (similar structure)
      if (campaignDataFile) {
        const campaignData = await readFileAsText(campaignDataFile);
        const lines = campaignData.split('\n').filter(line => line.trim());
        const headerIndex = lines.findIndex(line => line.includes('Campaign Name') || line.includes('Delivered'));
        
        if (headerIndex !== -1) {
          // Campaign parsing would go here - similar to flow parsing
          // For now, we'll focus on flows since that's the data you provided
        }
      }
      
      // Calculate derived metrics
      const calcMetrics = (data) => {
        if (!data.delivered || data.delivered === 0) return null;
        return {
          delivered: data.delivered,
          revenue: data.revenue,
          orders: data.orders,
          openRate: ((data.opens / data.delivered) * 100).toFixed(1),
          clickRate: ((data.clicks / data.delivered) * 100).toFixed(2),
          convRate: ((data.orders / data.delivered) * 100).toFixed(2),
          rpr: (data.revenue / data.delivered).toFixed(2),
          aov: data.orders > 0 ? (data.revenue / data.orders).toFixed(2) : '0.00'
        };
      };
      
      const currentMetrics = calcMetrics(flowMetrics.current);
      const previousMetrics = calcMetrics(flowMetrics.previous);
      const yearAgoMetrics = calcMetrics(flowMetrics.yearAgo);
      
      // Calculate changes
      const calcChange = (current, previous) => {
        if (!previous || previous === 0) return null;
        return (((current - previous) / previous) * 100).toFixed(1);
      };
      
      // Flow breakdown for charts
      const flowChartData = Object.entries(flowBreakdown)
        .map(([name, data]) => ({
          name: name.length > 25 ? name.substring(0, 25) + '...' : name,
          fullName: name,
          revenue: data.revenue,
          orders: data.orders,
          delivered: data.delivered,
          openRate: data.delivered > 0 ? ((data.opens / data.delivered) * 100) : 0,
          clickRate: data.delivered > 0 ? ((data.clicks / data.delivered) * 100) : 0,
          rpr: data.delivered > 0 ? (data.revenue / data.delivered) : 0
        }))
        .filter(f => f.delivered >= 50)
        .sort((a, b) => b.revenue - a.revenue);
      
      // Identify what's working and what's not
      const avgOpenRate = flowChartData.length > 0 
        ? flowChartData.reduce((sum, f) => sum + f.openRate, 0) / flowChartData.length 
        : 50;
      const avgClickRate = flowChartData.length > 0 
        ? flowChartData.reduce((sum, f) => sum + f.clickRate, 0) / flowChartData.length 
        : 2;
      
      const working = flowChartData
        .filter(f => f.revenue > 0 && f.openRate >= avgOpenRate && f.clickRate >= avgClickRate)
        .slice(0, 5);
      
      const needsAttention = flowChartData
        .filter(f => f.delivered >= 100 && (f.openRate < avgOpenRate * 0.8 || f.clickRate < avgClickRate * 0.7))
        .slice(0, 5);
      
      setReportData({
        clientName: currentClient.name,
        periodDays,
        periodStart: periodStart.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
        periodEnd: now.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
        generatedAt: now.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
        current: currentMetrics,
        previous: previousMetrics,
        yearAgo: yearAgoMetrics,
        changes: currentMetrics && previousMetrics ? {
          revenue: calcChange(currentMetrics.revenue, previousMetrics.revenue),
          orders: calcChange(currentMetrics.orders, previousMetrics.orders),
          openRate: calcChange(parseFloat(currentMetrics.openRate), parseFloat(previousMetrics.openRate)),
          clickRate: calcChange(parseFloat(currentMetrics.clickRate), parseFloat(previousMetrics.clickRate)),
          rpr: calcChange(parseFloat(currentMetrics.rpr), parseFloat(previousMetrics.rpr))
        } : null,
        yoyChanges: currentMetrics && yearAgoMetrics ? {
          revenue: calcChange(currentMetrics.revenue, yearAgoMetrics.revenue),
          orders: calcChange(currentMetrics.orders, yearAgoMetrics.orders)
        } : null,
        flowChartData: flowChartData.slice(0, 10),
        dailyData,
        topFlows: flowChartData.slice(0, 5),
        working,
        needsAttention,
        avgOpenRate: avgOpenRate.toFixed(1),
        avgClickRate: avgClickRate.toFixed(2)
      });
      
    } catch (err) {
      setError(`Report generation failed: ${err.message}`);
    } finally {
      setGeneratingReport(false);
    }
  };

  const printReport = () => {
    window.print();
  };

  // Email Copy Generation
  const generateCopy = async () => {
    if (!currentClient) return;
    if (!apiKey) {
      setError('Please add your API key in settings');
      return;
    }

    setAnalyzing(true);
    setError('');

    try {
      // Build the prompt based on flow or campaign type
      let emailContext = '';
      
      if (copyType === 'flow') {
        const flowDescriptions = {
          'welcome': {
            name: 'Welcome Series',
            description: 'Introduce new subscribers to the brand and convert them to customers',
            emailGuidance: {
              '1': 'Deliver the signup incentive immediately - discount code prominently displayed, welcome message, what to expect',
              '2': 'Showcase popular/bestseller products with social proof and customer reviews',
              '3': 'Tell the brand story, mission, what makes you different, founder story',
              '4': 'Share customer testimonials, UGC, real customer photos and reviews',
              '5': 'Create urgency - discount expiring soon, countdown, final CTA to use code',
              '6': 'Additional value content or product education',
              'default': 'Continue nurturing with relevant content and soft CTAs'
            }
          },
          'abandoned-cart': {
            name: 'Abandoned Cart',
            description: 'Recover customers who added items to cart but did not checkout',
            emailGuidance: {
              '1': 'Simple reminder (1-4 hours) - show cart contents, "forgot something?" angle, NO discount yet',
              '2': 'Address objections (24 hours) - returns policy, shipping info, support options, reviews',
              '3': 'Urgency/incentive (48-72 hours) - small discount or free shipping, last chance angle',
              '4': 'Final attempt with stronger offer or scarcity messaging',
              'default': 'Continue recovery sequence with varying angles'
            }
          },
          'abandoned-checkout': {
            name: 'Abandoned Checkout',
            description: 'Recover customers who started checkout but did not complete purchase',
            emailGuidance: {
              '1': 'Quick recovery (1-4 hours) - order summary, "complete your order", trust signals',
              '2': 'Address concerns (24 hours) - payment options, shipping timeline, security badges',
              '3': 'Final incentive (48-72 hours) - discount code or free shipping, urgency',
              'default': 'Continue with checkout-specific recovery messaging'
            }
          },
          'browse-abandonment': {
            name: 'Browse Abandonment',
            description: 'Re-engage visitors who viewed products but did not add to cart',
            emailGuidance: {
              '1': 'Product reminder (1-4 hours) - show viewed products, "Still thinking about these?"',
              '2': 'Related products and social proof - "Others also loved", reviews',
              '3': 'Soft incentive or new angle to encourage return',
              'default': 'Continue browse recovery with product focus'
            }
          },
          'site-abandonment': {
            name: 'Site Abandonment',
            description: 'Re-engage visitors who were active on site but took no action (no product view or cart)',
            emailGuidance: {
              '1': 'Gentle re-engagement - "See anything you liked?", popular products, bestsellers',
              '2': 'Category highlights or new arrivals to spark interest',
              'default': 'Continue with discovery-focused content'
            }
          },
          'collection-abandonment': {
            name: 'Collection Abandonment',
            description: 'Re-engage visitors who viewed a collection but took no further action',
            emailGuidance: {
              '1': 'Collection reminder - highlight the collection they viewed, top picks from it',
              '2': 'Social proof from collection - reviews, bestsellers within that collection',
              'default': 'Continue with collection-specific content'
            }
          },
          'search-abandonment': {
            name: 'Search Abandonment',
            description: 'Re-engage visitors who performed a search but did not take action',
            emailGuidance: {
              '1': 'Search results reminder - "Still looking for [search term]?", relevant products',
              '2': 'Alternative suggestions - related products, categories they might like',
              'default': 'Continue helping them find what they need'
            }
          },
          'post-purchase': {
            name: 'Post-Purchase',
            description: 'Nurture customers after purchase to build loyalty and encourage reviews',
            emailGuidance: {
              '1': 'Thank you + order confirmation - genuine thanks, order details, what to expect',
              '2': 'How to use/care instructions - tips, tutorials, setup guides',
              '3': 'Review request - ask for feedback, make it easy with direct link',
              '4': 'Cross-sell complementary products - "Complete the look/set"',
              '5': 'Check-in - ensure satisfaction, offer support',
              'default': 'Continue relationship building'
            }
          },
          'bounce-back': {
            name: 'Bounce Back',
            description: 'Encourage quick repeat purchase around the time customer receives their package',
            emailGuidance: {
              '1': 'Repeat purchase incentive - exclusive discount for next order, thank you for purchase',
              '2': 'Urgency reminder - discount expiring, encourage quick action',
              'default': 'Continue bounce back sequence'
            }
          },
          'review-request': {
            name: 'Review Request',
            description: 'Request product reviews after customer has received and used product',
            emailGuidance: {
              '1': 'Ask for review - personal ask, direct link, explain why reviews matter',
              '2': 'Reminder with incentive - gentle follow-up, small discount for reviewing',
              'default': 'Continue review collection'
            }
          },
          'winback': {
            name: 'Customer Winback',
            description: 'Re-engage customers who have not purchased in a while (60-180 days)',
            emailGuidance: {
              '1': 'We miss you + incentive - comeback offer, highlight what they are missing',
              '2': 'What is new - new products, improvements, "A lot has changed"',
              '3': 'Final attempt - strongest offer, last chance, emotional appeal',
              '4': 'Survey or feedback request - understand why they left',
              'default': 'Continue winback sequence'
            }
          },
          'sunset': {
            name: 'Sunset / Re-engagement',
            description: 'Clean list by asking unengaged subscribers if they still want emails',
            emailGuidance: {
              '1': 'Do you still want to hear from us? - direct question, easy stay/go options',
              '2': 'Final goodbye - last chance to stay, respectful farewell',
              'default': 'Final sunset messaging'
            }
          },
          'back-in-stock': {
            name: 'Back in Stock',
            description: 'Notify customers when a product they wanted is available again',
            emailGuidance: {
              '1': 'Notification - product is back, act fast, direct buy link',
              '2': 'Urgency reminder - still available but going fast, scarcity',
              'default': 'Continue back in stock sequence'
            }
          },
          'price-drop': {
            name: 'Price Drop',
            description: 'Alert customers when a product they viewed drops in price',
            emailGuidance: {
              '1': 'Price drop alert - new price, savings amount, direct buy link',
              '2': 'Last chance - price returning soon, urgency',
              'default': 'Continue price drop sequence'
            }
          },
          'low-inventory': {
            name: 'Low Inventory Alert',
            description: 'Alert customers who viewed a product in last 90 days when stock is running low',
            emailGuidance: {
              '1': 'Low stock alert - product running low, act now before it sells out',
              '2': 'Almost gone - final warning, extreme scarcity',
              'default': 'Continue inventory alert sequence'
            }
          },
          'replenishment': {
            name: 'Replenishment Reminder',
            description: 'Remind customers to reorder consumable products before they run out',
            emailGuidance: {
              '1': 'Time to reorder - estimated timing based on purchase, easy reorder link',
              '2': 'Running low reminder - more urgent angle, subscription pitch',
              'default': 'Continue replenishment sequence'
            }
          },
          'birthday': {
            name: 'Birthday / Anniversary',
            description: 'Celebrate customer special days with exclusive offers',
            emailGuidance: {
              '1': 'Birthday wishes + gift - warm wishes, special discount, celebration tone',
              '2': 'Gift expiry reminder - use your gift before it expires',
              'default': 'Continue birthday sequence'
            }
          },
          'first-purchase-anniversary': {
            name: 'First Purchase Anniversary',
            description: 'Celebrate one year since customer made their first purchase',
            emailGuidance: {
              '1': 'Anniversary celebration - thank you for being with us, special offer',
              '2': 'Anniversary reminder - use your special offer before it expires',
              'default': 'Continue anniversary sequence'
            }
          },
          'vip': {
            name: 'VIP / Loyalty',
            description: 'Reward and nurture high-value customers',
            emailGuidance: {
              '1': 'VIP welcome - congratulations on status, exclusive perks listed',
              '2': 'Exclusive perks - early access, VIP-only benefits',
              '3': 'VIP-only offer - exclusive discount, appreciation messaging',
              'default': 'Continue VIP nurturing'
            }
          }
        };
        
        const flow = flowDescriptions[flowType];
        const emailNum = parseInt(flowEmailNumber);
        const guidance = flow?.emailGuidance[flowEmailNumber] || flow?.emailGuidance['default'] || 'Generate appropriate email for this position';
        
        emailContext = `FLOW TYPE: ${flow?.name || flowType}
FLOW DESCRIPTION: ${flow?.description || ''}
TOTAL EMAILS IN THIS SEQUENCE: ${flowEmailCount}
THIS IS EMAIL ${flowEmailNumber} OF ${flowEmailCount}

EMAIL ${flowEmailNumber} GUIDANCE: ${guidance}

${includeSMS ? `ALSO GENERATE SMS VERSION:
Include an SMS message to accompany this email (for customers who have SMS consent but have not opened the email). Keep SMS under 160 characters, conversational, include shortened CTA.` : ''}`;
      } else {
        const campaignDescriptions = {
          'flash-sale': { name: 'Flash Sale / Limited Time Offer', angle: 'Time-limited urgency, countdown, act now messaging, bold offer display' },
          'promotion': { name: 'Promotion / Discount', angle: 'Clear offer, savings highlighted, broad product selection, simple CTA' },
          'best-deals': { name: 'Best Deals on Site', angle: 'Curated current deals, value focus, multiple products at different price points' },
          'product-launch': { name: 'New Product Launch', angle: 'Excitement, exclusivity, product features/benefits, be first messaging' },
          'product-focus': { name: 'Product Focus', angle: 'Deep dive on specific product or collection, features, benefits, use cases, why it matters' },
          'collection-launch': { name: 'New Collection Launch', angle: 'Cohesive collection story, lifestyle imagery described, seasonal relevance' },
          'bestsellers': { name: 'Bestsellers / Top Products', angle: 'Social proof, customer favorites, proven products, trust-building' },
          'seasonal': { name: 'Seasonal / Holiday', angle: 'Holiday relevance, gift-giving, seasonal needs, festive tone' },
          'newsletter': { name: 'Newsletter / Brand Update', angle: 'Brand updates, community feel, value-driven content, relationship building' },
          'educational': { name: 'Educational / How-To Content', angle: 'Tips and advice, how-to content, establish expertise, soft sell' },
          'social-proof': { name: 'Customer Stories / Reviews / UGC', angle: 'Real customer experiences, reviews, photos, community showcase' },
          'behind-scenes': { name: 'Behind the Scenes / Brand Story', angle: 'Brand personality, team/founder focus, authenticity, transparency' },
          'restock': { name: 'Restock Announcement', angle: 'Back by popular demand, limited quantities, act fast, excitement' },
          'last-chance': { name: 'Last Chance / Ending Soon', angle: 'Urgency, ending soon, final reminder, FOMO, strong CTA' },
          'free-shipping': { name: 'Free Shipping Promo', angle: 'Threshold if applicable, limited time, remove barrier to purchase' },
          'bundle': { name: 'Bundle / Gift Set Promo', angle: 'Value proposition, savings vs individual, gift-ready, convenience' },
          'vip-early-access': { name: 'VIP Early Sale Notification', angle: 'Exclusive early access, reward loyalty, shop before everyone else, premium treatment' },
          'founder-thank-you': { name: 'Personal Thank You from Founder', angle: 'Authentic, personal, heartfelt, founder voice, gratitude, no hard sell' },
          'discount-reactivated': { name: 'Your Discount is Reactivated', angle: 'Second chance, personal, "we noticed you did not use your code", gentle nudge' }
        };
        
        const campaign = campaignDescriptions[campaignType];
        
        emailContext = `CAMPAIGN TYPE: ${campaign?.name || campaignType}
ANGLE/APPROACH: ${campaign?.angle || ''}
SPECIFIC TOPIC: ${campaignTopic || 'General ' + (campaign?.name || '').toLowerCase() + ' campaign'}

${includeSMS ? `ALSO GENERATE SMS VERSION:
Include an SMS message to accompany this campaign. Keep SMS under 160 characters, conversational, include shortened CTA.` : ''}`;
      }

      // Determine email style instructions
      const styleInstructions = emailStyle === 'text-based' 
        ? `EMAIL STYLE: TEXT-BASED / PLAIN
This should read like a personal email, not a designed marketing email. No fancy formatting, no multiple sections, no product grids. Write as if a real person is emailing them directly. Conversational, warm, minimal formatting. Think founder email or personal note.`
        : `EMAIL STYLE: DESIGNED / TEMPLATE-BASED
This is for a designed email template with sections, images, and formatted layout. Structure the copy to work with visual elements, product blocks, and clear sections.`;

      const prompt = `You are an expert ecommerce email copywriter. Generate email copy for ${currentClient.name}.

${currentClient.brandGuidelines ? `BRAND GUIDELINES (follow these closely):
${currentClient.brandGuidelines}

` : ''}

${emailContext}

${styleInstructions}

${copyContext ? `ADDITIONAL CONTEXT:
${copyContext}

` : ''}

Generate complete email copy with the following structure:

## SUBJECT LINES
Provide 3 subject line options (under 50 characters each):
1. [Curiosity-driven option]
2. [Benefit-driven option]  
3. [Urgency/FOMO option]

## PREVIEW TEXT
Provide 2 preview text options (under 90 characters each) that complement the subject lines.

## EMAIL BODY

${emailStyle === 'text-based' ? `Write a personal, conversational email as if from a real person. No sections or headers - just natural paragraphs. Keep it feeling authentic and human.` : `### HEADLINE
[Attention-grabbing headline that continues from subject line]

### OPENING
[2-3 sentences that hook the reader and establish relevance]

### BODY COPY
[Main content - keep paragraphs short (2-3 sentences max). Include specific product/offer details. Use the brand voice consistently.]

### SOCIAL PROOF (if applicable)
[Review quote or customer testimonial placeholder]

### CTA
Primary CTA: [Button text - action-oriented, under 4 words]
Secondary CTA: [Optional softer alternative]

### CLOSING
[Brief sign-off in brand voice]`}

${includeSMS ? `
---

## SMS VERSION
[Under 160 characters, conversational, clear CTA with link placeholder]

Example format: "Hey [Name]! [Message]. [CTA]: [link]"
` : ''}

---

## COPY NOTES
- Tone check: [Confirm the tone matches brand guidelines]
- Key message: [One sentence summary of what this email communicates]
- Recommended send: [Best time/day to send if relevant]

Remember:
- Keep paragraphs SHORT (2-3 sentences max for scannability)
- One clear CTA per email
- Write for skimmers - use hierarchy
- Be specific about offers/products
- Sound human, not corporate
- Match the brand voice exactly`;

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
          max_tokens: 3000,
          messages: [{ role: 'user', content: prompt }]
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || 'API request failed');
      }

      const data = await response.json();
      const copyText = data.content
        .filter(block => block.type === 'text')
        .map(block => block.text)
        .join('\n');

      updateClient(activeClientId, {
        outputs: { ...currentClient.outputs, copy: copyText }
      });
    } catch (err) {
      setError(`Copy generation failed: ${err.message}`);
    } finally {
      setAnalyzing(false);
    }
  };

  const ChangeIndicator = ({ value, suffix = '%', inverse = false }) => {
    if (value === null || value === undefined) return <span className="text-stone-500">—</span>;
    const num = parseFloat(value);
    const isPositive = inverse ? num < 0 : num > 0;
    const isNegative = inverse ? num > 0 : num < 0;
    
    return (
      <span className={`flex items-center gap-1 text-sm font-medium ${isPositive ? 'text-emerald-400' : isNegative ? 'text-red-400' : 'text-stone-400'}`}>
        {isPositive ? <ArrowUp className="w-3 h-3" /> : isNegative ? <ArrowDown className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
        {Math.abs(num).toFixed(1)}{suffix}
      </span>
    );
  };

  const currentClient = clients.find(c => c.id === activeClientId);

  // Campaign Analysis
  const analyzeCampaigns = async () => {
    if (!currentClient) return;

    const hasAnyFile = Object.values(currentClient.files).some(f => f);
    if (!hasAnyFile) {
      setError('Please upload at least one data file');
      return;
    }
    if (!apiKey) {
      setError('Please add your API key in settings');
      return;
    }

    setAnalyzing(true);
    setError('');

    try {
      let klaviyoCampaignsData = '';
      let klaviyoProfilesData = '';
      let shopifySalesData = '';
      let shopifyOrdersData = '';

      const campaignsFile = fileData[`${activeClientId}-klaviyoCampaigns`];
      const profilesFile = fileData[`${activeClientId}-klaviyoProfiles`];
      const salesFile = fileData[`${activeClientId}-shopifySales`];
      const ordersFile = fileData[`${activeClientId}-shopifyOrders`];

      if (campaignsFile) klaviyoCampaignsData = await readFileAsText(campaignsFile);
      if (profilesFile) klaviyoProfilesData = await readFileAsText(profilesFile);
      if (salesFile) shopifySalesData = await readFileAsText(salesFile);
      if (ordersFile) shopifyOrdersData = await readFileAsText(ordersFile);

      const prompt = `You are an expert email marketing strategist analyzing comprehensive data for ${currentClient.name}. 

${currentClient.brandGuidelines ? `BRAND GUIDELINES & VOICE:
${currentClient.brandGuidelines}

Use this context to ensure all recommendations align with the brand voice and positioning.

` : ''}

${currentClient.website ? `Website: ${currentClient.website}\n\n` : ''}

${klaviyoCampaignsData ? `KLAVIYO CAMPAIGN PERFORMANCE DATA:
${klaviyoCampaignsData.slice(0, 8000)}

` : ''}

${klaviyoProfilesData ? `KLAVIYO CUSTOMER PROFILES DATA:
${klaviyoProfilesData.slice(0, 8000)}

` : ''}

${shopifySalesData ? `SHOPIFY SALES BY PRODUCT DATA:
${shopifySalesData.slice(0, 8000)}

` : ''}

${shopifyOrdersData ? `SHOPIFY ALL ORDERS DATA:
${shopifyOrdersData.slice(0, 8000)}

` : ''}

Based on this data, provide strategic campaign recommendations:

1. **Customer Segmentation Strategy**: Based on purchase history and email engagement, what segments should we target?

2. **Behavioral Patterns**: What purchasing behaviors do you see? (repeat purchase cycles, product upgrade paths, seasonal patterns)

3. **Product Performance & Opportunities**: Which products drive repeat purchases? What natural upsell/cross-sell paths exist?

4. **Campaign Performance Analysis**: Which campaigns and messaging drove the best results?

5. **Personalization Opportunities**: Based on customer profiles, what personalized campaigns would be most effective?

6. **90-Day Campaign Calendar**: Specific campaigns with target segment, timing, products to feature, and expected outcomes.

7. **Retention & Reactivation**: When should we trigger win-back campaigns? What's the optimal re-engagement timing?

8. **Revenue Optimization**: Specific tactics to increase AOV, repeat purchase rate, and CLV.

9. **Quick Wins**: Immediate opportunities based on the data.

Be extremely specific using actual data points, customer segments, product names, and concrete metrics.`;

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
          messages: [{ role: 'user', content: prompt }]
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || 'API request failed');
      }

      const data = await response.json();
      const analysisText = data.content
        .filter(block => block.type === 'text')
        .map(block => block.text)
        .join('\n');

      updateClient(activeClientId, {
        outputs: { ...currentClient.outputs, campaigns: analysisText }
      });
    } catch (err) {
      setError(`Analysis failed: ${err.message}`);
    } finally {
      setAnalyzing(false);
    }
  };

  // A/B Test Analysis - Properly parsing Klaviyo flow data
  const analyzeABTests = async () => {
    if (!currentClient) return;

    // Check for flow data file
    const flowDataFile = fileData[`${activeClientId}-klaviyoFlows`];
    if (!flowDataFile) {
      setError('Please upload Klaviyo Flow data (CSV export from Flows analytics)');
      return;
    }
    if (!apiKey) {
      setError('Please add your API key in settings');
      return;
    }

    setAnalyzing(true);
    setError('');

    try {
      const flowData = await readFileAsText(flowDataFile);
      
      // Parse and aggregate the flow data
      const lines = flowData.split('\n').filter(line => line.trim());
      const headerIndex = lines.findIndex(line => line.includes('Flow Name') && line.includes('Delivered'));
      
      if (headerIndex === -1) {
        throw new Error('Could not find header row in CSV. Please ensure this is a Klaviyo Flow export.');
      }
      
      // Build analysis summary for the prompt
      const dataLines = lines.slice(headerIndex + 1);
      const flowSummary = {};
      const emailSummary = {};
      
      for (const line of dataLines) {
        // Handle CSV with potential commas in quoted fields
        const parts = line.match(/(".*?"|[^,]+)(?=\s*,|\s*$)/g);
        if (!parts || parts.length < 20) continue;
        
        const clean = (s) => s?.replace(/^"|"$/g, '').trim() || '';
        const num = (s) => parseFloat(clean(s)) || 0;
        
        const flowName = clean(parts[2]);
        const emailName = clean(parts[4]);
        const status = clean(parts[10]);
        const delivered = num(parts[11]);
        const openRate = num(parts[13]);
        const clickRate = num(parts[15]);
        const placedOrderRate = num(parts[17]);
        const revenue = num(parts[18]);
        const rpr = num(parts[19]);
        const abTestName = clean(parts[6]);
        const variantName = clean(parts[7]);
        
        if (status !== 'live' || delivered === 0) continue;
        
        // Aggregate by flow
        if (!flowSummary[flowName]) {
          flowSummary[flowName] = { delivered: 0, revenue: 0, opens: 0, clicks: 0, orders: 0, emails: {} };
        }
        flowSummary[flowName].delivered += delivered;
        flowSummary[flowName].revenue += revenue;
        flowSummary[flowName].opens += delivered * openRate;
        flowSummary[flowName].clicks += delivered * clickRate;
        flowSummary[flowName].orders += delivered * placedOrderRate;
        
        // Aggregate by email within flow
        const emailKey = `${flowName}|||${emailName}`;
        if (!emailSummary[emailKey]) {
          emailSummary[emailKey] = { 
            flowName, emailName, delivered: 0, revenue: 0, 
            opens: 0, clicks: 0, orders: 0, 
            hasActiveTest: false, testName: '', variantName: ''
          };
        }
        emailSummary[emailKey].delivered += delivered;
        emailSummary[emailKey].revenue += revenue;
        emailSummary[emailKey].opens += delivered * openRate;
        emailSummary[emailKey].clicks += delivered * clickRate;
        emailSummary[emailKey].orders += delivered * placedOrderRate;
        
        if (abTestName && abTestName !== 'n/a') {
          emailSummary[emailKey].hasActiveTest = true;
          emailSummary[emailKey].testName = abTestName;
          emailSummary[emailKey].variantName = variantName;
        }
      }
      
      // Calculate averages and identify issues
      const flowAnalysis = Object.entries(flowSummary)
        .filter(([_, data]) => data.delivered >= 100) // Minimum volume threshold
        .map(([name, data]) => ({
          name,
          delivered: data.delivered,
          revenue: data.revenue,
          openRate: (data.opens / data.delivered * 100).toFixed(1),
          clickRate: (data.clicks / data.delivered * 100).toFixed(2),
          convRate: (data.orders / data.delivered * 100).toFixed(2),
          rpr: (data.revenue / data.delivered).toFixed(2)
        }))
        .sort((a, b) => b.delivered - a.delivered);
      
      const emailAnalysis = Object.values(emailSummary)
        .filter(data => data.delivered >= 50) // Minimum volume for emails
        .map(data => ({
          flowName: data.flowName,
          emailName: data.emailName,
          delivered: data.delivered,
          revenue: data.revenue,
          openRate: (data.opens / data.delivered * 100).toFixed(1),
          clickRate: (data.clicks / data.delivered * 100).toFixed(2),
          convRate: (data.orders / data.delivered * 100).toFixed(2),
          rpr: (data.revenue / data.delivered).toFixed(2),
          hasActiveTest: data.hasActiveTest,
          testName: data.testName
        }))
        .sort((a, b) => b.delivered - a.delivered);
      
      // Calculate client averages
      const totalDelivered = emailAnalysis.reduce((sum, e) => sum + e.delivered, 0);
      const avgOpenRate = emailAnalysis.reduce((sum, e) => sum + (parseFloat(e.openRate) * e.delivered), 0) / totalDelivered;
      const avgClickRate = emailAnalysis.reduce((sum, e) => sum + (parseFloat(e.clickRate) * e.delivered), 0) / totalDelivered;
      
      // Format data for prompt
      const flowTable = flowAnalysis.slice(0, 15).map(f => 
        `${f.name}: ${f.delivered} sent, ${f.openRate}% open, ${f.clickRate}% click, ${f.convRate}% conv, £${f.revenue.toFixed(0)} revenue, £${f.rpr} RPR`
      ).join('\n');
      
      const emailTable = emailAnalysis.slice(0, 30).map(e => 
        `[${e.flowName}] ${e.emailName}: ${e.delivered} sent, ${e.openRate}% open, ${e.clickRate}% click, £${e.rpr} RPR${e.hasActiveTest ? ' (TEST ACTIVE)' : ''}`
      ).join('\n');
      
      // Identify underperformers
      const lowOpenEmails = emailAnalysis.filter(e => parseFloat(e.openRate) < Math.max(avgOpenRate - 10, 40) && e.delivered >= 200);
      const lowClickEmails = emailAnalysis.filter(e => parseFloat(e.clickRate) < Math.max(avgClickRate * 0.7, 0.5) && e.delivered >= 200);
      
      // Build content array for API (including screenshots if uploaded)
      const content = [];
      
      // Add screenshots first if available
      if (emailScreenshots.length > 0) {
        content.push({
          type: 'text',
          text: `I'm including ${emailScreenshots.length} screenshot(s) of actual emails from these flows. Please analyze their design, copy, CTAs, and layout when making recommendations.`
        });
        
        for (const screenshot of emailScreenshots) {
          if (screenshot.type.startsWith('image/')) {
            content.push({
              type: 'image',
              source: {
                type: 'base64',
                media_type: screenshot.type,
                data: screenshot.base64
              }
            });
            content.push({
              type: 'text',
              text: `Screenshot: ${screenshot.name}`
            });
          }
        }
      }
      
      // Add main analysis prompt
      content.push({
        type: 'text',
        text: `You are an expert Klaviyo email marketing strategist analyzing flow performance data for ${currentClient.name}.

${currentClient.brandGuidelines ? `BRAND GUIDELINES:
${currentClient.brandGuidelines}

` : ''}

=== CLIENT PERFORMANCE AVERAGES ===
Average Open Rate: ${avgOpenRate.toFixed(1)}%
Average Click Rate: ${avgClickRate.toFixed(2)}%
Total Emails Analyzed: ${emailAnalysis.length}
Total Recipients: ${totalDelivered.toLocaleString()}

=== FLOW-LEVEL PERFORMANCE (Top 15 by volume) ===
${flowTable}

=== EMAIL-LEVEL PERFORMANCE (Top 30 by volume) ===
${emailTable}

=== UNDERPERFORMING EMAILS (High volume, below average) ===
Low Open Rate (below ${Math.max(avgOpenRate - 10, 40).toFixed(0)}%):
${lowOpenEmails.length > 0 ? lowOpenEmails.slice(0, 10).map(e => `- [${e.flowName}] ${e.emailName}: ${e.openRate}% open (${e.delivered} sent)`).join('\n') : 'None identified'}

Low Click Rate (below ${Math.max(avgClickRate * 0.7, 0.5).toFixed(2)}%):
${lowClickEmails.length > 0 ? lowClickEmails.slice(0, 10).map(e => `- [${e.flowName}] ${e.emailName}: ${e.clickRate}% click (${e.delivered} sent)`).join('\n') : 'None identified'}

=== YOUR TASK ===

Based on this data, provide A/B testing recommendations following these priorities:

**PRIORITY FRAMEWORK:**
1. HIGH VOLUME flows/emails first (small % improvement = big revenue impact)
2. Emails with open rates below ${avgOpenRate.toFixed(0)}% client average or below 50%
3. Emails with click rates below ${avgClickRate.toFixed(2)}% client average or below 1%
4. Flow-level RPR improvements for top revenue flows
5. SKIP low-volume flows (<100 recipients) - not worth testing

**OUTPUT FORMAT:**

## 🎯 HIGH PRIORITY TESTS (Top 3-5)
For each test:
- **Flow/Email:** [specific name from data]
- **Current Performance:** [actual metrics]
- **Problem:** [why this needs testing]
- **Test Type:** [Subject Line / Content / CTA / Timing / Offer]
- **Hypothesis:** [what we expect to improve]
- **Control vs Variant:** [specific A vs B]
- **Expected Lift:** [realistic % improvement]
- **Sample Size Needed:** [based on current volume]
- **Test Duration:** [recommended days]

## 📊 FLOW-LEVEL OPPORTUNITIES
- Which flows should be tested at a structural level (timing, number of emails, discount strategy)?

## ⚠️ ACTIVE TESTS TO MONITOR
- Any tests currently running that need attention?

## 📅 30-DAY TEST CALENDAR
Week 1: [Test name and details]
Week 2: [Test name and details]
Week 3: [Test name and details]
Week 4: [Test name and details]

Be extremely specific using actual flow names, email names, and metrics from the data. Only recommend tests that are worth running based on volume.`
      });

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
          messages: [{ role: 'user', content }]
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || 'API request failed');
      }

      const data = await response.json();
      const analysisText = data.content
        .filter(block => block.type === 'text')
        .map(block => block.text)
        .join('\n');

      updateClient(activeClientId, {
        outputs: { ...currentClient.outputs, abTests: analysisText }
      });
    } catch (err) {
      setError(`Analysis failed: ${err.message}`);
    } finally {
      setAnalyzing(false);
    }
  };

  // Copy text to clipboard
  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Render markdown-like content
  const renderContent = (content) => {
    if (!content) return null;
    return content.split('\n').map((line, idx) => {
      if (line.startsWith('## ')) {
        return <h2 key={idx} className="text-xl font-semibold mt-8 mb-3 text-stone-100 border-b border-stone-700 pb-2">{line.slice(3)}</h2>;
      } else if (line.startsWith('### ')) {
        return <h3 key={idx} className="text-lg font-medium mt-6 mb-2 text-amber-400">{line.slice(4)}</h3>;
      } else if (line.startsWith('**') && line.endsWith('**')) {
        return <p key={idx} className="font-semibold text-stone-200 mt-4">{line.slice(2, -2)}</p>;
      } else if (line.trim().startsWith('- ')) {
        return <li key={idx} className="ml-4 text-stone-300 py-0.5">{line.trim().slice(2)}</li>;
      } else if (line.trim().match(/^\d+\./)) {
        return <li key={idx} className="ml-4 text-stone-300 py-0.5 list-decimal">{line.trim().replace(/^\d+\.\s*/, '')}</li>;
      } else if (line.trim()) {
        return <p key={idx} className="text-stone-300 mb-2 leading-relaxed">{line}</p>;
      }
      return <div key={idx} className="h-2" />;
    });
  };

  const tabs = [
    { id: 'campaigns', label: 'Campaigns', icon: Calendar },
    { id: 'reports', label: 'Reports', icon: BarChart3 },
    { id: 'abtests', label: 'A/B Tests', icon: FlaskConical },
    { id: 'copywriter', label: 'Copywriter', icon: PenTool }
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-stone-950 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100">
      {/* Header */}
      <header className="border-b border-stone-800 bg-stone-900/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-amber-500 to-orange-600 rounded-lg flex items-center justify-center">
                <Zap className="w-5 h-5 text-stone-950" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight">Client Hub</h1>
                <p className="text-xs text-stone-500">Email Marketing Intelligence</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              {/* Client Selector */}
              {clients.length > 0 && (
                <div className="relative">
                  <button
                    onClick={() => setShowClientDropdown(!showClientDropdown)}
                    className="flex items-center gap-2 px-4 py-2 bg-stone-800 rounded-lg hover:bg-stone-700 transition-colors"
                  >
                    <span className="text-sm font-medium">{currentClient?.name || 'Select Client'}</span>
                    <ChevronDown className="w-4 h-4 text-stone-400" />
                  </button>
                  
                  {showClientDropdown && (
                    <div className="absolute right-0 mt-2 w-64 bg-stone-800 border border-stone-700 rounded-lg shadow-xl py-2 z-50">
                      {clients.map(client => (
                        <button
                          key={client.id}
                          onClick={() => {
                            setActiveClientId(client.id);
                            setShowClientDropdown(false);
                          }}
                          className={`w-full px-4 py-2 text-left text-sm hover:bg-stone-700 transition-colors flex items-center justify-between ${
                            activeClientId === client.id ? 'bg-stone-700 text-amber-400' : 'text-stone-300'
                          }`}
                        >
                          <span>{client.name}</span>
                          {activeClientId === client.id && <Check className="w-4 h-4" />}
                        </button>
                      ))}
                      <div className="border-t border-stone-700 mt-2 pt-2">
                        <button
                          onClick={() => {
                            setShowNewClient(true);
                            setShowClientDropdown(false);
                          }}
                          className="w-full px-4 py-2 text-left text-sm text-amber-400 hover:bg-stone-700 transition-colors flex items-center gap-2"
                        >
                          <Plus className="w-4 h-4" />
                          Add New Client
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Settings */}
              <button
                onClick={() => setShowApiKey(!showApiKey)}
                className={`p-2 rounded-lg transition-colors ${showApiKey ? 'bg-amber-500 text-stone-950' : 'bg-stone-800 hover:bg-stone-700 text-stone-400'}`}
              >
                <Settings className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* API Key Panel */}
          {showApiKey && (
            <div className="mt-4 p-4 bg-stone-800/50 rounded-lg border border-stone-700 space-y-6">
              {/* API Key */}
              <div>
                <label className="block text-sm font-medium text-stone-300 mb-2">Anthropic API Key</label>
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => saveApiKey(e.target.value)}
                  placeholder="sk-ant-..."
                  className="w-full px-4 py-2 bg-stone-900 border border-stone-700 rounded-lg text-stone-100 placeholder-stone-500 focus:outline-none focus:border-amber-500"
                />
                <p className="text-xs text-stone-500 mt-2">
                  Get your key from <a href="https://console.anthropic.com/" target="_blank" rel="noopener noreferrer" className="text-amber-400 hover:underline">console.anthropic.com</a>
                </p>
              </div>
              
              {/* Agency Branding */}
              <div className="pt-4 border-t border-stone-700">
                <h3 className="text-sm font-medium text-stone-300 mb-4">Agency Branding (for Reports)</h3>
                
                <div className="grid md:grid-cols-3 gap-4">
                  {/* Agency Name */}
                  <div>
                    <label className="block text-xs text-stone-400 mb-1">Agency Name</label>
                    <input
                      type="text"
                      value={agencyBranding.name}
                      onChange={(e) => updateBranding({ name: e.target.value })}
                      placeholder="Your Agency"
                      className="w-full px-3 py-2 bg-stone-900 border border-stone-700 rounded-lg text-stone-100 placeholder-stone-500 focus:outline-none focus:border-amber-500 text-sm"
                    />
                  </div>
                  
                  {/* Primary Color */}
                  <div>
                    <label className="block text-xs text-stone-400 mb-1">Brand Color</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={agencyBranding.primaryColor}
                        onChange={(e) => updateBranding({ primaryColor: e.target.value })}
                        className="w-10 h-10 rounded cursor-pointer border-0 bg-transparent"
                      />
                      <input
                        type="text"
                        value={agencyBranding.primaryColor}
                        onChange={(e) => updateBranding({ primaryColor: e.target.value })}
                        className="flex-1 px-3 py-2 bg-stone-900 border border-stone-700 rounded-lg text-stone-100 text-sm font-mono"
                      />
                    </div>
                  </div>
                  
                  {/* Logo Upload */}
                  <div>
                    <label className="block text-xs text-stone-400 mb-1">Logo</label>
                    {agencyBranding.logo ? (
                      <div className="flex items-center gap-2">
                        <img src={agencyBranding.logo} alt="Logo" className="h-10 w-auto max-w-20 object-contain bg-white rounded p-1" />
                        <button
                          onClick={() => updateBranding({ logo: null })}
                          className="text-stone-400 hover:text-red-400 p-1"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <label className="block">
                        <div className="px-3 py-2 bg-stone-900 border border-dashed border-stone-600 rounded-lg text-center cursor-pointer hover:border-amber-500/50 transition-colors">
                          <span className="text-xs text-stone-400">Upload logo</span>
                        </div>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleLogoUpload}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* No Clients State */}
        {clients.length === 0 && !showNewClient && (
          <div className="text-center py-20">
            <div className="w-20 h-20 bg-stone-800 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <Users className="w-10 h-10 text-stone-600" />
            </div>
            <h2 className="text-2xl font-bold mb-2">No clients yet</h2>
            <p className="text-stone-500 mb-8">Add your first client to get started</p>
            <button
              onClick={() => setShowNewClient(true)}
              className="px-6 py-3 bg-amber-500 text-stone-950 rounded-lg font-semibold hover:bg-amber-400 transition-colors inline-flex items-center gap-2"
            >
              <Plus className="w-5 h-5" />
              Add First Client
            </button>
          </div>
        )}

        {/* New Client Form */}
        {showNewClient && (
          <div className="max-w-2xl mx-auto">
            <div className="bg-stone-900 border border-stone-800 rounded-xl p-8">
              <h2 className="text-2xl font-bold mb-6">Add New Client</h2>
              
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-stone-300 mb-2">Client Name *</label>
                  <input
                    type="text"
                    id="newClientName"
                    placeholder="e.g., Acme Co"
                    className="w-full px-4 py-3 bg-stone-800 border border-stone-700 rounded-lg text-stone-100 placeholder-stone-500 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-stone-300 mb-2">Website</label>
                  <input
                    type="url"
                    id="newClientWebsite"
                    placeholder="https://example.com"
                    className="w-full px-4 py-3 bg-stone-800 border border-stone-700 rounded-lg text-stone-100 placeholder-stone-500 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-stone-300 mb-2">Brand Guidelines & Voice</label>
                  <textarea
                    id="newClientBrand"
                    rows={6}
                    placeholder="Describe the brand voice, tone, key phrases to use/avoid, target audience, unique selling points..."
                    className="w-full px-4 py-3 bg-stone-800 border border-stone-700 rounded-lg text-stone-100 placeholder-stone-500 focus:outline-none focus:border-amber-500 resize-none"
                  />
                  <p className="text-xs text-stone-500 mt-2">This will be used to ensure all generated content stays on-brand</p>
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    onClick={() => {
                      const name = document.getElementById('newClientName').value;
                      const website = document.getElementById('newClientWebsite').value;
                      const brand = document.getElementById('newClientBrand').value;
                      if (name) {
                        addClient(name, website, brand);
                      }
                    }}
                    className="flex-1 py-3 bg-amber-500 text-stone-950 rounded-lg font-semibold hover:bg-amber-400 transition-colors"
                  >
                    Add Client
                  </button>
                  <button
                    onClick={() => setShowNewClient(false)}
                    className="px-6 py-3 bg-stone-800 text-stone-300 rounded-lg hover:bg-stone-700 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Main Content */}
        {currentClient && !showNewClient && (
          <>
            {/* Client Header */}
            <div className="flex items-center justify-between mb-8">
              <div>
                <h2 className="text-3xl font-bold">{currentClient.name}</h2>
                {currentClient.website && (
                  <a href={currentClient.website} target="_blank" rel="noopener noreferrer" className="text-stone-500 hover:text-amber-400 text-sm flex items-center gap-1 mt-1">
                    <Globe className="w-3 h-3" />
                    {currentClient.website.replace('https://', '').replace('http://', '')}
                  </a>
                )}
              </div>
              <button
                onClick={() => {
                  if (confirm(`Delete ${currentClient.name}? This cannot be undone.`)) {
                    deleteClient(currentClient.id);
                  }
                }}
                className="p-2 text-stone-500 hover:text-red-400 hover:bg-stone-800 rounded-lg transition-colors"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 mb-8 border-b border-stone-800 pb-4">
              {tabs.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                    activeTab === tab.id
                      ? 'bg-amber-500 text-stone-950'
                      : 'text-stone-400 hover:text-stone-200 hover:bg-stone-800'
                  }`}
                >
                  <tab.icon className="w-4 h-4" />
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Tab Content */}
            <div className="grid lg:grid-cols-3 gap-8">
              {/* Sidebar - Data & Brand */}
              <div className="space-y-6">
                {/* Brand Guidelines */}
                <div className="bg-stone-900 border border-stone-800 rounded-xl p-6">
                  <h3 className="font-semibold mb-4 flex items-center gap-2">
                    <Target className="w-4 h-4 text-amber-500" />
                    Brand Guidelines
                  </h3>
                  <textarea
                    value={currentClient.brandGuidelines || ''}
                    onChange={(e) => updateClient(activeClientId, { brandGuidelines: e.target.value })}
                    rows={6}
                    placeholder="Brand voice, tone, key phrases..."
                    className="w-full px-3 py-2 bg-stone-800 border border-stone-700 rounded-lg text-sm text-stone-100 placeholder-stone-500 focus:outline-none focus:border-amber-500 resize-none"
                  />
                </div>

                {/* Data Files */}
                <div className="bg-stone-900 border border-stone-800 rounded-xl p-6">
                  <h3 className="font-semibold mb-4 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-amber-500" />
                    Data Files
                  </h3>
                  
                  <div className="space-y-3">
                    {[
                      { key: 'klaviyoCampaigns', label: 'Klaviyo Campaigns', color: 'purple' },
                      { key: 'klaviyoProfiles', label: 'Klaviyo Profiles', color: 'purple' },
                      { key: 'klaviyoFlows', label: 'Klaviyo Flows', color: 'purple' },
                      { key: 'shopifySales', label: 'Shopify Sales', color: 'green' },
                      { key: 'shopifyOrders', label: 'Shopify Orders', color: 'green' }
                    ].map(file => (
                      <label key={file.key} className="block">
                        <div className={`border border-stone-700 rounded-lg p-3 text-center cursor-pointer transition-colors hover:border-stone-600 ${
                          currentClient.files[file.key] ? 'bg-stone-800' : ''
                        }`}>
                          <Upload className="w-4 h-4 text-stone-500 mx-auto mb-1" />
                          <p className="text-xs text-stone-400">{file.label}</p>
                          {currentClient.files[file.key] && (
                            <p className="text-xs text-amber-400 mt-1 truncate">{currentClient.files[file.key]}</p>
                          )}
                        </div>
                        <input
                          type="file"
                          accept=".csv"
                          onChange={(e) => handleFileUpload(e, file.key)}
                          className="hidden"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              {/* Main Content Area */}
              <div className="lg:col-span-2">
                {error && (
                  <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 mb-6">
                    <p className="text-red-400 text-sm">{error}</p>
                  </div>
                )}

                {/* Campaigns Tab */}
                {activeTab === 'campaigns' && (
                  <div className="bg-stone-900 border border-stone-800 rounded-xl p-6">
                    <div className="flex items-center justify-between mb-6">
                      <div>
                        <h3 className="text-xl font-semibold">Campaign Ideas</h3>
                        <p className="text-stone-500 text-sm">AI-generated campaign recommendations based on your data</p>
                      </div>
                      <button
                        onClick={analyzeCampaigns}
                        disabled={analyzing}
                        className="px-4 py-2 bg-amber-500 text-stone-950 rounded-lg font-medium hover:bg-amber-400 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                      >
                        {analyzing ? (
                          <>
                            <div className="w-4 h-4 border-2 border-stone-950 border-t-transparent rounded-full animate-spin" />
                            Analyzing...
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-4 h-4" />
                            Generate
                          </>
                        )}
                      </button>
                    </div>

                    {currentClient.outputs?.campaigns ? (
                      <div>
                        <div className="flex justify-end mb-4">
                          <button
                            onClick={() => copyToClipboard(currentClient.outputs.campaigns)}
                            className="text-xs text-stone-400 hover:text-amber-400 flex items-center gap-1"
                          >
                            {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                            {copied ? 'Copied!' : 'Copy'}
                          </button>
                        </div>
                        <div className="prose prose-invert max-w-none">
                          {renderContent(currentClient.outputs.campaigns)}
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-12 text-stone-500">
                        <Calendar className="w-12 h-12 mx-auto mb-4 text-stone-700" />
                        <p>Upload data files and click Generate to get campaign recommendations</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Reports Tab */}
                {activeTab === 'reports' && (
                  <div className="space-y-6">
                    {/* Controls */}
                    <div className="bg-stone-900 border border-stone-800 rounded-xl p-6 print:hidden">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-xl font-semibold">Performance Report</h3>
                          <p className="text-stone-500 text-sm">Generate client-ready reports with key metrics</p>
                        </div>
                        <div className="flex items-center gap-4">
                          <select
                            value={reportPeriod}
                            onChange={(e) => setReportPeriod(e.target.value)}
                            className="px-3 py-2 bg-stone-800 border border-stone-700 rounded-lg text-stone-100 text-sm"
                          >
                            <option value="7">Last 7 days</option>
                            <option value="14">Last 14 days</option>
                            <option value="30">Last 30 days</option>
                            <option value="60">Last 60 days</option>
                            <option value="90">Last 90 days</option>
                          </select>
                          <button
                            onClick={generateReport}
                            disabled={generatingReport}
                            className="px-4 py-2 bg-amber-500 text-stone-950 rounded-lg font-medium hover:bg-amber-400 disabled:opacity-50 transition-colors flex items-center gap-2"
                          >
                            {generatingReport ? (
                              <>
                                <div className="w-4 h-4 border-2 border-stone-950 border-t-transparent rounded-full animate-spin" />
                                Generating...
                              </>
                            ) : (
                              <>
                                <BarChart3 className="w-4 h-4" />
                                Generate
                              </>
                            )}
                          </button>
                          {reportData && (
                            <button
                              onClick={printReport}
                              className="px-4 py-2 bg-stone-800 text-stone-100 rounded-lg font-medium hover:bg-stone-700 transition-colors flex items-center gap-2"
                            >
                              <Printer className="w-4 h-4" />
                              Print PDF
                            </button>
                          )}
                        </div>
                      </div>
                      
                      {!currentClient.files?.klaviyoFlows && (
                        <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-4 mt-4">
                          <div className="flex items-start gap-3">
                            <AlertCircle className="w-5 h-5 text-amber-400 mt-0.5" />
                            <div>
                              <p className="text-amber-200 font-medium">Data Required</p>
                              <p className="text-amber-200/70 text-sm mt-1">Upload Klaviyo Flow data in the sidebar to generate reports.</p>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Report Content */}
                    {reportData && (
                      <div ref={reportRef} className="space-y-6 print:space-y-4">
                        {/* Print Styles */}
                        <style>{`
                          @media print {
                            body { background: white !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                            .print\\:hidden { display: none !important; }
                            .print\\:bg-white { background: white !important; }
                            .print\\:text-black { color: black !important; }
                            .print\\:border-gray-200 { border-color: #e5e7eb !important; }
                          }
                        `}</style>
                        
                        {/* Header */}
                        <div 
                          className="border border-stone-700 rounded-xl p-8 print:border-gray-200"
                          style={{ background: `linear-gradient(to right, ${agencyBranding.primaryColor}15, ${agencyBranding.primaryColor}05)` }}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                              {agencyBranding.logo && (
                                <img 
                                  src={agencyBranding.logo} 
                                  alt="Agency Logo" 
                                  className="h-12 w-auto max-w-32 object-contain"
                                />
                              )}
                              <div>
                                <h1 className="text-3xl font-bold text-white print:text-black">{reportData.clientName}</h1>
                                <p className="text-stone-400 mt-1 print:text-gray-600">Email Performance Report</p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="text-stone-400 text-sm print:text-gray-600">{reportData.periodStart} — {reportData.periodEnd}</p>
                              <p className="text-stone-500 text-xs mt-1 print:text-gray-500">Generated {reportData.generatedAt}</p>
                              {agencyBranding.name && (
                                <p className="text-stone-500 text-xs mt-2 print:text-gray-500">Prepared by {agencyBranding.name}</p>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Executive Summary - Revenue Focus */}
                        <div className="bg-stone-900 border border-stone-800 rounded-xl p-6 print:bg-white print:border-gray-200">
                          <h2 className="text-lg font-semibold mb-6 flex items-center gap-2 print:text-black">
                            <DollarSign className="w-5 h-5 text-amber-500" />
                            Revenue Summary
                          </h2>
                          
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                            {/* Total Revenue */}
                            <div 
                              className="rounded-xl p-5 border"
                              style={{ 
                                background: `linear-gradient(to bottom right, ${agencyBranding.primaryColor}20, ${agencyBranding.primaryColor}10)`,
                                borderColor: `${agencyBranding.primaryColor}40`
                              }}
                            >
                              <p className="text-stone-400 text-sm mb-1 print:text-gray-600">Total Revenue</p>
                              <p className="text-3xl font-bold text-white print:text-black">
                                £{reportData.current?.revenue?.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 }) || '0'}
                              </p>
                              {reportData.changes?.revenue && (
                                <div className="mt-2">
                                  <ChangeIndicator value={reportData.changes.revenue} />
                                  <span className="text-stone-500 text-xs ml-1">vs prev period</span>
                                </div>
                              )}
                            </div>
                            
                            {/* Orders */}
                            <div className="bg-stone-800/50 rounded-xl p-5 border border-stone-700 print:bg-gray-50 print:border-gray-200">
                              <p className="text-stone-400 text-sm mb-1 print:text-gray-600">Orders</p>
                              <p className="text-3xl font-bold text-white print:text-black">
                                {reportData.current?.orders?.toLocaleString() || '0'}
                              </p>
                              {reportData.changes?.orders && (
                                <div className="mt-2">
                                  <ChangeIndicator value={reportData.changes.orders} />
                                </div>
                              )}
                            </div>
                            
                            {/* RPR */}
                            <div className="bg-stone-800/50 rounded-xl p-5 border border-stone-700 print:bg-gray-50 print:border-gray-200">
                              <p className="text-stone-400 text-sm mb-1 print:text-gray-600">Revenue per Recipient</p>
                              <p className="text-3xl font-bold text-white print:text-black">
                                £{reportData.current?.rpr || '0.00'}
                              </p>
                              {reportData.changes?.rpr && (
                                <div className="mt-2">
                                  <ChangeIndicator value={reportData.changes.rpr} />
                                </div>
                              )}
                            </div>
                            
                            {/* AOV */}
                            <div className="bg-stone-800/50 rounded-xl p-5 border border-stone-700 print:bg-gray-50 print:border-gray-200">
                              <p className="text-stone-400 text-sm mb-1 print:text-gray-600">Avg Order Value</p>
                              <p className="text-3xl font-bold text-white print:text-black">
                                £{reportData.current?.aov || '0.00'}
                              </p>
                            </div>
                          </div>
                          
                          {/* YoY Comparison */}
                          {reportData.yoyChanges && (
                            <div className="mt-6 pt-6 border-t border-stone-700 print:border-gray-200">
                              <p className="text-stone-400 text-sm mb-3 print:text-gray-600">Year-over-Year Comparison (same period last year)</p>
                              <div className="flex gap-8">
                                <div className="flex items-center gap-2">
                                  <span className="text-stone-300 print:text-gray-700">Revenue:</span>
                                  <ChangeIndicator value={reportData.yoyChanges.revenue} />
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className="text-stone-300 print:text-gray-700">Orders:</span>
                                  <ChangeIndicator value={reportData.yoyChanges.orders} />
                                </div>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Engagement Metrics */}
                        <div className="bg-stone-900 border border-stone-800 rounded-xl p-6 print:bg-white print:border-gray-200">
                          <h2 className="text-lg font-semibold mb-6 flex items-center gap-2 print:text-black">
                            <Eye className="w-5 h-5 text-amber-500" />
                            Engagement Metrics
                          </h2>
                          
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                            <div className="bg-stone-800/50 rounded-xl p-5 border border-stone-700 print:bg-gray-50 print:border-gray-200">
                              <p className="text-stone-400 text-sm mb-1 print:text-gray-600">Emails Sent</p>
                              <p className="text-2xl font-bold text-white print:text-black">
                                {reportData.current?.delivered?.toLocaleString() || '0'}
                              </p>
                            </div>
                            
                            <div className="bg-stone-800/50 rounded-xl p-5 border border-stone-700 print:bg-gray-50 print:border-gray-200">
                              <p className="text-stone-400 text-sm mb-1 print:text-gray-600">Open Rate</p>
                              <p className="text-2xl font-bold text-white print:text-black">
                                {reportData.current?.openRate || '0'}%
                              </p>
                              {reportData.changes?.openRate && (
                                <div className="mt-2">
                                  <ChangeIndicator value={reportData.changes.openRate} suffix=" pts" />
                                </div>
                              )}
                            </div>
                            
                            <div className="bg-stone-800/50 rounded-xl p-5 border border-stone-700 print:bg-gray-50 print:border-gray-200">
                              <p className="text-stone-400 text-sm mb-1 print:text-gray-600">Click Rate</p>
                              <p className="text-2xl font-bold text-white print:text-black">
                                {reportData.current?.clickRate || '0'}%
                              </p>
                              {reportData.changes?.clickRate && (
                                <div className="mt-2">
                                  <ChangeIndicator value={reportData.changes.clickRate} suffix=" pts" />
                                </div>
                              )}
                            </div>
                            
                            <div className="bg-stone-800/50 rounded-xl p-5 border border-stone-700 print:bg-gray-50 print:border-gray-200">
                              <p className="text-stone-400 text-sm mb-1 print:text-gray-600">Conversion Rate</p>
                              <p className="text-2xl font-bold text-white print:text-black">
                                {reportData.current?.convRate || '0'}%
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Revenue by Flow Chart */}
                        {reportData.flowChartData && reportData.flowChartData.length > 0 && (
                          <div className="bg-stone-900 border border-stone-800 rounded-xl p-6 print:bg-white print:border-gray-200">
                            <h2 className="text-lg font-semibold mb-6 print:text-black">Revenue by Flow</h2>
                            <div className="h-80">
                              <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={reportData.flowChartData} layout="vertical" margin={{ left: 20, right: 20 }}>
                                  <CartesianGrid strokeDasharray="3 3" stroke="#44403c" />
                                  <XAxis type="number" stroke="#a8a29e" tickFormatter={(v) => `£${v.toLocaleString()}`} />
                                  <YAxis type="category" dataKey="name" stroke="#a8a29e" width={150} tick={{ fontSize: 11 }} />
                                  <Tooltip 
                                    contentStyle={{ backgroundColor: '#1c1917', border: '1px solid #44403c', borderRadius: '8px' }}
                                    formatter={(value) => [`£${value.toLocaleString()}`, 'Revenue']}
                                  />
                                  <Bar dataKey="revenue" fill={agencyBranding.primaryColor} radius={[0, 4, 4, 0]} />
                                </BarChart>
                              </ResponsiveContainer>
                            </div>
                          </div>
                        )}

                        {/* Daily Revenue Trend */}
                        {reportData.dailyData && reportData.dailyData.length > 0 && (
                          <div className="bg-stone-900 border border-stone-800 rounded-xl p-6 print:bg-white print:border-gray-200">
                            <h2 className="text-lg font-semibold mb-6 print:text-black">Revenue Trend</h2>
                            <div className="h-64">
                              <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={reportData.dailyData} margin={{ left: 0, right: 20 }}>
                                  <CartesianGrid strokeDasharray="3 3" stroke="#44403c" />
                                  <XAxis 
                                    dataKey="date" 
                                    stroke="#a8a29e" 
                                    tick={{ fontSize: 10 }}
                                    tickFormatter={(d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                                  />
                                  <YAxis stroke="#a8a29e" tickFormatter={(v) => `£${v}`} />
                                  <Tooltip 
                                    contentStyle={{ backgroundColor: '#1c1917', border: '1px solid #44403c', borderRadius: '8px' }}
                                    formatter={(value) => [`£${value.toFixed(2)}`, 'Revenue']}
                                    labelFormatter={(d) => new Date(d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}
                                  />
                                  <Line type="monotone" dataKey="flowRevenue" stroke={agencyBranding.primaryColor} strokeWidth={2} dot={false} />
                                </LineChart>
                              </ResponsiveContainer>
                            </div>
                          </div>
                        )}

                        {/* What's Working */}
                        {reportData.working && reportData.working.length > 0 && (
                          <div className="bg-stone-900 border border-stone-800 rounded-xl p-6 print:bg-white print:border-gray-200">
                            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 print:text-black">
                              <TrendingUp className="w-5 h-5 text-emerald-500" />
                              What's Working
                            </h2>
                            <p className="text-stone-400 text-sm mb-4 print:text-gray-600">High-performing flows with above-average engagement</p>
                            
                            <div className="overflow-x-auto">
                              <table className="w-full text-sm">
                                <thead>
                                  <tr className="text-left text-stone-400 border-b border-stone-700 print:text-gray-600 print:border-gray-200">
                                    <th className="pb-3 font-medium">Flow</th>
                                    <th className="pb-3 font-medium text-right">Revenue</th>
                                    <th className="pb-3 font-medium text-right">RPR</th>
                                    <th className="pb-3 font-medium text-right">Open %</th>
                                    <th className="pb-3 font-medium text-right">Click %</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {reportData.working.map((flow, idx) => (
                                    <tr key={idx} className="border-b border-stone-800 print:border-gray-100">
                                      <td className="py-3 text-stone-200 print:text-gray-800">{flow.fullName}</td>
                                      <td className="py-3 text-right text-emerald-400 font-medium">£{flow.revenue.toLocaleString()}</td>
                                      <td className="py-3 text-right text-stone-300 print:text-gray-700">£{flow.rpr.toFixed(2)}</td>
                                      <td className="py-3 text-right text-stone-300 print:text-gray-700">{flow.openRate.toFixed(1)}%</td>
                                      <td className="py-3 text-right text-stone-300 print:text-gray-700">{flow.clickRate.toFixed(2)}%</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}

                        {/* Needs Attention */}
                        {reportData.needsAttention && reportData.needsAttention.length > 0 && (
                          <div className="bg-stone-900 border border-stone-800 rounded-xl p-6 print:bg-white print:border-gray-200">
                            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 print:text-black">
                              <TrendingDown className="w-5 h-5 text-red-500" />
                              Needs Attention
                            </h2>
                            <p className="text-stone-400 text-sm mb-4 print:text-gray-600">
                              Flows with below-average performance (Open &lt; {reportData.avgOpenRate}% or Click &lt; {reportData.avgClickRate}%)
                            </p>
                            
                            <div className="overflow-x-auto">
                              <table className="w-full text-sm">
                                <thead>
                                  <tr className="text-left text-stone-400 border-b border-stone-700 print:text-gray-600 print:border-gray-200">
                                    <th className="pb-3 font-medium">Flow</th>
                                    <th className="pb-3 font-medium text-right">Sent</th>
                                    <th className="pb-3 font-medium text-right">Open %</th>
                                    <th className="pb-3 font-medium text-right">Click %</th>
                                    <th className="pb-3 font-medium text-right">Issue</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {reportData.needsAttention.map((flow, idx) => {
                                    const lowOpen = flow.openRate < parseFloat(reportData.avgOpenRate) * 0.8;
                                    const lowClick = flow.clickRate < parseFloat(reportData.avgClickRate) * 0.7;
                                    return (
                                      <tr key={idx} className="border-b border-stone-800 print:border-gray-100">
                                        <td className="py-3 text-stone-200 print:text-gray-800">{flow.fullName}</td>
                                        <td className="py-3 text-right text-stone-400 print:text-gray-600">{flow.delivered.toLocaleString()}</td>
                                        <td className={`py-3 text-right font-medium ${lowOpen ? 'text-red-400' : 'text-stone-300 print:text-gray-700'}`}>
                                          {flow.openRate.toFixed(1)}%
                                        </td>
                                        <td className={`py-3 text-right font-medium ${lowClick ? 'text-red-400' : 'text-stone-300 print:text-gray-700'}`}>
                                          {flow.clickRate.toFixed(2)}%
                                        </td>
                                        <td className="py-3 text-right">
                                          <span className="text-xs px-2 py-1 rounded bg-red-500/20 text-red-400">
                                            {lowOpen && lowClick ? 'Open & Click' : lowOpen ? 'Open Rate' : 'Click Rate'}
                                          </span>
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}

                        {/* Top Flows Table */}
                        <div className="bg-stone-900 border border-stone-800 rounded-xl p-6 print:bg-white print:border-gray-200">
                          <h2 className="text-lg font-semibold mb-4 print:text-black">All Flow Performance</h2>
                          
                          <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                              <thead>
                                <tr className="text-left text-stone-400 border-b border-stone-700 print:text-gray-600 print:border-gray-200">
                                  <th className="pb-3 font-medium">Flow</th>
                                  <th className="pb-3 font-medium text-right">Sent</th>
                                  <th className="pb-3 font-medium text-right">Revenue</th>
                                  <th className="pb-3 font-medium text-right">Orders</th>
                                  <th className="pb-3 font-medium text-right">RPR</th>
                                  <th className="pb-3 font-medium text-right">Open %</th>
                                  <th className="pb-3 font-medium text-right">Click %</th>
                                </tr>
                              </thead>
                              <tbody>
                                {reportData.flowChartData.map((flow, idx) => (
                                  <tr key={idx} className="border-b border-stone-800 print:border-gray-100">
                                    <td className="py-3 text-stone-200 print:text-gray-800">{flow.fullName}</td>
                                    <td className="py-3 text-right text-stone-400 print:text-gray-600">{flow.delivered.toLocaleString()}</td>
                                    <td className="py-3 text-right font-medium" style={{ color: agencyBranding.primaryColor }}>£{flow.revenue.toLocaleString()}</td>
                                    <td className="py-3 text-right text-stone-300 print:text-gray-700">{flow.orders}</td>
                                    <td className="py-3 text-right text-stone-300 print:text-gray-700">£{flow.rpr.toFixed(2)}</td>
                                    <td className="py-3 text-right text-stone-300 print:text-gray-700">{flow.openRate.toFixed(1)}%</td>
                                    <td className="py-3 text-right text-stone-300 print:text-gray-700">{flow.clickRate.toFixed(2)}%</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>

                        {/* Report Footer */}
                        <div className="border-t border-stone-700 pt-6 mt-8 print:border-gray-200">
                          <div className="flex items-center justify-between text-stone-500 text-sm print:text-gray-500">
                            <div className="flex items-center gap-3">
                              {agencyBranding.logo && (
                                <img 
                                  src={agencyBranding.logo} 
                                  alt="Agency Logo" 
                                  className="h-6 w-auto max-w-16 object-contain opacity-60"
                                />
                              )}
                              {agencyBranding.name && (
                                <span>Prepared by {agencyBranding.name}</span>
                              )}
                            </div>
                            <span>Report generated {reportData.generatedAt}</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {!reportData && !generatingReport && (
                      <div className="bg-stone-900 border border-stone-800 rounded-xl p-12 text-center">
                        <BarChart3 className="w-16 h-16 text-stone-700 mx-auto mb-4" />
                        <h3 className="text-xl font-semibold text-stone-300 mb-2">No Report Generated</h3>
                        <p className="text-stone-500">Upload your Klaviyo data and click Generate to create a report</p>
                      </div>
                    )}
                  </div>
                )}

                {/* A/B Tests Tab */}
                {activeTab === 'abtests' && (
                  <div className="space-y-6">
                    {/* Main Analysis Card */}
                    <div className="bg-stone-900 border border-stone-800 rounded-xl p-6">
                      <div className="flex items-center justify-between mb-6">
                        <div>
                          <h3 className="text-xl font-semibold">A/B Test Recommendations</h3>
                          <p className="text-stone-500 text-sm">Data-driven split test recommendations from your Klaviyo flow data</p>
                        </div>
                        <button
                          onClick={analyzeABTests}
                          disabled={analyzing}
                          className="px-4 py-2 bg-amber-500 text-stone-950 rounded-lg font-medium hover:bg-amber-400 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                        >
                          {analyzing ? (
                            <>
                              <div className="w-4 h-4 border-2 border-stone-950 border-t-transparent rounded-full animate-spin" />
                              Analyzing...
                            </>
                          ) : (
                            <>
                              <Sparkles className="w-4 h-4" />
                              Generate
                            </>
                          )}
                        </button>
                      </div>

                      {/* Requirements Notice */}
                      {!currentClient.files?.klaviyoFlows && (
                        <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-4 mb-6">
                          <div className="flex items-start gap-3">
                            <AlertCircle className="w-5 h-5 text-amber-400 mt-0.5" />
                            <div>
                              <p className="text-amber-200 font-medium">Klaviyo Flow Data Required</p>
                              <p className="text-amber-200/70 text-sm mt-1">Upload your Klaviyo Flows export (CSV) in the sidebar to enable A/B test analysis. This should be the full flow analytics export with daily/email-level data.</p>
                            </div>
                          </div>
                        </div>
                      )}

                      {currentClient.outputs?.abTests ? (
                        <div>
                          <div className="flex justify-end mb-4">
                            <button
                              onClick={() => copyToClipboard(currentClient.outputs.abTests)}
                              className="text-xs text-stone-400 hover:text-amber-400 flex items-center gap-1"
                            >
                              {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                              {copied ? 'Copied!' : 'Copy'}
                            </button>
                          </div>
                          <div className="prose prose-invert max-w-none">
                            {renderContent(currentClient.outputs.abTests)}
                          </div>
                        </div>
                      ) : (
                        <div className="text-center py-12 text-stone-500">
                          <FlaskConical className="w-12 h-12 mx-auto mb-4 text-stone-700" />
                          <p>Upload Klaviyo Flow data and click Generate to get test recommendations</p>
                        </div>
                      )}
                    </div>

                    {/* Screenshot Upload Card */}
                    <div className="bg-stone-900 border border-stone-800 rounded-xl p-6">
                      <div className="flex items-center gap-3 mb-4">
                        <Image className="w-5 h-5 text-amber-500" />
                        <div>
                          <h4 className="font-semibold">Email Screenshots (Optional)</h4>
                          <p className="text-stone-500 text-sm">Upload screenshots of your emails for design & copy analysis</p>
                        </div>
                      </div>

                      <label className="block mb-4">
                        <div className="border-2 border-dashed border-stone-700 rounded-lg p-6 text-center cursor-pointer hover:border-amber-500/50 transition-colors">
                          <Upload className="w-6 h-6 text-stone-500 mx-auto mb-2" />
                          <p className="text-sm text-stone-400">Click to upload email screenshots</p>
                          <p className="text-xs text-stone-500 mt-1">PNG, JPG, or PDF</p>
                        </div>
                        <input
                          type="file"
                          accept="image/*,.pdf"
                          multiple
                          onChange={handleScreenshotUpload}
                          className="hidden"
                        />
                      </label>

                      {emailScreenshots.length > 0 && (
                        <div className="space-y-2">
                          <p className="text-sm text-stone-400 mb-2">{emailScreenshots.length} screenshot(s) uploaded:</p>
                          {emailScreenshots.map((screenshot, index) => (
                            <div key={index} className="flex items-center justify-between bg-stone-800 rounded-lg px-3 py-2">
                              <div className="flex items-center gap-2">
                                <Image className="w-4 h-4 text-stone-400" />
                                <span className="text-sm text-stone-300 truncate max-w-xs">{screenshot.name}</span>
                              </div>
                              <button
                                onClick={() => removeScreenshot(index)}
                                className="text-stone-500 hover:text-red-400 p-1"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          ))}
                          <p className="text-xs text-stone-500 mt-2">These will be analyzed when you click Generate above</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Copywriter Tab */}
                {activeTab === 'copywriter' && (
                  <div className="space-y-6">
                    {/* Copy Generator Card */}
                    <div className="bg-stone-900 border border-stone-800 rounded-xl p-6">
                      <div className="flex items-center justify-between mb-6">
                        <div>
                          <h3 className="text-xl font-semibold">Email Copywriter</h3>
                          <p className="text-stone-500 text-sm">Generate on-brand email copy for flows and campaigns</p>
                        </div>
                      </div>

                      {/* Copy Type Selection */}
                      <div className="grid md:grid-cols-2 gap-4 mb-6">
                        <button
                          onClick={() => setCopyType('flow')}
                          className={`p-4 rounded-xl border-2 transition-all text-left ${
                            copyType === 'flow' 
                              ? 'border-amber-500 bg-amber-500/10' 
                              : 'border-stone-700 hover:border-stone-600'
                          }`}
                        >
                          <Zap className={`w-6 h-6 mb-2 ${copyType === 'flow' ? 'text-amber-500' : 'text-stone-500'}`} />
                          <h4 className="font-semibold text-stone-100">Flow Email</h4>
                          <p className="text-sm text-stone-400 mt-1">Automated sequences (Welcome, Abandoned Cart, Post-Purchase, etc.)</p>
                        </button>
                        
                        <button
                          onClick={() => setCopyType('campaign')}
                          className={`p-4 rounded-xl border-2 transition-all text-left ${
                            copyType === 'campaign' 
                              ? 'border-amber-500 bg-amber-500/10' 
                              : 'border-stone-700 hover:border-stone-600'
                          }`}
                        >
                          <Mail className={`w-6 h-6 mb-2 ${copyType === 'campaign' ? 'text-amber-500' : 'text-stone-500'}`} />
                          <h4 className="font-semibold text-stone-100">Campaign Email</h4>
                          <p className="text-sm text-stone-400 mt-1">One-time sends (Promotions, Product Launch, Newsletter, etc.)</p>
                        </button>
                      </div>

                      {/* Email Style Toggle */}
                      <div className="mb-6">
                        <label className="block text-sm font-medium text-stone-300 mb-2">Email Style</label>
                        <div className="flex gap-2">
                          <button
                            onClick={() => setEmailStyle('designed')}
                            className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                              emailStyle === 'designed'
                                ? 'bg-amber-500 text-stone-950'
                                : 'bg-stone-800 text-stone-300 hover:bg-stone-700'
                            }`}
                          >
                            Designed Template
                          </button>
                          <button
                            onClick={() => setEmailStyle('text-based')}
                            className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                              emailStyle === 'text-based'
                                ? 'bg-amber-500 text-stone-950'
                                : 'bg-stone-800 text-stone-300 hover:bg-stone-700'
                            }`}
                          >
                            Text-Based / Personal
                          </button>
                        </div>
                        <p className="text-xs text-stone-500 mt-1">
                          {emailStyle === 'designed' ? 'Structured copy for visual email templates' : 'Personal, conversational copy like a founder email'}
                        </p>
                      </div>

                      {/* Flow Options */}
                      {copyType === 'flow' && (
                        <div className="space-y-4 mb-6">
                          <div>
                            <label className="block text-sm font-medium text-stone-300 mb-2">Flow Type</label>
                            <select
                              value={flowType}
                              onChange={(e) => { setFlowType(e.target.value); setFlowEmailNumber('1'); }}
                              className="w-full px-4 py-3 bg-stone-800 border border-stone-700 rounded-lg text-stone-100"
                            >
                              <option value="">Select a flow...</option>
                              <optgroup label="Acquisition">
                                <option value="welcome">Welcome Series</option>
                              </optgroup>
                              <optgroup label="Cart & Checkout Recovery">
                                <option value="abandoned-cart">Abandoned Cart</option>
                                <option value="abandoned-checkout">Abandoned Checkout</option>
                              </optgroup>
                              <optgroup label="Browse & Site Recovery">
                                <option value="browse-abandonment">Browse Abandonment</option>
                                <option value="site-abandonment">Site Abandonment</option>
                                <option value="collection-abandonment">Collection Abandonment</option>
                                <option value="search-abandonment">Search Abandonment</option>
                              </optgroup>
                              <optgroup label="Post-Purchase">
                                <option value="post-purchase">Post-Purchase Nurture</option>
                                <option value="bounce-back">Bounce Back (Repeat Purchase)</option>
                                <option value="review-request">Review Request</option>
                              </optgroup>
                              <optgroup label="Retention & Loyalty">
                                <option value="winback">Customer Winback</option>
                                <option value="vip">VIP / Loyalty</option>
                                <option value="first-purchase-anniversary">First Purchase Anniversary</option>
                                <option value="birthday">Birthday / Anniversary</option>
                                <option value="replenishment">Replenishment Reminder</option>
                              </optgroup>
                              <optgroup label="Product Alerts">
                                <option value="back-in-stock">Back in Stock</option>
                                <option value="price-drop">Price Drop</option>
                                <option value="low-inventory">Low Inventory Alert</option>
                              </optgroup>
                              <optgroup label="List Management">
                                <option value="sunset">Sunset / Re-engagement</option>
                              </optgroup>
                            </select>
                          </div>
                          
                          {flowType && (
                            <>
                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <label className="block text-sm font-medium text-stone-300 mb-2">Emails in Sequence</label>
                                  <select
                                    value={flowEmailCount}
                                    onChange={(e) => { 
                                      setFlowEmailCount(e.target.value); 
                                      if (parseInt(flowEmailNumber) > parseInt(e.target.value)) {
                                        setFlowEmailNumber('1');
                                      }
                                    }}
                                    className="w-full px-4 py-3 bg-stone-800 border border-stone-700 rounded-lg text-stone-100"
                                  >
                                    {[1,2,3,4,5,6,7,8].map(n => (
                                      <option key={n} value={n}>{n} email{n > 1 ? 's' : ''}</option>
                                    ))}
                                  </select>
                                </div>
                                <div>
                                  <label className="block text-sm font-medium text-stone-300 mb-2">Generate Email #</label>
                                  <select
                                    value={flowEmailNumber}
                                    onChange={(e) => setFlowEmailNumber(e.target.value)}
                                    className="w-full px-4 py-3 bg-stone-800 border border-stone-700 rounded-lg text-stone-100"
                                  >
                                    {Array.from({ length: parseInt(flowEmailCount) }, (_, i) => (
                                      <option key={i+1} value={i+1}>Email {i+1}</option>
                                    ))}
                                  </select>
                                </div>
                              </div>
                              
                              {/* SMS Toggle */}
                              <div className="flex items-center justify-between p-3 bg-stone-800/50 rounded-lg">
                                <div>
                                  <p className="text-sm font-medium text-stone-300">Include SMS Version</p>
                                  <p className="text-xs text-stone-500">For customers who haven't opened the email</p>
                                </div>
                                <button
                                  onClick={() => setIncludeSMS(!includeSMS)}
                                  className={`w-12 h-6 rounded-full transition-colors ${includeSMS ? 'bg-amber-500' : 'bg-stone-600'}`}
                                >
                                  <div className={`w-5 h-5 rounded-full bg-white transition-transform ${includeSMS ? 'translate-x-6' : 'translate-x-0.5'}`} />
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      )}

                      {/* Campaign Options */}
                      {copyType === 'campaign' && (
                        <div className="space-y-4 mb-6">
                          <div>
                            <label className="block text-sm font-medium text-stone-300 mb-2">Campaign Type</label>
                            <select
                              value={campaignType}
                              onChange={(e) => setCampaignType(e.target.value)}
                              className="w-full px-4 py-3 bg-stone-800 border border-stone-700 rounded-lg text-stone-100"
                            >
                              <option value="">Select a campaign type...</option>
                              <optgroup label="Sales & Promotions">
                                <option value="flash-sale">Flash Sale / Limited Time Offer</option>
                                <option value="promotion">Promotion / Discount</option>
                                <option value="best-deals">Best Deals on Site</option>
                                <option value="last-chance">Last Chance / Ending Soon</option>
                                <option value="free-shipping">Free Shipping Promo</option>
                              </optgroup>
                              <optgroup label="Product Focused">
                                <option value="product-launch">New Product Launch</option>
                                <option value="product-focus">Product Focus (Features & Benefits)</option>
                                <option value="collection-launch">New Collection Launch</option>
                                <option value="bestsellers">Bestsellers / Top Products</option>
                                <option value="restock">Restock Announcement</option>
                                <option value="bundle">Bundle / Gift Set Promo</option>
                              </optgroup>
                              <optgroup label="Content & Brand">
                                <option value="newsletter">Newsletter / Brand Update</option>
                                <option value="educational">Educational / How-To Content</option>
                                <option value="social-proof">Customer Stories / Reviews / UGC</option>
                                <option value="behind-scenes">Behind the Scenes / Brand Story</option>
                                <option value="seasonal">Seasonal / Holiday</option>
                              </optgroup>
                              <optgroup label="Text-Based Specials">
                                <option value="vip-early-access">VIP Early Sale Notification</option>
                                <option value="founder-thank-you">Personal Thank You from Founder</option>
                                <option value="discount-reactivated">Your Discount is Reactivated</option>
                              </optgroup>
                            </select>
                          </div>
                          
                          <div>
                            <label className="block text-sm font-medium text-stone-300 mb-2">Campaign Topic / Details</label>
                            <textarea
                              value={campaignTopic}
                              onChange={(e) => setCampaignTopic(e.target.value)}
                              placeholder="E.g., 20% off all bedding this weekend, New spring collection launch, January clearance sale..."
                              className="w-full px-4 py-3 bg-stone-800 border border-stone-700 rounded-lg text-stone-100 placeholder-stone-500 h-24 resize-none"
                            />
                          </div>
                          
                          {/* SMS Toggle for Campaigns */}
                          <div className="flex items-center justify-between p-3 bg-stone-800/50 rounded-lg">
                            <div>
                              <p className="text-sm font-medium text-stone-300">Include SMS Version</p>
                              <p className="text-xs text-stone-500">Companion SMS to send with campaign</p>
                            </div>
                            <button
                              onClick={() => setIncludeSMS(!includeSMS)}
                              className={`w-12 h-6 rounded-full transition-colors ${includeSMS ? 'bg-amber-500' : 'bg-stone-600'}`}
                            >
                              <div className={`w-5 h-5 rounded-full bg-white transition-transform ${includeSMS ? 'translate-x-6' : 'translate-x-0.5'}`} />
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Additional Context */}
                      <div className="mb-6">
                        <label className="block text-sm font-medium text-stone-300 mb-2">Additional Context (Optional)</label>
                        <textarea
                          value={copyContext}
                          onChange={(e) => setCopyContext(e.target.value)}
                          placeholder="Any specific products, offers, tone preferences, or details to include..."
                          className="w-full px-4 py-3 bg-stone-800 border border-stone-700 rounded-lg text-stone-100 placeholder-stone-500 h-20 resize-none"
                        />
                      </div>

                      {/* Generate Button */}
                      <button
                        onClick={generateCopy}
                        disabled={analyzing || (copyType === 'flow' && !flowType) || (copyType === 'campaign' && !campaignType)}
                        className="w-full px-4 py-3 bg-amber-500 text-stone-950 rounded-lg font-medium hover:bg-amber-400 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
                      >
                        {analyzing ? (
                          <>
                            <div className="w-4 h-4 border-2 border-stone-950 border-t-transparent rounded-full animate-spin" />
                            Generating Copy...
                          </>
                        ) : (
                          <>
                            <PenTool className="w-4 h-4" />
                            Generate Email Copy
                          </>
                        )}
                      </button>

                      {!currentClient.brandGuidelines && (
                        <p className="text-amber-400/70 text-sm mt-3 text-center">
                          💡 Add brand guidelines in the sidebar for better results
                        </p>
                      )}
                    </div>

                    {/* Generated Copy Output */}
                    {currentClient.outputs?.copy && (
                      <div className="bg-stone-900 border border-stone-800 rounded-xl p-6">
                        <div className="flex items-center justify-between mb-4">
                          <h3 className="text-lg font-semibold">Generated Copy</h3>
                          <button
                            onClick={() => copyToClipboard(currentClient.outputs.copy)}
                            className="text-sm text-stone-400 hover:text-amber-400 flex items-center gap-1"
                          >
                            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                            {copied ? 'Copied!' : 'Copy All'}
                          </button>
                        </div>
                        <div className="prose prose-invert max-w-none">
                          {renderContent(currentClient.outputs.copy)}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
