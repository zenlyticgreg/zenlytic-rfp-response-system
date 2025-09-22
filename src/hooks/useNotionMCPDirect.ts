// Direct MCP integration hook for Notion
// This hook provides direct access to MCP tools for Notion integration

import { useState, useCallback } from 'react';

export interface NotionPage {
  id: string;
  title: string;
  url: string;
  content: string;
  lastEdited: string;
  parent?: string;
  children?: NotionPage[];
}

export interface NotionWorkspace {
  id: string;
  name: string;
  url?: string;
  pages: NotionPage[];
  totalPages: number;
  lastSynced: string;
}

export interface UseNotionMCPDirectReturn {
  // State
  isLoading: boolean;
  error: string | null;
  workspaces: NotionWorkspace[];
  
  // Actions
  searchPages: (query: string) => Promise<any[]>;
  fetchPage: (pageId: string) => Promise<NotionPage | null>;
  fetchWorkspace: (workspaceUrl: string) => Promise<NotionWorkspace | null>;
  getWorkspaceInfo: (workspaceUrl: string) => Promise<{ name: string; pageCount: number } | null>;
  clearError: () => void;
}

export const useNotionMCPDirect = (): UseNotionMCPDirectReturn => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [workspaces, setWorkspaces] = useState<NotionWorkspace[]>([]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const searchPages = useCallback(async (query: string): Promise<any[]> => {
    setIsLoading(true);
    setError(null);
    
    try {
      console.log('Searching Notion pages with query:', query);
      
      // In a real implementation, this would call the MCP search tool
      // The MCP tools are available in this environment but not directly callable from React
      // This would need to be implemented through a backend service that calls MCP tools
      
      // For now, return mock data
      return [];
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
      setError(errorMessage);
      console.error('Error searching Notion pages:', err);
      return [];
    } finally {
      setIsLoading(false);
    }
  }, []);

  const fetchPage = useCallback(async (pageId: string): Promise<NotionPage | null> => {
    setIsLoading(true);
    setError(null);
    
    try {
      console.log('Fetching Notion page:', pageId);
      
      // In a real implementation, this would call the MCP fetch tool
      // This would need to be implemented through a backend service
      
      return {
        id: pageId,
        title: 'Mock Page Title',
        url: `https://www.notion.so/${pageId}`,
        content: 'Mock content - this would be fetched via MCP',
        lastEdited: new Date().toISOString()
      };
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
      console.log('Fetching Notion workspace:', workspaceUrl);
      
      // Extract page ID from URL
      const pageId = extractPageId(workspaceUrl);
      if (!pageId) {
        throw new Error('Invalid Notion URL format');
      }

      // In a real implementation, this would:
      // 1. Use MCP search to find all pages in the workspace
      // 2. Use MCP fetch to get content for each page
      // 3. Return structured workspace data
      
      const mockWorkspace: NotionWorkspace = {
        id: pageId,
        name: 'Mock Workspace',
        pages: [],
        totalPages: 0,
        lastSynced: new Date().toISOString()
      };

      // Add to workspaces list
      setWorkspaces(prev => {
        const existing = prev.find(w => w.id === pageId);
        if (existing) {
          return prev.map(w => w.id === pageId ? mockWorkspace : w);
        }
        return [...prev, mockWorkspace];
      });

      return mockWorkspace;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
      setError(errorMessage);
      console.error('Error fetching Notion workspace:', err);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const getWorkspaceInfo = useCallback(async (workspaceUrl: string): Promise<{ name: string; pageCount: number } | null> => {
    setIsLoading(true);
    setError(null);
    
    try {
      const pageId = extractPageId(workspaceUrl);
      if (!pageId) return null;

      // In a real implementation, this would use MCP tools to get workspace info
      return {
        name: 'Mock Workspace Name',
        pageCount: 0
      };
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
      setError(errorMessage);
      console.error('Error getting workspace info:', err);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    isLoading,
    error,
    workspaces,
    searchPages,
    fetchPage,
    fetchWorkspace,
    getWorkspaceInfo,
    clearError
  };
};

// Helper function to extract page ID from Notion URL
function extractPageId(url: string): string | null {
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
