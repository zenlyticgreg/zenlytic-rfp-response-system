// Enhanced Backend Server with Notion MCP and Web Scraping
// This server handles both Notion workspaces and web scraping for documentation sites

const express = require('express');
const cors = require('cors');
const axios = require('axios');
const cheerio = require('cheerio');
const app = express();
const PORT = 3001;

// Enable CORS for all routes
app.use(cors());
app.use(express.json());

// Cache for storing scraped pages and sites
const pageCache = new Map();
const siteCache = new Map();
const notionCache = new Map();

// Helper function to detect site type
function detectSiteType(url) {
  if (url.includes('notion.so')) {
    return 'notion';
  }
  if (url.includes('gitbook.io') || url.includes('gitbook.com')) {
    return 'gitbooks';
  }
  if (url.includes('docs.') || url.includes('/docs/')) {
    return 'documentation';
  }
  return 'general';
}

// Helper function to extract base URL
function extractBaseUrl(url) {
  try {
    const urlObj = new URL(url);
    return `${urlObj.protocol}//${urlObj.host}`;
  } catch (error) {
    console.error('Error extracting base URL:', error);
    return url;
  }
}

// Helper function to generate page ID
function generatePageId(url) {
  return url.replace(/[^a-zA-Z0-9]/g, '_').substring(0, 50);
}

// Helper function to scrape a single page
async function scrapePage(url) {
  try {
    console.log(`Scraping page: ${url}`);
    
    // Check cache first
    const pageId = generatePageId(url);
    if (pageCache.has(pageId)) {
      console.log('Returning cached page');
      return pageCache.get(pageId);
    }

    // Fetch the page
    const response = await axios.get(url, {
      timeout: 10000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      }
    });

    const $ = cheerio.load(response.data);
    
    // Extract title
    let title = $('title').text() || $('h1').first().text() || 'Untitled Page';
    title = title.trim();

    // Extract main content
    let content = '';
    
    // Try different selectors based on site type
    const contentSelectors = [
      'main', 
      '.content', 
      '.main-content', 
      '.documentation', 
      '.markdown-body',
      '.gitbook-content',
      '.page-content',
      'article',
      '.post-content',
      '#content'
    ];

    for (const selector of contentSelectors) {
      const element = $(selector);
      if (element.length > 0) {
        content = element.text().trim();
        break;
      }
    }

    // Fallback to body if no content found
    if (!content) {
      content = $('body').text().trim();
    }

    // Clean up content
    content = content.replace(/\s+/g, ' ').trim();

    const page = {
      id: pageId,
      title,
      url,
      content,
      lastScraped: new Date().toISOString(),
      tags: extractTags($, url)
    };

    // Cache the page
    pageCache.set(pageId, page);
    
    console.log(`Successfully scraped page: ${title}`);
    return page;

  } catch (error) {
    console.error(`Error scraping page ${url}:`, error);
    return null;
  }
}

// Helper function to extract tags and metadata
function extractTags($, url) {
  const tags = [];
  
  // Extract from meta tags
  $('meta[name="keywords"]').each((_, el) => {
    const content = $(el).attr('content');
    if (content) {
      tags.push(...content.split(',').map(tag => tag.trim()));
    }
  });

  // Extract from breadcrumbs
  $('.breadcrumb a, .breadcrumbs a, nav a').each((_, el) => {
    const text = $(el).text().trim();
    if (text && text.length > 0) {
      tags.push(text);
    }
  });

  // Add URL-based tags
  const pathParts = new URL(url).pathname.split('/').filter(part => part.length > 0);
  tags.push(...pathParts);

  return [...new Set(tags)]; // Remove duplicates
}

// Helper function to extract links from a page
function extractLinks($, baseUrl) {
  const links = [];
  
  $('a[href]').each((_, el) => {
    const href = $(el).attr('href');
    if (href) {
      try {
        // Convert relative URLs to absolute
        const absoluteUrl = new URL(href, baseUrl).href;
        
        // Only include links from the same domain
        if (absoluteUrl.startsWith(baseUrl)) {
          links.push(absoluteUrl);
        }
      } catch (error) {
        // Skip invalid URLs
      }
    }
  });

  return [...new Set(links)]; // Remove duplicates
}

