// Enhanced Web Scraping Service for GitBooks and Documentation Sites
// This service can traverse entire documentation sites and capture all content

import axios from 'axios';
import * as cheerio from 'cheerio';

export interface ScrapedPage {
  id: string;
  title: string;
  url: string;
  content: string;
  lastScraped: string;
  tags?: string[];
  parent?: {
    id: string;
    title: string;
    url: string;
  };
  children?: ScrapedPage[];
  section?: string;
  subsection?: string;
}

export interface ScrapedSite {
  id: string;
  name: string;
  baseUrl: string;
  pages: ScrapedPage[];
  totalPages: number;
  lastSynced: string;
  siteType: 'gitbooks' | 'documentation' | 'general';
  traversalInfo: {
    method: string;
    depth: string;
    includesSubpages: boolean;
    includesNavigation: boolean;
  };
}

class WebScrapingEnhanced {
  private pageCache = new Map<string, ScrapedPage>();
  private siteCache = new Map<string, ScrapedSite>();
  private visitedUrls = new Set<string>();

  constructor() {
    console.log('Enhanced Web Scraping Service initialized');
  }

  /**
   * Determine the site type based on URL
   */
  private detectSiteType(url: string): 'gitbooks' | 'documentation' | 'general' {
    if (url.includes('gitbook.io') || url.includes('docs.') || url.includes('/docs/')) {
      return 'documentation';
    }
    if (url.includes('gitbook.com')) {
      return 'gitbooks';
    }
    return 'general';
  }

  /**
   * Extract base URL from full URL
   */
  private extractBaseUrl(url: string): string {
    try {
      const urlObj = new URL(url);
      return `${urlObj.protocol}//${urlObj.host}`;
    } catch (error) {
      console.error('Error extracting base URL:', error);
      return url;
    }
  }

  /**
   * Generate a unique ID for a page
   */
  private generatePageId(url: string): string {
    return url.replace(/[^a-zA-Z0-9]/g, '_').substring(0, 50);
  }

