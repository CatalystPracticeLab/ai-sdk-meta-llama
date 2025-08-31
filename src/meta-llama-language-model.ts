import {
  LanguageModelV2,
  LanguageModelV2CallOptions,
  LanguageModelV2CallWarning,
  LanguageModelV2Content,
  LanguageModelV2StreamPart,
  LanguageModelV2FinishReason,
  LanguageModelV2Usage,
  LanguageModelV2FunctionTool,
  LanguageModelV2ToolCall,
} from '@ai-sdk/provider';
import {
  postJsonToApi,
  createJsonResponseHandler,
  createJsonErrorResponseHandler,
} from '@ai-sdk/provider-utils';
import { z } from 'zod';

interface MetaLlamaConfig {
  provider: string;
  baseURL: string;
  headers: () => Record<string, string>;
  generateId: () => string;
}

interface MetaLlamaSettings {
  temperature?: number;
  topP?: number;
  topK?: number;
  repetitionPenalty?: number;
  maxTokens?: number;
  user?: string;
}

export class MetaLlamaLanguageModel implements LanguageModelV2 {
  readonly specificationVersion = 'v2' as const;
  readonly provider: string;
  readonly modelId: string;
  readonly defaultSettings: MetaLlamaSettings;
  readonly supportedUrls = {};

  private readonly config: MetaLlamaConfig;

  constructor(
    modelId: string,
    settings: MetaLlamaSettings,
    config: MetaLlamaConfig,
  ) {
    this.provider = config.provider;
    this.modelId = modelId;
    this.defaultSettings = settings;
    this.config = config;
  }

  private async getArgs(options: LanguageModelV2CallOptions) {
    const warnings: LanguageModelV2CallWarning[] = [];

    // Convert messages to Meta Llama format
    const messages = options.prompt.map(message => {
      switch (message.role) {
        case 'system':
          return { role: 'system', content: message.content };
        
        case 'user':
          if (typeof message.content === 'string') {
            return { role: 'user', content: message.content };
          }
          
          // Handle multipart content
          const parts = message.content.map((part: any) => {
            if (part.type === 'text') {
              return { type: 'text', text: part.text };
            }
            if (part.type === 'file' && part.mediaType?.startsWith('image/')) {
              if (part.data instanceof URL) {
                return {
                  type: 'image_url',
                  image_url: { url: part.data.toString() }
                };
              }
              // Base64 data
              return {
                type: 'image_url',
                image_url: {
                  url: `data:${part.mediaType};base64,${
                    typeof part.data === 'string' 
                      ? part.data 
                      : Buffer.from(part.data).toString('base64')
                  }`
                }
              };
            }
            return part;
          });
          
          return { role: 'user', content: parts };
        
        case 'assistant':
          const assistantMsg: any = { role: 'assistant' };
          const textParts: string[] = [];
          const toolCalls: any[] = [];
          
          for (const part of message.content) {
            if (part.type === 'text') {
              textParts.push(part.text);
            } else if (part.type === 'tool-call') {
              toolCalls.push({
                id: part.toolCallId,
                type: 'function',
                function: {
                  name: part.toolName,
                  arguments: typeof part.input === 'string' ? part.input : JSON.stringify(part.input),
                },
              });
            }
          }
          
          if (textParts.length > 0) {
            assistantMsg.content = textParts.join('');
          }
          if (toolCalls.length > 0) {
            assistantMsg.tool_calls = toolCalls;
          }
          
          return assistantMsg;
        
        case 'tool':
          const toolResult = message.content[0];
          let content: string;
          
          if (typeof toolResult.output === 'string') {
            content = toolResult.output;
          } else if (toolResult.output && typeof toolResult.output === 'object') {
            const outputObj = toolResult.output as any;
            if (outputObj.type === 'text') {
              content = outputObj.value || '';
            } else {
              content = JSON.stringify(toolResult.output);
            }
          } else {
            content = JSON.stringify(toolResult.output);
          }
          
          return {
            role: 'tool',
            tool_call_id: toolResult.toolCallId,
            content,
          };
        
        default:
          warnings.push({
            type: 'other',
            message: `Role ${(message as any).role} is not supported`,
          });
          return null;
      }
    }).filter(Boolean);

    // Build request body
    const body: any = {
      model: this.modelId,
      messages,
      temperature: options.temperature ?? this.defaultSettings.temperature ?? 0.6,
      top_p: options.topP ?? this.defaultSettings.topP ?? 0.9,
      max_completion_tokens: options.maxOutputTokens ?? this.defaultSettings.maxTokens ?? 4096,
      repetition_penalty: this.defaultSettings.repetitionPenalty ?? 1.0,
      user: this.defaultSettings.user,
    };

    // Add top_k if specified
    if (options.topK ?? this.defaultSettings.topK) {
      body.top_k = options.topK ?? this.defaultSettings.topK;
    }

    // Add stop sequences
    if (options.stopSequences) {
      body.stop = options.stopSequences;
    }

    // Add tools
    if (options.tools) {
      body.tools = options.tools.map(tool => {
        if (tool.type === 'function') {
          const funcTool = tool as LanguageModelV2FunctionTool;
          return {
            type: 'function',
            function: {
              name: funcTool.name,
              description: funcTool.description,
              parameters: funcTool.inputSchema,
            },
          };
        }
        // Handle provider-defined tools if needed
        return tool;
      });

      // Map tool choice
      if (options.toolChoice) {
        if (typeof options.toolChoice === 'string') {
          body.tool_choice = options.toolChoice;
        } else if (options.toolChoice.type === 'tool') {
          body.tool_choice = {
            type: 'function',
            function: { name: options.toolChoice.toolName },
          };
        }
      }
    }

    // Add response format
    if (options.responseFormat) {
      if (options.responseFormat.type === 'json') {
        body.response_format = { type: 'json_schema', json_schema: options.responseFormat.schema };
      } else {
        body.response_format = options.responseFormat;
      }
    }

    return { args: body, warnings };
  }

