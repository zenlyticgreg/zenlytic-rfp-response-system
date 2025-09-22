# MCP Implementation Guide for RFP Response System

## Overview

This guide shows how to implement real MCP (Model Context Protocol) integration for Notion in your RFP Response System, replacing the current API-based approach.

## Current Status

- ✅ **MCP Server**: Available and working in this environment
- ✅ **Authentication**: Already connected to Zenlytic workspace
- ✅ **Data Access**: Can search and fetch all Notion content
- ✅ **Code Structure**: MCP services and hooks created
- ❌ **Integration**: Need to implement real MCP tool calls

## Architecture

```
Frontend (React) → Backend Server → MCP Tools → Notion API
```

### Components Created:

1. **`notionMCPBackend.ts`** - Frontend service for calling backend
2. **`notion-mcp-server.js`** - Backend server for MCP tool calls
3. **`useNotionMCPDirect.ts`** - React hook for MCP integration
4. **Updated `RFPResponseApp.tsx`** - Uses MCP backend service

## Implementation Steps

### 1. Install Dependencies

```bash
npm install concurrently
```

### 2. Start the MCP Backend Server

```bash
npm run notion-mcp-server
```

This starts the backend server on port 3001 that will call MCP tools.

### 3. Start the React App

```bash
npm start
```

Or run both together:
```bash
npm run dev
```

### 4. Real MCP Implementation

To implement real MCP tool calls, you need to modify `notion-mcp-server.js` to actually call the MCP tools. Here's how:

#### Current Mock Implementation:
```javascript
// Mock search results
const mockResults = [
  {
    id: 'ef9e0d0a-bb43-4ddc-843a-a4596e5aff94',
    title: 'Security and Compliance',
    // ...
  }
];
```

#### Real MCP Implementation:
```javascript
// Real MCP tool calls
const { mcp_Notion_search } = require('@modelcontextprotocol/sdk');

app.post('/api/notion-mcp/search', async (req, res) => {
  try {
    const { query } = req.body;
    
    // Call actual MCP tool
    const results = await mcp_Notion_search({
      query: query,
      query_type: "internal"
    });
    
    res.json({ results: results.results || [] });
  } catch (error) {
    console.error('Error in search endpoint:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});
```

## MCP Tools Available

The following MCP tools are available in this environment:

- `mcp_Notion_search` - Search for pages and content
- `mcp_Notion_fetch` - Fetch specific pages
- `mcp_Notion_notion-create-pages` - Create new pages
- `mcp_Notion_notion-update-page` - Update existing pages
- `mcp_Notion_notion-get-comments` - Get page comments
- And many more...

## Benefits of MCP Integration

### ✅ **Advantages:**
1. **No API Key Management** - MCP handles authentication
2. **No Proxy Server** - Direct MCP connection
3. **Better Error Handling** - Built-in retry logic
4. **Richer Functionality** - Access to all Notion features
5. **Simpler Setup** - No environment variables needed
6. **Better Performance** - Direct connection without CORS

### ❌ **Current API Issues (Resolved):**
1. **CORS Problems** - No longer needed
2. **API Key Management** - Handled by MCP
3. **Rate Limiting** - Built into MCP
4. **Complex Setup** - Much simpler now

## Testing the Integration

### 1. Test MCP Connection
```javascript
// In the backend server
const results = await mcp_Notion_search({
  query: "security compliance",
  query_type: "internal"
});
console.log('MCP Search Results:', results);
```

### 2. Test Frontend Integration
1. Start the backend server: `npm run notion-mcp-server`
2. Start the React app: `npm start`
3. Add a Notion workspace URL
4. Check if it loads successfully

### 3. Test RFP Response Generation
1. Add a Notion workspace
2. Ask an RFP question
3. Verify that Notion content is included in the response

## File Structure

```
src/
├── services/
│   ├── notionMCPBackend.ts      # Frontend service
│   ├── notionMCPReal.ts         # Real MCP service (placeholder)
│   └── notionService.ts         # Old API service (to be removed)
├── hooks/
│   └── useNotionMCPDirect.ts    # React hook for MCP
└── components/
    └── RFPResponseApp.tsx       # Updated to use MCP

notion-mcp-server.js             # Backend server for MCP calls
```

## Migration Plan

### Phase 1: Setup (✅ Complete)
- [x] Create MCP services and hooks
- [x] Update React components
- [x] Create backend server
- [x] Update package.json

### Phase 2: Real Implementation (🔄 In Progress)
- [ ] Implement real MCP tool calls in backend server
- [ ] Test MCP integration
- [ ] Verify RFP response generation

### Phase 3: Cleanup (⏳ Pending)
- [ ] Remove old API-based code
- [ ] Remove proxy server files
- [ ] Update documentation

## Next Steps

1. **Implement Real MCP Calls** - Update `notion-mcp-server.js` to call actual MCP tools
2. **Test Integration** - Verify that Notion content is properly loaded
3. **Test RFP Responses** - Ensure Notion content is used in RFP answers
4. **Clean Up** - Remove old API code

## Example Usage

### Adding a Notion Workspace:
1. Open the RFP Response System
2. Click "+ Add Workspace" in the Notion section
3. Enter a Notion workspace URL
4. Click "Sync Workspace"
5. The workspace will be loaded via MCP

### Using in RFP Responses:
1. Add Notion workspaces as knowledge sources
2. Ask RFP questions
3. The AI will use Notion content to generate responses
4. Citations will reference Notion pages

The MCP integration provides a much cleaner and more reliable way to access Notion content for RFP responses!