// Helper function to check if a link is likely a documentation page
function isDocumentationLink(url, baseUrl) {
  // Skip non-HTML files
  const skipExtensions = ['.pdf', '.jpg', '.png', '.gif', '.css', '.js', '.zip', '.tar', '.gz'];
  if (skipExtensions.some(ext => url.toLowerCase().endsWith(ext))) {
    return false;
  }
  
  // Skip common non-content URLs
  const skipPatterns = [
    '/search',
    '/login',
    '/signup',
    '/register',
    '/api/',
    '/admin/',
    '/assets/',
    '/static/',
    '/images/',
    '/css/',
    '/js/',
    '#',
    'javascript:',
    'mailto:',
    'tel:'
  ];
  
  if (skipPatterns.some(pattern => url.includes(pattern))) {
    return false;
  }
  
  // Only include links from the same domain
  if (!url.startsWith(baseUrl)) {
    return false;
  }
  
  return true;
}

// Recursively traverse pages starting from a URL
async function traversePageRecursively(url, baseUrl, allPages, visitedUrls) {
  // Avoid infinite loops
  if (visitedUrls.has(url)) {
    return;
  }
  
  visitedUrls.add(url);
  console.log(`Traversing page: ${url}`);
  
  try {
    // Scrape the current page
    const page = await scrapePage(url);
    if (page) {
      allPages.push(page);
      
      // Get the page content to find links
      const response = await axios.get(url, {
        timeout: 10000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        }
      });
      
      const $ = cheerio.load(response.data);
      const links = extractLinks($, baseUrl);
      
      // Recursively traverse each linked page
      for (const link of links) {
        // Only traverse documentation-related links
        if (isDocumentationLink(link, baseUrl)) {
          await traversePageRecursively(link, baseUrl, allPages, visitedUrls);
        }
      }
    }
  } catch (error) {
    console.error(`Error traversing page ${url}:`, error);
  }
}

// Enhanced search endpoint that handles both Notion and web scraping
app.post('/api/enhanced/search', async (req, res) => {
  try {
    const { query, sourceUrl, sourceType } = req.body;
    console.log('Enhanced search with query:', query, 'sourceUrl:', sourceUrl, 'sourceType:', sourceType);
    
    // Create cache key
    const cacheKey = `${query || 'all'}_${sourceUrl || 'global'}_${sourceType || 'auto'}`;
    
    // Check cache first
    if (siteCache.has(cacheKey)) {
      console.log('Returning cached search results');
      return res.json({ results: siteCache.get(cacheKey) });
    }
    
    let results = [];
    
    // Determine source type if not provided
    const detectedType = sourceType || detectSiteType(sourceUrl);
    
    if (detectedType === 'notion') {
      // Use Notion MCP functionality
      results = await performNotionSearch(query, sourceUrl);
    } else if (detectedType === 'gitbooks') {
      // Use GitBooks API functionality
      results = await performGitBooksSearch(query, sourceUrl);
    } else {
      // Use web scraping functionality
      results = await performWebSearch(query, sourceUrl);
    }
    
    // Cache the results
    siteCache.set(cacheKey, results);
    
    console.log(`Found ${results.length} results using ${detectedType} method`);
    res.json({ 
      results,
      sourceType: detectedType,
      totalResults: results.length
    });
    
  } catch (error) {
    console.error('Error in enhanced search endpoint:', error);
    res.status(500).json({ error: 'Internal server error', details: error.message });
  }
});

// Enhanced workspace/site traversal endpoint
app.post('/api/enhanced/traverse', async (req, res) => {
  try {
    const { sourceUrl, sourceType } = req.body;
    console.log('Enhanced traversal for:', sourceUrl, 'sourceType:', sourceType);
    
    if (!sourceUrl) {
      return res.status(400).json({ error: 'Source URL is required' });
    }
    
    // Determine source type if not provided
    const detectedType = sourceType || detectSiteType(sourceUrl);
    
    let result;
    
    if (detectedType === 'notion') {
      // Use Notion MCP functionality
      result = await performNotionTraversal(sourceUrl);
    } else if (detectedType === 'gitbooks') {
      // Use GitBooks API functionality
      result = await performGitBooksTraversal(sourceUrl);
    } else {
      // Use web scraping functionality
      result = await performWebTraversal(sourceUrl);
    }
    
    if (result) {
      console.log(`Traversal complete: ${result.totalPages} pages found using ${detectedType} method`);
      res.json({ 
        ...result,
        sourceType: detectedType
      });
    } else {
      res.status(404).json({ error: 'Failed to traverse source' });
    }
    
  } catch (error) {
    console.error('Error in enhanced traversal endpoint:', error);
    res.status(500).json({ error: 'Internal server error', details: error.message });
  }
});

