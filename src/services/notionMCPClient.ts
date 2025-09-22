// Notion MCP Client Service
// This service connects to the backend MCP server for Notion integration

export interface NotionPage {
  id: string;
  title: string;
  url: string;
  content: string;
  lastEdited: string;
  tags?: string[];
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

class NotionMCPClient {
  private baseUrl: string = 'http://localhost:3001/api/notion-mcp';

  constructor() {
    console.log('NotionMCPClient initialized - connecting to backend server');
  }

  async fetchWorkspace(workspaceUrl: string): Promise<NotionWorkspace | null> {
    try {
      console.log('Fetching workspace from backend:', workspaceUrl);

      const response = await fetch(`${this.baseUrl}/workspace`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ workspaceUrl }),
      });

      if (!response.ok) {
        throw new Error(`Backend error: ${response.status}`);
      }

      const data = await response.json();
      console.log(`Backend returned workspace with ${data.workspace?.totalPages || 0} pages`);

      return data.workspace;
    } catch (error) {
      console.error('Error fetching workspace from backend:', error);
      return null;
    }
  }

  async searchPages(query: string, workspaceUrl?: string): Promise<NotionPage[]> {
    try {
      console.log('Searching pages via backend:', query);

      const response = await fetch(`${this.baseUrl}/search`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ query, workspaceUrl }),
      });

      if (!response.ok) {
        throw new Error(`Backend error: ${response.status}`);
      }

      const data = await response.json();
      console.log(`Backend returned ${data.results?.length || 0} search results`);

      return data.results || [];
    } catch (error) {
      console.error('Error searching pages via backend:', error);
      return [];
    }
  }

  async fetchPage(pageId: string): Promise<NotionPage | null> {
    try {
      console.log('Fetching page from backend:', pageId);

      const response = await fetch(`${this.baseUrl}/fetch`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ pageId }),
      });

      if (!response.ok) {
        throw new Error(`Backend error: ${response.status}`);
      }

      const data = await response.json();
      return data.page;
    } catch (error) {
      console.error('Error fetching page from backend:', error);
      return null;
    }
  }

  async getWorkspaceInfo(workspaceUrl: string): Promise<any> {
    try {
      const response = await fetch(`${this.baseUrl}/workspace-info`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ workspaceUrl }),
      });

      if (!response.ok) {
        throw new Error(`Backend error: ${response.status}`);
      }

      const data = await response.json();
      return data.info;
    } catch (error) {
      console.error('Error getting workspace info:', error);
      return null;
    }
  }

  async clearCache(): Promise<void> {
    try {
      await fetch(`${this.baseUrl}/clear-cache`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      console.log('Cache cleared successfully');
    } catch (error) {
      console.error('Error clearing cache:', error);
    }
  }
}

const notionMCPClient = new NotionMCPClient();
export default notionMCPClient;