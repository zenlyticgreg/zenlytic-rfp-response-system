// Note: We'll use direct fetch calls through a proxy server instead of the Notion SDK
// due to CORS restrictions in browser environments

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

class NotionService {
  private apiKey: string | undefined;
  private proxyUrl: string = 'http://localhost:3001/api/notion';

  constructor() {
    this.apiKey = process.env.REACT_APP_NOTION_API_KEY;
    console.log('=== NOTION SERVICE DEBUG ===');
    console.log('Environment check:');
    console.log('- NODE_ENV:', process.env.NODE_ENV);
    console.log('- All REACT_APP_ vars:', Object.keys(process.env).filter(key => key.startsWith('REACT_APP_')));
    console.log('- API Key loaded:', !!this.apiKey);
    console.log('- API Key length:', this.apiKey ? this.apiKey.length : 0);
    console.log('- API Key prefix:', this.apiKey ? this.apiKey.substring(0, 10) : 'none');
    console.log('- Proxy URL:', this.proxyUrl);
    console.log('============================');
    
    if (!this.apiKey) {
      console.error('Notion API key not found in environment variables');
      console.error('Available env vars:', Object.keys(process.env));
    }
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
   * Fetch a single Notion page content
   */
  async fetchPage(pageId: string): Promise<NotionPage | null> {
    if (!this.apiKey) {
      throw new Error('Notion API key not configured');
    }

    try {
      console.log('Fetching page:', pageId);
      
      // Get page properties
      const pageResponse = await fetch(`${this.proxyUrl}/v1/pages/${pageId}`, {
        method: 'GET',
        headers: {
          'Notion-Version': '2022-06-28',
          'Content-Type': 'application/json'
        }
      });

      if (!pageResponse.ok) {
        throw new Error(`Failed to fetch page: ${pageResponse.status} ${pageResponse.statusText}`);
      }

      const page = await pageResponse.json();
      
      // Get page content (blocks)
      const blocksResponse = await fetch(`${this.proxyUrl}/v1/blocks/${pageId}/children?page_size=100`, {
        method: 'GET',
        headers: {
          'Notion-Version': '2022-06-28',
          'Content-Type': 'application/json'
        }
      });

      if (!blocksResponse.ok) {
        throw new Error(`Failed to fetch blocks: ${blocksResponse.status} ${blocksResponse.statusText}`);
      }

      const blocks = await blocksResponse.json();

      // Extract title from page properties
      let title = 'Untitled';
      if ('properties' in page) {
        const titleProperty = page.properties.title || page.properties.Name;
        if (titleProperty && 'title' in titleProperty && titleProperty.title.length > 0) {
          title = titleProperty.title[0].plain_text;
        }
      }

      // Extract content from blocks
      const content = this.extractContentFromBlocks(blocks.results);

      return {
        id: pageId,
        title,
        url: `https://www.notion.so/${pageId}`,
        content,
        lastEdited: 'last_edited_time' in page ? page.last_edited_time : new Date().toISOString()
      };
    } catch (error) {
      console.error('Error fetching Notion page:', error);
      console.error('Error type:', error instanceof Error ? error.constructor.name : typeof error);
      console.error('Error message:', error instanceof Error ? error.message : String(error));
      return null;
    }
  }

  /**
   * Fetch all pages from a Notion workspace
   */
  async fetchWorkspace(workspaceUrl: string): Promise<NotionWorkspace | null> {
    console.log('fetchWorkspace called with URL:', workspaceUrl);
    console.log('API key available:', !!this.apiKey);
    
    if (!this.apiKey) {
      console.error('Notion API key not configured');
      throw new Error('Notion API key not configured');
    }

    try {
      // Extract workspace ID from URL
      const pageId = this.extractPageId(workspaceUrl);
      console.log('Extracted page ID:', pageId);
      if (!pageId) {
        throw new Error('Invalid Notion URL format');
      }

      // Start with the main page
      console.log('Fetching main page...');
      const mainPage = await this.fetchPage(pageId);
      console.log('Main page fetched:', !!mainPage);
      if (!mainPage) {
        throw new Error('Could not fetch main page');
      }

      // Get all pages in the workspace using search API
      console.log('Searching for all pages...');
      const searchResponse = await fetch(`${this.proxyUrl}/v1/search`, {
        method: 'POST',
        headers: {
          'Notion-Version': '2022-06-28',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          query: '',
          filter: {
            property: 'object',
            value: 'page'
          },
          page_size: 100
        })
      });

      if (!searchResponse.ok) {
        throw new Error(`Failed to search pages: ${searchResponse.status} ${searchResponse.statusText}`);
      }

      const searchResult = await searchResponse.json();
      const allPages = searchResult.results || [];

      const pages: NotionPage[] = [mainPage];
      
      // Process each page
      for (const page of allPages) {
        if ('id' in page && page.id !== pageId) {
          const pageContent = await this.fetchPage(page.id);
          if (pageContent) {
            pages.push(pageContent);
          }
        }
      }

      return {
        id: pageId,
        name: mainPage.title,
        pages,
        totalPages: pages.length,
        lastSynced: new Date().toISOString()
      };
    } catch (error) {
      console.error('Error fetching Notion workspace:', error);
      console.error('Error details:', {
        message: error instanceof Error ? error.message : 'Unknown error',
        name: error instanceof Error ? error.name : 'Unknown',
        stack: error instanceof Error ? error.stack : 'No stack trace'
      });
      return null;
    }
  }

