import { BaseAgent } from './base-agent.js';
import type { AgentTask, AgentResult } from './types.js';

export class ComplyAgent extends BaseAgent {
  name = 'comply' as const;
  description = 'Monitors transactions for regulatory compliance, maintains audit trail';

  async execute(task: AgentTask): Promise<AgentResult> {
    console.log(`[COMPLY] Checking: ${task.taskType}`, task.payload);
    return {
      success: true,
      data: { stub: true, message: 'Comply agent not yet implemented' },
    };
  }
}
