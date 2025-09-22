// src/services/gitbookService.ts - GitBook API Integration Service
export interface GitBookSpace {
  id: string;
  title: string;
  description?: string;
  url: string;
  lastUpdated: string;
  totalPages: number;
  pages: GitBookPage[];
  spaceType: 'space' | 'collection';
}

export interface GitBookPage {
  id: string;
  title: string;
  content: string;
  url: string;
  lastUpdated: string;
  parentId?: string;
  level: number;
  order: number;
}

export interface GitBookTraversalInfo {
  includesSubpages: boolean;
  includesCollections: boolean;
  totalPages: number;
  lastSynced: string;
}

class GitBookService {
  private apiKey: string;
  private apiBaseUrl: string;

  constructor() {
    this.apiKey = process.env.REACT_APP_GITBOOK_API_KEY || '';
    this.apiBaseUrl = 'https://api.gitbook.com/v1';
  }

  /**
   * Check if GitBook API is properly configured
   */
  isConfigured(): boolean {
    return !!this.apiKey && this.apiKey !== 'your-gitbook-api-key-here';
  }

  /**
   * Fetch a GitBook space by URL or space ID
   */
  async fetchSpace(spaceUrl: string): Promise<GitBookSpace | null> {
    try {
      // Extract space ID from URL or use as-is if it's already an ID
      const spaceId = this.extractSpaceId(spaceUrl);
      if (!spaceId) {
        throw new Error('Invalid GitBook space URL or ID');
      }

      console.log(`Fetching GitBook space: ${spaceId}`);

      // Try using our backend API first (which has working GitBook integration)
      try {
        const backendResponse = await fetch('http://localhost:3001/api/gitbooks/space', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ spaceId })
        });

