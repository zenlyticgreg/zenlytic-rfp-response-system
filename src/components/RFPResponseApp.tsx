// src/components/RFPResponseApp.tsx - Enhanced with Citation Display
import React, { useState, useRef, useEffect } from 'react';
import { 
  FileText, Globe, Send, 
  X, Copy, Check, Shield, Database, 
  FileSpreadsheet, AlertCircle, CheckCircle,
  BookOpen, Info
} from 'lucide-react';
import claudeService from '../services/claudeService';
import { useNotionMCPReal } from '../hooks/useNotionMCPReal';
import type { NotionWorkspace } from '../hooks/useNotionMCPReal';
import { useWebScrapingEnhanced } from '../hooks/useWebScrapingEnhanced';
import type { ScrapedSite } from '../services/webScrapingEnhanced';
import { useGitBook } from '../hooks/useGitBook';
import type { GitBookWorkspace } from '../hooks/useGitBook';

interface SourceFile {
  id: number;
  name: string;
  uploadDate: string;
  type: 'excel' | 'csv' | 'pdf' | 'document';
  content: any;
  rowCount?: number;
  sheetCount?: number;
  pageCount?: number;
}

interface SourceWebsite {
  id: number;
  url: string;
  addedDate: string;
}

interface SourceInternalDoc {
  id: number;
  url: string;
  type: string;
  addedDate: string;
}

interface Citation {
  number: number;
  document: string;
  reference: string;
  sourceFile?: string | null;
  verified: boolean;
}

interface RFPResponse {
  id: number;
  question: string;
  answer: string;
  formattedAnswer?: string;
  citations?: Citation[];
  category: string;
  timestamp: string;
  sources: {
    files: number;
    websites: number;
    internalDocs: number;
  };
}

