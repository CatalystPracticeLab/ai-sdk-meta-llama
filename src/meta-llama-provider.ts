import {
  generateId,
  loadApiKey,
  withoutTrailingSlash,
} from '@ai-sdk/provider-utils';
import { LanguageModelV2 } from '@ai-sdk/provider';
import { MetaLlamaLanguageModel } from './meta-llama-language-model';

export interface MetaLlamaProvider {
  (modelId: string, settings?: MetaLlamaSettings): LanguageModelV2;
  
  languageModel(
    modelId: string,
    settings?: MetaLlamaSettings,
  ): LanguageModelV2;
}

export interface MetaLlamaSettings {
  temperature?: number;
  topP?: number;
  topK?: number;
  repetitionPenalty?: number;
  maxTokens?: number;
  user?: string;
}

export interface MetaLlamaProviderSettings {
  baseURL?: string;
  apiKey?: string;
  headers?: Record<string, string>;
  generateId?: () => string;
}

export interface MetaLlamaConfig {
  provider: string;
  baseURL: string;
  headers: () => Record<string, string>;
  generateId: () => string;
}

export function createMetaLlama(
  options: MetaLlamaProviderSettings = {}
): MetaLlamaProvider {
  const createLanguageModel = (
    modelId: string,
    settings: MetaLlamaSettings = {},
  ) =>
    new MetaLlamaLanguageModel(modelId, settings, {
      provider: 'meta-llama',
      baseURL:
        withoutTrailingSlash(options.baseURL) ?? 'https://api.llama.com/v1',
      headers: () => ({
        Authorization: `Bearer ${loadApiKey({
          apiKey: options.apiKey,
          environmentVariableName: 'LLAMA_API_KEY',
          description: 'Meta Llama',
        })}`,
        'Content-Type': 'application/json',
        ...options.headers,
      }),
      generateId: options.generateId ?? generateId,
    });

  const provider = function (
    modelId: string,
    settings?: MetaLlamaSettings
  ) {
    if (new.target) {
      throw new Error(
        'The Meta Llama model factory cannot be called with the new keyword.',
      );
    }
    return createLanguageModel(modelId, settings);
  };

  provider.languageModel = createLanguageModel;

  return provider as MetaLlamaProvider;
}

export const metaLlama = createMetaLlama();
