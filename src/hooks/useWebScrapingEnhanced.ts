// Enhanced Web Scraping Hook for GitBooks and Documentation Sites
// This hook provides React integration for the enhanced web scraping service

import { useState, useCallback } from 'react';
import webScrapingEnhanced from '../services/webScrapingEnhanced';
import type { ScrapedPage, ScrapedSite } from '../services/webScrapingEnhanced';

export interface UseWebScrapingEnhancedReturn {
  isLoading: boolean;
  error: string | null;
  traverseSite: (siteUrl: string) => Promise<ScrapedSite | null>;
  searchSite: (siteUrl: string, query: string) => Promise<ScrapedPage[]>;
  getSiteInfo: (siteUrl: string) => Promise<{ name: string; pageCount: number } | null>;
  clearError: () => void;
  clearCache: () => void;
}

export const useWebScrapingEnhanced = (): UseWebScrapingEnhancedReturn => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const clearCache = useCallback(() => {
    webScrapingEnhanced.clearCache();
  }, []);

  const traverseSite = useCallback(async (siteUrl: string): Promise<ScrapedSite | null> => {
    setIsLoading(true);
    setError(null);
    
    try {
      console.log('Traversing site:', siteUrl);
      
      const site = await webScrapingEnhanced.traverseSite(siteUrl);
      
      if (site) {
        console.log(`Site traversal complete: ${site.totalPages} pages found`);
        console.log('Site info:', {
          name: site.name,
          type: site.siteType,
          traversalInfo: site.traversalInfo
        });
      }
      
      return site;
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
      setError(errorMessage);
      console.error('Error traversing site:', err);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const searchSite = useCallback(async (siteUrl: string, query: string): Promise<ScrapedPage[]> => {
    setIsLoading(true);
    setError(null);
    
    try {
      console.log('Searching site:', siteUrl, 'with query:', query);
      
      const results = await webScrapingEnhanced.searchSite(siteUrl, query);
      
      console.log(`Search completed: ${results.length} results found`);
      return results;
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
      setError(errorMessage);
      console.error('Error searching site:', err);
      return [];
    } finally {
      setIsLoading(false);
    }
  }, []);

  const getSiteInfo = useCallback(async (siteUrl: string): Promise<{ name: string; pageCount: number } | null> => {
    setIsLoading(true);
    setError(null);
    
    try {
      console.log('Getting site info for:', siteUrl);
      
      const info = await webScrapingEnhanced.getSiteInfo(siteUrl);
      
      if (info) {
        console.log('Site info:', info);
      }
      
      return info;
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
      setError(errorMessage);
      console.error('Error getting site info:', err);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    isLoading,
    error,
    traverseSite,
    searchSite,
    getSiteInfo,
    clearError,
    clearCache
  };
};