  async doGenerate(options: LanguageModelV2CallOptions): Promise<{
    content: LanguageModelV2Content[];
    finishReason: LanguageModelV2FinishReason;
    usage: LanguageModelV2Usage;
    warnings: LanguageModelV2CallWarning[];
    request?: { body: any };
    response?: { body: any };
  }> {
    const { args, warnings } = await this.getArgs(options);

    const { value: response } = await postJsonToApi({
      url: `${this.config.baseURL}/chat/completions`,
      headers: this.config.headers(),
      body: { ...args, stream: false },
      abortSignal: options.abortSignal,
      failedResponseHandler: createJsonErrorResponseHandler({
        errorSchema: z.object({
          error: z.object({
            message: z.string(),
            type: z.string().optional(),
            code: z.string().optional(),
          }).optional(),
        }).passthrough(),
        errorToMessage: (error: any) => error?.error?.message || error?.message || 'Unknown error',
        isRetryable: (response: any) => response.status >= 500,
      }),
      successfulResponseHandler: createJsonResponseHandler(
        z.any() // Accept any response structure
      ),
    });

    const content: LanguageModelV2Content[] = [];
    
    // Handle both response formats from Meta Llama API
    const message = (response as any).completion_message || (response as any).choices?.[0]?.message;

    if (message?.content) {
      let textContent = '';
      
      if (typeof message.content === 'string') {
        textContent = message.content;
      } else if (message.content?.type === 'text' && message.content?.text) {
        // Meta Llama format: { type: 'text', text: '...' }
        textContent = message.content.text;
      } else if (Array.isArray(message.content)) {
        textContent = message.content.map((c: any) => c.text || '').join('');
      }
      
      if (textContent) {
        content.push({
          type: 'text',
          text: textContent,
        });
      }
    }

    if (message?.tool_calls) {
      for (const toolCall of message.tool_calls) {
        const tc: LanguageModelV2ToolCall = {
          type: 'tool-call',
          toolCallId: toolCall.id,
          toolName: toolCall.function.name,
          input: typeof toolCall.function.arguments === 'string' 
            ? toolCall.function.arguments 
            : JSON.stringify(toolCall.function.arguments),
        };
        content.push(tc);
      }
    }

    // Extract usage metrics
    let usage: LanguageModelV2Usage = {
      inputTokens: undefined,
      outputTokens: undefined,
      totalTokens: undefined,
    };

    const responseData = response as any;
    if (responseData.usage) {
      usage = {
        inputTokens: responseData.usage.prompt_tokens,
        outputTokens: responseData.usage.completion_tokens,
        totalTokens: responseData.usage.total_tokens,
      };
    } else if (responseData.metrics) {
      for (const metric of responseData.metrics) {
        // Meta Llama uses 'num_' prefix for metrics
        if (metric.metric === 'num_prompt_tokens') usage.inputTokens = metric.value;
        if (metric.metric === 'num_completion_tokens') usage.outputTokens = metric.value;
        if (metric.metric === 'num_total_tokens') usage.totalTokens = metric.value;
      }
    }

    return {
      content,
      finishReason: this.mapFinishReason(
        message?.stop_reason || responseData.choices?.[0]?.finish_reason || 'stop'
      ),
      usage,
      request: { body: args },
      response: { body: response },
      warnings,
    };
  }

  async doStream(options: LanguageModelV2CallOptions): Promise<{
    stream: ReadableStream<LanguageModelV2StreamPart>;
    warnings: LanguageModelV2CallWarning[];
  }> {
    const { args, warnings } = await this.getArgs(options);

    const response = await fetch(
      `${this.config.baseURL}/chat/completions`,
      {
        method: 'POST',
        headers: this.config.headers(),
        body: JSON.stringify({ ...args, stream: true }),
        signal: options.abortSignal,
      }
    );

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const stream = response.body!
      .pipeThrough(new TextDecoderStream())
      .pipeThrough(this.createSSEParser())
      .pipeThrough(this.createStreamTransformer(warnings));

    return { stream, warnings };
  }

