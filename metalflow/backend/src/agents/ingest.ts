import { BaseAgent } from './base-agent.js';
import type { AgentTask, AgentResult } from './types.js';

export class IngestAgent extends BaseAgent {
  name = 'ingest' as const;
  description = 'Normalizes incoming data from CSV, email, ERP, and API sources';

  async execute(task: AgentTask): Promise<AgentResult> {
    console.log(`[INGEST] Processing: ${task.taskType}`, task.payload);
    return {
      success: true,
      data: { stub: true, message: 'Ingest agent not yet implemented' },
    };
  }
}
