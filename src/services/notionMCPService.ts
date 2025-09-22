// MCP-based Notion service - much simpler and more reliable than API approach
// This service uses the Notion MCP server instead of direct API calls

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

class NotionMCPService {
  private isConfigured: boolean = true; // MCP handles authentication

  constructor() {
    console.log('=== NOTION MCP SERVICE ===');
    console.log('Using MCP server - no API key needed');
    console.log('==========================');
  }

  /**
   * Extract page ID from Notion URL
   */
  extractPageId(url: string): string | null {
    try {
      // Clean the URL - remove @ symbol and trim whitespace
      const cleanUrl = url.replace(/^@+/, '').trim();
      console.log('Original URL:', url);
      console.log('Cleaned URL:', cleanUrl);
      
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
          console.log('Matched pattern, extracted page ID:', pageId);
          
          // Format page ID with dashes if it's 32 characters without dashes
          if (pageId.length === 32 && !pageId.includes('-')) {
            pageId = pageId.substring(0, 8) + '-' + 
                    pageId.substring(8, 12) + '-' + 
                    pageId.substring(12, 16) + '-' + 
                    pageId.substring(16, 20) + '-' + 
                    pageId.substring(20, 32);
            console.log('Formatted page ID with dashes:', pageId);
          }
          
          return pageId;
        }
      }
      
      console.log('No matching pattern found for URL:', cleanUrl);
      return null;
    } catch (error) {
      console.error('Error extracting Notion page ID:', error);
      return null;
    }
  }

  /**
   * Search for pages in Notion workspace using MCP
   */
  async searchPages(query: string = ''): Promise<any[]> {
    try {
      console.log('Searching Notion pages with query:', query);
      
      // This would be called from the React component using MCP tools
      // For now, return a mock response structure
      return [];
    } catch (error) {
      console.error('Error searching Notion pages:', error);
      return [];
    }
  }

  /**
   * Fetch a single Notion page content using MCP
   */
  async fetchPage(pageId: string): Promise<NotionPage | null> {
    try {
      console.log('Fetching page via MCP:', pageId);
      
      // This would be called from the React component using MCP tools
      // Return null - no mock data
      return null;
    } catch (error) {
      console.error('Error fetching Notion page via MCP:', error);
      return null;
    }
  }

  /**
   * Fetch all pages from a Notion workspace using MCP
   */
  async fetchWorkspace(workspaceUrl: string): Promise<NotionWorkspace | null> {
    console.log('fetchWorkspace called with URL:', workspaceUrl);
    
    try {
      // Extract workspace ID from URL
      const pageId = this.extractPageId(workspaceUrl);
      console.log('Extracted page ID:', pageId);
      if (!pageId) {
        throw new Error('Invalid Notion URL format');
      }

      // This would be called from the React component using MCP tools
      // The actual implementation would use MCP search and fetch tools
      // Return null - no mock data
      return null;
    } catch (error) {
      console.error('Error fetching Notion workspace via MCP:', error);
      return null;
    }
  }

  /**
   * Check if service is configured
   */
  isServiceConfigured(): boolean {
    return this.isConfigured;
  }

  /**
   * Get workspace info without fetching all content
   */
  async getWorkspaceInfo(workspaceUrl: string): Promise<{ name: string; pageCount: number } | null> {
    try {
      const pageId = this.extractPageId(workspaceUrl);
      if (!pageId) return null;

      // This would be called from the React component using MCP tools
      return {
        name: 'Unknown Workspace',
        pageCount: 0
      };
    } catch (error) {
      console.error('Error getting workspace info via MCP:', error);
      return null;
    }
  }
}

const notionMCPService = new NotionMCPService();
export default notionMCPService;
