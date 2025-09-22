// src/services/claudeService.js - Enhanced with Citation Support
import { SYSTEM_PROMPT } from '../config/systemPrompt';
import ExcelJS from 'exceljs';
import Papa from 'papaparse';
import * as pdfjsLib from 'pdfjs-dist';

class ClaudeService {
  apiKey: string | undefined;
  apiEndpoint: string;

  constructor() {
    this.apiKey = process.env.REACT_APP_ANTHROPIC_API_KEY;
    this.apiEndpoint = 'https://api.anthropic.com/v1/messages';
  }

  async callClaude(question: string, context: string): Promise<{ response: string; sources: { files: number; websites: number; internalDocs: number } }> {
    try {
      // Use backend proxy to avoid CORS issues
      const response = await fetch('http://localhost:3001/api/claude', {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          question,
          context: `${SYSTEM_PROMPT}\n\n${context}`
        })
      });

      if (!response.ok) {
        throw new Error(`API Error: ${response.status}`);
      }

      const data = await response.json();
      return {
        response: data.response,
        sources: data.sources || { files: 0, websites: 0, internalDocs: 0 }
      };
    } catch (error) {
      console.error("Error calling Claude:", error);
      // Return error response instead of mock data
      return {
        response: "Unable to generate response. Please check your connection and try again.",
        sources: { files: 0, websites: 0, internalDocs: 0 }
      };
    }
  }

  // Mock data removed - system now always uses real knowledge sources

  // Extract citations from response text
  extractCitations(text: string) {
    if (!text) return [];
    
    // Match citations in format [Document Name, Section/Page] or [Document Name, Date]
    const citationPattern = /\[([^\]]+)\]/g;
    const citations = [];
    let match;
    
    while ((match = citationPattern.exec(text)) !== null) {
      const citationText = match[1];
      const parts = citationText.split(',').map(p => p.trim());
      
      if (parts.length >= 1) {
        citations.push({
          document: parts[0],
          reference: parts.slice(1).join(', ') || '',
          fullText: match[0],
          position: match.index
        });
      }
    }
    
    return citations;
  }

  // Format response with highlighted citations
  formatResponseWithCitations(text: string) {
    const citations = this.extractCitations(text);
    
    if (citations.length === 0) {
      return {
        formattedText: text,
        citations: []
      };
    }
    
    // For RFI/RFP responses, keep the full citation text instead of replacing with numbers
    let formattedText = text;
    let citationList: any[] = [];

    citations.forEach((citation, index) => {
      // Keep the original citation format instead of replacing with numbers
      citationList.push({
        number: index + 1,
        document: citation.document,
        reference: citation.reference,
        fullText: citation.fullText
      });
    });
    
    return {
      formattedText,
      citations: citationList
    };
  }

  // Enhanced processing to extract document content and match citations
  async processFileWithContent(file: File) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
            const workbook = new ExcelJS.Workbook();
            const arrayBuffer = e.target?.result as ArrayBuffer;
            
            await workbook.xlsx.load(arrayBuffer);
            
            const content = {
              data: [] as any[],
              sections: {} as { [key: string]: any[] },
              metadata: {
                sheets: [] as any[],
                totalRows: 0,
                totalColumns: 0
              }
            };
            
            workbook.eachSheet((worksheet) => {
              const sheetData: any[] = [];
              const headers: any[] = [];
              
              worksheet.getRow(1).eachCell((cell, colNumber) => {
                headers[colNumber - 1] = cell.value;
              });
              
                worksheet.eachRow((row, rowNumber) => {
                  if (rowNumber > 1) {
                    const rowData: { [key: string]: any } = {};
                    row.eachCell((cell, colNumber) => {
                      const header = headers[colNumber - 1];
                      if (header) {
                        rowData[header] = cell.value;
                      }
                    });
                    sheetData.push(rowData);
                  }
                });
              
              content.data.push(...sheetData);
              content.sections[worksheet.name] = sheetData;
              content.metadata.sheets.push({
                name: worksheet.name,
                rowCount: worksheet.rowCount,
                columnCount: worksheet.columnCount
              });
            });
            
            resolve({
              id: Date.now() + Math.random(),
              name: file.name,
              type: 'excel',
              content: content,
              uploadDate: new Date().toISOString()
            });
          } else if (file.name.endsWith('.csv')) {
            const text = await file.text();
            const result = Papa.parse(text, {
              header: true,
              dynamicTyping: true,
              skipEmptyLines: true
            });
            
            resolve({
              id: Date.now() + Math.random(),
              name: file.name,
              type: 'csv',
              content: {
                data: result.data,
                metadata: {
                  rowCount: result.data.length,
                  errors: result.errors
                }
              },
              uploadDate: new Date().toISOString()
            });
          } else if (file.name.endsWith('.pdf')) {
            // PDF documents
            const arrayBuffer = e.target?.result as ArrayBuffer;
            const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
            const numPages = pdf.numPages;
            let fullText = '';
            
            // Extract text from all pages
            for (let i = 1; i <= numPages; i++) {
              const page = await pdf.getPage(i);
              const textContent = await page.getTextContent();
              const pageText = textContent.items.map((item: any) => item.str).join(' ');
              fullText += pageText + '\n';
            }
            
            // Extract sections from PDF text
            const sections = this.extractDocumentSections(fullText);
            
            resolve({
              id: Date.now() + Math.random(),
              name: file.name,
              type: 'pdf',
              content: {
                fullText: fullText,
                sections: sections,
                metadata: {
                  pages: numPages,
                  info: {}
                }
              },
              uploadDate: new Date().toISOString()
            });
          } else {
            // Text documents
            const text = await file.text();
            
            // Try to extract sections from the document
            const sections = this.extractDocumentSections(text);
            
            resolve({
              id: Date.now() + Math.random(),
              name: file.name,
              type: 'document',
              content: {
                fullText: text,
                sections: sections
              },
              uploadDate: new Date().toISOString()
            });
          }
        } catch (error) {
          reject(error);
        }
      };
      
      if (file.type.includes('text') || file.name.endsWith('.md') || file.name.endsWith('.txt')) {
        reader.readAsText(file);
      } else {
        reader.readAsArrayBuffer(file);
      }
    });
  }

  // Extract sections from text documents for better citation matching
  extractDocumentSections(text: string) {
    const sections: { [key: string]: { content: string; startLine: number; endLine: number } } = {};
    const lines = text.split('\n');
    let currentSection = 'Introduction';
    let sectionContent: string[] = [];
    
    // Common section patterns
    const sectionPatterns = [
      /^#+\s+(.+)$/,  // Markdown headers
      /^Section\s+\d+[.:]\s*(.+)$/i,  // Section 1: Title
      /^\d+\.\s+(.+)$/,  // 1. Title
      /^[A-Z][A-Z\s]+$/  // ALL CAPS HEADERS
    ];
    
    lines.forEach((line, index) => {
      let isSection = false;
      
      for (const pattern of sectionPatterns) {
        const match = line.match(pattern);
        if (match) {
          // Save previous section
          if (sectionContent.length > 0) {
            sections[currentSection] = {
              content: sectionContent.join('\n'),
              startLine: index - sectionContent.length,
              endLine: index - 1
            };
          }
          
          // Start new section
          currentSection = match[1] || match[0];
          sectionContent = [];
          isSection = true;
          break;
        }
      }
      
      if (!isSection) {
        sectionContent.push(line);
      }
    });
    
    // Save the last section
    if (sectionContent.length > 0) {
      sections[currentSection] = {
        content: sectionContent.join('\n'),
        startLine: lines.length - sectionContent.length,
        endLine: lines.length - 1
      };
    }
    
    return sections;
  }

  // Match citations to actual source documents
  matchCitationsToSources(citations: any[], sources: any) {
    return citations.map(citation => {
      // Try to find matching source document in files
      let matchingSource = sources.files.find((file: any) => {
        const fileName = file.name.toLowerCase();
        const citationDoc = citation.document.toLowerCase();

        // Check if citation document name is contained in file name or vice versa
        return fileName.includes(citationDoc) ||
               citationDoc.includes(fileName.replace(/\.[^/.]+$/, '')) || // Remove extension
               this.fuzzyMatch(fileName, citationDoc);
      });

      // If not found in files, try internal docs (Notion pages)
      if (!matchingSource) {
        matchingSource = sources.internalDocs.find((doc: any) => {
          const citationDoc = citation.document.toLowerCase();

          // Check if it's a standard document reference from Notion/internal docs
          return doc.type === 'notion' && (
            citationDoc.includes('soc2') || citationDoc.includes('security') ||
            citationDoc.includes('compliance') || citationDoc.includes('audit') ||
            citationDoc.includes('report') || citationDoc.includes('executive summary')
          );
        });
      }

      return {
        ...citation,
        sourceFile: matchingSource ? (matchingSource.name || matchingSource.type || 'Internal Documentation') : null,
        verified: !!matchingSource
      };
    });
  }

  // Simple fuzzy matching for document names
  fuzzyMatch(str1: string, str2: string) {
    const clean = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
    const s1 = clean(str1);
    const s2 = clean(str2);
    
    // Check if one contains significant part of the other
    if (s1.length > 5 && s2.length > 5) {
      return s1.includes(s2.substring(0, Math.min(5, s2.length))) ||
             s2.includes(s1.substring(0, Math.min(5, s1.length)));
    }
    
    return false;
  }

  // Export to Excel with enhanced citation columns
  async exportToExcel(responses: any[]) {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('RFP Responses');
    
    // Add headers with styling
    worksheet.columns = [
      { header: 'Question', key: 'question', width: 40 },
      { header: 'Response', key: 'answer', width: 60 },
      { header: 'Citations', key: 'citations', width: 30 },
      { header: 'Cited Documents', key: 'documents', width: 25 },
      { header: 'Verification Status', key: 'verified', width: 15 },
      { header: 'Category', key: 'category', width: 15 },
      { header: 'Timestamp', key: 'timestamp', width: 20 }
    ];
    
    // Style the header row
    worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF2563EB' }
    };
    worksheet.getRow(1).alignment = { vertical: 'middle', horizontal: 'center' };
    
    // Add data with citation details
    responses.forEach(response => {
      const citations = response.citations || [];
      const citedDocs = Array.from(new Set(citations.map((c: any) => c.document))).join('; ');
      const verificationStatus = citations.length > 0 
        ? `${citations.filter((c: any) => c.verified).length}/${citations.length} verified`
        : 'No citations';
      
      const row = worksheet.addRow({
        question: response.question,
        answer: response.formattedAnswer || response.answer,
        citations: citations.map((c: any) => `[${c.number}] ${c.document}${c.reference ? ': ' + c.reference : ''}`).join('\n'),
        documents: citedDocs,
        verified: verificationStatus,
        category: response.category || this.categorizeQuestion(response.question),
        timestamp: new Date(response.timestamp).toLocaleString()
      });
      
      // Wrap text and set alignment
      row.alignment = { wrapText: true, vertical: 'top' };
      
      // Color code verification status
      const verifiedCell = row.getCell('verified');
      if (citations.every((c: any) => c.verified) && citations.length > 0) {
        verifiedCell.font = { color: { argb: 'FF10B981' } }; // Green
      } else if (citations.some((c: any) => c.verified)) {
        verifiedCell.font = { color: { argb: 'FFF59E0B' } }; // Yellow
      } else if (citations.length > 0) {
        verifiedCell.font = { color: { argb: 'FFEF4444' } }; // Red
      }
    });
    
    // Add borders to all cells
    worksheet.eachRow((row, rowNumber) => {
      row.eachCell((cell) => {
        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' }
        };
      });
    });
    
    // Add a citations summary sheet
    const citationSheet = workbook.addWorksheet('Citation Summary');
    citationSheet.columns = [
      { header: 'Document Name', key: 'document', width: 40 },
      { header: 'Times Cited', key: 'count', width: 15 },
      { header: 'Questions Referenced', key: 'questions', width: 60 }
    ];
    
    // Calculate citation statistics
    const citationStats: { [key: string]: { count: number; questions: string[] } } = {};
    responses.forEach(response => {
      if (response.citations) {
        response.citations.forEach((citation: any) => {
          if (!citationStats[citation.document]) {
            citationStats[citation.document] = {
              count: 0,
              questions: []
            };
          }
          citationStats[citation.document].count++;
          if (!citationStats[citation.document].questions.includes(response.question)) {
            citationStats[citation.document].questions.push(response.question);
          }
        });
      }
    });
    
    // Add citation statistics to sheet
    Object.entries(citationStats).forEach(([doc, stats]) => {
      citationSheet.addRow({
        document: doc,
        count: stats.count,
        questions: stats.questions.join('; ')
      });
    });
    
    // Style the citation sheet header
    citationSheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    citationSheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF10B981' }
    };
    
    // Generate Excel file
    const buffer = await workbook.xlsx.writeBuffer();
    return buffer;
  }

  categorizeQuestion(question: string) {
    const lowerQuestion = question.toLowerCase();
    
    if (lowerQuestion.includes('encrypt') || lowerQuestion.includes('security')) {
      return 'Security';
    }
    if (lowerQuestion.includes('gdpr') || lowerQuestion.includes('compliance') || lowerQuestion.includes('soc')) {
      return 'Compliance';
    }
    if (lowerQuestion.includes('data') || lowerQuestion.includes('backup')) {
      return 'Data Management';
    }
    if (lowerQuestion.includes('access') || lowerQuestion.includes('authentication')) {
      return 'Access Control';
    }
    if (lowerQuestion.includes('incident') || lowerQuestion.includes('breach')) {
      return 'Incident Response';
    }
    if (lowerQuestion.includes('vendor') || lowerQuestion.includes('third')) {
      return 'Vendor Management';
    }
    
    return 'General';
  }

  // Extract questions from files
  async extractQuestionsFromFile(file: File) {
    try {
      let data;
      
      if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
        const result: any = await this.processFileWithContent(file);
        data = result.content.data;
      } else if (file.name.endsWith('.csv')) {
        const result: any = await this.processCSV(file);
        data = result.data;
      } else {
        return [];
      }
      
      const questionColumns = [
        'question', 'questions', 'query', 'queries', 
        'requirement', 'requirements', 'item', 'q',
        'security question', 'compliance requirement',
        'request', 'inquiry', 'assessment item'
      ];
      
      const questions: string[] = [];
      const processedQuestions = new Set<string>();
      
      data.forEach((row: any) => {
        for (const col of questionColumns) {
          const value = row[col] || 
                       row[col?.toUpperCase()] || 
                       row[col?.charAt(0).toUpperCase() + col?.slice(1)];
          
          if (value && typeof value === 'string' && value.trim()) {
            const trimmedValue = value.trim();
            if (!processedQuestions.has(trimmedValue) && trimmedValue.length > 10) {
              questions.push(trimmedValue);
              processedQuestions.add(trimmedValue);
              break;
            }
          }
        }
      });
      
      return questions;
    } catch (error) {
      console.error('Error extracting questions:', error);
      return [];
    }
  }

  // Legacy methods for backward compatibility
  async processExcelFile(file: File) {
    return this.processFileWithContent(file);
  }

  async processCSV(file: File) {
    return new Promise((resolve, reject) => {
      Papa.parse(file, {
        complete: (results) => resolve(results),
        error: (error) => reject(error),
        header: true,
        dynamicTyping: true,
        skipEmptyLines: true,
        delimitersToGuess: [',', '\t', '|', ';']
      });
    });
  }

  categorizeComplianceFramework(question: string) {
    const lowerQuestion = question.toLowerCase();
    
    // SOC2 patterns
    if (lowerQuestion.includes('soc2') || lowerQuestion.includes('soc 2') || 
        lowerQuestion.includes('trust services criteria') || lowerQuestion.includes('cc6.1') ||
        lowerQuestion.includes('cc7.2') || lowerQuestion.includes('availability') ||
        lowerQuestion.includes('confidentiality') || lowerQuestion.includes('processing integrity')) {
      return 'SOC2';
    }
    
    // ISO27001 patterns
    if (lowerQuestion.includes('iso27001') || lowerQuestion.includes('iso 27001') ||
        lowerQuestion.includes('information security management') || lowerQuestion.includes('isms') ||
        lowerQuestion.includes('annex a') || lowerQuestion.includes('control objectives')) {
      return 'ISO27001';
    }
    
    // HIPAA patterns
    if (lowerQuestion.includes('hipaa') || lowerQuestion.includes('phi') ||
        lowerQuestion.includes('protected health information') || lowerQuestion.includes('healthcare') ||
        lowerQuestion.includes('hitech') || lowerQuestion.includes('breach notification')) {
      return 'HIPAA';
    }
    
    // GDPR patterns
    if (lowerQuestion.includes('gdpr') || lowerQuestion.includes('data protection') ||
        lowerQuestion.includes('personal data') || lowerQuestion.includes('data subject') ||
        lowerQuestion.includes('consent') || lowerQuestion.includes('right to be forgotten')) {
      return 'GDPR';
    }
    
    // PCI DSS patterns
    if (lowerQuestion.includes('pci') || lowerQuestion.includes('pci dss') ||
        lowerQuestion.includes('cardholder data') || lowerQuestion.includes('payment card') ||
        lowerQuestion.includes('merchant') || lowerQuestion.includes('payment processing')) {
      return 'PCI DSS';
    }
    
    return 'General';
  }

  calculateConfidenceScore(response: string, sources: { files: number; websites: number; internalDocs: number }) {
    let score = 0.5; // Base score
    
    // Increase confidence based on source count
    const totalSources = sources.files + sources.websites + sources.internalDocs;
    if (totalSources > 0) {
      score += Math.min(0.3, totalSources * 0.1);
    }
    
    // Increase confidence if response has citations
    if (response.includes('[') && response.includes(']')) {
      score += 0.2;
    }
    
    // Increase confidence if response mentions specific standards
    const standards = ['SOC2', 'ISO27001', 'HIPAA', 'GDPR', 'PCI DSS', 'NIST', 'COBIT'];
    const hasStandard = standards.some(standard => 
      response.toLowerCase().includes(standard.toLowerCase())
    );
    if (hasStandard) {
      score += 0.1;
    }
    
    // Increase confidence if response is detailed (more than 50 characters)
    if (response.length > 50) {
      score += 0.1;
    }
    
    // Cap at 1.0
    return Math.min(1.0, score);
  }
}

const claudeService = new ClaudeService();
export default claudeService;