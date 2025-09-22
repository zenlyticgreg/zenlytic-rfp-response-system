import { SYSTEM_PROMPT, STANDARD_RESPONSES, QUESTION_PATTERNS } from '../config/prompts';

export interface RFPResponse {
  id: string;
  question: string;
  response: string;
  category: string;
  confidence: number;
  sources: string[];
  timestamp: Date;
}

export class RFPService {
  private apiKey: string;

  constructor() {
    this.apiKey = process.env.REACT_APP_ANTHROPIC_API_KEY || '';
    if (!this.apiKey) {
      throw new Error('API key not found. Please check your .env file.');
    }
  }

  /**
   * Categorize a question based on content patterns
   */
  private categorizeQuestion(question: string): string {
    const lowerQuestion = question.toLowerCase();
    
    for (const [category, patterns] of Object.entries(QUESTION_PATTERNS)) {
      if (patterns.some(pattern => pattern.test(lowerQuestion))) {
        return category.charAt(0).toUpperCase() + category.slice(1);
      }
    }
    
    return 'General';
  }

  /**
   * Get standard response for common questions
   */
  private getStandardResponse(question: string): string | null {
    const lowerQuestion = question.toLowerCase();
    
    // Check for common patterns and return standard responses
    if (lowerQuestion.includes('soc') || lowerQuestion.includes('certification')) {
      return STANDARD_RESPONSES.certifications;
    }
    if (lowerQuestion.includes('data residency') || lowerQuestion.includes('where is data stored')) {
      return STANDARD_RESPONSES.dataResidency;
    }
    if (lowerQuestion.includes('encryption')) {
      return STANDARD_RESPONSES.encryption;
    }
    if (lowerQuestion.includes('api security') || lowerQuestion.includes('api access')) {
      return STANDARD_RESPONSES.apiSecurity;
    }
    if (lowerQuestion.includes('gdpr')) {
      return STANDARD_RESPONSES.gdpr;
    }
    if (lowerQuestion.includes('business continuity') || lowerQuestion.includes('disaster recovery')) {
      return STANDARD_RESPONSES.businessContinuity;
    }
    if (lowerQuestion.includes('incident response')) {
      return STANDARD_RESPONSES.incidentResponse;
    }
    if (lowerQuestion.includes('backup') || lowerQuestion.includes('data backup')) {
      return STANDARD_RESPONSES.dataBackup;
    }
    if (lowerQuestion.includes('security training') || lowerQuestion.includes('employee training')) {
      return STANDARD_RESPONSES.securityTraining;
    }
    if (lowerQuestion.includes('background check') || lowerQuestion.includes('background screening')) {
      return STANDARD_RESPONSES.backgroundChecks;
    }
    
    return null;
  }

  /**
   * Generate AI response using Claude
   */
  private async generateAIResponse(question: string, category: string): Promise<string> {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': this.apiKey,
        'Content-Type': 'application/json',
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-3-sonnet-20240229',
        max_tokens: 2000,
        messages: [{
          role: 'user',
          content: `${SYSTEM_PROMPT}\n\nQuestion: ${question}\n\nCategory: ${category}\n\nPlease provide a professional response following the guidelines above.`
        }]
      })
    });

    if (!response.ok) {
      throw new Error(`API request failed: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data.content[0].text;
  }

  /**
   * Generate response for a single question
   */
  async generateResponse(question: string): Promise<RFPResponse> {
    const category = this.categorizeQuestion(question);
    const standardResponse = this.getStandardResponse(question);
    
    let response: string;
    let confidence: number;
    let sources: string[] = [];

    if (standardResponse) {
      // Use standard response for common questions
      response = standardResponse;
      confidence = 0.95;
      sources = ['Standard Response Library'];
    } else {
      // Generate AI response for complex questions
      try {
        response = await this.generateAIResponse(question, category);
        confidence = 0.85;
        sources = ['AI Generated Response'];
      } catch (error) {
        console.error('Error generating AI response:', error);
        response = `Unable to generate response: ${error instanceof Error ? error.message : 'Unknown error'}`;
        confidence = 0.1;
        sources = ['Error'];
      }
    }

    return {
      id: Date.now().toString(),
      question,
      response,
      category,
      confidence,
      sources,
      timestamp: new Date()
    };
  }

  /**
   * Generate responses for multiple questions
   */
  async generateBulkResponses(questions: string[]): Promise<RFPResponse[]> {
    const responses: RFPResponse[] = [];
    
    for (const question of questions) {
      try {
        const response = await this.generateResponse(question);
        responses.push(response);
        
        // Add small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 100));
      } catch (error) {
        console.error(`Error processing question: ${question}`, error);
        responses.push({
          id: Date.now().toString(),
          question,
          response: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
          category: 'Error',
          confidence: 0,
          sources: ['Error'],
          timestamp: new Date()
        });
      }
    }
    
    return responses;
  }

  /**
   * Extract questions from text (basic implementation)
   */
  extractQuestions(text: string): string[] {
    // Simple question extraction - can be enhanced with more sophisticated parsing
    const questionRegex = /[.!?]*\?/g;
    const sentences = text.split(/[.!?]+/);
    
    return sentences
      .filter(sentence => sentence.trim().length > 10 && sentence.includes('?'))
      .map(sentence => sentence.trim() + '?')
      .filter(question => question.length > 20);
  }
}

// Export singleton instance
export const rfpService = new RFPService();