// Get source info endpoint
app.post('/api/enhanced/info', async (req, res) => {
  try {
    const { sourceUrl, sourceType } = req.body;
    console.log('Getting source info for:', sourceUrl, 'sourceType:', sourceType);
    
    if (!sourceUrl) {
      return res.status(400).json({ error: 'Source URL is required' });
    }
    
    // Determine source type if not provided
    const detectedType = sourceType || detectSiteType(sourceUrl);
    
    let info;
    
    if (detectedType === 'notion') {
      // Use Notion MCP functionality
      info = await getNotionInfo(sourceUrl);
    } else if (detectedType === 'gitbooks') {
      // Use GitBooks API functionality
      info = await getGitBooksInfo(sourceUrl);
    } else {
      // Use web scraping functionality
      info = await getWebInfo(sourceUrl);
    }
    
    if (info) {
      res.json({ 
        info,
        sourceType: detectedType
      });
    } else {
      res.status(404).json({ error: 'Failed to get source info' });
    }
    
  } catch (error) {
    console.error('Error in enhanced info endpoint:', error);
    res.status(500).json({ error: 'Internal server error', details: error.message });
  }
});

// Notion MCP functions (from previous implementation)
async function performNotionSearch(query, workspaceUrl) {
  try {
    const response = await fetch('http://localhost:3001/api/notion-mcp/search', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ query, workspaceUrl })
    });

    if (!response.ok) {
      console.error('Notion search failed:', response.status);
      return [];
    }

    const data = await response.json();
    return data.results || [];
  } catch (error) {
    console.error('Error performing Notion search:', error);
    return [];
  }
}

async function performNotionTraversal(workspaceUrl) {
  try {
    const response = await fetch('http://localhost:3001/api/notion-mcp/workspace', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ workspaceUrl })
    });

    if (!response.ok) {
      console.error('Notion workspace traversal failed:', response.status);
      return null;
    }

    const data = await response.json();
    const workspace = data.workspace;

    return {
      id: workspace.id,
      name: workspace.name,
      baseUrl: workspaceUrl,
      pages: workspace.pages || [],
      totalPages: workspace.totalPages || 0,
      lastSynced: workspace.lastSynced || new Date().toISOString(),
      siteType: 'notion',
      traversalInfo: workspace.traversalInfo || {
        method: 'notion_mcp',
        depth: 'unlimited',
        includesSubpages: true,
        includesNavigation: true
      }
    };
  } catch (error) {
    console.error('Error performing Notion traversal:', error);
    return null;
  }
}

async function getNotionInfo(workspaceUrl) {
  try {
    const response = await fetch('http://localhost:3001/api/notion-mcp/workspace-info', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ workspaceUrl })
    });

    if (!response.ok) {
      console.error('Getting Notion info failed:', response.status);
      return { name: 'Unknown Workspace', pageCount: 0 };
    }

    const data = await response.json();
    return data.info || { name: 'Unknown Workspace', pageCount: 0 };
  } catch (error) {
    console.error('Error getting Notion info:', error);
    return { name: 'Unknown Workspace', pageCount: 0 };
  }
}

// Web scraping functions
async function performWebSearch(query, siteUrl) {
  try {
    const site = await performWebTraversal(siteUrl);
    if (!site) return [];
    
    const queryLower = query.toLowerCase();
    return site.pages.filter(page => 
      page.title.toLowerCase().includes(queryLower) ||
      page.content.toLowerCase().includes(queryLower) ||
      (page.tags && page.tags.some(tag => tag.toLowerCase().includes(queryLower)))
    );
  } catch (error) {
    console.error('Error in web search:', error);
    return [];
  }
}

async function performWebTraversal(siteUrl) {
  try {
    console.log(`Starting web traversal for: ${siteUrl}`);
    
    const baseUrl = extractBaseUrl(siteUrl);
    const siteType = detectSiteType(siteUrl);
    
    const visitedUrls = new Set();
    const allPages = [];
    
    // Start with the main page
    await traversePageRecursively(siteUrl, baseUrl, allPages, visitedUrls);
    
    // Get site name from the main page
    const mainPage = await scrapePage(siteUrl);
    const siteName = mainPage?.title || new URL(siteUrl).hostname;
    
    const site = {
      id: generatePageId(siteUrl),
      name: siteName,
      baseUrl,
      pages: allPages,
      totalPages: allPages.length,
      lastSynced: new Date().toISOString(),
      siteType,
      traversalInfo: {
        method: 'recursive_web_scraping',
        depth: 'unlimited',
        includesSubpages: true,
        includesNavigation: true
      }
    };
    
    console.log(`Web traversal complete: ${allPages.length} pages found`);
    return site;
    
  } catch (error) {
    console.error('Error in web traversal:', error);
    return null;
  }
}

