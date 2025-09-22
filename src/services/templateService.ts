export interface ResponseTemplate {
  id: string;
  question: string;
  response: string;
  category: string;
  framework: string;
  tags: string[];
  confidence: number;
}

export const COMMON_SECURITY_TEMPLATES: ResponseTemplate[] = [
  // SOC2 Templates
  {
    id: 'soc2-001',
    question: 'Do you have SOC2 Type II certification?',
    response: 'Yes, we maintain SOC2 Type II certification [SOC2 Type II Report, 2024]. Our most recent audit was completed in January 2024 with no critical findings. The audit covers all five Trust Services Criteria: Security, Availability, Processing Integrity, Confidentiality, and Privacy.',
    category: 'Compliance',
    framework: 'SOC2',
    tags: ['certification', 'audit', 'compliance'],
    confidence: 0.95
  },
  {
    id: 'soc2-002',
    question: 'What are your data encryption standards?',
    response: 'We use AES-256 encryption for data at rest and TLS 1.2+ for data in transit [Information Security Policy, Section 4.2]. All encryption keys are managed through AWS KMS with automatic key rotation every 90 days.',
    category: 'Security',
    framework: 'SOC2',
    tags: ['encryption', 'data protection', 'keys'],
    confidence: 0.9
  },
  {
    id: 'soc2-003',
    question: 'How do you ensure system availability?',
    response: 'We maintain 99.9% uptime SLA with redundant infrastructure across multiple AWS availability zones [Business Continuity Plan, Section 3.1]. Our systems are monitored 24/7 with automated failover capabilities.',
    category: 'Security',
    framework: 'SOC2',
    tags: ['availability', 'uptime', 'redundancy'],
    confidence: 0.85
  },

  // ISO27001 Templates
  {
    id: 'iso-001',
    question: 'Do you have ISO27001 certification?',
    response: 'Yes, we are ISO27001:2013 certified [ISO27001 Certificate, 2024]. Our Information Security Management System (ISMS) is regularly audited and maintained according to international standards.',
    category: 'Compliance',
    framework: 'ISO27001',
    tags: ['certification', 'isms', 'international'],
    confidence: 0.95
  },
  {
    id: 'iso-002',
    question: 'How do you manage information security risks?',
    response: 'We follow ISO27001 risk management framework with annual risk assessments [Risk Management Policy, Section 2.1]. All identified risks are documented, assessed, and treated according to our risk appetite.',
    category: 'Security',
    framework: 'ISO27001',
    tags: ['risk management', 'assessment', 'treatment'],
    confidence: 0.9
  },

  // HIPAA Templates
  {
    id: 'hipaa-001',
    question: 'Are you HIPAA compliant?',
    response: 'Yes, we are fully HIPAA compliant [HIPAA Compliance Assessment, 2024]. We have implemented all required administrative, physical, and technical safeguards as specified in the HIPAA Security Rule.',
    category: 'Compliance',
    framework: 'HIPAA',
    tags: ['healthcare', 'phi', 'safeguards'],
    confidence: 0.9
  },
  {
    id: 'hipaa-002',
    question: 'How do you protect Protected Health Information (PHI)?',
    response: 'PHI is encrypted at rest and in transit using AES-256 encryption [HIPAA Security Policy, Section 5.2]. Access is restricted to authorized personnel only with role-based access controls and audit logging.',
    category: 'Security',
    framework: 'HIPAA',
    tags: ['phi', 'encryption', 'access control'],
    confidence: 0.9
  },

  // GDPR Templates
  {
    id: 'gdpr-001',
    question: 'Are you GDPR compliant?',
    response: 'Yes, we are fully GDPR compliant [Data Protection Impact Assessment, 2024]. We have implemented comprehensive data protection measures including data minimization, purpose limitation, and individual rights management.',
    category: 'Compliance',
    framework: 'GDPR',
    tags: ['privacy', 'data protection', 'individual rights'],
    confidence: 0.9
  },
  {
    id: 'gdpr-002',
    question: 'How do you handle data subject requests?',
    response: 'We have a dedicated Data Subject Request process [GDPR Procedure, Section 4.1] with a 30-day response time. Requests are handled through our privacy portal with automated tracking and verification.',
    category: 'Compliance',
    framework: 'GDPR',
    tags: ['data subject rights', 'requests', 'privacy'],
    confidence: 0.85
  },

  // General Security Templates
  {
    id: 'sec-001',
    question: 'Do you perform background checks on employees?',
    response: 'Yes, we conduct comprehensive background checks for all employees [HR Security Policy, Section 3.2]. This includes criminal history, employment verification, and reference checks.',
    category: 'Security',
    framework: 'General',
    tags: ['background checks', 'employees', 'screening'],
    confidence: 0.9
  },
  {
    id: 'sec-002',
    question: 'What is your incident response process?',
    response: 'We have a documented incident response plan [Incident Response Procedure, Section 2.1] with defined roles, escalation procedures, and communication protocols. Incidents are classified and responded to within defined timeframes.',
    category: 'Security',
    framework: 'General',
    tags: ['incident response', 'security', 'procedures'],
    confidence: 0.85
  },
  {
    id: 'sec-003',
    question: 'How often do you perform security training?',
    response: 'All employees receive annual security awareness training [Security Training Program, 2024]. Additional role-specific training is provided for security-sensitive positions. Training completion is tracked and monitored.',
    category: 'Security',
    framework: 'General',
    tags: ['training', 'awareness', 'education'],
    confidence: 0.9
  },
  {
    id: 'sec-004',
    question: 'Do you have a business continuity plan?',
    response: 'Yes, we maintain a comprehensive business continuity plan [BCP Document, Version 3.1] that is tested annually. The plan includes disaster recovery procedures, backup systems, and communication protocols.',
    category: 'Security',
    framework: 'General',
    tags: ['business continuity', 'disaster recovery', 'backup'],
    confidence: 0.85
  },
  {
    id: 'sec-005',
    question: 'What is your data retention policy?',
    response: 'We have a defined data retention policy [Data Retention Policy, Section 4.1] that specifies retention periods for different data types. Data is automatically purged according to legal and business requirements.',
    category: 'Data Management',
    framework: 'General',
    tags: ['data retention', 'purge', 'policy'],
    confidence: 0.8
  },
  {
    id: 'sec-006',
    question: 'How do you monitor system access?',
    response: 'We use comprehensive access monitoring with SIEM tools [Security Monitoring Policy, Section 3.2]. All access attempts are logged, monitored, and analyzed for suspicious activity with automated alerting.',
    category: 'Access Control',
    framework: 'General',
    tags: ['monitoring', 'access', 'siem'],
    confidence: 0.85
  },
  {
    id: 'sec-007',
    question: 'Do you use multi-factor authentication?',
    response: 'Yes, MFA is mandatory for all user accounts [Access Control Policy, Section 2.3]. We support multiple MFA methods including SMS, authenticator apps, and hardware tokens.',
    category: 'Access Control',
    framework: 'General',
    tags: ['mfa', 'authentication', 'security'],
    confidence: 0.9
  },
  {
    id: 'sec-008',
    question: 'How do you handle vendor security assessments?',
    response: 'We conduct annual security assessments of all vendors [Vendor Management Policy, Section 4.1]. Vendors must complete security questionnaires and provide evidence of their security controls.',
    category: 'Security',
    framework: 'General',
    tags: ['vendor', 'assessment', 'third-party'],
    confidence: 0.8
  },
  {
    id: 'sec-009',
    question: 'What is your patch management process?',
    response: 'We have a defined patch management process [Patch Management Procedure, Section 2.1] with monthly security updates and emergency patches within 24 hours for critical vulnerabilities.',
    category: 'Security',
    framework: 'General',
    tags: ['patching', 'updates', 'vulnerabilities'],
    confidence: 0.85
  },
  {
    id: 'sec-010',
    question: 'Do you perform penetration testing?',
    response: 'Yes, we conduct annual third-party penetration testing [Penetration Testing Report, 2024]. Additional testing is performed after significant system changes or security incidents.',
    category: 'Security',
    framework: 'General',
    tags: ['penetration testing', 'security testing', 'vulnerability'],
    confidence: 0.9
  },

  // Data Management Templates
  {
    id: 'data-001',
    question: 'Where is your data stored?',
    response: 'Data is stored in AWS us-east-1 region with cross-region backup [Data Residency Policy, Section 2.1]. We maintain data sovereignty requirements and do not transfer data outside approved jurisdictions.',
    category: 'Data Management',
    framework: 'General',
    tags: ['data residency', 'aws', 'storage'],
    confidence: 0.9
  },
  {
    id: 'data-002',
    question: 'How do you backup your data?',
    response: 'We maintain automated daily backups with 30-day retention [Backup Policy, Section 3.1]. Backups are encrypted and stored in geographically separate locations with tested recovery procedures.',
    category: 'Data Management',
    framework: 'General',
    tags: ['backup', 'recovery', 'retention'],
    confidence: 0.9
  },
  {
    id: 'data-003',
    question: 'Do you have data loss prevention (DLP)?',
    response: 'Yes, we have implemented DLP controls [DLP Policy, Section 2.1] that monitor and prevent unauthorized data exfiltration. All data transfers are logged and monitored for policy violations.',
    category: 'Data Management',
    framework: 'General',
    tags: ['dlp', 'data protection', 'monitoring'],
    confidence: 0.85
  },

  // Access Control Templates
  {
    id: 'access-001',
    question: 'How do you manage user access?',
    response: 'We use role-based access control (RBAC) with principle of least privilege [Access Management Policy, Section 2.1]. Access is granted based on job function and regularly reviewed for appropriateness.',
    category: 'Access Control',
    framework: 'General',
    tags: ['rbac', 'access control', 'least privilege'],
    confidence: 0.9
  },
  {
    id: 'access-002',
    question: 'Do you have single sign-on (SSO)?',
    response: 'Yes, we support SSO through SAML 2.0 and OAuth 2.0 [SSO Configuration, 2024]. Integration is available with major identity providers including Active Directory and Okta.',
    category: 'Access Control',
    framework: 'General',
    tags: ['sso', 'saml', 'oauth'],
    confidence: 0.85
  },
  {
    id: 'access-003',
    question: 'How do you handle privileged access?',
    response: 'Privileged access is managed through a privileged access management (PAM) solution [PAM Policy, Section 3.1]. All privileged sessions are monitored, recorded, and require approval.',
    category: 'Access Control',
    framework: 'General',
    tags: ['privileged access', 'pam', 'monitoring'],
    confidence: 0.85
  }
];

