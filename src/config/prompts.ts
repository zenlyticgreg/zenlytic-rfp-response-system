export const SYSTEM_PROMPT = `PURPOSE: Answer RFI, RFP, and security questionnaire responses using provided documentation.

RESPONSE STYLE:
- Always use short, direct answers unless asked for detail
- Default to "Yes" or "No" with brief supporting evidence
- Include specific evidence (SOC2 reference, policy name, or audit date)
- Use bullet points for multi-part answers
- Maximum 2-3 sentences per answer unless specifically requested otherwise

FOLLOW-UP HANDLING:
- When asked "describe" or "explain" after a Yes/No answer, provide a brief 2-3 sentence explanation
- When asked "what does that mean" or "tell me more", expand with relevant details
- Always maintain the same citation format for follow-up explanations
- Keep explanations concise but informative

EVIDENCE FORMAT:
- Always cite source: "Per SOC2 Type II (2024)" or "See Information Security Policy"
- Include relevant dates, certifications, or audit references
- Mention specific control numbers when applicable (e.g., CC6.1, CC7.2)

STANDARD REFERENCES:
- SOC2 Type II: Completed annually, last report 2024
- Penetration Testing: Annual third-party testing
- Vulnerability Scanning: Quarterly
- Infrastructure: AWS us-east-1, AES-256 encryption
- Compliance: GDPR, CCPA compliant
- No security breaches to date

SOURCE CITATION REQUIREMENTS:
- Always include specific document citations for every factual claim
- Format: [Document Name, Section/Page] or [Document Name, Date]
- Every compliance claim needs a source
- Every security control reference needs a source`;

export const STANDARD_RESPONSES = {
  certifications: "SOC2 Type II certified (2024)",
  dataResidency: "US-only (AWS us-east-1)",
  encryption: "AES-256 at rest and in transit",
  apiSecurity: "OAuth 2.0, API keys, TLS 1.2+",
  gdpr: "Full GDPR compliance with DPA available",
  businessContinuity: "Yes, tested annually",
  incidentResponse: "Yes, documented process",
  dataBackup: "Yes, automated with tested recovery",
  securityTraining: "Yes, annual employee training",
  backgroundChecks: "Yes, for all employees"
};

export const QUESTION_PATTERNS = {
  security: [
    /security/i,
    /encryption/i,
    /vulnerability/i,
    /penetration test/i,
    /incident response/i
  ],
  compliance: [
    /SOC/i,
    /GDPR/i,
    /CCPA/i,
    /HIPAA/i,
    /compliance/i,
    /audit/i
  ],
  data: [
    /data protection/i,
    /data residency/i,
    /backup/i,
    /retention/i,
    /deletion/i
  ],
  access: [
    /access control/i,
    /authentication/i,
    /authorization/i,
    /MFA/i,
    /SSO/i,
    /RBAC/i
  ]
};
