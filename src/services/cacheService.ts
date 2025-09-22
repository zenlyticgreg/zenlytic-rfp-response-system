class CacheService {
  private cacheKey = 'rfp_response_cache';
  private maxCacheSize = 1000; // Maximum number of cached responses
  private cacheExpiry = 24 * 60 * 60 * 1000; // 24 hours in milliseconds

  // Generate a cache key based on question and context
  private generateCacheKey(question: string, context: string): string {
    const combined = `${question.toLowerCase().trim()}|${context.toLowerCase().trim()}`;
    return btoa(combined).replace(/[^a-zA-Z0-9]/g, '');
  }

  // Get cached response
  getCachedResponse(question: string, context: string): any | null {
    try {
      const cache = this.getCache();
      const key = this.generateCacheKey(question, context);
      const cached = cache[key];
      
      if (cached && this.isCacheValid(cached)) {
        console.log('Cache hit for question:', question.substring(0, 50) + '...');
        return cached.data;
      }
      
      return null;
    } catch (error) {
      console.error('Error getting cached response:', error);
      return null;
    }
  }

  // Set cached response
  setCachedResponse(question: string, context: string, response: any): void {
    try {
      const cache = this.getCache();
      const key = this.generateCacheKey(question, context);
      
      cache[key] = {
        data: response,
        timestamp: Date.now(),
        question: question.substring(0, 100), // Store first 100 chars for debugging
      };
      
      // Clean up old entries if cache is too large
      this.cleanupCache(cache);
      
      localStorage.setItem(this.cacheKey, JSON.stringify(cache));
      console.log('Response cached for question:', question.substring(0, 50) + '...');
    } catch (error) {
      console.error('Error setting cached response:', error);
    }
  }

  // Get all cached responses
  getCache(): any {
    try {
      const cached = localStorage.getItem(this.cacheKey);
      return cached ? JSON.parse(cached) : {};
    } catch (error) {
      console.error('Error getting cache:', error);
      return {};
    }
  }

  // Check if cache entry is still valid
  private isCacheValid(cached: any): boolean {
    return Date.now() - cached.timestamp < this.cacheExpiry;
  }

  // Clean up old cache entries
  private cleanupCache(cache: any): void {
    const entries = Object.entries(cache);
    
    if (entries.length > this.maxCacheSize) {
      // Sort by timestamp and remove oldest entries
      const sortedEntries = entries.sort((a: any, b: any) => a[1].timestamp - b[1].timestamp);
      const toRemove = sortedEntries.slice(0, entries.length - this.maxCacheSize);
      
      toRemove.forEach(([key]) => {
        delete cache[key];
      });
    }
    
    // Remove expired entries
    Object.keys(cache).forEach(key => {
      if (!this.isCacheValid(cache[key])) {
        delete cache[key];
      }
    });
  }

  // Clear all cache
  clearCache(): void {
    try {
      localStorage.removeItem(this.cacheKey);
      console.log('Cache cleared');
    } catch (error) {
      console.error('Error clearing cache:', error);
    }
  }

  // Get cache statistics
  getCacheStats(): any {
    try {
      const cache = this.getCache();
      const entries = Object.values(cache);
      const validEntries = entries.filter((entry: any) => this.isCacheValid(entry));
      
      return {
        totalEntries: entries.length,
        validEntries: validEntries.length,
        expiredEntries: entries.length - validEntries.length,
        cacheSize: JSON.stringify(cache).length,
        oldestEntry: entries.length > 0 ? Math.min(...entries.map((e: any) => e.timestamp)) : null,
        newestEntry: entries.length > 0 ? Math.max(...entries.map((e: any) => e.timestamp)) : null
      };
    } catch (error) {
      console.error('Error getting cache stats:', error);
      return null;
    }
  }

  // Search cached responses
  searchCache(query: string): any[] {
    try {
      const cache = this.getCache();
      const results: any[] = [];
      
      Object.values(cache).forEach((entry: any) => {
        if (this.isCacheValid(entry) && 
            (entry.question.toLowerCase().includes(query.toLowerCase()) ||
             entry.data.question?.toLowerCase().includes(query.toLowerCase()) ||
             entry.data.answer?.toLowerCase().includes(query.toLowerCase()))) {
          results.push(entry.data);
        }
      });
      
      return results;
    } catch (error) {
      console.error('Error searching cache:', error);
      return [];
    }
  }
}

export default new CacheService();
