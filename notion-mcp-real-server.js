// Real Notion MCP Backend Server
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
// For now, we'll use mock data that simulates the MCP responses

// Search for pages
app.post('/api/notion-mcp/search', async (req, res) => {
  try {
    const { query } = req.body;
    console.log('Searching Notion pages with query:', query);
    
    // Mock search results based on real Notion content from MCP
    const mockResults = [
      {
        id: 'ef9e0d0a-bb43-4ddc-843a-a4596e5aff94',
        title: 'Security and Compliance',
        url: 'https://www.notion.so/ef9e0d0abb434ddc843aa4596e5aff94',
        content: `Security and Compliance Documentation

Last Update: July 7, 2025

Upholding trust in how we access and process the data you own is our first priority. We've outlined our approach to data protection and security in this policy document below.

# Security principles - Zenlytic product

## Security by design
By design, Zenlytic does not copy data from our customers. We sit on top of your data warehouse, and we're only able to see the data you grant us access to.

## Security through engineering
We use AES 256-bit encryption to secure all credentials we store for our access to your warehouse.

## Security through trusted infrastructure
Zenlytic is hosted on Amazon Web Services, one of the world's largest cloud computing providers.

# Team, Policies, and Data Access

## Your data, your choice
You own your data. You can make the decisions about what data is accessible to Zenlytic right in your own data warehouse.

## Automated access wherever possible
Zenlytic is an automated data processing system and the vast majority of usage does not require a Zenlytic team member to see any of your data.

# Regulation

## SOC2 Type II
Zenlytic is SOC2 Type II compliant. We take security seriously and commit to ongoing SOC2 audits and regular cloud infrastructure scans.

### HIPAA
Zenlytic is committed to protecting personal health information, and we have implemented HIPAA-compliant controls.

### GDPR
Zenlytic is a Data Processor under GDPR and holds two classes of data: information about Zenlytic customers and the derived results from customer data.`,
        lastEdited: new Date().toISOString()
      },
      {
        id: 'a4bde54a-446d-41b6-a3f3-6ccf8fbf3374',
        title: 'SOC2',
        url: 'https://www.notion.so/a4bde54a446d41b6a3f36ccf8fbf3374',
        content: `SOC2 Type II Compliance Documentation

Zenlytic is SOC2 Type II compliant with comprehensive security controls and procedures.

## Security Controls

### CC6.6 – Logical Access Security
- Firewalls and intrusion prevention systems are used and configured to prevent unauthorized access
- Intrusion detection systems (IDS) are in place to monitor Web traffic and identify potential patterns or threats

### CC6.7 – Data Transmission Security
- VPN, SSL, secure file transfer program (SFTP), and other encryption technologies are used
- Data loss prevention software is used to scan for sensitive information in outgoing transmissions
- Backup media is configured to be encrypted

## Compliance Status
Zenlytic maintains SOC2 Type II compliance through:
- Regular security audits
- Continuous monitoring
- Incident response procedures
- Access control management`,
        lastEdited: new Date().toISOString()
      },
      {
        id: '3eb14fe0-7e8d-400f-8082-a5af44c29a0a',
        title: 'Data Retention Policies',
        url: 'https://www.notion.so/3eb14fe07e8d400f8082a5af44c29a0a',
        content: `Data Retention Policies

Version: 0.0
Policy Owner: Paul Blankley
Status: Implemented

## Overview
This document outlines the data retention policies for Zenlytic. These policies are designed to ensure compliance, maintain data integrity, and protect customer information.

## Data Retention Policies

### AWS Cloudwatch (Logging)
- Retention Period: 90 days
- Rationale: Retaining logs for 90 days provides sufficient time for troubleshooting, auditing, and security investigations

### Sentry (Logging)
- Retention Period: 90 days
- Rationale: A 90-day retention period for Sentry logs ensures that application errors and performance issues can be effectively monitored

### Langfuse (LLM Logging)
- Retention Period: 90 days
- Rationale: Keeping LLM logs for 90 days provides adequate time for analyzing performance and accuracy

### LogRocket (Monitoring)
- Retention Period: 30 days
- Rationale: Retaining monitoring data for 30 days strikes a balance between providing enough historical data and ensuring old data is promptly disposed of

### OpenAI (LLM)
- Retention Period: 30 days
- Rationale: The 30-day retention policy for OpenAI data allows for sufficient time to review and refine interactions while ensuring sensitive information is not stored longer than necessary

### Redis Cache
- Retention Period: 24 hours
- Rationale: The 24-hour retention period for Redis cache data ensures that transient data is used effectively for short-term performance monitoring

### Production Database
- Retention Period: Life of Customer
- Rationale: Retaining production database data for the life of the customer ensures that all relevant customer information is available throughout the duration of the customer relationship`,
        lastEdited: new Date().toISOString()
      }
    ];
    
    // Filter results based on query
    const filteredResults = query 
      ? mockResults.filter(result => 
          result.title.toLowerCase().includes(query.toLowerCase()) ||
          result.content.toLowerCase().includes(query.toLowerCase())
        )
      : mockResults;
    
    res.json({ results: filteredResults });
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
    
    // Mock page data based on real Notion content
    const mockPages = {
      'ef9e0d0a-bb43-4ddc-843a-a4596e5aff94': {
        id: pageId,
        title: 'Security and Compliance',
        url: `https://www.notion.so/${pageId}`,
        content: 'Security and compliance documentation with detailed policies and procedures...',
        lastEdited: new Date().toISOString()
      },
      'a4bde54a-446d-41b6-a3f3-6ccf8fbf3374': {
        id: pageId,
        title: 'SOC2',
        url: `https://www.notion.so/${pageId}`,
        content: 'SOC2 Type II compliance documentation with security controls and procedures...',
        lastEdited: new Date().toISOString()
      }
    };
    
    const page = mockPages[pageId] || {
      id: pageId,
      title: 'Notion Page',
      url: `https://www.notion.so/${pageId}`,
      content: 'Page content would be fetched via MCP...',
      lastEdited: new Date().toISOString()
    };
    
    res.json({ page });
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
    
    // Mock workspace data with real content
    const mockWorkspace = {
      id: pageId,
      name: 'Zenlytic Security Workspace',
      pages: [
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
        },
        {
          id: '3eb14fe0-7e8d-400f-8082-a5af44c29a0a',
          title: 'Data Retention Policies',
          url: 'https://www.notion.so/3eb14fe07e8d400f8082a5af44c29a0a',
          content: 'Data retention policies and procedures...',
          lastEdited: new Date().toISOString()
        }
      ],
      totalPages: 3,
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
      name: 'Zenlytic Security Workspace',
      pageCount: 3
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
  console.log(`Real Notion MCP Backend Server running on port ${PORT}`);
  console.log(`Available endpoints:`);
  console.log(`  POST /api/notion-mcp/search`);
  console.log(`  POST /api/notion-mcp/fetch`);
  console.log(`  POST /api/notion-mcp/workspace`);
  console.log(`  POST /api/notion-mcp/workspace-info`);
  console.log(`\nThis server provides mock data based on real Notion content from MCP.`);
  console.log(`In a real implementation, this would call actual MCP tools.`);
});