  /**
   * Extract text content from Notion blocks
   */
  private extractContentFromBlocks(blocks: any[]): string {
    let content = '';

    for (const block of blocks) {
      if (block.type === 'paragraph' && block.paragraph.rich_text) {
        content += this.extractRichText(block.paragraph.rich_text) + '\n\n';
      } else if (block.type === 'heading_1' && block.heading_1.rich_text) {
        content += '# ' + this.extractRichText(block.heading_1.rich_text) + '\n\n';
      } else if (block.type === 'heading_2' && block.heading_2.rich_text) {
        content += '## ' + this.extractRichText(block.heading_2.rich_text) + '\n\n';
      } else if (block.type === 'heading_3' && block.heading_3.rich_text) {
        content += '### ' + this.extractRichText(block.heading_3.rich_text) + '\n\n';
      } else if (block.type === 'bulleted_list_item' && block.bulleted_list_item.rich_text) {
        content += '• ' + this.extractRichText(block.bulleted_list_item.rich_text) + '\n';
      } else if (block.type === 'numbered_list_item' && block.numbered_list_item.rich_text) {
        content += '1. ' + this.extractRichText(block.numbered_list_item.rich_text) + '\n';
      } else if (block.type === 'code' && block.code.rich_text) {
        content += '```' + block.code.language + '\n' + this.extractRichText(block.code.rich_text) + '\n```\n\n';
      } else if (block.type === 'quote' && block.quote.rich_text) {
        content += '> ' + this.extractRichText(block.quote.rich_text) + '\n\n';
      }
    }

    return content.trim();
  }

  /**
   * Extract text from Notion rich text array
   */
  private extractRichText(richText: any[]): string {
    return richText.map(text => text.plain_text).join('');
  }

  /**
   * Check if API key is configured
   */
  isConfigured(): boolean {
    return !!this.apiKey;
  }

  /**
   * Get workspace info without fetching all content
   */
  async getWorkspaceInfo(workspaceUrl: string): Promise<{ name: string; pageCount: number } | null> {
    if (!this.apiKey) {
      return null;
    }

    try {
      const pageId = this.extractPageId(workspaceUrl);
      if (!pageId) return null;

      // Get page info
      const pageResponse = await fetch(`${this.proxyUrl}/v1/pages/${pageId}`, {
        method: 'GET',
        headers: {
          'Notion-Version': '2022-06-28',
          'Content-Type': 'application/json'
        }
      });

      if (!pageResponse.ok) {
        throw new Error(`Failed to fetch page: ${pageResponse.status} ${pageResponse.statusText}`);
      }

      const page = await pageResponse.json();
      let title = 'Untitled';
      
      if ('properties' in page) {
        const titleProperty = page.properties.title || page.properties.Name;
        if (titleProperty && 'title' in titleProperty && titleProperty.title.length > 0) {
          title = titleProperty.title[0].plain_text;
        }
      }

      // Get page count
      const searchResponse = await fetch(`${this.proxyUrl}/v1/search`, {
        method: 'POST',
        headers: {
          'Notion-Version': '2022-06-28',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          query: '',
          filter: {
            property: 'object',
            value: 'page'
          },
          page_size: 1
        })
      });

      if (!searchResponse.ok) {
        throw new Error(`Failed to search pages: ${searchResponse.status} ${searchResponse.statusText}`);
      }

      const searchResults = await searchResponse.json();

      return {
        name: title,
        pageCount: searchResults.results.length
      };
    } catch (error) {
      console.error('Error getting workspace info:', error);
      return null;
    }
  }
}

const notionService = new NotionService();
export default notionService;
