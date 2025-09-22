// Notion MCP Backend Server
// This server provides an API for calling Notion MCP tools from the frontend

const express = require('express');
const cors = require('cors');
const app = express();
const PORT = 3001;

// Enable CORS for all routes
app.use(cors());
app.use(express.json());

// Mock MCP tool implementations
// In a real implementation, these would call the actual MCP tools

// Search for pages
app.post('/api/notion-mcp/search', async (req, res) => {
  try {
    const { query } = req.body;
    console.log('Searching Notion pages with query:', query);
    
    // Mock search results
    const mockResults = [
      {
        id: 'ef9e0d0a-bb43-4ddc-843a-a4596e5aff94',
        title: 'Security and Compliance',
        url: 'https://www.notion.so/ef9e0d0abb434ddc843aa4596e5aff94',
        content: 'Security and compliance documentation...',
        lastEdited: new Date().toISOString()
      },
      {
        id: 'a4bde54a-446d-41b6-a3f3-6ccf8fbf3374',
        title: 'SOC2',
        url: 'https://www.notion.so/a4bde54a446d41b6a3f36ccf8fbf3374',
        content: 'SOC2 Type II compliance documentation...',
        lastEdited: new Date().toISOString()
      }
    ];
    
    res.json({ results: mockResults });
  } catch (error) {
    console.error('Error in search endpoint:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Fetch a specific page
app.post('/api/notion-mcp/fetch', async (req, res) => {
  try {
    const { pageId } = req.body;
    console.log('Fetching Notion page:', pageId);
    
    // Mock page data
    const mockPage = {
      id: pageId,
      title: 'Mock Page Title',
      url: `https://www.notion.so/${pageId}`,
      content: 'Mock content - this would be fetched via MCP',
      lastEdited: new Date().toISOString()
    };
    
    res.json({ page: mockPage });
  } catch (error) {
    console.error('Error in fetch endpoint:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Fetch workspace
app.post('/api/notion-mcp/workspace', async (req, res) => {
  try {
    const { workspaceUrl } = req.body;
    console.log('Fetching Notion workspace:', workspaceUrl);
    
    // Extract page ID from URL
    const pageId = extractPageId(workspaceUrl);
    if (!pageId) {
      return res.status(400).json({ error: 'Invalid Notion URL format' });
    }
    
    // Mock workspace data
    const mockWorkspace = {
      id: pageId,
      name: 'Mock Workspace',
      pages: [],
      totalPages: 0,
      lastSynced: new Date().toISOString()
    };
    
    res.json({ workspace: mockWorkspace });
  } catch (error) {
    console.error('Error in workspace endpoint:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get workspace info
app.post('/api/notion-mcp/workspace-info', async (req, res) => {
  try {
    const { workspaceUrl } = req.body;
    console.log('Getting workspace info for:', workspaceUrl);
    
    // Mock workspace info
    const mockInfo = {
      name: 'Mock Workspace Name',
      pageCount: 0
    };
    
    res.json({ info: mockInfo });
  } catch (error) {
    console.error('Error in workspace-info endpoint:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Helper function to extract page ID from Notion URL
function extractPageId(url) {
  try {
    // Clean the URL - remove @ symbol and trim whitespace
    const cleanUrl = url.replace(/^@+/, '').trim();
    
    // Handle different Notion URL formats
    const patterns = [
      /notion\.so\/[^/]+\/([a-f0-9]{32})/i,  // https://notion.so/workspace/Page-Title-1234567890abcdef
      /notion\.so\/([a-f0-9]{32})/i,         // https://notion.so/1234567890abcdef
      /notion\.site\/([a-f0-9]{32})/i,       // https://notion.site/1234567890abcdef
      /([a-f0-9]{32})$/i                     // Page ID at the end of URL
    ];

    for (const pattern of patterns) {
      const match = cleanUrl.match(pattern);
      if (match) {
        let pageId = match[1];
        
        // Format page ID with dashes if it's 32 characters without dashes
        if (pageId.length === 32 && !pageId.includes('-')) {
          pageId = pageId.substring(0, 8) + '-' + 
                  pageId.substring(8, 12) + '-' + 
                  pageId.substring(12, 16) + '-' + 
                  pageId.substring(16, 20) + '-' + 
                  pageId.substring(20, 32);
        }
        
        return pageId;
      }
    }
    
    return null;
  } catch (error) {
    console.error('Error extracting Notion page ID:', error);
    return null;
  }
}

app.listen(PORT, () => {
  console.log(`Notion MCP Backend Server running on port ${PORT}`);
  console.log(`Available endpoints:`);
  console.log(`  POST /api/notion-mcp/search`);
  console.log(`  POST /api/notion-mcp/fetch`);
  console.log(`  POST /api/notion-mcp/workspace`);
  console.log(`  POST /api/notion-mcp/workspace-info`);
});