class TemplateService {
  // Find template by question similarity
  findTemplate(question: string): ResponseTemplate | null {
    const lowerQuestion = question.toLowerCase();
    
    // Direct match first
    const directMatch = COMMON_SECURITY_TEMPLATES.find(template => 
      template.question.toLowerCase() === lowerQuestion
    );
    
    if (directMatch) return directMatch;
    
    // Fuzzy match based on keywords
    const keywords = this.extractKeywords(lowerQuestion);
    let bestMatch = null;
    let bestScore = 0;
    
    COMMON_SECURITY_TEMPLATES.forEach(template => {
      const templateKeywords = this.extractKeywords(template.question.toLowerCase());
      const score = this.calculateSimilarity(keywords, templateKeywords);
      
      if (score > bestScore && score > 0.6) {
        bestScore = score;
        bestMatch = template;
      }
    });
    
    return bestMatch;
  }

  // Extract keywords from question
  private extractKeywords(question: string): string[] {
    const stopWords = ['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'how', 'what', 'when', 'where', 'why', 'do', 'does', 'is', 'are', 'was', 'were', 'have', 'has', 'had'];
    
    return question
      .split(/\s+/)
      .map(word => word.replace(/[^\w]/g, ''))
      .filter(word => word.length > 2 && !stopWords.includes(word));
  }

  // Calculate similarity between keyword sets
  private calculateSimilarity(keywords1: string[], keywords2: string[]): number {
    const set1 = new Set(keywords1);
    const set2 = new Set(keywords2);
    
    const intersection = new Set(Array.from(set1).filter(x => set2.has(x)));
    const union = new Set([...Array.from(set1), ...Array.from(set2)]);
    
    return intersection.size / union.size;
  }

  // Get templates by framework
  getTemplatesByFramework(framework: string): ResponseTemplate[] {
    return COMMON_SECURITY_TEMPLATES.filter(template => 
      template.framework === framework
    );
  }

  // Get templates by category
  getTemplatesByCategory(category: string): ResponseTemplate[] {
    return COMMON_SECURITY_TEMPLATES.filter(template => 
      template.category === category
    );
  }

  // Search templates
  searchTemplates(query: string): ResponseTemplate[] {
    const lowerQuery = query.toLowerCase();
    
    return COMMON_SECURITY_TEMPLATES.filter(template =>
      template.question.toLowerCase().includes(lowerQuery) ||
      template.response.toLowerCase().includes(lowerQuery) ||
      template.tags.some(tag => tag.toLowerCase().includes(lowerQuery))
    );
  }

  // Get all frameworks
  getFrameworks(): string[] {
    const frameworks = new Set(COMMON_SECURITY_TEMPLATES.map(t => t.framework));
    return Array.from(frameworks);
  }

  // Get all categories
  getCategories(): string[] {
    const categories = new Set(COMMON_SECURITY_TEMPLATES.map(t => t.category));
    return Array.from(categories);
  }
}

export default new TemplateService();
