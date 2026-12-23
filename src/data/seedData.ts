import { Organization, RawThreatRecord } from '../types';

export const SEED_ORGANIZATIONS: Organization[] = [
  {
    id: 'org-northstar',
    name: 'Northstar Health Systems',
    domain: 'northstarhealth.example',
    industry: 'Healthcare',
    digitalAssets: [
      'Patient Portal',
      'EHR Gateway',
      'Staff VPN',
      'Billing API',
      'Pharmacy SSO',
    ],
    securityStatus: 'At Risk',
    contactTeam: 'Clinical Security Ops',
    region: 'North America',
  },
  {
    id: 'org-crestline',
    name: 'Crestline Financial Group',
    domain: 'crestlinefin.example',
    industry: 'Banking & FinTech',
    digitalAssets: [
      'Online Banking Portal',
      'Treasury API',
      'Corporate SSO',
      'Loan Servicing Hub',
      'Card Processing Node',
    ],
    securityStatus: 'Critical Watch',
    contactTeam: 'Enterprise Cyber Defense',
    region: 'North America & EU',
  },
  {
    id: 'org-solstice',
    name: 'Solstice Cloud Labs',
    domain: 'solsticecloud.example',
    industry: 'Cloud SaaS',
    digitalAssets: [
      'Customer Console',
      'CI/CD Registry',
      'IAM Provider',
      'Dev Staging Cluster',
      'Support Desk Portal',
    ],
    securityStatus: 'Guarded',
    contactTeam: 'Platform Trust Team',
    region: 'Global',
  },
  {
    id: 'org-veridian',
    name: 'Veridian Retail Networks',
    domain: 'veridianretail.example',
    industry: 'E-Commerce & Retail',
    digitalAssets: [
      'Storefront Checkout',
      'Loyalty Database',
      'Vendor Portal',
      'Warehouse ERP',
      'POS Gateway',
    ],
    securityStatus: 'Guarded',
    contactTeam: 'Retail Infrastructure Sec',
    region: 'APAC & North America',
  },
  {
    id: 'org-harborline',
    name: 'Harborline Logistics Co.',
    domain: 'harborlinelogistics.example',
    industry: 'Supply Chain & Logistics',
    digitalAssets: [
      'Fleet Telemetry Hub',
      'Customs EDI',
      'Partner Extranet',
      'Carrier Mobile App',
      'Freight Scheduling API',
    ],
    securityStatus: 'Strong',
    contactTeam: 'Logistics IT Security',
    region: 'Europe & APAC',
  },
];

/**
 * 36 unique synthetic threat intelligence records + 3 intentionally tagged duplicate/irrelevant
 * records to demonstrate the preprocessing and deduplication pipeline accurately.
 * Strictly synthetic demonstration data — zero real credentials or PII.
 */