        if (backendResponse.ok) {
          const data = await backendResponse.json();
          if (data.space) {
            console.log(`GitBook space loaded via backend: ${data.space.pages?.length || 0} pages found`);
            return {
              id: data.space.id,
              title: data.space.title || 'GitBook Space',
              description: data.space.description || '',
              url: data.space.url || spaceUrl,
              lastUpdated: data.space.lastUpdated || new Date().toISOString(),
              totalPages: data.space.pages?.length || 0,
              pages: data.space.pages || [],
              spaceType: 'space'
            };
          }
        }
      } catch (backendError) {
        console.warn('Backend API not available, falling back to direct GitBook API:', backendError);
      }

      // Fallback to direct GitBook API if backend is not available
      if (!this.isConfigured()) {
        throw new Error('GitBook API key not configured and backend API not available');
      }

      // Fetch space details
      const spaceResponse = await this.makeRequest(`/spaces/${spaceId}`);
      if (!spaceResponse) {
        throw new Error('Failed to fetch space details');
      }

      // Fetch all pages in the space
      const pages = await this.fetchAllPages(spaceId);

      const space: GitBookSpace = {
        id: spaceResponse.id,
        title: spaceResponse.title,
        description: spaceResponse.description,
        url: spaceResponse.urls?.public || spaceUrl,
        lastUpdated: spaceResponse.updatedAt || new Date().toISOString(),
        totalPages: pages.length,
        pages: pages,
        spaceType: spaceResponse.type || 'space'
      };

      console.log(`GitBook space loaded: ${space.totalPages} pages found`);
      return space;

    } catch (error) {
      console.error('Error fetching GitBook space:', error);
      throw error;
    }
  }

  /**
   * Fetch all pages from a GitBook space
   */
  private async fetchAllPages(spaceId: string): Promise<GitBookPage[]> {
    const allPages: GitBookPage[] = [];
    let nextPageUrl: string | null = `/spaces/${spaceId}/pages`;

    while (nextPageUrl) {
      try {
        const response: any = await this.makeRequest(nextPageUrl);
        if (!response || !response.items) {
          break;
        }

        // Process each page
        for (const pageData of response.items) {
          const pageContent = await this.fetchPageContent(spaceId, pageData.id);
          
          const page: GitBookPage = {
            id: pageData.id,
            title: pageData.title,
            content: pageContent,
            url: pageData.urls?.public || `https://docs.gitbook.com/${spaceId}/${pageData.id}`,
            lastUpdated: pageData.updatedAt || new Date().toISOString(),
            parentId: pageData.parentId,
            level: this.calculatePageLevel(pageData),
            order: pageData.order || 0
          };

          allPages.push(page);
        }

        // Check for next page
        nextPageUrl = response.next ? response.next.replace(this.apiBaseUrl, '') : null;

      } catch (error) {
        console.error('Error fetching pages batch:', error);
        break;
      }
    }

    return allPages;
  }

  /**
   * Fetch content for a specific page
   */
  private async fetchPageContent(spaceId: string, pageId: string): Promise<string> {
    try {
      const response = await this.makeRequest(`/spaces/${spaceId}/pages/${pageId}/content`);
      if (!response) {
        return '';
      }

      // Extract text content from GitBook's content structure
      return this.extractTextFromContent(response);
    } catch (error) {
      console.error(`Error fetching page content for ${pageId}:`, error);
      return '';
    }
  }

  /**
   * Extract text content from GitBook's content structure
   */
  private extractTextFromContent(content: any): string {
    if (!content) return '';

    // Handle different content types
    if (typeof content === 'string') {
      return content;
    }

    if (content.blocks) {
      return this.extractTextFromBlocks(content.blocks);
    }

    if (content.content) {
      return this.extractTextFromBlocks(content.content);
    }

    return JSON.stringify(content);
  }

  /**
   * Extract text from GitBook blocks
   */
  private extractTextFromBlocks(blocks: any[]): string {
    if (!Array.isArray(blocks)) return '';

    return blocks.map(block => {
      switch (block.type) {
        case 'paragraph':
          return this.extractTextFromBlocks(block.content || []);
        
        case 'text':
          return block.text || '';
        
        case 'heading':
          const level = block.attrs?.level || 1;
          const headingText = this.extractTextFromBlocks(block.content || []);
          return `${'#'.repeat(level)} ${headingText}`;
        
        case 'list':
          return this.extractTextFromBlocks(block.content || []);
        
        case 'listItem':
          const itemText = this.extractTextFromBlocks(block.content || []);
          return `- ${itemText}`;
        
        case 'codeBlock':
          const codeText = this.extractTextFromBlocks(block.content || []);
          return `\`\`\`\n${codeText}\n\`\`\``;
        
        case 'blockquote':
          const quoteText = this.extractTextFromBlocks(block.content || []);
          return `> ${quoteText}`;
        
        default:
          if (block.content) {
            return this.extractTextFromBlocks(block.content);
          }
          return '';
      }
    }).join('\n');
  }

  /**
   * Calculate page level based on hierarchy
   */
  private calculatePageLevel(pageData: any): number {
    if (!pageData.parentId) return 0;
    
    // This is a simplified calculation
    // In a real implementation, you'd traverse the parent hierarchy
    return 1;
  }

  /**
   * Extract space ID from GitBook URL
   */
  private extractSpaceId(spaceUrl: string): string | null {
    // Handle custom domain mapping for known sites
    const customDomainMappings: Record<string, string> = {
      'https://docs.zenlytic.com': 'T9EV2yuH6oO9jfgfgYUW', // Zenlytic Docs main space
      'docs.zenlytic.com': 'T9EV2yuH6oO9jfgfgYUW'
    };

    // Check for custom domain mappings first
    const cleanUrl = spaceUrl.replace(/\/$/, ''); // Remove trailing slash
    if (customDomainMappings[cleanUrl] || customDomainMappings[spaceUrl]) {
      return customDomainMappings[cleanUrl] || customDomainMappings[spaceUrl];
    }

    // Handle different GitBook URL formats
    const patterns = [
      /gitbook\.io\/([^/]+)/,
      /gitbook\.com\/space\/([^/]+)/,
      /docs\.gitbook\.com\/([^/]+)/,
      /app\.gitbook\.com\/s\/([^/]+)/,
      /([a-zA-Z0-9]{22})/, // GitBook space ID format (22 chars)
      /^([a-zA-Z0-9_-]+)$/ // Direct space ID
    ];

    for (const pattern of patterns) {
      const match = spaceUrl.match(pattern);
      if (match) {
        return match[1];
      }
    }

    return null;
  }

  /**
   * Search content across a GitBook space
   */
  async searchSpace(spaceId: string, query: string): Promise<GitBookPage[]> {
    try {
      if (!this.isConfigured()) {
        throw new Error('GitBook API key not configured');
      }

      const response = await this.makeRequest(`/spaces/${spaceId}/search`, {
        method: 'POST',
        body: JSON.stringify({
          query: query,
          limit: 50
        })
      });

      if (!response || !response.items) {
        return [];
      }

      // Convert search results to page format
      return response.items.map((item: any) => ({
        id: item.id,
        title: item.title,
        content: item.content || '',
        url: item.url || '',
        lastUpdated: item.updatedAt || new Date().toISOString(),
        level: 0,
        order: 0
      }));

    } catch (error) {
      console.error('Error searching GitBook space:', error);
      return [];
    }
  }

  /**
   * Make authenticated request to GitBook API
   */
  private async makeRequest(endpoint: string, options: RequestInit = {}): Promise<any> {
    const url = `${this.apiBaseUrl}${endpoint}`;
    
    const response = await fetch(url, {
      ...options,
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        ...options.headers
      }
    });

    if (!response.ok) {
      throw new Error(`GitBook API Error: ${response.status} ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * Get space information without full content
   */
  async getSpaceInfo(spaceId: string): Promise<Partial<GitBookSpace> | null> {
    try {
      if (!this.isConfigured()) {
        throw new Error('GitBook API key not configured');
      }

      const response = await this.makeRequest(`/spaces/${spaceId}`);
      if (!response) {
        return null;
      }

      return {
        id: response.id,
        title: response.title,
        description: response.description,
        url: response.urls?.public || '',
        lastUpdated: response.updatedAt || new Date().toISOString(),
        spaceType: response.type || 'space'
      };

    } catch (error) {
      console.error('Error fetching space info:', error);
      return null;
    }
  }

  /**
   * Validate GitBook API connection
   */
  async validateConnection(): Promise<boolean> {
    try {
      if (!this.isConfigured()) {
        return false;
      }

      await this.makeRequest('/user');
      return true;
    } catch (error) {
      console.error('GitBook API validation failed:', error);
      return false;
    }
  }
}

const gitbookService = new GitBookService();
export default gitbookService;
