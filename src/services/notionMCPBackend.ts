// Backend service for Notion MCP integration
// This service provides an interface for calling MCP tools from the frontend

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

class NotionMCPBackend {
  private baseUrl: string = 'http://localhost:3001/api/notion-mcp';

  constructor() {
    console.log('=== NOTION MCP BACKEND SERVICE ===');
    console.log('Using backend service to call MCP tools');
    console.log('====================================');
  }

  /**
   * Search for pages in Notion workspace
   */
  async searchPages(query: string): Promise<any[]> {
    try {
      const response = await fetch(`${this.baseUrl}/search`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ query })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data.results || [];
    } catch (error) {
      console.error('Error searching Notion pages:', error);
      throw error;
    }
  }

  /**
   * Fetch a specific Notion page
   */
  async fetchPage(pageId: string): Promise<NotionPage | null> {
    try {
      const response = await fetch(`${this.baseUrl}/fetch`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ pageId })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data.page || null;
    } catch (error) {
      console.error('Error fetching Notion page:', error);
      throw error;
    }
  }

  /**
   * Fetch all pages from a Notion workspace
   */
  async fetchWorkspace(workspaceUrl: string): Promise<NotionWorkspace | null> {
    try {
      const response = await fetch(`${this.baseUrl}/workspace`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ workspaceUrl })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data.workspace || null;
    } catch (error) {
      console.error('Error fetching Notion workspace:', error);
      throw error;
    }
  }

  /**
   * Get workspace info without fetching all content
   */
  async getWorkspaceInfo(workspaceUrl: string): Promise<{ name: string; pageCount: number } | null> {
    try {
      const response = await fetch(`${this.baseUrl}/workspace-info`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ workspaceUrl })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data.info || null;
    } catch (error) {
      console.error('Error getting workspace info:', error);
      throw error;
    }
  }

  /**
   * Extract page ID from Notion URL
   */
  extractPageId(url: string): string | null {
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

  /**
   * Check if service is configured
   */
  isConfigured(): boolean {
    return true; // MCP handles authentication
  }
}

const notionMCPBackend = new NotionMCPBackend();
export default notionMCPBackend;