  /**
   * Scrape a single page
   */
  private async scrapePage(url: string): Promise<ScrapedPage | null> {
    try {
      console.log(`Scraping page: ${url}`);
      
      // Check cache first
      const pageId = this.generatePageId(url);
      if (this.pageCache.has(pageId)) {
        console.log('Returning cached page');
        return this.pageCache.get(pageId) || null;
      }

      // Fetch the page
      const response = await axios.get(url, {
        timeout: 10000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        }
      });

      const $ = cheerio.load(response.data);
      
      // Extract title
      let title = $('title').text() || $('h1').first().text() || 'Untitled Page';
      title = title.trim();

      // Extract main content
      let content = '';
      
      // Try different selectors based on site type
      const contentSelectors = [
        'main', 
        '.content', 
        '.main-content', 
        '.documentation', 
        '.markdown-body',
        '.gitbook-content',
        '.page-content',
        'article',
        '.post-content',
        '#content'
      ];

      for (const selector of contentSelectors) {
        const element = $(selector);
        if (element.length > 0) {
          content = element.text().trim();
          break;
        }
      }

      // Fallback to body if no content found
      if (!content) {
        content = $('body').text().trim();
      }

      // Clean up content
      content = content.replace(/\s+/g, ' ').trim();

      const page: ScrapedPage = {
        id: pageId,
        title,
        url,
        content,
        lastScraped: new Date().toISOString(),
        tags: this.extractTags($, url)
      };

      // Cache the page
      this.pageCache.set(pageId, page);
      
      console.log(`Successfully scraped page: ${title}`);
      return page;

    } catch (error) {
      console.error(`Error scraping page ${url}:`, error);
      return null;
    }
  }

  /**
   * Extract tags and metadata from the page
   */
  private extractTags($: cheerio.CheerioAPI, url: string): string[] {
    const tags: string[] = [];
    
    // Extract from meta tags
    $('meta[name="keywords"]').each((_, el) => {
      const content = $(el).attr('content');
      if (content) {
        tags.push(...content.split(',').map(tag => tag.trim()));
      }
    });

    // Extract from breadcrumbs
    $('.breadcrumb a, .breadcrumbs a, nav a').each((_, el) => {
      const text = $(el).text().trim();
      if (text && text.length > 0) {
        tags.push(text);
      }
    });

    // Add URL-based tags
    const pathParts = new URL(url).pathname.split('/').filter(part => part.length > 0);
    tags.push(...pathParts);

    return Array.from(new Set(tags)); // Remove duplicates
  }

  /**
   * Find all links on a page
   */
  private extractLinks($: cheerio.CheerioAPI, baseUrl: string): string[] {
    const links: string[] = [];
    
    $('a[href]').each((_, el) => {
      const href = $(el).attr('href');
      if (href) {
        try {
          // Convert relative URLs to absolute
          const absoluteUrl = new URL(href, baseUrl).href;
          
          // Only include links from the same domain
          if (absoluteUrl.startsWith(baseUrl)) {
            links.push(absoluteUrl);
          }
        } catch (error) {
          // Skip invalid URLs
        }
      }
    });

    return Array.from(new Set(links)); // Remove duplicates
  }

  /**
   * Traverse a GitBooks or documentation site
   */
  async traverseSite(siteUrl: string): Promise<ScrapedSite | null> {
    try {
      console.log(`Starting site traversal for: ${siteUrl}`);
      
      const baseUrl = this.extractBaseUrl(siteUrl);
      const siteType = this.detectSiteType(siteUrl);
      
      // Clear visited URLs for this traversal
      this.visitedUrls.clear();
      
      const allPages: ScrapedPage[] = [];
      
      // Start with the main page
      await this.traversePageRecursively(siteUrl, baseUrl, allPages);
      
      // Get site name from the main page
      const mainPage = await this.scrapePage(siteUrl);
      const siteName = mainPage?.title || new URL(siteUrl).hostname;
      
      const site: ScrapedSite = {
        id: this.generatePageId(siteUrl),
        name: siteName,
        baseUrl,
        pages: allPages,
        totalPages: allPages.length,
        lastSynced: new Date().toISOString(),
        siteType,
        traversalInfo: {
          method: 'recursive_web_scraping',
          depth: 'unlimited',
          includesSubpages: true,
          includesNavigation: true
        }
      };
      
      // Cache the site
      this.siteCache.set(siteUrl, site);
      
      console.log(`Site traversal complete: ${allPages.length} pages found`);
      return site;
      
    } catch (error) {
      console.error('Error traversing site:', error);
      return null;
    }
  }

  /**
   * Recursively traverse pages starting from a URL
   */
  private async traversePageRecursively(url: string, baseUrl: string, allPages: ScrapedPage[]): Promise<void> {
    // Avoid infinite loops
    if (this.visitedUrls.has(url)) {
      return;
    }
    
    this.visitedUrls.add(url);
    console.log(`Traversing page: ${url}`);
    
    try {
      // Scrape the current page
      const page = await this.scrapePage(url);
      if (page) {
        allPages.push(page);
        
        // Get the page content to find links
        const response = await axios.get(url, {
          timeout: 10000,
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
          }
        });
        
        const $ = cheerio.load(response.data);
        const links = this.extractLinks($, baseUrl);
        
        // Recursively traverse each linked page
        for (const link of links) {
          // Only traverse documentation-related links
          if (this.isDocumentationLink(link, baseUrl)) {
            await this.traversePageRecursively(link, baseUrl, allPages);
          }
        }
      }
    } catch (error) {
      console.error(`Error traversing page ${url}:`, error);
    }
  }

  /**
   * Check if a link is likely a documentation page
   */
  private isDocumentationLink(url: string, baseUrl: string): boolean {
    // Skip non-HTML files
    const skipExtensions = ['.pdf', '.jpg', '.png', '.gif', '.css', '.js', '.zip', '.tar', '.gz'];
    if (skipExtensions.some(ext => url.toLowerCase().endsWith(ext))) {
      return false;
    }
    
    // Skip common non-content URLs
    const skipPatterns = [
      '/search',
      '/login',
      '/signup',
      '/register',
      '/api/',
      '/admin/',
      '/assets/',
      '/static/',
      '/images/',
      '/css/',
      '/js/',
      '#',
      'javascript:void(0)',
      'mailto:',
      'tel:'
    ];
    
    if (skipPatterns.some(pattern => url.includes(pattern))) {
      return false;
    }
    
    // Only include links from the same domain
    if (!url.startsWith(baseUrl)) {
      return false;
    }
    
    return true;
  }

  /**
   * Search across all scraped content
   */
  async searchSite(siteUrl: string, query: string): Promise<ScrapedPage[]> {
    try {
      // Get the site from cache or traverse it
      let site = this.siteCache.get(siteUrl);
      if (!site) {
        site = await this.traverseSite(siteUrl) || undefined;
      }
      
      if (!site) {
        return [];
      }
      
      // Filter pages based on query
      const queryLower = query.toLowerCase();
      return site.pages.filter(page => 
        page.title.toLowerCase().includes(queryLower) ||
        page.content.toLowerCase().includes(queryLower) ||
        (page.tags && page.tags.some(tag => tag.toLowerCase().includes(queryLower)))
      );
      
    } catch (error) {
      console.error('Error searching site:', error);
      return [];
    }
  }

  /**
   * Get site info without full traversal
   */
  async getSiteInfo(siteUrl: string): Promise<{ name: string; pageCount: number } | null> {
    try {
      const mainPage = await this.scrapePage(siteUrl);
      if (!mainPage) {
        return null;
      }
      
      // Quick traversal to get page count
      const site = await this.traverseSite(siteUrl);
      
      return {
        name: mainPage.title,
        pageCount: site?.totalPages || 0
      };
      
    } catch (error) {
      console.error('Error getting site info:', error);
      return null;
    }
  }

  /**
   * Clear caches
   */
  clearCache(): void {
    this.pageCache.clear();
    this.siteCache.clear();
    this.visitedUrls.clear();
    console.log('Web scraping caches cleared');
  }
}

export default new WebScrapingEnhanced();
