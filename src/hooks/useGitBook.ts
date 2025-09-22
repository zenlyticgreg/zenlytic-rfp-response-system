// src/hooks/useGitBook.ts - React hook for GitBook integration
import { useState, useCallback } from 'react';
import gitbookService, { GitBookSpace, GitBookPage } from '../services/gitbookService';

export interface GitBookTraversalInfo {
  includesSubpages: boolean;
  includesCollections: boolean;
  totalPages: number;
  lastSynced: string;
}

export interface GitBookWorkspace extends GitBookSpace {
  lastSynced: string;
  traversalInfo: GitBookTraversalInfo;
}

export const useGitBook = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const fetchSpace = useCallback(async (spaceUrl: string): Promise<GitBookWorkspace | null> => {
    setIsLoading(true);
    setError(null);

    try {
      console.log(`Fetching GitBook space: ${spaceUrl}`);
      
      const space = await gitbookService.fetchSpace(spaceUrl);
      if (!space) {
        throw new Error('Failed to fetch GitBook space');
      }

      // Create workspace with additional metadata
      const workspace: GitBookWorkspace = {
        ...space,
        lastSynced: new Date().toISOString(),
        traversalInfo: {
          includesSubpages: true, // GitBook API includes all pages
          includesCollections: space.spaceType === 'collection',
          totalPages: space.totalPages,
          lastSynced: new Date().toISOString()
        }
      };

      console.log(`GitBook workspace loaded: ${workspace.totalPages} pages found`);
      return workspace;

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch GitBook space';
      console.error('Error fetching GitBook space:', error);
      setError(errorMessage);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const searchSpace = useCallback(async (spaceId: string, query: string): Promise<GitBookPage[]> => {
    setIsLoading(true);
    setError(null);

    try {
      console.log(`Searching GitBook space ${spaceId} for: ${query}`);
      
      const results = await gitbookService.searchSpace(spaceId, query);
      console.log(`Found ${results.length} search results`);
      
      return results;

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to search GitBook space';
      console.error('Error searching GitBook space:', error);
      setError(errorMessage);
      return [];
    } finally {
      setIsLoading(false);
    }
  }, []);

  const getSpaceInfo = useCallback(async (spaceId: string): Promise<Partial<GitBookSpace> | null> => {
    setIsLoading(true);
    setError(null);

    try {
      console.log(`Getting GitBook space info: ${spaceId}`);
      
      const info = await gitbookService.getSpaceInfo(spaceId);
      return info;

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to get GitBook space info';
      console.error('Error getting GitBook space info:', error);
      setError(errorMessage);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const validateConnection = useCallback(async (): Promise<boolean> => {
    setIsLoading(true);
    setError(null);

    try {
      console.log('Validating GitBook API connection');
      
      const isValid = await gitbookService.validateConnection();
      if (!isValid) {
        setError('GitBook API connection failed. Please check your API key.');
      }
      
      return isValid;

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to validate GitBook connection';
      console.error('Error validating GitBook connection:', error);
      setError(errorMessage);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const isConfigured = useCallback((): boolean => {
    return gitbookService.isConfigured();
  }, []);

  return {
    isLoading,
    error,
    clearError,
    fetchSpace,
    searchSpace,
    getSpaceInfo,
    validateConnection,
    isConfigured
  };
};

export default useGitBook;