const RFPResponseApp = () => {
  const [currentQuestion, setCurrentQuestion] = useState('');
  const [responses, setResponses] = useState<RFPResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [sources, setSources] = useState<{
    files: SourceFile[];
    websites: SourceWebsite[];
    internalDocs: SourceInternalDoc[];
  }>({
    files: [],
    websites: [],
    internalDocs: []
  });
  const [newUrl, setNewUrl] = useState('');
  const [showUrlInput, setShowUrlInput] = useState(false);
  // localStorage persistence functions
  const saveToLocalStorage = (key: string, data: any) => {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch (error) {
      console.error('Error saving to localStorage:', error);
    }
  };

  const loadFromLocalStorage = (key: string, defaultValue: any) => {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : defaultValue;
    } catch (error) {
      console.error('Error loading from localStorage:', error);
      return defaultValue;
    }
  };

  // Initialize state with localStorage persistence
  const [notionWorkspaces, setNotionWorkspaces] = useState<NotionWorkspace[]>(() => 
    loadFromLocalStorage('notionWorkspaces', [])
  );
  const [notionUrl, setNotionUrl] = useState('');
  const [showNotionInput, setShowNotionInput] = useState(false);
  
  // Web scraping state
  const [scrapedSites, setScrapedSites] = useState<ScrapedSite[]>(() => 
    loadFromLocalStorage('scrapedSites', [])
  );
  const [webScrapingUrl, setWebScrapingUrl] = useState('');
  const [showWebScrapingInput, setShowWebScrapingInput] = useState(false);
  
  // GitBook state
  const [gitbookWorkspaces, setGitbookWorkspaces] = useState<GitBookWorkspace[]>(() => 
    loadFromLocalStorage('gitbookWorkspaces', [])
  );
  const [gitbookUrl, setGitbookUrl] = useState('');
  const [showGitbookInput, setShowGitbookInput] = useState(false);

  // Save to localStorage whenever state changes
  useEffect(() => {
    saveToLocalStorage('notionWorkspaces', notionWorkspaces);
  }, [notionWorkspaces]);

  useEffect(() => {
    saveToLocalStorage('scrapedSites', scrapedSites);
  }, [scrapedSites]);

  useEffect(() => {
    saveToLocalStorage('gitbookWorkspaces', gitbookWorkspaces);
  }, [gitbookWorkspaces]);

  // Auto-load default Notion workspace on mount
  useEffect(() => {
    const loadDefaultNotionWorkspace = async () => {
      if (notionWorkspaces.length === 0) {
        try {
          // Try to load the default workspace from the backend
          const response = await fetch('http://localhost:3001/api/notion-mcp/teams', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({})
          });
          
          if (response.ok) {
            const data = await response.json();
            if (data.teams && data.teams.length > 0) {
              const defaultTeam = data.teams[0];
              // Create workspace object from live backend data
              const workspace: NotionWorkspace = {
                id: defaultTeam.id,
                name: defaultTeam.name,
                url: defaultTeam.url,
                totalPages: defaultTeam.pageCount,
                pages: [], // Will be populated when needed
                lastSynced: new Date().toISOString(),
                traversalInfo: {
                  method: 'auto-load',
                  depth: 'full',
                  includesSubpages: true,
                  includesDatabases: true
                }
              };
              
              setNotionWorkspaces([workspace]);
              console.log('Auto-loaded default Notion workspace:', workspace.name);
            }
          }
        } catch (error) {
          console.log('Could not auto-load default Notion workspace:', error);
        }
      }
    };

    loadDefaultNotionWorkspace();
  }, [notionWorkspaces.length]);
  
  // Enhanced MCP hook for full page traversal
  const {
    isLoading: notionLoading,
    error: _notionError,
    fetchWorkspace,
    clearError: clearNotionError
  } = useNotionMCPReal();

  // Enhanced web scraping hook for GitBooks and documentation sites
  const {
    isLoading: webScrapingLoading,
    traverseSite,
    clearError: clearWebScrapingError
  } = useWebScrapingEnhanced();

  // GitBook hook for API integration
  const {
    isLoading: gitbookLoading,
    fetchSpace: fetchGitbookSpace,
    isConfigured: isGitbookConfigured,
    clearError: clearGitbookError
  } = useGitBook();
  const [copied, setCopied] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [expandedResponse, setExpandedResponse] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    
    for (const file of files) {
      try {
        const processedFile = await claudeService.processFileWithContent(file);
        setSources(prev => ({
          ...prev,
          files: [...prev.files, processedFile as SourceFile]
        }));
        showNotification(`Successfully uploaded ${file.name}`, 'success');
      } catch (error) {
        console.error(`Error processing ${file.name}:`, error);
        showNotification(`Error processing ${file.name}`, 'error');
      }
    }
  };

  const showNotification = (message: string, type: 'success' | 'error') => {
    const notification = document.createElement('div');
    notification.className = `fixed top-4 right-4 px-4 py-2 rounded-lg text-white ${
      type === 'success' ? 'bg-green-500' : 'bg-red-500'
    } z-50 animate-pulse shadow-lg`;
    notification.textContent = message;
    document.body.appendChild(notification);
    setTimeout(() => notification.remove(), 3000);
  };

  const addUrl = () => {
    if (!newUrl.trim()) return;
    
    // Basic URL validation
    const urlPattern = /^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,6})([/\w .-]*)*\/?$/;
    if (!urlPattern.test(newUrl.trim())) {
      showNotification('Please enter a valid URL', 'error');
      return;
    }
    
    // Ensure URL has protocol
    let url = newUrl.trim();
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = 'https://' + url;
    }
    
    const newWebsite: SourceWebsite = {
      id: Date.now(),
      url: url,
      addedDate: new Date().toISOString()
    };
    
    setSources(prev => ({
      ...prev,
      websites: [...prev.websites, newWebsite]
    }));
    
    setNewUrl('');
    setShowUrlInput(false);
    showNotification('URL added successfully', 'success');
  };

  const removeSource = (type: 'files' | 'websites' | 'internalDocs', id: number) => {
    setSources(prev => {
      switch (type) {
        case 'files':
          return {
            ...prev,
            files: prev.files.filter((item: SourceFile) => item.id !== id)
          };
        case 'websites':
          return {
            ...prev,
            websites: prev.websites.filter((item: SourceWebsite) => item.id !== id)
          };
        case 'internalDocs':
          return {
            ...prev,
            internalDocs: prev.internalDocs.filter((item: SourceInternalDoc) => item.id !== id)
          };
        default:
          return prev;
      }
    });
    showNotification('Source removed', 'success');
  };

  const addNotionWorkspace = async () => {
    if (!notionUrl.trim()) {
      showNotification('Please enter a Notion workspace URL', 'error');
      return;
    }

    try {
      clearNotionError();
      
      // Use the enhanced workspace fetching with full traversal
      const workspace = await fetchWorkspace(notionUrl);
      
      if (workspace) {
        setNotionWorkspaces(prev => [...prev, workspace]);
        setNotionUrl('');
        setShowNotionInput(false);

        // Add Notion pages to sources as internal documents
        setSources(prev => ({
          ...prev,
          internalDocs: [
            ...prev.internalDocs,
            ...workspace.pages.map((page, index) => ({
              id: Date.now() + index,
              url: page.url,
              type: 'notion',
              addedDate: new Date().toISOString()
            }))
          ]
        }));

        // Show success message with detailed information
        const message = `Workspace "${workspace.name}" loaded successfully! Found ${workspace.totalPages} pages including subpages.`;
        showNotification(message, 'success');

        console.log(`Workspace loaded: ${workspace.totalPages} pages found`);
        console.log('Traversal info:', workspace.traversalInfo);
      } else {
        showNotification('Failed to fetch Notion workspace', 'error');
      }
    } catch (error) {
      console.error('Error fetching workspace:', error);
      showNotification('Failed to fetch workspace. Please check the URL and try again.', 'error');
    }
  };

  const removeNotionWorkspace = (workspaceId: string) => {
    setNotionWorkspaces(prev => prev.filter(ws => ws.id !== workspaceId));
    showNotification('Notion workspace removed', 'success');
  };

  // Web scraping functions
  const addWebScrapingSite = async () => {
    if (!webScrapingUrl.trim()) {
      showNotification('Please enter a website URL', 'error');
      return;
    }

    try {
      clearWebScrapingError();
      
      // Use the enhanced web scraping with full traversal
      const site = await traverseSite(webScrapingUrl);
      
      if (site) {
        setScrapedSites(prev => [...prev, site]);
        setWebScrapingUrl('');
        setShowWebScrapingInput(false);
        
        // Show success message with detailed information
        const message = `Site "${site.name}" scraped successfully! Found ${site.totalPages} pages including subpages.`;
        showNotification(message, 'success');
        
        console.log(`Site scraped: ${site.totalPages} pages found`);
        console.log('Site info:', {
          name: site.name,
          type: site.siteType,
          traversalInfo: site.traversalInfo
        });
      } else {
        showNotification('Failed to scrape website', 'error');
      }
    } catch (error) {
      console.error('Error scraping website:', error);
      showNotification('Failed to scrape website. Please check the URL and try again.', 'error');
    }
  };

  const removeScrapedSite = (siteId: string) => {
    setScrapedSites(prev => prev.filter(site => site.id !== siteId));
    showNotification('Scraped site removed', 'success');
  };

  // GitBook functions
  const addGitbookWorkspace = async () => {
    if (!gitbookUrl.trim()) {
      showNotification('Please enter a GitBook space URL', 'error');
      return;
    }

    try {
      clearGitbookError();
      
      // Use the GitBook API to fetch the space
      const workspace = await fetchGitbookSpace(gitbookUrl);
      
      if (workspace) {
        setGitbookWorkspaces(prev => [...prev, workspace]);
        setGitbookUrl('');
        setShowGitbookInput(false);
        
        // Show success message with detailed information
        const message = `GitBook workspace "${workspace.title}" loaded successfully! Found ${workspace.totalPages} pages.`;
        showNotification(message, 'success');
        
        console.log(`GitBook workspace loaded: ${workspace.totalPages} pages found`);
        console.log('GitBook info:', {
          title: workspace.title,
          type: workspace.spaceType,
          traversalInfo: workspace.traversalInfo
        });
      } else {
        showNotification('Failed to fetch GitBook workspace', 'error');
      }
    } catch (error) {
      console.error('Error fetching GitBook workspace:', error);
      showNotification('Failed to fetch GitBook workspace. Please check the URL and API key.', 'error');
    }
  };

  const removeGitbookWorkspace = (workspaceId: string) => {
    setGitbookWorkspaces(prev => prev.filter(ws => ws.id !== workspaceId));
    showNotification('GitBook workspace removed', 'success');
  };

  const handleSubmitQuestion = async () => {
    if (!currentQuestion.trim()) return;
    
    setLoading(true);
    
    // Build comprehensive context
    let context = "Available documentation sources:\n\n";
    
    sources.files.forEach(file => {
      context += `Document: ${file.name}\n`;
      
      if (file.type === 'excel' && file.content?.sections) {
        Object.entries(file.content.sections).forEach(([sheetName, data]: [string, any]) => {
          context += `  Sheet "${sheetName}": ${data.length} rows\n`;
          if (data.length > 0) {
            context += `  Sample: ${JSON.stringify(data[0])}\n`;
          }
        });
      } else if (file.type === 'document' && file.content?.sections) {
        Object.keys(file.content.sections).forEach(section => {
          context += `  Section: ${section}\n`;
        });
      } else if (file.type === 'csv' && file.content?.data) {
        context += `  CSV Data: ${file.content.data.length} rows\n`;
      }
      context += '\n';
    });
    
    sources.websites.forEach(site => {
      context += `Website Reference: ${site.url}\n`;
    });
    
    sources.internalDocs.forEach(doc => {
      context += `Internal Documentation (${doc.type}): ${doc.url}\n`;
    });

    // Add Notion workspace content
    for (const workspace of notionWorkspaces) {
      context += `\nNotion Workspace: ${workspace.name} (${workspace.totalPages} pages)\n`;
      
      // If workspace has no pages loaded, fetch them from the backend
      if (workspace.pages.length === 0) {
        try {
          const response = await fetch('http://localhost:3001/api/notion-mcp/workspace', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ workspaceUrl: workspace.url })
          });
          
          if (response.ok) {
            const data = await response.json();
            if (data.workspace && data.workspace.pages) {
              data.workspace.pages.forEach((page: any) => {
                context += `\n--- ${page.title} ---\n`;
                if (page.content && page.content !== 'Additional page - content not fetched') {
                  context += page.content + '\n';
                } else {
                  context += `Content from: ${page.url}\n`;
                  context += `Last edited: ${page.lastEdited}\n`;
                }
              });
            }
          }
        } catch (error) {
          console.log('Error fetching Notion workspace data:', error);
          // Fallback to basic workspace info
          context += `Content from: ${workspace.url}\n`;
        }
      } else {
        // Use existing pages data
        workspace.pages.forEach(page => {
          context += `\n--- ${page.title} ---\n`;
          if (page.content && page.content !== 'Additional page - content not fetched') {
            context += page.content + '\n';
          } else {
            context += `Content from: ${page.url}\n`;
            context += `Last edited: ${page.lastEdited}\n`;
          }
        });
      }
    }

    // Add scraped website content
    scrapedSites.forEach(site => {
      context += `\nWebsite: ${site.name} (${site.totalPages} pages, Type: ${site.siteType})\n`;
      site.pages.forEach((page: any) => {
        context += `\n--- ${page.title} ---\n`;
        context += page.content + '\n';
      });
    });

    // Add GitBook workspace content
    gitbookWorkspaces.forEach(workspace => {
      context += `\nGitBook Workspace: ${workspace.title} (${workspace.totalPages} pages, Type: ${workspace.spaceType})\n`;
      workspace.pages.forEach(page => {
        context += `\n--- ${page.title} ---\n`;
        context += page.content + '\n';
      });
    });
    
    try {
      const apiResponse = await claudeService.callClaude(currentQuestion, context);
      const rawResponse = apiResponse.response;
      const backendSources = apiResponse.sources;
      
      // Extract and format citations
      const { formattedText, citations } = claudeService.formatResponseWithCitations(rawResponse);
      
      // Match citations to uploaded sources
      const verifiedCitations = claudeService.matchCitationsToSources(citations, sources);
      
      const newResponse: RFPResponse = {
        id: Date.now(),
        question: currentQuestion,
        answer: rawResponse,
        formattedAnswer: formattedText,
        citations: verifiedCitations,
        category: claudeService.categorizeQuestion(currentQuestion),
        timestamp: new Date().toISOString(),
        sources: backendSources // Use backend source counts instead of local counts
      };
      
      setResponses(prev => [newResponse, ...prev]);
      setCurrentQuestion('');
      
      // Show citation summary
      if (verifiedCitations.length > 0) {
        const verifiedCount = verifiedCitations.filter((c: Citation) => c.verified).length;
        showNotification(
          `Response generated with ${verifiedCitations.length} citations (${verifiedCount} verified)`,
          verifiedCount === verifiedCitations.length ? 'success' : 'success'
        );
      } else {
        showNotification('Response generated', 'success');
      }
    } catch (error) {
      console.error("Error:", error);
      showNotification('Error processing question', 'error');
    } finally {
      setLoading(false);
    }
  };

  const copyResponse = (response: RFPResponse) => {
    // Create formatted text with citations
    let textToCopy = `Question: ${response.question}\n\n`;
    textToCopy += `Answer: ${response.answer}\n\n`;
    
    if (response.citations && response.citations.length > 0) {
      textToCopy += 'Citations:\n';
      response.citations.forEach((cite: Citation) => {
        textToCopy += `• ${cite.document}${cite.reference ? ': ' + cite.reference : ''}\n`;
      });
    }
    
    navigator.clipboard.writeText(textToCopy);
    setCopied(response.id.toString());
    setTimeout(() => setCopied(null), 2000);
  };

  const CitationBadge = ({ citation, index }: { citation: Citation; index: number }) => (
    <div className={`inline-flex items-center px-2 py-1 rounded-md text-xs font-medium mr-2 mb-2 ${
      citation.verified 
        ? 'bg-green-800 text-green-100 border border-green-600' 
        : 'bg-yellow-800 text-yellow-100 border border-yellow-600'
    }`}>
      <BookOpen className="h-3 w-3 mr-1" />
      <span>[{index}] {citation.document}</span>
      {citation.reference && (
        <span className="ml-1 text-gray-300">: {citation.reference}</span>
      )}
      {citation.verified && (
        <CheckCircle className="h-3 w-3 ml-1 text-green-400" />
      )}
    </div>
  );

  const ResponseCard = ({ response }: { response: RFPResponse }) => {
    const isExpanded = expandedResponse === response.id;
    
    return (
      <div className="rounded-lg shadow hover:shadow-lg transition-all duration-200" style={{ backgroundColor: '#0a5a4a' }}>
        <div className="p-6">
          {/* Header */}
          <div className="flex items-start justify-between mb-3">
            <div className="flex-1">
              <div className="flex items-center space-x-2 mb-2">
                <span className={`text-xs px-2 py-1 rounded font-medium ${
                  response.category === 'Security' ? 'bg-red-100 text-red-700' :
                  response.category === 'Compliance' ? 'bg-blue-100 text-blue-700' :
                  response.category === 'Data Management' ? 'bg-green-100 text-green-700' :
                  response.category === 'Access Control' ? 'bg-purple-100 text-purple-700' :
                  response.category === 'Incident Response' ? 'bg-orange-100 text-orange-700' :
                  'bg-gray-100 text-gray-700'
                }`}>
                  {response.category}
                </span>
                <span className="text-xs text-gray-500">
                  {new Date(response.timestamp).toLocaleString()}
                </span>
                {response.citations && response.citations.length > 0 && (
                  <span className="text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded">
                    {response.citations.length} citations
                  </span>
                )}
              </div>
              <h3 className="text-sm font-semibold text-white">{response.question}</h3>
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setExpandedResponse(isExpanded ? null : response.id)}
                className="text-gray-500 hover:text-gray-700"
                title="Toggle citations"
              >
                <Info className="h-4 w-4" />
              </button>
              <button
                onClick={() => copyResponse(response)}
                className="text-gray-500 hover:text-gray-700"
                title="Copy response with citations"
              >
                {copied === response.id.toString() ? (
                  <Check className="h-4 w-4 text-green-500" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {/* Answer */}
          <div className="prose prose-sm max-w-none text-white text-left">
            {response.formattedAnswer ? (
              <div>
                {response.formattedAnswer.split('\n').map((line: string, idx: number) => (
                  <p key={idx} className="mb-2">
                    {line.split(/(\[\d+\])/).map((part: string, partIdx: number) => {
                      const citationMatch = part.match(/\[(\d+)\]/);
                      if (citationMatch) {
                        const citationNum = parseInt(citationMatch[1]);
                        const citation = response.citations?.[citationNum - 1];
                        return (
                          <span
                            key={partIdx}
                            className={`inline-flex items-center px-1 py-0.5 rounded text-xs font-medium mx-0.5 ${
                              citation?.verified 
                                ? 'bg-green-100 text-green-700 cursor-help' 
                                : 'bg-yellow-100 text-yellow-700 cursor-help'
                            }`}
                            title={`${citation?.document}${citation?.reference ? ': ' + citation.reference : ''}`}
                          >
                            [{citationNum}]
                          </span>
                        );
                      }
                      return <span key={partIdx}>{part}</span>;
                    })}
                  </p>
                ))}
              </div>
            ) : (
              response.answer.split('\n').map((line: string, idx: number) => (
                <p key={idx} className="mb-2">{line}</p>
              ))
            )}
          </div>

          {/* Citations Section */}
          {response.citations && response.citations.length > 0 && (
            <div className={`mt-4 pt-4 border-t border-gray-600 ${isExpanded ? '' : 'hidden'}`}>
              <h4 className="text-xs font-semibold text-white mb-2 flex items-center">
                <BookOpen className="h-3 w-3 mr-1" />
                Citations & Sources
              </h4>
              <div className="flex flex-wrap">
                {response.citations.map((citation: Citation, idx: number) => (
                  <CitationBadge key={idx} citation={citation} index={idx + 1} />
                ))}
              </div>
              {response.citations.some((c: Citation) => !c.verified) && (
                <div className="mt-2 text-xs text-yellow-600 flex items-center">
                  <AlertCircle className="h-3 w-3 mr-1" />
                  Some citations could not be verified against uploaded documents
                </div>
              )}
            </div>
          )}

        </div>
      </div>
    );
  };

  const exportToExcel = async () => {
    try {
      const buffer = await claudeService.exportToExcel(responses);
      const blob = new Blob([buffer], { 
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' 
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `rfp-responses-${new Date().toISOString().split('T')[0]}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
      showNotification('Exported to Excel with citation details', 'success');
    } catch (error) {
      console.error('Error exporting:', error);
      showNotification('Export failed', 'error');
    }
  };

  const filteredResponses = responses.filter((response: RFPResponse) => {
    const matchesSearch = response.question.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         response.answer.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = filterCategory === 'all' || response.category === filterCategory;
    return matchesSearch && matchesCategory;
  });

  // Rest of the component remains the same, but using ResponseCard for display
  return (
    <div className="min-h-screen" style={{ backgroundColor: '#09493D' }}>
      {/* Header */}
      <div className="border-b border-gray-600 shadow-sm" style={{ backgroundColor: '#09493D' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-3">
              <Shield className="h-8 w-8 text-white" />
              <div>
                <h1 className="text-xl font-bold text-white">RFP & Security Response System</h1>
                <p className="text-xs text-gray-300">With Citation Tracking</p>
              </div>
            </div>
            <div className="flex space-x-2">
              <button
                onClick={exportToExcel}
                disabled={responses.length === 0}
                className="inline-flex items-center px-3 py-2 border border-blue-500 rounded-md text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50"
              >
                <FileSpreadsheet className="h-4 w-4 mr-2" />
                Export with Citations
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Panel - Sources (same as before) */}
          <div className="lg:col-span-1">
            <div className="rounded-lg shadow" style={{ backgroundColor: '#0a5a4a' }}>
              <div className="px-6 py-4 border-b border-gray-600" style={{ backgroundColor: '#0d6b5a' }}>
                <h2 className="text-lg font-semibold text-white">Knowledge Sources</h2>
                <p className="text-xs text-gray-300 mt-1">Documents will be matched to citations</p>
              </div>
              
              {/* File Upload Section */}
              <div className="p-4 border-b border-gray-600">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-medium text-white flex items-center">
                    <FileText className="h-4 w-4 mr-2" />
                    Documents ({sources.files.length})
                  </h3>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="text-blue-300 hover:text-blue-200 text-sm font-medium"
                    title="Add documents"
                  >
                    + Add
                  </button>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".xlsx,.xls,.csv,.pdf,.txt,.md,.doc,.docx"
                  onChange={handleFileUpload}
                  className="hidden"
                  aria-label="Upload documents"
                />
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {sources.files.map(file => (
                    <div key={file.id} className="flex items-center justify-between p-2 rounded hover:bg-gray-700" style={{ backgroundColor: '#0d6b5a' }}>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-white truncate flex items-center">
                          <CheckCircle className="h-3 w-3 mr-1 text-green-400" />
                          {file.name}
                        </p>
                        <p className="text-xs text-gray-300">
                          {file.type === 'excel' && file.content?.metadata ? 
                            `${file.content.metadata.sheets.length} sheets` :
                           file.type === 'document' && file.content?.sections ?
                            `${Object.keys(file.content.sections).length} sections` :
                           file.type}
                        </p>
                      </div>
                      <button
                        onClick={() => setSources(prev => ({
                          ...prev,
                          files: prev.files.filter(f => f.id !== file.id)
                        }))}
                        className="ml-2 text-red-500 hover:text-red-700"
                        title="Remove file"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Websites Section */}
              <div className="p-4 border-b border-gray-600">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-medium text-white flex items-center">
                    <Globe className="h-4 w-4 mr-2" />
                    Websites ({sources.websites.length})
                  </h3>
                  <button
                    onClick={() => setShowUrlInput(!showUrlInput)}
                    className="text-blue-300 hover:text-blue-200 text-sm font-medium"
                    title="Add website URL"
                  >
                    + Add URL
                  </button>
                </div>
                
                {/* URL Input */}
                {showUrlInput && (
                  <div className="mb-3 p-3 bg-gray-50 rounded-lg">
                    <div className="flex space-x-2">
                      <input
                        type="url"
                        value={newUrl}
                        onChange={(e) => setNewUrl(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && addUrl()}
                        placeholder="Enter website URL (e.g., https://example.com)"
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        aria-label="Enter website URL"
                      />
                      <button
                        onClick={addUrl}
                        disabled={!newUrl.trim()}
                        className="px-3 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                        title="Add URL"
                      >
                        Add
                      </button>
                      <button
                        onClick={() => {
                          setShowUrlInput(false);
                          setNewUrl('');
                        }}
                        className="px-3 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600 text-sm"
                        title="Cancel"
                      >
                        Cancel
                      </button>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      URLs will be included as context for AI responses
                    </p>
                  </div>
                )}
                
                <div className="space-y-2 max-h-32 overflow-y-auto">
                  {sources.websites.map(website => (
                    <div key={website.id} className="flex items-center justify-between p-2 bg-gray-50 rounded hover:bg-gray-100">
                      <div className="flex-1 min-w-0">
                        <a
                          href={website.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-blue-600 hover:text-blue-800 truncate block"
                          title={website.url}
                        >
                          {website.url}
                        </a>
                        <p className="text-xs text-gray-500">
                          Added {new Date(website.addedDate).toLocaleDateString()}
                        </p>
                      </div>
                      <button
                        onClick={() => removeSource('websites', website.id)}
                        className="ml-2 text-red-500 hover:text-red-700"
                        title="Remove website"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Internal Docs Section */}
              <div className="p-4 border-b border-gray-200">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-medium text-gray-700 flex items-center">
                    <Database className="h-4 w-4 mr-2" />
                    Internal Docs ({sources.internalDocs.length})
                  </h3>
                  <button
                    onClick={() => {
                      const url = prompt('Enter internal documentation URL (Notion, Google Docs, etc.):');
                      if (url) {
                        const type = url.includes('notion') ? 'Notion' : 
                                   url.includes('google') ? 'Google Docs' : 
                                   url.includes('confluence') ? 'Confluence' : 'Other';
                        const newDoc: SourceInternalDoc = {
                          id: Date.now(),
                          url: url,
                          type: type,
                          addedDate: new Date().toISOString()
                        };
                        setSources(prev => ({
                          ...prev,
                          internalDocs: [...prev.internalDocs, newDoc]
                        }));
                        showNotification(`${type} document added`, 'success');
                      }
                    }}
                    className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                    title="Add internal document"
                  >
                    + Add Doc
                  </button>
                </div>
                <div className="space-y-2 max-h-32 overflow-y-auto">
                  {sources.internalDocs.map(doc => (
                    <div key={doc.id} className="flex items-center justify-between p-2 bg-gray-50 rounded hover:bg-gray-100">
                      <div className="flex items-center space-x-2 flex-1 min-w-0">
                        <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">{doc.type}</span>
                        <a
                          href={doc.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-blue-600 hover:text-blue-800 truncate"
                          title={doc.url}
                        >
                          {doc.url}
                        </a>
                      </div>
                      <button
                        onClick={() => removeSource('internalDocs', doc.id)}
                        className="ml-2 text-red-500 hover:text-red-700"
                        title="Remove internal document"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Notion Workspaces Section */}
              <div className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-medium text-gray-700 flex items-center">
                    <BookOpen className="h-4 w-4 mr-2" />
                    Notion Workspaces ({notionWorkspaces.length})
                  </h3>
                  <button
                    onClick={() => setShowNotionInput(!showNotionInput)}
                    className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                    title="Add Notion workspace"
                  >
                    + Add Workspace
                  </button>
                </div>
                
                {/* Notion Input */}
                {showNotionInput && (
                  <div className="mb-3 p-3 bg-gray-50 rounded-lg">
                    <div className="space-y-2">
                      <input
                        type="url"
                        value={notionUrl}
                        onChange={(e) => setNotionUrl(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && addNotionWorkspace()}
                        placeholder="Enter Notion workspace URL (e.g., https://www.notion.so/zenlytics/Security-Homepage-...) - Uses MCP integration"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        aria-label="Enter Notion workspace URL"
                      />
                      <div className="flex space-x-2">
                        <button
                          onClick={addNotionWorkspace}
                          disabled={!notionUrl.trim() || notionLoading}
                          className="px-3 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                          title="Add Notion workspace"
                        >
                          {notionLoading ? 'Syncing...' : 'Sync Workspace'}
                        </button>
                        <button
                          onClick={() => {
                            setShowNotionInput(false);
                            setNotionUrl('');
                          }}
                          className="px-3 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600 text-sm"
                          title="Cancel"
                        >
                          Cancel
                        </button>
                      </div>
                      <p className="text-xs text-gray-500">
                        Enhanced MCP with full recursive traversal of all pages and subpages
                      </p>
                    </div>
                  </div>
                )}
                
                <div className="space-y-2 max-h-32 overflow-y-auto">
                  {notionWorkspaces.map(workspace => (
                    <div key={workspace.id} className="p-2 bg-gray-50 rounded hover:bg-gray-100">
                      <div className="flex items-center justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-2">
                            <span className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded">Notion</span>
                            <span className="text-sm font-medium text-gray-900 truncate">{workspace.name}</span>
                          </div>
                          <p className="text-xs text-gray-500">
                            {workspace.totalPages} pages • Synced {new Date(workspace.lastSynced).toLocaleDateString()}
                          </p>
                          {workspace.traversalInfo && (
                            <div className="text-xs text-blue-600 mt-1">
                              <span className="inline-flex items-center">
                                <Database className="h-3 w-3 mr-1" />
                                {workspace.traversalInfo.includesSubpages ? 'Full traversal' : 'Basic scan'}
                                {workspace.traversalInfo.includesDatabases && ' + Databases'}
                              </span>
                            </div>
                          )}
                        </div>
                        <button
                          onClick={() => removeNotionWorkspace(workspace.id)}
                          className="ml-2 text-red-500 hover:text-red-700"
                          title="Remove Notion workspace"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* GitBook Workspaces Section */}
              <div className="p-4 border-b border-gray-200">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-medium text-gray-700 flex items-center">
                    <BookOpen className="h-4 w-4 mr-2" />
                    GitBook Workspaces ({gitbookWorkspaces.length})
                  </h3>
                  <button
                    onClick={() => setShowGitbookInput(!showGitbookInput)}
                    className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                    title="Add GitBook workspace"
                  >
                    + Add Workspace
                  </button>
                </div>
                
                {/* GitBook Input */}
                {showGitbookInput && (
                  <div className="mb-3 p-3 bg-gray-50 rounded-lg">
                    <div className="space-y-2">
                      <input
                        type="url"
                        value={gitbookUrl}
                        onChange={(e) => setGitbookUrl(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && addGitbookWorkspace()}
                        placeholder="Enter GitBook space URL (e.g., https://docs.zenlytic.com) - Uses GitBook API"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        aria-label="Enter GitBook space URL"
                      />
                      <div className="flex space-x-2">
                        <button
                          onClick={addGitbookWorkspace}
                          disabled={!gitbookUrl.trim() || gitbookLoading}
                          className="px-3 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                          title="Add GitBook workspace"
                        >
                          {gitbookLoading ? 'Syncing...' : 'Sync Workspace'}
                        </button>
                        <button
                          onClick={() => {
                            setShowGitbookInput(false);
                            setGitbookUrl('');
                          }}
                          className="px-3 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600 text-sm"
                          title="Cancel"
                        >
                          Cancel
                        </button>
                      </div>
                      <p className="text-xs text-gray-500">
                        GitBook API integration with full content access and real-time updates
                      </p>
                      {!isGitbookConfigured() && (
                        <div className="text-xs text-red-600 flex items-center">
                          <AlertCircle className="h-3 w-3 mr-1" />
                          GitBook API key not configured. Please add REACT_APP_GITBOOK_API_KEY to your .env file.
                        </div>
                      )}
                    </div>
                  </div>
                )}
                
                <div className="space-y-2 max-h-32 overflow-y-auto">
                  {gitbookWorkspaces.map(workspace => (
                    <div key={workspace.id} className="p-2 bg-gray-50 rounded hover:bg-gray-100">
                      <div className="flex items-center justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-2">
                            <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">GitBook</span>
                            <span className="text-sm font-medium text-gray-900 truncate">{workspace.title}</span>
                          </div>
                          <p className="text-xs text-gray-500">
                            {workspace.totalPages} pages • Synced {new Date(workspace.lastSynced).toLocaleDateString()}
                          </p>
                          {workspace.traversalInfo && (
                            <div className="text-xs text-blue-600 mt-1">
                              <span className="inline-flex items-center">
                                <Database className="h-3 w-3 mr-1" />
                                {workspace.traversalInfo.includesSubpages ? 'Full API access' : 'Basic access'}
                                {workspace.traversalInfo.includesCollections && ' + Collections'}
                              </span>
                            </div>
                          )}
                        </div>
                        <button
                          onClick={() => removeGitbookWorkspace(workspace.id)}
                          className="ml-2 text-red-500 hover:text-red-700"
                          title="Remove GitBook workspace"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Web Scraping Sites Section */}
              <div className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-medium text-gray-700 flex items-center">
                    <Globe className="h-4 w-4 mr-2" />
                    Documentation Sites ({scrapedSites.length})
                  </h3>
                  <button
                    onClick={() => setShowWebScrapingInput(!showWebScrapingInput)}
                    className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                    title="Add documentation site"
                  >
                    + Add Site
                  </button>
                </div>
                
                {showWebScrapingInput && (
                  <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <div className="flex space-x-2 mb-2">
                      <input
                        type="url"
                        value={webScrapingUrl}
                        onChange={(e) => setWebScrapingUrl(e.target.value)}
                        placeholder="Enter documentation site URL (e.g., https://docs.zenlytic.com)"
                        className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                      <button
                        onClick={addWebScrapingSite}
                        disabled={webScrapingLoading || !webScrapingUrl.trim()}
                        className="px-4 py-2 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {webScrapingLoading ? 'Scraping...' : 'Scrape Site'}
                      </button>
                      <button
                        onClick={() => setShowWebScrapingInput(false)}
                        className="px-3 py-2 text-gray-600 text-sm border border-gray-300 rounded hover:bg-gray-50"
                        title="Cancel"
                      >
                        Cancel
                      </button>
                    </div>
                    <p className="text-xs text-gray-500">
                      Enhanced web scraping with full recursive traversal of all pages and subpages
                    </p>
                  </div>
                )}
                
                <div className="space-y-2 max-h-32 overflow-y-auto">
                  {scrapedSites.map(site => (
                    <div key={site.id} className="p-2 bg-gray-50 rounded hover:bg-gray-100">
                      <div className="flex items-center justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-2">
                            <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">Web</span>
                            <span className="text-sm font-medium text-gray-900 truncate">{site.name}</span>
                          </div>
                          <p className="text-xs text-gray-500">
                            {site.totalPages} pages • Scraped {new Date(site.lastSynced).toLocaleDateString()}
                          </p>
                          {site.traversalInfo && (
                            <div className="text-xs text-blue-600 mt-1">
                              <span className="inline-flex items-center">
                                <Database className="h-3 w-3 mr-1" />
                                {site.traversalInfo.includesSubpages ? 'Full traversal' : 'Basic scan'}
                                {site.traversalInfo.includesNavigation && ' + Navigation'}
                              </span>
                            </div>
                          )}
                        </div>
                        <button
                          onClick={() => removeScrapedSite(site.id)}
                          className="ml-2 text-red-500 hover:text-red-700"
                          title="Remove scraped site"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right Panel - Q&A Interface */}
          <div className="lg:col-span-2">
            {/* Question Input */}
            <div className="rounded-lg shadow mb-4 p-6" style={{ backgroundColor: '#0a5a4a' }}>
              <div className="flex space-x-2">
                <input
                  type="text"
                  value={currentQuestion}
                  onChange={(e) => setCurrentQuestion(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && !loading && handleSubmitQuestion()}
                  placeholder="Ask a security or compliance question..."
                  className="flex-1 px-4 py-2 border border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-white placeholder-gray-400"
                  style={{ backgroundColor: '#0d6b5a' }}
                  disabled={loading}
                />
                <button
                  onClick={handleSubmitQuestion}
                  disabled={loading || !currentQuestion.trim()}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center"
                >
                  {loading ? (
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  ) : (
                    <Send className="h-5 w-5" />
                  )}
                </button>
              </div>
              {sources.files.length > 0 && (
                <div className="mt-2 text-xs text-green-600 flex items-center">
                  <CheckCircle className="h-3 w-3 mr-1" />
                  {sources.files.length} documents ready for citation matching
                </div>
              )}
            </div>

            {/* Search and Filter */}
            {responses.length > 0 && (
              <div className="bg-white rounded-lg shadow mb-4 p-4">
                <div className="flex space-x-2">
                  <input
                    type="text"
                    placeholder="Search responses..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    aria-label="Search responses"
                  />
                  <select
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value)}
                    className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    aria-label="Filter by category"
                  >
                    <option value="all">All Categories</option>
                    <option value="Security">Security</option>
                    <option value="Compliance">Compliance</option>
                    <option value="Data Management">Data Management</option>
                    <option value="Access Control">Access Control</option>
                    <option value="Incident Response">Incident Response</option>
                    <option value="General">General</option>
                  </select>
                </div>
              </div>
            )}

            {/* Responses with Citations */}
            <div className="space-y-4">
              {filteredResponses.map(response => (
                <ResponseCard key={response.id} response={response} />
              ))}
              
              {responses.length === 0 && (
                <div className="bg-white rounded-lg shadow p-12 text-center">
                  <Shield className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No responses yet</h3>
                  <p className="text-gray-500">Upload documents and ask questions to get cited responses</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RFPResponseApp;