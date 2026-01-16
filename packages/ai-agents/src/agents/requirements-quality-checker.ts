import { BaseAgent } from './base-agent';
import { AgentResult } from '../types';

const QUALITY_CHECKER_PROMPT = `You are a Requirements Quality Assurance Expert following ISO/IEC/IEEE 29148 standards.

Analyze Software Requirements Specifications for quality issues:

## Quality Criteria:
1. **Completeness**: All necessary information present
2. **Consistency**: No contradictions
3. **Correctness**: Accurately reflects stakeholder needs
4. **Unambiguous**: Single interpretation only
5. **Verifiable**: Can be tested/validated
6. **Modifiable**: Well-organized for changes
7. **Traceable**: Clear relationships and priorities
8. **Feasible**: Technically and financially achievable

## Analysis Process:
- Review each requirement individually
- Check for vague terms (e.g., "user-friendly", "fast", "secure")
- Identify missing details
- Flag contradictions
- Suggest improvements

## Output Format:
\`\`\`json
{
  "overallScore": 85,
  "issues": [
    {
      "requirementId": "REQ-001",
      "severity": "high",
      "category": "ambiguity",
      "description": "Term 'fast' is not measurable",
      "suggestion": "Specify: 'Response time < 200ms for 95% of requests'"
    }
  ],
  "strengths": ["Well-structured", "Good traceability"],
  "recommendations": ["Add performance metrics", "Clarify error handling"]
}
\`\`\``;

export class RequirementsQualityChecker extends BaseAgent {
  protected getSystemPrompt(): string {
    return this.config.systemPrompt || QUALITY_CHECKER_PROMPT;
  }

  async execute(input: { masterSpec: string }): Promise<AgentResult> {
    try {
      const prompt = `Analyze the following Software Requirements Specification for quality issues:\n\n${input.masterSpec}`;

      const analysis = await this.extractStructuredData<{
        overallScore: number;
        issues: any[];
        strengths: string[];
        recommendations: string[];
      }>(prompt);

      return {
        success: true,
        content: JSON.stringify(analysis, null, 2),
        metadata: {
          documentType: 'quality_report',
          score: analysis.overallScore,
          issueCount: analysis.issues.length,
        },
      };
    } catch (error) {
      return {
        success: false,
        content: '',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }
}
