import { Organization, ThreatRecord } from '../types';
import { computeOrganizationRiskScore, getRiskBand } from './riskEngine';

/**
 * Clearly labeled local demonstration response generator used ONLY when
 * live Gemini AI is unavailable or the user explicitly requests demo mode.
 */
export function buildDemoAssistantResponse(params: {
  question: string;
  organization: Organization | null;
  orgThreats: ThreatRecord[];
  selectedThreat: ThreatRecord | null;
}): string {
  const { question, organization, orgThreats, selectedThreat } = params;
  const q = question.toLowerCase();

  if (q.includes('summarize') || q.includes('security status') || q.includes('overview')) {
    const scopeName = organization ? organization.name : 'all monitored organizations';
    const open = orgThreats.filter((t) => t.status !== 'Resolved');
    const critical = open.filter((t) => t.severity === 'Critical');
    const high = open.filter((t) => t.severity === 'High');
    const resolved = orgThreats.filter((t) => t.status === 'Resolved');
    const score = computeOrganizationRiskScore(orgThreats);
    const band = getRiskBand(score);
    const topCategories = Array.from(
      open.reduce((map, t) => map.set(t.category, (map.get(t.category) ?? 0) + 1), new Map<string, number>()),
    )
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);

    return [
      `### Security Status Summary: ${scopeName}`,
      `Based on the synthetic demonstration dataset, the current illustrative risk score is **${score}/100 (${band.label} risk)** across **${orgThreats.length} matched threat records**.`,
      `**Key Figures**`,
      `- Open or active records: **${open.length}** (${critical.length} Critical, ${high.length} High)`,
      `- Resolved records: **${resolved.length}**`,
      `- Leading active categories: ${topCategories.map(([cat, count]) => `${cat} (${count})`).join(', ') || 'None currently active'}`,
      `**Recommended Next Focus**`,
      `- Prioritize any open Critical records affecting identity, SSO, or customer-facing portals.`,
      `- Use the **Cyber Risk Time Machine** to compare how MFA, password resets, and session revocation change the illustrative exposure score.`,
      `- Remember that these values are synthetic demonstration figures, not live threat intelligence.`,
    ].join('\n\n');
  }

  if (selectedThreat) {
    if (q.includes('what does this threat mean') || q.includes('explain')) {
      return [
        `### Plain-Language Explanation: ${selectedThreat.title}`,
        `**${selectedThreat.id}** is a synthetic **${selectedThreat.category}** indicator classified as **${selectedThreat.severity}** severity with **${selectedThreat.confidence}%** confidence.`,
        `**What happened (in simple terms)**`,
        `${selectedThreat.summary}`,
        `**Why it appears on the dashboard**`,
        `The risk engine assigned an illustrative score of **${selectedThreat.riskScore}/100** by combining severity (${selectedThreat.riskBreakdown.severityBase}), confidence adjustment (+${selectedThreat.riskBreakdown.confidenceFactor}), affected asset breadth (+${selectedThreat.riskBreakdown.assetExposureFactor}), and category weight (+${selectedThreat.riskBreakdown.categoryWeight}).`,
      ].join('\n\n');
    }

    if (q.includes('why is this threat important') || q.includes('important')) {
      return [
        `### Why ${selectedThreat.id} Matters`,
        `Early awareness gives defenders time to close gaps before an indicator turns into a disruptive security incident.`,
        `- **Relevance:** ${selectedThreat.relevanceReason}`,
        `- **Exposed Assets:** ${selectedThreat.affectedAssets.join(', ')}`,
        `- **Current Status:** ${selectedThreat.status} — unresolved ${selectedThreat.severity.toLowerCase()} items carry higher illustrative risk scores until verified remediation is completed.`,
        `This guidance applies strictly to defensive planning using synthetic demonstration records.`,
      ].join('\n\n');
    }

    if (q.includes('affect my organization') || q.includes('impact')) {
      return [
        `### Potential Impact on ${selectedThreat.organizationName}`,
        `${selectedThreat.potentialImpact}`,
        `**Systems to Check First**`,
        ...selectedThreat.affectedAssets.map((a) => `- **${a}** — review recent sign-in patterns, access permissions, and configuration state.`),
        `**Operational Takeaway**`,
        `Containing exposure early typically reduces downtime, protects customer trust, and narrows the window for unauthorized follow-on activity.`,
      ].join('\n\n');
    }

    if (q.includes('preventive') || q.includes('prioritize') || q.includes('actions')) {
      return [
        `### Prioritized Defensive Actions for ${selectedThreat.id}`,
        `Start with fast, high-leverage containment steps before longer-term policy updates:`,
        ...selectedThreat.recommendedActions.map((act, idx) => `- **Step ${idx + 1}:** ${act}`),
        `Open **${selectedThreat.id}** in the **Cyber Risk Time Machine** to explore how combining these controls could reduce the illustrative risk score over a 12-week horizon.`,
      ].join('\n\n');
    }
  }

  return [
    `### Defensive Guidance (Demonstration Mode)`,
    `For best results, select a specific threat record or organization above, then ask about impact, meaning, or prioritized defenses.`,
    `**General Defensive Checklist**`,
    `- Enforce phishing-resistant multi-factor authentication on all SSO, VPN, and administrator accounts.`,
    `- Rotate credentials and revoke active sessions whenever credential exposure is suspected.`,
    `- Maintain regular patching cycles for internet-facing gateways and third-party dependencies.`,
    `- Increase log monitoring around anomalous login geography and privilege changes.`,
    `Note: This is a pre-written demonstration response generated locally because live Gemini AI is not active in this session.`,
  ].join('\n\n');
}