  private createSSEParser(): TransformStream<string, any> {
    let buffer = '';
    
    return new TransformStream({
      transform(chunk, controller) {
        buffer += chunk;
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith('data: ')) continue;
          
          const data = trimmed.slice(6);
          if (data === '[DONE]') {
            controller.enqueue({ type: 'done' });
            continue;
          }
          
          try {
            controller.enqueue({ type: 'data', data: JSON.parse(data) });
          } catch (e) {
            // Skip invalid JSON
          }
        }
      },
    });
  }

  private createStreamTransformer(
    warnings: LanguageModelV2CallWarning[]
  ): TransformStream<any, LanguageModelV2StreamPart> {
    let isFirstChunk = true;
    const toolCalls = new Map<string, { id: string; name: string; args: string }>();
    const self = this;

    return new TransformStream({
      transform(chunk, controller) {
        if (isFirstChunk) {
          controller.enqueue({ type: 'stream-start', warnings });
          isFirstChunk = false;
        }

        if (chunk.type === 'done') return;
        
        const data = chunk.data;
        
        // Handle Meta Llama streaming format
        if (data.event?.event_type === 'progress') {
          const delta = data.event.delta;
          
          if (delta?.type === 'text' && delta.text) {
            controller.enqueue({ 
              type: 'text-delta',
              id: 'text-0',
              delta: delta.text 
            });
          }
          
          if (delta?.type === 'tool_call') {
            const id = delta.id || 'tool_0';
            if (!toolCalls.has(id)) {
              toolCalls.set(id, { id, name: '', args: '' });
            }
            
            const tc = toolCalls.get(id)!;
            if (delta.function?.name) tc.name = delta.function.name;
            if (delta.function?.arguments) {
              tc.args += delta.function.arguments;
              controller.enqueue({
                type: 'tool-input-delta',
                id,
                delta: delta.function.arguments,
              });
            }
          }
        }

        // Handle OpenAI-compatible format
        if (data.choices?.[0]) {
          const choice = data.choices[0];
          
          if (choice.delta?.content) {
            controller.enqueue({ 
              type: 'text-delta',
              id: 'text-0',
              delta: choice.delta.content 
            });
          }
          
          if (choice.delta?.tool_calls) {
            for (const toolCall of choice.delta.tool_calls) {
              const id = toolCall.id || `tool_${toolCall.index}`;
              if (!toolCalls.has(id)) {
                toolCalls.set(id, { id, name: '', args: '' });
              }
              
              const tc = toolCalls.get(id)!;
              if (toolCall.function?.name) tc.name = toolCall.function.name;
              if (toolCall.function?.arguments) {
                tc.args += toolCall.function.arguments;
                controller.enqueue({
                  type: 'tool-input-delta',
                  id,
                  delta: toolCall.function.arguments,
                });
              }
            }
          }
          
          if (choice.finish_reason) {
            // Finalize tool calls
            for (const [id, tc] of toolCalls) {
              if (tc.args) {
                const toolCallContent: LanguageModelV2ToolCall = {
                  type: 'tool-call',
                  toolCallId: id,
                  toolName: tc.name,
                  input: tc.args,
                };
                controller.enqueue(toolCallContent);
              }
            }
            
            const usage: LanguageModelV2Usage = data.usage ? {
              inputTokens: data.usage.prompt_tokens,
              outputTokens: data.usage.completion_tokens,
              totalTokens: data.usage.total_tokens,
            } : {
              inputTokens: undefined,
              outputTokens: undefined,
              totalTokens: undefined,
            };

            controller.enqueue({
              type: 'finish',
              finishReason: self.mapFinishReason(choice.finish_reason),
              usage,
            });
          }
        }

        // Handle complete event
        if (data.event?.event_type === 'complete') {
          for (const [id, tc] of toolCalls) {
            if (tc.args) {
              const toolCallContent: LanguageModelV2ToolCall = {
                type: 'tool-call',
                toolCallId: id,
                toolName: tc.name,
                input: tc.args,
              };
              controller.enqueue(toolCallContent);
            }
          }
          
          const usage: LanguageModelV2Usage = data.event.metrics ? {
            inputTokens: data.event.metrics.find((m: any) => m.metric === 'prompt_tokens')?.value,
            outputTokens: data.event.metrics.find((m: any) => m.metric === 'completion_tokens')?.value,
            totalTokens: data.event.metrics.find((m: any) => m.metric === 'total_tokens')?.value,
          } : {
            inputTokens: undefined,
            outputTokens: undefined,
            totalTokens: undefined,
          };

          controller.enqueue({
            type: 'finish',
            finishReason: self.mapFinishReason(data.event.stop_reason),
            usage,
          });
        }
      },
    });
  }

  private mapFinishReason(reason: string): LanguageModelV2FinishReason {
    switch (reason) {
      case 'stop': return 'stop';
      case 'tool_calls': return 'tool-calls';
      case 'length': return 'length';
      case 'content_filter': return 'content-filter';
      default: return 'other';
    }
  }
}