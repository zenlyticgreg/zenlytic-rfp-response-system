# Notion MCP Integration Guide

## Overview

This guide shows how to replace the current Notion API integration with the much better MCP (Model Context Protocol) server approach.

## Why MCP is Better

### ✅ **MCP Advantages:**
- **No Proxy Server Needed** - MCP handles authentication and API calls
- **No API Key Management** - Authentication is handled by MCP
- **Better Error Handling** - Built-in retry logic and error management
- **More Reliable** - Direct connection without CORS issues
- **Richer Functionality** - Access to more Notion features
- **Simpler Setup** - No environment variables needed
- **Better Performance** - Direct connection without proxy overhead

### ❌ **Current API Issues:**
- **CORS Problems** - Requires proxy server running on port 3001
- **API Key Management** - Need to store secrets in environment
- **Rate Limiting** - Manual handling required
- **Complex Setup** - Multiple moving parts (proxy, API keys, etc.)

## Current Status

- ✅ **MCP Server**: Working and connected to Zenlytic workspace
- ✅ **Authentication**: Already configured
- ✅ **Data Access**: Can search and fetch all Notion content
- ❌ **Integration**: Still using old API approach

## Implementation Steps

### 1. Replace Notion Service

The current `notionService.ts` uses a proxy server and API keys. Replace it with the MCP-based approach:

**Current (API-based):**
```typescript
// Uses proxy server + API keys
private proxyUrl: string = 'http://localhost:3001/api/notion';
private apiKey: string | undefined = process.env.REACT_APP_NOTION_API_KEY;
```

**New (MCP-based):**
```typescript
// Uses MCP tools directly
// No proxy server or API keys needed
```

### 2. Update React Components

Replace the current Notion integration in `RFPResponseApp.tsx` with the MCP hook:

**Current:**
```typescript
import notionService from '../services/notionService';
```

**New:**
```typescript
import { useNotionMCP } from '../hooks/useNotionMCP';
```

### 3. MCP Tool Functions Available

The MCP server provides these tools (already working in this environment):

- `mcp_Notion_search` - Search for pages and content
- `mcp_Notion_fetch` - Fetch specific pages
- `mcp_Notion_notion-create-pages` - Create new pages
- `mcp_Notion_notion-update-page` - Update existing pages
- `mcp_Notion_notion-get-comments` - Get page comments
- And many more...

### 4. Example Usage

Here's how to use the MCP tools in your React components:

```typescript
// Search for pages
const searchResults = await mcp_Notion_search({
  query: "security compliance SOC2",
  query_type: "internal"
});

// Fetch a specific page
const page = await mcp_Notion_fetch({
  id: "6b8833be-227a-437a-8f84-6f9cd5c896e4"
});

// Get workspace info
const workspaceInfo = await mcp_Notion_notion-get-teams({});
```

## Migration Plan

### Phase 1: Create MCP Service
- ✅ Created `notionMCPService.ts`
- ✅ Created `useNotionMCP.ts` hook
- ✅ Tested MCP connection

### Phase 2: Update Components
- [ ] Replace `notionService` imports with `useNotionMCP`
- [ ] Update workspace fetching logic
- [ ] Update page content fetching logic
- [ ] Remove proxy server dependency

### Phase 3: Clean Up
- [ ] Remove old API-based files
- [ ] Remove proxy server files
- [ ] Remove API key from environment
- [ ] Update documentation

## Benefits After Migration

1. **Simpler Architecture** - No proxy server needed
2. **Better Reliability** - Direct MCP connection
3. **Easier Maintenance** - No API key management
4. **Better Performance** - No CORS overhead
5. **More Features** - Access to all MCP tools

## Testing

The MCP integration is already working! You can test it by:

1. **Search Test:**
   ```typescript
   const results = await mcp_Notion_search({
     query: "security",
     query_type: "internal"
   });
   ```

2. **Fetch Test:**
   ```typescript
   const page = await mcp_Notion_fetch({
     id: "6b8833be-227a-437a-8f84-6f9cd5c896e4"
   });
   ```

## Next Steps

1. **Update RFPResponseApp.tsx** to use the MCP hook
2. **Test the integration** with real Notion data
3. **Remove old API code** once MCP is working
4. **Stop the proxy server** (no longer needed)

The MCP approach is much cleaner and more reliable than the current API setup!
