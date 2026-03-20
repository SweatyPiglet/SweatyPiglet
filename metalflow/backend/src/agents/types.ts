export type AgentName =
  | 'orchestrator'
  | 'ingest'
  | 'recon'
  | 'match'
  | 'logistics'
  | 'intel'
  | 'comply'
  | 'success';

export interface AgentTask {
  id: string;
  agentName: AgentName;
  taskType: string;
  payload: Record<string, unknown>;
}

export interface AgentResult {
  success: boolean;
  data?: unknown;
  error?: string;
}

export interface AgentConfig {
  name: AgentName;
  description: string;
}
