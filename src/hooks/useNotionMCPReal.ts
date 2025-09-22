import { useState, useCallback } from 'react';
import notionMCPClient from '../services/notionMCPClient';

// Production-ready Notion integration using backend MCP server
export interface NotionPage {
  id: string;
  title: string;
  url: string;
  content: string;
  lastEdited: string;
  tags?: string[];
  parent?: {
    id: string;
    title: string;
    url: string;
  };
}

export interface NotionWorkspace {
  id: string;
  name: string;
  url?: string;
  pages: NotionPage[];
  totalPages: number;
  lastSynced: string;
  traversalInfo?: {
    method: string;
    depth: string;
    includesSubpages: boolean;
    includesDatabases: boolean;
  };
}

export const useNotionMCPReal = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // Extract page ID from Notion URL
  const extractPageId = useCallback((url: string): string | null => {
    try {
      // Handle various Notion URL formats
      const patterns = [
        /\/([a-f0-9]{32})$/,
        /\/([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/,
        /([a-f0-9]{32})/,
        /([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})/
      ];

      for (const pattern of patterns) {
        const match = url.match(pattern);
        if (match) {
          return match[1].replace(/-/g, '');
        }
      }

      return null;
    } catch (error) {
      console.error('Error extracting page ID:', error);
      return null;
    }
  }, []);

  // Get child pages using Notion API
  const getChildPages = useCallback(async (pageId: string): Promise<{pages: string[], databases: string[]}> => {
    try {
      console.log(`Fetching child pages for: ${pageId}`);
      
      if (!process.env.REACT_APP_NOTION_API_KEY) {
        console.error('Notion API key not configured');
        return {pages: [], databases: []};
      }
      
      const response = await fetch(`https://api.notion.com/v1/blocks/${pageId}/children`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${process.env.REACT_APP_NOTION_API_KEY}`,
          'Notion-Version': '2022-06-28',
          'Content-Type': 'application/json'
        }
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('Failed to fetch child pages:', response.status, errorText);
        return {pages: [], databases: []};
      }

      const data = await response.json();
      const childPages: string[] = [];
      const childDatabases: string[] = [];

      for (const block of data.results) {
        if (block.type === 'child_page') {
          childPages.push(block.id);
        }
        if (block.type === 'child_database') {
          childDatabases.push(block.id);
        }
      }

      return {pages: childPages, databases: childDatabases};
    } catch (error) {
      console.error('Error fetching child pages:', error);
      return {pages: [], databases: []};
    }
  }, []);

  // Get database entries using Notion API
  const getDatabaseEntries = useCallback(async (databaseId: string): Promise<string[]> => {
    try {
      console.log(`Fetching database entries for: ${databaseId}`);
      
      if (!process.env.REACT_APP_NOTION_API_KEY) {
        console.error('Notion API key not configured');
        return [];
      }
      
      const response = await fetch(`https://api.notion.com/v1/databases/${databaseId}/query`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.REACT_APP_NOTION_API_KEY}`,
          'Notion-Version': '2022-06-28',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({})
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('Failed to fetch database entries:', response.status, errorText);
        return [];
      }

      const data = await response.json();
      return data.results.map((page: any) => page.id);
    } catch (error) {
      console.error('Error fetching database entries:', error);
      return [];
    }
  }, []);

  // Search for all pages using Notion search API
  const searchAllPages = useCallback(async (): Promise<NotionPage[]> => {
    try {
      console.log('Searching for all pages in workspace...');
      console.log('API Key present:', !!process.env.REACT_APP_NOTION_API_KEY);
      
      if (!process.env.REACT_APP_NOTION_API_KEY) {
        console.error('Notion API key not configured');
        throw new Error('Notion API key is required but not configured. Please set REACT_APP_NOTION_API_KEY.');
      }
      
      const response = await fetch('https://api.notion.com/v1/search', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.REACT_APP_NOTION_API_KEY}`,
          'Notion-Version': '2022-06-28',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          filter: {
            value: 'page',
            property: 'object'
          }
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Failed to search pages:', response.status, errorText);
        console.log('Search API failed');
        return [];
      }

      const data = await response.json();
      console.log(`Found ${data.results.length} pages via search API`);
      
      const pages: NotionPage[] = [];
      
      for (const pageData of data.results) {
        try {
          // Create a basic page object from search results
          const page: NotionPage = {
            id: pageData.id,
            title: pageData.properties?.title?.title?.[0]?.text?.content || 
                   pageData.properties?.Name?.title?.[0]?.text?.content || 
                   'Untitled Page',
            url: pageData.url || `https://www.notion.so/${pageData.id}`,
            content: 'Page content will be fetched when needed...',
            lastEdited: pageData.last_edited_time || new Date().toISOString(),
            tags: []
          };
          pages.push(page);
        } catch (error) {
          console.error(`Error processing page ${pageData.id}:`, error);
        }
      }
      
      console.log(`Successfully processed ${pages.length} pages`);
      return pages;
    } catch (error) {
      console.error('Error searching pages:', error);
      return [];
    }
  }, []);

  // Recursively traverse pages and subpages
  const traversePageRecursively = useCallback(async (
    pageId: string, 
    visitedPages: Set<string>, 
    allPages: NotionPage[]
  ): Promise<void> => {
    if (visitedPages.has(pageId)) {
      return;
    }
    
    visitedPages.add(pageId);
    console.log(`Traversing page: ${pageId}`);
    
    try {
      // Get child pages and databases
      const {pages: childPages, databases: childDatabases} = await getChildPages(pageId);
      
      // Recursively traverse child pages
      for (const childPageId of childPages) {
        await traversePageRecursively(childPageId, visitedPages, allPages);
      }
      
      // Get entries from child databases and traverse them
      for (const databaseId of childDatabases) {
        const databaseEntries = await getDatabaseEntries(databaseId);
        for (const entryId of databaseEntries) {
          await traversePageRecursively(entryId, visitedPages, allPages);
        }
      }
    } catch (error) {
      console.error(`Error traversing page ${pageId}:`, error);
    }
  }, [getChildPages, getDatabaseEntries]);

  // Traverse a workspace recursively
  const _traverseWorkspace = useCallback(async (workspaceUrl: string): Promise<NotionPage[]> => {
    console.log('=== STARTING WORKSPACE TRAVERSAL ===');
    console.log('Workspace URL:', workspaceUrl);
    
    const pageId = extractPageId(workspaceUrl);
    if (!pageId) {
      throw new Error('Invalid workspace URL');
    }
    
    console.log(`Extracted page ID: ${pageId}`);
    
    // Try the search API approach first
    console.log('Trying search API approach...');
    const searchPages = await searchAllPages();
    console.log(`Search API returned ${searchPages.length} pages`);
    
    if (searchPages.length > 0) {
      console.log(`Search API found ${searchPages.length} pages - RETURNING THESE`);
      console.log('Search pages:', searchPages.map(p => ({id: p.id, title: p.title})));
      return searchPages;
    }
    
    // Fallback to recursive traversal
    console.log('Search API failed, trying recursive traversal...');
    const visitedPages = new Set<string>();
    const allPages: NotionPage[] = [];
    
    // Start with the main page
    console.log('Starting recursive traversal...');
    await traversePageRecursively(pageId, visitedPages, allPages);
    
    console.log(`Traversal complete: ${allPages.length} pages found`);
    console.log('Pages found:', allPages.map(p => ({id: p.id, title: p.title})));
    console.log('=== WORKSPACE TRAVERSAL COMPLETE ===');
    return allPages;
  }, [extractPageId, traversePageRecursively, searchAllPages]);

  // Fetch page content using Notion API
  const _fetchPageContent = useCallback(async (pageId: string): Promise<NotionPage | null> => {
    try {
      console.log(`Fetching page content: ${pageId}`);
      
      if (!process.env.REACT_APP_NOTION_API_KEY) {
        console.error('Notion API key not configured');
        return null;
      }
      
      const response = await fetch(`https://api.notion.com/v1/pages/${pageId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${process.env.REACT_APP_NOTION_API_KEY}`,
          'Notion-Version': '2022-06-28',
          'Content-Type': 'application/json'
        }
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('Failed to fetch page:', response.status, errorText);
        return null;
      }

      const pageData = await response.json();
      
      // Extract title from properties
      const titleProperty = pageData.properties?.title || pageData.properties?.Name;
      const title = titleProperty?.title?.[0]?.text?.content || 'Untitled Page';
      
      return {
        id: pageId,
        title: title,
        url: pageData.url || `https://www.notion.so/${pageId}`,
        content: 'Content fetched from Notion API',
        lastEdited: pageData.last_edited_time || new Date().toISOString(),
        tags: []
      };
      
    } catch (error) {
      console.error(`Error fetching page ${pageId}:`, error);
      return null;
    }
  }, []);

  const fetchPage = useCallback(async (pageId: string): Promise<NotionPage | null> => {
    setIsLoading(true);
    setError(null);

    try {
      console.log('Fetching Notion page:', pageId);

      // Use the backend MCP server to fetch page
      const page = await notionMCPClient.fetchPage(pageId);

      return page;

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
      setError(errorMessage);
      console.error('Error fetching Notion page:', err);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const fetchWorkspace = useCallback(async (workspaceUrl: string): Promise<NotionWorkspace | null> => {
    setIsLoading(true);
    setError(null);

    try {
      console.log('=== FETCHING NOTION WORKSPACE ===');
      console.log('Workspace URL:', workspaceUrl);

      if (!workspaceUrl) {
        throw new Error('Workspace URL is required');
      }

      // Use the backend MCP server to fetch workspace
      console.log('Fetching workspace via backend MCP server...');
      const workspace = await notionMCPClient.fetchWorkspace(workspaceUrl);

      if (!workspace) {
        throw new Error('Failed to fetch workspace from backend');
      }

      console.log(`=== WORKSPACE COMPLETE: ${workspace.totalPages} pages found ===`);
      console.log('Workspace name:', workspace.name);
      console.log('Total pages:', workspace.totalPages);
      return workspace;

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
      setError(errorMessage);
      console.error('Error fetching workspace:', err);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const searchPages = useCallback(async (query: string, workspaceUrl?: string): Promise<any[]> => {
    setIsLoading(true);
    setError(null);

    try {
      console.log('Searching pages:', query);

      // Use the backend MCP server to search pages
      const results = await notionMCPClient.searchPages(query, workspaceUrl);

      console.log(`Search complete: ${results.length} pages found`);
      return results;

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
      setError(errorMessage);
      console.error('Error searching pages:', err);
      return [];
    } finally {
      setIsLoading(false);
    }
  }, []);

  const fetchMultiplePages = useCallback(async (pageIds: string[]): Promise<NotionPage[]> => {
    const pages: NotionPage[] = [];

    for (const pageId of pageIds) {
      const page = await notionMCPClient.fetchPage(pageId);
      if (page) {
        pages.push(page);
      }
    }

    return pages;
  }, []);

  return {
    isLoading,
    error,
    searchPages,
    fetchPage,
    fetchWorkspace,
    fetchMultiplePages,
    clearError
  };
};