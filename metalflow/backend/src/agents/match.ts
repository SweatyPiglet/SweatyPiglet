import { BaseAgent } from './base-agent.js';
import type { AgentTask, AgentResult } from './types.js';

export class MatchAgent extends BaseAgent {
  name = 'match' as const;
  description = 'Identifies optimal buyer-seller matches based on material, location, and price';

  async execute(task: AgentTask): Promise<AgentResult> {
    console.log(`[MATCH] Matching: ${task.taskType}`, task.payload);
    return {
      success: true,
      data: { stub: true, message: 'Match agent not yet implemented' },
    };
  }
}