export const SEED_RAW_THREATS: RawThreatRecord[] = [
  // --- Northstar Health Systems (7) ---
  {
    id: 'DS-2026-001',
    title: 'Synthetic VPN credential bundle referencing hospital domain',
    category: 'Credential Exposure',
    organizationId: 'org-northstar',
    detectionDate: '2026-12-22',
    detectionTime: '08:40 UTC',
    severity: 'Critical',
    confidence: 93,
    status: 'Open',
    summary:
      'A synthetic paste entry mirrors placeholder employee login pairs formatted for the Staff VPN gateway.',
    potentialImpact:
      'Unauthorized remote entry could expose internal administrative tools and increase lateral movement risk near clinical networks.',
    affectedAssets: ['Staff VPN', 'Pharmacy SSO'],
    recommendedActions: [
      'Reset affected placeholder accounts and enforce password complexity.',
      'Enable phishing-resistant MFA on Staff VPN and Pharmacy SSO.',
      'Revoke active VPN session tokens and inspect login anomalies.',
    ],
    relevanceReason:
      'Domain format matches northstarhealth.example remote access endpoints used by clinical staff.',
    sourceFeed: 'Synthetic Paste Feed',
  },
  {
    id: 'DS-2026-002',
    title: 'Lookalike patient billing portal phishing kit reported',
    category: 'Phishing Reports',
    organizationId: 'org-northstar',
    detectionDate: '2026-12-20',
    detectionTime: '14:15 UTC',
    severity: 'High',
    confidence: 88,
    status: 'Investigating',
    summary:
      'Abuse telemetry flagged a synthetic typosquatted domain impersonating the Northstar billing sign-in workflow.',
    potentialImpact:
      'Patients or staff could mistakenly enter account details on a spoofed page, generating support overhead and account takeover attempts.',
    affectedAssets: ['Patient Portal', 'Billing API'],
    recommendedActions: [
      'Issue clear phishing awareness notice to patients and billing staff.',
      'Enforce strict DMARC, DKIM, and SPF policies on outbound email.',
      'Submit takedown request through authorized domain registrar channels.',
    ],
    relevanceReason:
      'Visual layout and wording imitate Northstar Health Systems billing reminders.',
    sourceFeed: 'Synthetic Brand Protection Feed',
  },
  {
    id: 'DS-2026-003',
    title: 'Unverified claim of archived billing export snippet',
    category: 'Sensitive Data Leaks',
    organizationId: 'org-northstar',
    detectionDate: '2026-12-18',
    detectionTime: '11:05 UTC',
    severity: 'Critical',
    confidence: 82,
    status: 'Reviewed',
    summary:
      'A demonstration forum record alleges access to a redacted billing schema sample tied to a third-party invoice vendor.',
    potentialImpact:
      'Confirmed leakage of billing structures or records could trigger regulatory reporting obligations and reputational harm.',
    affectedAssets: ['Billing API', 'EHR Gateway'],
    recommendedActions: [
      'Audit third-party invoice vendor access logs and rotate API keys.',
      'Restrict export permissions using least-privilege controls.',
      'Increase data loss monitoring on outbound API transfers.',
    ],
    relevanceReason:
      'Column naming pattern resembles the Billing API export format documented for Northstar.',
    sourceFeed: 'Synthetic Forum Feed',
  },
  {
    id: 'DS-2026-004',
    title: 'Automated credential-stuffing spike on Patient Portal',
    category: 'Suspicious Activity',
    organizationId: 'org-northstar',
    detectionDate: '2026-12-15',
    detectionTime: '22:18 UTC',
    severity: 'High',
    confidence: 90,
    status: 'Open',
    summary:
      'Synthetic access telemetry recorded repeated automated login bursts across multiple distributed regions.',
    potentialImpact:
      'Reused weak passwords could be guessed automatically, causing unauthorized profile access and service slowdowns.',
    affectedAssets: ['Patient Portal'],
    recommendedActions: [
      'Enable adaptive rate limiting and bot challenge rules.',
      'Notify impacted users to update weak or reused passwords.',
      'Expand security monitoring alerts for impossible-travel logins.',
    ],
    relevanceReason:
      'Login bursts specifically target Northstar patient authentication endpoints.',
    sourceFeed: 'Synthetic Telemetry Feed',
  },
  {
    id: 'DS-2026-005',
    title: 'Malicious macro document theme targeting clinic schedulers',
    category: 'Malware Reports',
    organizationId: 'org-northstar',
    detectionDate: '2026-12-11',
    detectionTime: '09:50 UTC',
    severity: 'Medium',
    confidence: 76,
    status: 'Investigating',
    summary:
      'Synthetic malware sandbox notes describe a document lure disguised as an updated shift schedule attachment.',
    potentialImpact:
      'Endpoint execution on scheduling workstations could introduce persistence or credential-harvesting software.',
    affectedAssets: ['Staff VPN', 'EHR Gateway'],
    recommendedActions: [
      'Block unsigned macros by default via endpoint security policy.',
      'Ensure operating systems and office suites have the latest patches.',
      'Run targeted endpoint scans across scheduling departments.',
    ],
    relevanceReason:
      'Attachment naming conventions mirror internal Northstar scheduling notices.',
    sourceFeed: 'Synthetic Malware Sandbox',
  },
  {
    id: 'DS-2026-006',
    title: 'Expired staging certificate spotted on pharmacy subdomain',
    category: 'Suspicious Activity',
    organizationId: 'org-northstar',
    detectionDate: '2026-12-06',
    detectionTime: '16:30 UTC',
    severity: 'Low',
    confidence: 84,
    status: 'Resolved',
    summary:
      'External hygiene check identified a deprecated synthetic test endpoint still resolvable via public DNS.',
    potentialImpact:
      'Forgotten test endpoints can expose outdated configurations or create confusion with production portals.',
    affectedAssets: ['Pharmacy SSO'],
    recommendedActions: [
      'Decommission unused DNS entries after verification.',
      'Schedule automated TLS certificate renewal monitoring.',
    ],
    relevanceReason:
      'Subdomain belongs directly to the northstarhealth.example DNS zone.',
    sourceFeed: 'Synthetic Hygiene Scan',
  },
  {
    id: 'DS-2026-007',
    title: 'Simulated vendor support ticket phishing lure',
    category: 'Phishing Reports',
    organizationId: 'org-northstar',
    detectionDate: '2026-11-29',
    detectionTime: '13:12 UTC',
    severity: 'Medium',
    confidence: 79,
    status: 'Resolved',
    summary:
      'Demonstration alert captured emails pretending to reset EHR Gateway support tickets.',
    potentialImpact:
      'Support staff clicking spoofed links could expose single-sign-on session cookies.',
    affectedAssets: ['EHR Gateway', 'Staff VPN'],
    recommendedActions: [
      'Verify support requests inside the official ticketing portal.',
      'Enable session timeout policies and MFA step-up checks.',
    ],
    relevanceReason:
      'References Northstar IT helpdesk ticket numbering format.',
    sourceFeed: 'Synthetic Brand Protection Feed',
  },

  // --- Crestline Financial Group (8) ---
  {
    id: 'DS-2026-008',
    title: 'Corporate SSO session token chatter in synthetic archive',
    category: 'Credential Exposure',
    organizationId: 'org-crestline',
    detectionDate: '2026-12-21',
    detectionTime: '19:22 UTC',
    severity: 'Critical',
    confidence: 96,
    status: 'Open',
    summary:
      'A high-confidence synthetic report references stolen-cookie formats aligned with Crestline corporate SSO tokens.',
    potentialImpact:
      'Valid session tokens can bypass basic password checks and grant temporary access to sensitive treasury workflows.',
    affectedAssets: ['Corporate SSO', 'Treasury API', 'Online Banking Portal'],
    recommendedActions: [
      'Revoke all active elevated Corporate SSO sessions immediately.',
      'Enforce hardware-backed MFA and device posture verification.',
      'Rotate Treasury API secrets and increase session anomaly alerting.',
    ],
    relevanceReason:
      'Token structure matches Crestline identity provider claims.',
    sourceFeed: 'Synthetic Forum Feed',
  },
  {
    id: 'DS-2026-009',
    title: 'Synthetic treasury schema discussion flagged for review',
    category: 'Sensitive Data Leaks',
    organizationId: 'org-crestline',
    detectionDate: '2026-12-20',
    detectionTime: '06:45 UTC',
    severity: 'Critical',
    confidence: 91,
    status: 'Investigating',
    summary:
      'Synthetic monitoring matched a leaked documentation fragment describing internal batch reconciliation endpoints.',
    potentialImpact:
      'Exposure of internal API specifications assists attackers in targeting financial settlement processes.',
    affectedAssets: ['Treasury API', 'Card Processing Node'],
    recommendedActions: [
      'Audit repository access controls and secret scanning rules.',
      'Rotate integration keys and tighten IP allowlists on Treasury API.',
      'Increase logging detail for abnormal batch API calls.',
    ],
    relevanceReason:
      'Contains internal service aliases specific to crestlinefin.example.',
    sourceFeed: 'Synthetic Paste Feed',
  },
  {
    id: 'DS-2026-010',
    title: 'Executive wire-approval phishing campaign alert',
    category: 'Phishing Reports',
    organizationId: 'org-crestline',
    detectionDate: '2026-12-19',
    detectionTime: '10:05 UTC',
    severity: 'High',
    confidence: 92,
    status: 'Open',
    summary:
      'Synthetic email intelligence notes targeted lookalike domains mimicking Crestline finance leadership approvals.',
    potentialImpact:
      'Social engineering against treasury staff could trigger unauthorized payment workflows or credential theft.',
    affectedAssets: ['Corporate SSO', 'Treasury API'],
    recommendedActions: [
      'Require out-of-band multi-person approval for payment changes.',
      'Deploy strict email impersonation filters and DMARC enforcement.',
      'Conduct focused executive phishing awareness briefings.',
    ],
    relevanceReason:
      'Display names and domain lookalikes target Crestline financial executives.',
    sourceFeed: 'Synthetic Brand Protection Feed',
  },
  {
    id: 'DS-2026-011',
    title: 'Endpoint trojan variant referencing banking browser plug-in',
    category: 'Malware Reports',
    organizationId: 'org-crestline',
    detectionDate: '2026-12-17',
    detectionTime: '15:48 UTC',
    severity: 'Critical',
    confidence: 87,
    status: 'Open',
    summary:
      'Synthetic malware indicator lists browser extension tampering targeting corporate online banking portals.',
    potentialImpact:
      'Compromised browsers could intercept session forms or redirect legitimate banking actions.',
    affectedAssets: ['Online Banking Portal', 'Loan Servicing Hub'],
    recommendedActions: [
      'Restrict browser extensions to an IT-approved allowlist.',
      'Apply latest browser and endpoint security patches.',
      'Monitor for unusual script injection or redirect activity.',
    ],
    relevanceReason:
      'Targeting list includes crestlinefin.example login URL patterns.',
    sourceFeed: 'Synthetic Malware Sandbox',
  },
  {
    id: 'DS-2026-012',
    title: 'Loan portal password reuse detected across test data',
    category: 'Credential Exposure',
    organizationId: 'org-crestline',
    detectionDate: '2026-12-14',
    detectionTime: '08:20 UTC',
    severity: 'High',
    confidence: 85,
    status: 'Reviewed',
    summary:
      'Simulated credential screening flagged overlap between external synthetic breaches and loan officer demo accounts.',
    potentialImpact:
      'Password reuse allows external compromise lists to unlock internal loan servicing tools.',
    affectedAssets: ['Loan Servicing Hub'],
    recommendedActions: [
      'Force password resets for matched accounts.',
      'Block commonly exposed passwords during account updates.',
      'Roll out MFA across every internal servicing portal.',
    ],
    relevanceReason:
      'Synthetic email aliases match Crestline loan operations department.',
    sourceFeed: 'Synthetic Paste Feed',
  },
  {
    id: 'DS-2026-013',
    title: 'Unusual night-time API enumeration on Card Processing Node',
    category: 'Suspicious Activity',
    organizationId: 'org-crestline',
    detectionDate: '2026-12-12',
    detectionTime: '03:14 UTC',
    severity: 'High',
    confidence: 89,
    status: 'Investigating',
    summary:
      'Synthetic gateway logs show systematic probing of non-existent endpoints during off-peak hours.',
    potentialImpact:
      'Reconnaissance can surface misconfigured API routes or overly verbose error responses.',
    affectedAssets: ['Card Processing Node', 'Treasury API'],
    recommendedActions: [
      'Tighten WAF rate limits and suppress stack-trace error details.',
      'Apply API gateway patches and validate schema enforcement.',
      'Escalate repeated probing IPs for automated blocking.',
    ],
    relevanceReason:
      'Probing directly hit production-style Crestline payment API paths.',
    sourceFeed: 'Synthetic Telemetry Feed',
  },
  {
    id: 'DS-2026-014',
    title: 'Spoofed mobile banking update page identified',
    category: 'Phishing Reports',
    organizationId: 'org-crestline',
    detectionDate: '2026-12-08',
    detectionTime: '17:02 UTC',
    severity: 'Medium',
    confidence: 81,
    status: 'Resolved',
    summary:
      'Brand monitoring captured a synthetic landing page prompting customers to install an unofficial banking app.',
    potentialImpact:
      'Customers installing unofficial packages risk credential disclosure and financial fraud.',
    affectedAssets: ['Online Banking Portal'],
    recommendedActions: [
      'Publish verified app store links inside official customer channels.',
      'Track lookalike domain registrations proactively.',
    ],
    relevanceReason:
      'Uses Crestline branding terms in synthetic page metadata.',
    sourceFeed: 'Synthetic Brand Protection Feed',
  },
  {
    id: 'DS-2026-015',
    title: 'Archived vendor compliance sheet flagged in public bucket',
    category: 'Sensitive Data Leaks',
    organizationId: 'org-crestline',
    detectionDate: '2026-12-02',
    detectionTime: '12:40 UTC',
    severity: 'Medium',
    confidence: 86,
    status: 'Resolved',
    summary:
      'Synthetic cloud posture alert detected a non-sensitive compliance draft inside a misconfigured storage container.',
    potentialImpact:
      'Publicly readable internal documents reveal vendor relationships and security control schedules.',
    affectedAssets: ['Loan Servicing Hub'],
    recommendedActions: [
      'Enforce block-public-access defaults across all cloud buckets.',
      'Run scheduled storage permission audits.',
    ],
    relevanceReason:
      'Bucket ownership tag maps to Crestline vendor management unit.',
    sourceFeed: 'Synthetic Hygiene Scan',
  },

  // --- Solstice Cloud Labs (7) ---
  {
    id: 'DS-2026-016',
    title: 'Synthetic CI/CD deployment token exposed in public mirror',
    category: 'Credential Exposure',
    organizationId: 'org-solstice',
    detectionDate: '2026-12-22',
    detectionTime: '05:10 UTC',
    severity: 'Critical',
    confidence: 95,
    status: 'Open',
    summary:
      'Automated synthetic code scanning flagged a dummy pipeline access token inside a mirrored configuration snippet.',
    potentialImpact:
      'Leaked build tokens can allow unauthorized artifact pushes or access to staging cloud resources.',
    affectedAssets: ['CI/CD Registry', 'Dev Staging Cluster'],
    recommendedActions: [
      'Revoke the exposed token immediately and issue short-lived credentials.',
      'Enable pre-commit secret scanning across developer repositories.',
      'Increase audit monitoring on CI/CD Registry push events.',
    ],
    relevanceReason:
      'Token prefix matches Solstice Cloud Labs pipeline naming conventions.',
    sourceFeed: 'Synthetic Code Exposure Feed',
  },
  {
    id: 'DS-2026-017',
    title: 'Synthetic customer console subdomain impersonation',
    category: 'Phishing Reports',
    organizationId: 'org-solstice',
    detectionDate: '2026-12-19',
    detectionTime: '11:35 UTC',
    severity: 'High',
    confidence: 87,
    status: 'Investigating',
    summary:
      'A newly registered synthetic domain mimics the Solstice Customer Console SSO login prompt.',
    potentialImpact:
      'Customer administrators entering credentials could expose multi-tenant workspace settings.',
    affectedAssets: ['Customer Console', 'IAM Provider'],
    recommendedActions: [
      'Alert workspace admins and recommend hardware-backed MFA.',
      'Monitor SSO telemetry for logins from unfamiliar autonomous systems.',
      'Pursue domain takedown through brand abuse partners.',
    ],
    relevanceReason:
      'Mirrors the Solstice SSO redirect path and product name.',
    sourceFeed: 'Synthetic Brand Protection Feed',
  },
  {
    id: 'DS-2026-018',
    title: 'Suspicious IAM role assumption pattern in staging',
    category: 'Suspicious Activity',
    organizationId: 'org-solstice',
    detectionDate: '2026-12-16',
    detectionTime: '18:55 UTC',
    severity: 'Medium',
    confidence: 80,
    status: 'Open',
    summary:
      'Synthetic cloud logs flagged repeated temporary role-switching from an unexpected CI runner subnet.',
    potentialImpact:
      'Misconfigured trust policies in staging could bridge access toward production IAM boundaries.',
    affectedAssets: ['IAM Provider', 'Dev Staging Cluster'],
    recommendedActions: [
      'Review IAM trust policies and restrict role assumption sources.',
      'Isolate staging permissions completely from production accounts.',
      'Enable real-time anomaly alerts for privileged role switches.',
    ],
    relevanceReason:
      'Role ARN pattern corresponds to Solstice Cloud Labs staging account.',
    sourceFeed: 'Synthetic Telemetry Feed',
  },
  {
    id: 'DS-2026-019',
    title: 'Redacted support attachment leak claim on forum',
    category: 'Sensitive Data Leaks',
    organizationId: 'org-solstice',
    detectionDate: '2026-12-13',
    detectionTime: '09:12 UTC',
    severity: 'High',
    confidence: 74,
    status: 'Reviewed',
    summary:
      'A synthetic forum post claims to hold sanitized diagnostic bundles uploaded to a support portal.',
    potentialImpact:
      'Diagnostic bundles can inadvertently reveal environment variables, hostnames, or internal topology.',
    affectedAssets: ['Support Desk Portal', 'Customer Console'],
    recommendedActions: [
      'Sanitize support upload pipelines automatically for sensitive tokens.',
      'Update customer guidance on redacting configuration exports.',
      'Audit Support Desk Portal access permissions and retention policies.',
    ],
    relevanceReason:
      'File structure references Solstice support bundle metadata.',
    sourceFeed: 'Synthetic Forum Feed',
  },
  {
    id: 'DS-2026-020',
    title: 'Typosquatted developer package reported in registry feed',
    category: 'Malware Reports',
    organizationId: 'org-solstice',
    detectionDate: '2026-12-10',
    detectionTime: '14:04 UTC',
    severity: 'High',
    confidence: 88,
    status: 'Investigating',
    summary:
      'Synthetic software supply chain monitoring flagged an unofficial package mimicking Solstice SDK naming.',
    potentialImpact:
      'Developers installing spoofed libraries risk build-time script execution or secret harvesting.',
    affectedAssets: ['CI/CD Registry'],
    recommendedActions: [
      'Pin verified dependency versions and enable lockfile integrity checks.',
      'Publish clear installation guidance and checksum verification.',
      'Scan build environments for unexpected external dependencies.',
    ],
    relevanceReason:
      'Package name is one character off Solstice Cloud Labs official SDK.',
    sourceFeed: 'Synthetic Malware Sandbox',
  },
  {
    id: 'DS-2026-021',
    title: 'Outdated SSH policy detected on legacy sandbox node',
    category: 'Suspicious Activity',
    organizationId: 'org-solstice',
    detectionDate: '2026-12-04',
    detectionTime: '07:45 UTC',
    severity: 'Low',
    confidence: 90,
    status: 'Resolved',
    summary:
      'Hygiene scan recorded password-based SSH enabled on a temporary demonstration instance.',
    potentialImpact:
      'Password-based SSH invites brute-force traffic and expands exposed attack surface.',
    affectedAssets: ['Dev Staging Cluster'],
    recommendedActions: [
      'Enforce key-only or bastion-managed SSH access.',
      'Patch SSH daemons and remove decommissioned sandboxes.',
    ],
    relevanceReason:
      'Instance tags belong to Solstice developer sandbox environment.',
    sourceFeed: 'Synthetic Hygiene Scan',
  },
  {
    id: 'DS-2026-022',
    title: 'Demo API key rotation reminder after forum mention',
    category: 'Credential Exposure',
    organizationId: 'org-solstice',
    detectionDate: '2026-11-27',
    detectionTime: '16:15 UTC',
    severity: 'Medium',
    confidence: 83,
    status: 'Resolved',
    summary:
      'Synthetic alert identified an old documentation example key referenced externally.',
    potentialImpact:
      'Even low-privilege demo keys should be rotated promptly to avoid abuse or rate-limit exhaustion.',
    affectedAssets: ['Customer Console', 'IAM Provider'],
    recommendedActions: [
      'Revoke legacy example keys and replace with non-functional placeholders.',
      'Apply strict quota limits to sandbox tokens.',
    ],
    relevanceReason:
      'Matches prefix used by Solstice documentation samples.',
    sourceFeed: 'Synthetic Code Exposure Feed',
  },

  // --- Veridian Retail Networks (7) ---
  {
    id: 'DS-2026-023',
    title: 'Synthetic vendor portal credential list circulated',
    category: 'Credential Exposure',
    organizationId: 'org-veridian',
    detectionDate: '2026-12-21',
    detectionTime: '12:08 UTC',
    severity: 'High',
    confidence: 90,
    status: 'Open',
    summary:
      'Demonstration threat feed spotted synthetic supplier logins targeting the Veridian Vendor Portal.',
    potentialImpact:
      'Compromised supplier accounts can disrupt purchase orders, pricing feeds, or invoice verification.',
    affectedAssets: ['Vendor Portal', 'Warehouse ERP'],
    recommendedActions: [
      'Reset impacted supplier portal passwords immediately.',
      'Mandate MFA for all external vendor accounts.',
      'Monitor ERP invoice changes for unusual vendor bank edits.',
    ],
    relevanceReason:
      'Supplier email patterns align with Veridian Retail vendor onboarding format.',
    sourceFeed: 'Synthetic Paste Feed',
  },
  {
    id: 'DS-2026-024',
    title: 'Storefront checkout skimming script indicator reported',
    category: 'Malware Reports',
    organizationId: 'org-veridian',
    detectionDate: '2026-12-19',
    detectionTime: '20:40 UTC',
    severity: 'Critical',
    confidence: 89,
    status: 'Open',
    summary:
      'Synthetic telemetry identified an injected script pattern resembling client-side payment form skimming.',
    potentialImpact:
      'Malicious third-party JavaScript on checkout pages could intercept customer input and damage brand trust.',
    affectedAssets: ['Storefront Checkout', 'POS Gateway'],
    recommendedActions: [
      'Deploy strict Content Security Policy (CSP) and Subresource Integrity.',
      'Patch e-commerce plugins and audit all third-party checkout scripts.',
      'Enable continuous front-end script integrity monitoring.',
    ],
    relevanceReason:
      'Targets DOM field names matching Veridian Storefront Checkout.',
    sourceFeed: 'Synthetic Malware Sandbox',
  },
  {
    id: 'DS-2026-025',
    title: 'Loyalty database table dump allegation (synthetic)',
    category: 'Sensitive Data Leaks',
    organizationId: 'org-veridian',
    detectionDate: '2026-12-16',
    detectionTime: '08:00 UTC',
    severity: 'High',
    confidence: 78,
    status: 'Investigating',
    summary:
      'A synthetic forum thread references fictional reward-point account IDs without payment details.',
    potentialImpact:
      'Reward balance exposure could fuel account takeover attempts and customer support surges.',
    affectedAssets: ['Loyalty Database'],
    recommendedActions: [
      'Audit database export logs and restrict bulk query privileges.',
      'Review API pagination limits on customer loyalty endpoints.',
      'Prepare transparent customer notification procedures if verified.',
    ],
    relevanceReason:
      'ID formatting matches Veridian loyalty membership structure.',
    sourceFeed: 'Synthetic Forum Feed',
  },
  {
    id: 'DS-2026-026',
    title: 'Holiday discount SMS phishing lure impersonating brand',
    category: 'Phishing Reports',
    organizationId: 'org-veridian',
    detectionDate: '2026-12-13',
    detectionTime: '15:25 UTC',
    severity: 'Medium',
    confidence: 86,
    status: 'Reviewed',
    summary:
      'Synthetic brand protection report logged promotional SMS lures linking to fake gift-card claim sites.',
    potentialImpact:
      'Customers may confuse fraudulent promotions with genuine campaigns, lowering trust in digital channels.',
    affectedAssets: ['Storefront Checkout', 'Loyalty Database'],
    recommendedActions: [
      'Publish an official campaign verification notice on the storefront.',
      'Report spoofed URLs for rapid registrar takedown.',
      'Monitor customer care queues for rising phishing reports.',
    ],
    relevanceReason:
      'Uses Veridian seasonal campaign phrasing and shortened URLs.',
    sourceFeed: 'Synthetic Brand Protection Feed',
  },
  {
    id: 'DS-2026-027',
    title: 'Repeated login failures against Warehouse ERP endpoint',
    category: 'Suspicious Activity',
    organizationId: 'org-veridian',
    detectionDate: '2026-12-09',
    detectionTime: '04:55 UTC',
    severity: 'Medium',
    confidence: 82,
    status: 'Open',
    summary:
      'Automated synthetic password spraying detected against regional warehouse service accounts.',
    potentialImpact:
      'Account lockouts could pause inventory dispatch or expose fulfillment dashboards.',
    affectedAssets: ['Warehouse ERP'],
    recommendedActions: [
      'Apply IP allowlisting or VPN gating to Warehouse ERP admin routes.',
      'Use progressive lockout thresholds balanced with security alerts.',
      'Enforce unique service credentials and MFA.',
    ],
    relevanceReason:
      'Targets regional warehouse endpoint paths under veridianretail.example.',
    sourceFeed: 'Synthetic Telemetry Feed',
  },
  {
    id: 'DS-2026-028',
    title: 'POS gateway firmware update advisory surfaced',
    category: 'Malware Reports',
    organizationId: 'org-veridian',
    detectionDate: '2026-12-05',
    detectionTime: '10:30 UTC',
    severity: 'High',
    confidence: 91,
    status: 'Resolved',
    summary:
      'Synthetic vulnerability intelligence linked older POS firmware builds to newly discussed malware loaders.',
    potentialImpact:
      'Unpatched retail edge devices could interrupt store checkout processing.',
    affectedAssets: ['POS Gateway'],
    recommendedActions: [
      'Roll out verified vendor firmware patches across all retail sites.',
      'Segment POS networks strictly from store guest Wi-Fi.',
    ],
    relevanceReason:
      'Matches hardware series documented in Veridian store asset inventory.',
    sourceFeed: 'Synthetic Malware Sandbox',
  },
  {
    id: 'DS-2026-029',
    title: 'Minor robots.txt disclosure on internal catalog preview',
    category: 'Sensitive Data Leaks',
    organizationId: 'org-veridian',
    detectionDate: '2026-11-28',
    detectionTime: '09:18 UTC',
    severity: 'Low',
    confidence: 77,
    status: 'Resolved',
    summary:
      'Synthetic posture check noted non-sensitive preview URL paths listed publicly in crawler rules.',
    potentialImpact:
      'Exposes upcoming product launch directory names without revealing customer data.',
    affectedAssets: ['Storefront Checkout'],
    recommendedActions: [
      'Move unreleased preview routes behind authenticated staging.',
      'Remove internal directory names from public crawler files.',
    ],
    relevanceReason:
      'Observed on public catalog domain belonging to Veridian Retail.',
    sourceFeed: 'Synthetic Hygiene Scan',
  },

  // --- Harborline Logistics Co. (7) ---
  {
    id: 'DS-2026-030',
    title: 'Synthetic partner extranet credential reset lure',
    category: 'Phishing Reports',
    organizationId: 'org-harborline',
    detectionDate: '2026-12-20',
    detectionTime: '16:40 UTC',
    severity: 'High',
    confidence: 86,
    status: 'Open',
    summary:
      'Brand monitoring captured a synthetic login page imitating the Harborline Partner Extranet.',
    potentialImpact:
      'Freight partners entering credentials could expose shipping manifests and scheduling records.',
    affectedAssets: ['Partner Extranet', 'Freight Scheduling API'],
    recommendedActions: [
      'Send verification guidance to registered logistics partners.',
      'Enforce MFA and conditional access policies on Partner Extranet.',
      'Initiate takedown review for the impersonating domain.',
    ],
    relevanceReason:
      'Uses Harborline freight portal branding and customs terminology.',
    sourceFeed: 'Synthetic Brand Protection Feed',
  },
  {
    id: 'DS-2026-031',
    title: 'Customs EDI manifest sample posted in synthetic forum',
    category: 'Sensitive Data Leaks',
    organizationId: 'org-harborline',
    detectionDate: '2026-12-18',
    detectionTime: '07:15 UTC',
    severity: 'Medium',
    confidence: 81,
    status: 'Investigating',
    summary:
      'A fictional shipping manifest template resembling Harborline EDI formatting appeared in demonstration monitoring.',
    potentialImpact:
      'Exposed route schedules can affect cargo security planning and commercial confidentiality.',
    affectedAssets: ['Customs EDI', 'Fleet Telemetry Hub'],
    recommendedActions: [
      'Audit partner SFTP and API access accounts for unused credentials.',
      'Rotate Customs EDI exchange certificates on schedule.',
      'Increase monitoring of bulk manifest downloads.',
    ],
    relevanceReason:
      'EDI segment headers resemble Harborline customs integration specs.',
    sourceFeed: 'Synthetic Forum Feed',
  },
  {
    id: 'DS-2026-032',
    title: 'Carrier mobile app credential reuse indicator',
    category: 'Credential Exposure',
    organizationId: 'org-harborline',
    detectionDate: '2026-12-14',
    detectionTime: '11:50 UTC',
    severity: 'Medium',
    confidence: 84,
    status: 'Reviewed',
    summary:
      'Synthetic monitoring flagged driver portal usernames matching patterns in unrelated fictional breach lists.',
    potentialImpact:
      'Unauthorized access to carrier accounts could allow false delivery status updates.',
    affectedAssets: ['Carrier Mobile App', 'Fleet Telemetry Hub'],
    recommendedActions: [
      'Prompt matched accounts to rotate passwords and verify devices.',
      'Enable push-based MFA or one-time verification codes.',
      'Flag abrupt route edits for dispatcher review.',
    ],
    relevanceReason:
      'Username structure maps to Harborline carrier fleet IDs.',
    sourceFeed: 'Synthetic Paste Feed',
  },
  {
    id: 'DS-2026-033',
    title: 'Anomalous telemetry polling against Fleet Hub API',
    category: 'Suspicious Activity',
    organizationId: 'org-harborline',
    detectionDate: '2026-12-10',
    detectionTime: '01:28 UTC',
    severity: 'Medium',
    confidence: 79,
    status: 'Open',
    summary:
      'Synthetic API gateway logs recorded high-frequency GPS status polling from an unrecognized client agent.',
    potentialImpact:
      'Uncontrolled polling risks excessive API load or scraping of active fleet routes.',
    affectedAssets: ['Fleet Telemetry Hub', 'Freight Scheduling API'],
    recommendedActions: [
      'Enforce per-client API keys and stricter rate quotas.',
      'Inspect client certificates and revoke unauthorized tokens.',
      'Add automated alerting for off-pattern telemetry requests.',
    ],
    relevanceReason:
      'Directly hits Harborline Fleet Telemetry Hub read endpoints.',
    sourceFeed: 'Synthetic Telemetry Feed',
  },
  {
    id: 'DS-2026-034',
    title: 'Malicious invoice PDF lure targeting freight accounting',
    category: 'Malware Reports',
    organizationId: 'org-harborline',
    detectionDate: '2026-12-07',
    detectionTime: '13:42 UTC',
    severity: 'High',
    confidence: 85,
    status: 'Investigating',
    summary:
      'Synthetic threat feed reported weaponized PDF lures disguised as overdue port handling invoices.',
    potentialImpact:
      'Workstation compromise in finance teams could interrupt freight invoicing and vendor settlements.',
    affectedAssets: ['Partner Extranet'],
    recommendedActions: [
      'Filter high-risk attachments through email sandboxing.',
      'Patch PDF readers and endpoint protection agents promptly.',
      'Train accounts-payable teams to verify unexpected invoices.',
    ],
    relevanceReason:
      'Subject lines reference port clearance terminology used by Harborline.',
    sourceFeed: 'Synthetic Malware Sandbox',
  },
  {
    id: 'DS-2026-035',
    title: 'Low-severity TLS cipher deprecation on Freight API',
    category: 'Suspicious Activity',
    organizationId: 'org-harborline',
    detectionDate: '2026-12-03',
    detectionTime: '18:05 UTC',
    severity: 'Low',
    confidence: 92,
    status: 'Resolved',
    summary:
      'External configuration scan identified older TLS cipher suites still accepted for backward compatibility.',
    potentialImpact:
      'Legacy ciphers weaken transport security posture against modern downgrade threats.',
    affectedAssets: ['Freight Scheduling API'],
    recommendedActions: [
      'Transition API endpoints to TLS 1.3 and strong modern ciphers.',
      'Coordinate upgrade timing with older logistics partners.',
    ],
    relevanceReason:
      'Detected on harborlinelogistics.example API load balancer.',
    sourceFeed: 'Synthetic Hygiene Scan',
  },
  {
    id: 'DS-2026-036',
    title: 'Duplicate dispatch email test alert cleared',
    category: 'Phishing Reports',
    organizationId: 'org-harborline',
    detectionDate: '2026-11-30',
    detectionTime: '09:00 UTC',
    severity: 'Low',
    confidence: 88,
    status: 'Resolved',
    summary:
      'Synthetic simulation test email generated during an internal awareness exercise was triaged and closed.',
    potentialImpact:
      'No external exposure; demonstrates healthy employee reporting workflow.',
    affectedAssets: ['Carrier Mobile App'],
    recommendedActions: [
      'Log phishing drill results and celebrate timely staff reporting.',
      'Schedule quarterly refresher micro-trainings.',
    ],
    relevanceReason:
      'Matches Harborline internal security awareness campaign tag.',
    sourceFeed: 'Synthetic Awareness Feed',
  },

  // --- Intentionally tagged noise records to demonstrate preprocessing/deduplication ---
  {
    id: 'DS-2026-001',
    title: 'Synthetic VPN credential bundle referencing hospital domain',
    category: 'Credential Exposure',
    organizationId: 'org-northstar',
    detectionDate: '2026-12-22',
    detectionTime: '08:41 UTC',
    severity: 'Critical',
    confidence: 93,
    status: 'Open',
    summary: 'Duplicate synthetic ingestion record for pipeline testing.',
    potentialImpact: 'Filtered during deduplication.',
    affectedAssets: ['Staff VPN'],
    recommendedActions: [],
    relevanceReason: 'Duplicate record.',
    sourceFeed: 'Synthetic Paste Feed',
    isDuplicateNoise: true,
  },
  {
    id: 'DS-2026-008',
    title: 'Corporate SSO session token chatter in synthetic archive',
    category: 'Credential Exposure',
    organizationId: 'org-crestline',
    detectionDate: '2026-12-21',
    detectionTime: '19:24 UTC',
    severity: 'Critical',
    confidence: 96,
    status: 'Open',
    summary: 'Duplicate synthetic ingestion record for pipeline testing.',
    potentialImpact: 'Filtered during deduplication.',
    affectedAssets: ['Corporate SSO'],
    recommendedActions: [],
    relevanceReason: 'Duplicate record.',
    sourceFeed: 'Synthetic Forum Feed',
    isDuplicateNoise: true,
  },
  {
    id: 'DS-2026-NOISE-1',
    title: 'Unmatched generic forum chatter unrelated to monitored domains',
    category: 'Suspicious Activity',
    organizationId: 'org-unknown',
    detectionDate: '2026-12-19',
    detectionTime: '04:00 UTC',
    severity: 'Low',
    confidence: 40,
    status: 'Open',
    summary: 'Irrelevant background record filtered before dashboard matching.',
    potentialImpact: 'None.',
    affectedAssets: [],
    recommendedActions: [],
    relevanceReason: 'No monitored domain match.',
    sourceFeed: 'Synthetic Noise Stream',
    isIrrelevantNoise: true,
  },
];