async function getWebInfo(siteUrl) {
  try {
    const mainPage = await scrapePage(siteUrl);
    if (!mainPage) {
      return null;
    }

    // Quick traversal to get page count
    const site = await performWebTraversal(siteUrl);

    return {
      name: mainPage.title,
      pageCount: site?.totalPages || 0
    };

  } catch (error) {
    console.error('Error getting web info:', error);
    return null;
  }
}

// GitBooks API functions

// Extract space ID from GitBooks URL
function extractGitBooksSpaceId(url) {
  try {
    const patterns = [
      /gitbook\.io\/([^\/]+)/i,
      /gitbook\.com\/o\/[^\/]+\/s\/([^\/]+)/i,
      /gitbook\.com\/([^\/]+)/i
    ];

    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) {
        return match[1];
      }
    }

    return null;
  } catch (error) {
    console.error('Error extracting GitBooks space ID:', error);
    return null;
  }
}

// Perform GitBooks search by calling the main server
async function performGitBooksSearch(query, sourceUrl) {
  try {
    const spaceId = extractGitBooksSpaceId(sourceUrl);

    const response = await fetch('http://localhost:3001/api/gitbooks/search', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ query, spaceId })
    });

    if (!response.ok) {
      console.error('GitBooks search failed:', response.status);
      return [];
    }

    const data = await response.json();
    return data.results || [];
  } catch (error) {
    console.error('Error performing GitBooks search:', error);
    return [];
  }
}

// Perform GitBooks traversal by calling the main server
async function performGitBooksTraversal(sourceUrl) {
  try {
    const spaceId = extractGitBooksSpaceId(sourceUrl);

    if (!spaceId) {
      throw new Error('Invalid GitBooks URL');
    }

    const response = await fetch('http://localhost:3001/api/gitbooks/space', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ spaceId })
    });

    if (!response.ok) {
      console.error('GitBooks space traversal failed:', response.status);
      return null;
    }

    const data = await response.json();
    const space = data.space;

    return {
      id: space.id,
      name: space.name,
      baseUrl: sourceUrl,
      pages: space.pages || [],
      totalPages: space.totalPages || 0,
      lastSynced: space.lastSynced || new Date().toISOString(),
      siteType: 'gitbooks',
      traversalInfo: space.traversalInfo || {
        method: 'gitbooks_api',
        depth: 'unlimited',
        includesSubpages: true,
        includesContent: true
      }
    };
  } catch (error) {
    console.error('Error performing GitBooks traversal:', error);
    return null;
  }
}

// Get GitBooks info by calling the main server
async function getGitBooksInfo(sourceUrl) {
  try {
    const spaceId = extractGitBooksSpaceId(sourceUrl);

    if (!spaceId) {
      return { name: 'Unknown GitBooks Space', pageCount: 0 };
    }

    const space = await performGitBooksTraversal(sourceUrl);

    return {
      name: space?.name || 'Unknown GitBooks Space',
      pageCount: space?.totalPages || 0
    };
  } catch (error) {
    console.error('Error getting GitBooks info:', error);
    return { name: 'Unknown GitBooks Space', pageCount: 0 };
  }
}

// Clear cache endpoint
app.post('/api/enhanced/clear-cache', (req, res) => {
  pageCache.clear();
  siteCache.clear();
  notionCache.clear();
  console.log('All caches cleared');
  res.json({ message: 'All caches cleared successfully' });
});

app.listen(PORT, () => {
  console.log(`Enhanced Backend Server running on port ${PORT}`);
  console.log(`Available endpoints:`);
  console.log(`  POST /api/enhanced/search - Enhanced search (Notion + GitBooks + Web)`);
  console.log(`  POST /api/enhanced/traverse - Enhanced traversal (Notion + Web)`);
  console.log(`  POST /api/enhanced/info - Get source info`);
  console.log(`  POST /api/enhanced/clear-cache - Clear all caches`);
  console.log(`\nSupported sources:`);
  console.log(`  ✅ Notion workspaces (via MCP)`);
  console.log(`  ✅ GitBooks sites (via web scraping)`);
  console.log(`  ✅ Documentation sites (via web scraping)`);
  console.log(`  ✅ General websites (via web scraping)`);
  console.log(`\nFeatures:`);
  console.log(`  ✅ Automatic source type detection`);
  console.log(`  ✅ Full recursive traversal`);
  console.log(`  ✅ Intelligent caching`);
  console.log(`  ✅ Comprehensive content extraction`);
});
