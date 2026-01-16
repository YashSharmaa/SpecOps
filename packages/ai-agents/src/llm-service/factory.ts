import { BaseLLMProvider } from './base-provider';
import { OpenAIProvider } from './openai-provider';
import { AnthropicProvider } from './anthropic-provider';
import { AzureOpenAIProvider } from './azure-openai-provider';
import { CustomProvider } from './custom-provider';
import { AgentConfig } from '../types';

/**
 * Factory to create LLM providers based on configuration
 */
export function createLLMProvider(config: AgentConfig): BaseLLMProvider {
  switch (config.provider) {
    case 'openai':
      return new OpenAIProvider({
        apiKey: config.apiKey || process.env.OPENAI_API_KEY!,
        modelName: config.modelName,
        temperature: config.temperature,
        maxTokens: config.maxTokens,
      });

    case 'anthropic':
      return new AnthropicProvider({
        apiKey: config.apiKey || process.env.ANTHROPIC_API_KEY!,
        modelName: config.modelName,
        temperature: config.temperature,
        maxTokens: config.maxTokens,
      });

    case 'azure_openai':
      if (!config.customEndpoint) {
        throw new Error('Azure OpenAI endpoint required');
      }
      return new AzureOpenAIProvider({
        apiKey: config.apiKey || process.env.AZURE_OPENAI_API_KEY!,
        endpoint: config.customEndpoint,
        deploymentName: config.modelName || 'gpt-4',
        temperature: config.temperature,
        maxTokens: config.maxTokens,
      });

    case 'custom':
      if (!config.customEndpoint) {
        throw new Error('Custom endpoint required for custom provider');
      }
      return new CustomProvider({
        endpoint: config.customEndpoint,
        apiKey: config.apiKey,
        modelName: config.modelName,
        temperature: config.temperature,
        maxTokens: config.maxTokens,
      });

    default:
      throw new Error(`Unknown provider: ${config.provider}`);
  }
}

/**
 * Load agent configuration from database or use defaults
 */
export async function loadAgentConfig(
  agentType: string,
  organizationId?: string,
  supabase?: any
): Promise<AgentConfig> {
  // If organization ID provided, try to load custom config
  if (organizationId && supabase) {
    const { data } = await supabase
      .from('agent_configs')
      .select('*')
      .eq('organization_id', organizationId)
      .eq('agent_type', agentType)
      .eq('is_active', true)
      .single();

    if (data) {
      return {
        provider: data.model_provider,
        modelName: data.model_name,
        temperature: parseFloat(data.temperature),
        maxTokens: data.max_tokens,
        systemPrompt: data.system_prompt,
        agentType: data.agent_type,
        organizationId,
        ...data.additional_config,
      };
    }
  }

  // Return default configuration
  return getDefaultAgentConfig(agentType);
}

/**
 * Get default configuration for an agent type
 */
export function getDefaultAgentConfig(agentType: string): AgentConfig {
  const defaults: Record<string, Partial<AgentConfig>> = {
    requirements_assistant: {
      provider: 'openai',
      modelName: 'gpt-4-turbo-preview',
      temperature: 0.7,
      maxTokens: 4000,
    },
    requirements_quality_checker: {
      provider: 'openai',
      modelName: 'gpt-4-turbo-preview',
      temperature: 0.3,
      maxTokens: 3000,
    },
    architecture: {
      provider: 'openai',
      modelName: 'gpt-4-turbo-preview',
      temperature: 0.5,
      maxTokens: 6000,
    },
    engineering: {
      provider: 'openai',
      modelName: 'gpt-4-turbo-preview',
      temperature: 0.4,
      maxTokens: 6000,
    },
    uiux: {
      provider: 'openai',
      modelName: 'gpt-4-turbo-preview',
      temperature: 0.6,
      maxTokens: 4000,
    },
    qa: {
      provider: 'openai',
      modelName: 'gpt-4-turbo-preview',
      temperature: 0.3,
      maxTokens: 4000,
    },
    devops: {
      provider: 'openai',
      modelName: 'gpt-4-turbo-preview',
      temperature: 0.4,
      maxTokens: 4000,
    },
    data_science: {
      provider: 'openai',
      modelName: 'gpt-4-turbo-preview',
      temperature: 0.5,
      maxTokens: 5000,
    },
    agents_md_generator: {
      provider: 'openai',
      modelName: 'gpt-4-turbo-preview',
      temperature: 0.3,
      maxTokens: 3000,
    },
    overseer: {
      provider: 'openai',
      modelName: 'gpt-4-turbo-preview',
      temperature: 0.2,
      maxTokens: 4000,
    },
  };

  const config = defaults[agentType] || defaults.requirements_assistant;

  return {
    ...config,
    agentType,
  } as AgentConfig;
}
