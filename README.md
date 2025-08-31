# Meta Llama Provider for Vercel AI SDK

<div align="center">
  <img src="https://img.shields.io/npm/v/@catalystlabs/ai-sdk-provider-meta-llama?style=flat-square" alt="NPM Version" />
  <img src="https://img.shields.io/npm/dm/@catalystlabs/ai-sdk-provider-meta-llama?style=flat-square" alt="NPM Downloads" />
  <img src="https://img.shields.io/github/license/catalystlabs/ai-sdk-provider-meta-llama?style=flat-square" alt="License" />
</div>

## Overview

The **Meta Llama Provider** for the [Vercel AI SDK](https://sdk.vercel.ai/) enables seamless integration with Meta's Llama models through their official API. Access the latest Llama 4.0 models including the powerful Maverick and Scout variants, as well as Llama 3.1 models.

### Key Features

- 🚀 **Full Llama 4.0 Support**: Access to Maverick-17B-128E and Scout-17B-16E models
- 🖼️ **Multi-Modal Capabilities**: Native image understanding with Llama 4 models
- 🔧 **Tool Calling**: Built-in function calling support
- 📡 **Streaming**: Real-time token streaming with SSE
- 💰 **Token Usage Tracking**: Monitor input/output token consumption
- ⚡ **Type Safety**: Full TypeScript support with proper types
- 🔌 **Vercel AI SDK Compatible**: Drop-in replacement for any AI SDK provider

## Installation

Install the Meta Llama provider using your preferred package manager:

```bash
npm install @catalystlabs/ai-sdk-provider-meta-llama
```

```bash
yarn add @catalystlabs/ai-sdk-provider-meta-llama
```

```bash
pnpm add @catalystlabs/ai-sdk-provider-meta-llama
```

```bash
bun add @catalystlabs/ai-sdk-provider-meta-llama
```

## Setup

### Obtaining an API Key

1. Visit [Meta Llama API](https://llama.developer.meta.com/) to sign up
2. Navigate to your dashboard to generate an API key
3. Set your API key as an environment variable:

```bash
export LLAMA_API_KEY="your-api-key-here"
```

Or add it to your `.env` file:

```env
LLAMA_API_KEY=your-api-key-here
```

### Provider Instance

Create a Meta Llama provider instance:

```typescript
import { createMetaLlama } from '@catalystlabs/ai-sdk-provider-meta-llama';

const llama = createMetaLlama({
  apiKey: process.env.LLAMA_API_KEY, // Optional if set in environment
  baseURL: 'https://api.llama.com/v1', // Optional, this is the default
});
```

Or use the default instance:

```typescript
import { metaLlama } from '@catalystlabs/ai-sdk-provider-meta-llama';

const model = metaLlama('Llama-4-Maverick-17B-128E-Instruct-FP8');
```

## Available Models

### Llama 4 Series (Latest)
- `Llama-4-Maverick-17B-128E-Instruct-FP8` - Best performance, 128 experts
- `Llama-4-Scout-17B-16E-Instruct` - Optimized for efficiency

### Llama 3.1 Series
- `Meta-Llama-3.1-8B-Instruct` - Lightweight, fast responses
- `Meta-Llama-3.1-70B-Instruct` - Balanced performance
- `Meta-Llama-3.1-405B-Instruct` - Maximum capability

### Llama 3 Series
- `Meta-Llama-3-8B-Instruct`
- `Meta-Llama-3-70B-Instruct`

## Usage Examples

### Text Generation

```typescript
import { generateText } from 'ai';
import { metaLlama } from '@catalystlabs/ai-sdk-provider-meta-llama';

const { text } = await generateText({
  model: metaLlama('Llama-4-Maverick-17B-128E-Instruct-FP8'),
  prompt: 'Explain quantum computing in simple terms',
  temperature: 0.7,
  maxTokens: 500,
});

console.log(text);
```

### Streaming Responses

```typescript
import { streamText } from 'ai';
import { metaLlama } from '@catalystlabs/ai-sdk-provider-meta-llama';

const result = await streamText({
  model: metaLlama('Llama-4-Maverick-17B-128E-Instruct-FP8'),
  messages: [
    { role: 'system', content: 'You are a helpful assistant.' },
    { role: 'user', content: 'Write a haiku about programming' },
  ],
});

for await (const chunk of result.textStream) {
  process.stdout.write(chunk);
}
```

### Multi-Modal (Vision)

```typescript
import { generateText } from 'ai';
import { metaLlama } from '@catalystlabs/ai-sdk-provider-meta-llama';

const { text } = await generateText({
  model: metaLlama('Llama-4-Maverick-17B-128E-Instruct-FP8'),
  messages: [
    {
      role: 'user',
      content: [
        { type: 'text', text: 'What do you see in this image?' },
        { 
          type: 'image', 
          image: 'https://example.com/image.jpg' // or base64 data
        },
      ],
    },
  ],
});

console.log(text);
```

### Tool Calling

```typescript
import { generateText } from 'ai';
import { metaLlama } from '@catalystlabs/ai-sdk-provider-meta-llama';
import { z } from 'zod';

const { text, toolCalls } = await generateText({
  model: metaLlama('Llama-4-Maverick-17B-128E-Instruct-FP8'),
  messages: [
    { role: 'user', content: 'What\'s the weather in San Francisco?' },
  ],
  tools: {
    getWeather: {
      description: 'Get the current weather for a location',
      parameters: z.object({
        location: z.string().describe('City name'),
        unit: z.enum(['celsius', 'fahrenheit']).optional(),
      }),
      execute: async ({ location, unit = 'celsius' }) => {
        // Your weather API call here
        return { temperature: 20, condition: 'sunny', unit };
      },
    },
  },
  maxToolRoundtrips: 2,
});

console.log('Response:', text);
console.log('Tool calls:', toolCalls);
```

### Structured Output

```typescript
import { generateObject } from 'ai';
import { metaLlama } from '@catalystlabs/ai-sdk-provider-meta-llama';
import { z } from 'zod';

const { object } = await generateObject({
  model: metaLlama('Llama-4-Maverick-17B-128E-Instruct-FP8'),
  schema: z.object({
    recipe: z.object({
      name: z.string(),
      ingredients: z.array(z.string()),
      steps: z.array(z.string()),
      cookingTime: z.number(),
    }),
  }),
  prompt: 'Generate a simple pasta recipe',
});

console.log(object.recipe);
```

### With React/Next.js

```typescript
import { useChat } from 'ai/react';

export default function Chat() {
  const { messages, input, handleInputChange, handleSubmit } = useChat({
    api: '/api/chat',
  });

  return (
    <div>
      {messages.map((m) => (
        <div key={m.id}>
          {m.role}: {m.content}
        </div>
      ))}
      <form onSubmit={handleSubmit}>
        <input value={input} onChange={handleInputChange} />
        <button type="submit">Send</button>
      </form>
    </div>
  );
}
```

```typescript
// app/api/chat/route.ts
import { streamText } from 'ai';
import { metaLlama } from '@catalystlabs/ai-sdk-provider-meta-llama';

export async function POST(req: Request) {
  const { messages } = await req.json();

  const result = await streamText({
    model: metaLlama('Llama-4-Maverick-17B-128E-Instruct-FP8'),
    messages,
  });

  return result.toDataStreamResponse();
}
```

## Configuration Options

### Provider Settings

```typescript
const llama = createMetaLlama({
  apiKey: 'your-api-key',        // Optional if LLAMA_API_KEY is set
  baseURL: 'https://custom.url', // Optional, for custom endpoints
  headers: {                      // Optional, additional headers
    'X-Custom-Header': 'value',
  },
});
```

### Model Settings

```typescript
const model = metaLlama('Llama-4-Maverick-17B-128E-Instruct-FP8', {
  temperature: 0.7,        // 0.0 to 1.0
  topP: 0.9,              // 0.0 to 1.0
  topK: 40,               // Number of tokens to consider
  repetitionPenalty: 1.1, // 1.0 to 2.0
  maxTokens: 2000,        // Maximum tokens to generate
  user: 'user-123',       // Optional user identifier
});
```

## Advanced Features

### Error Handling

```typescript
import { generateText } from 'ai';
import { metaLlama } from '@catalystlabs/ai-sdk-provider-meta-llama';

try {
  const { text } = await generateText({
    model: metaLlama('Llama-4-Maverick-17B-128E-Instruct-FP8'),
    prompt: 'Hello',
    maxRetries: 3,
  });
} catch (error) {
  if (error.status === 429) {
    console.error('Rate limit exceeded');
  } else if (error.status === 401) {
    console.error('Invalid API key');
  } else {
    console.error('Error:', error.message);
  }
}
```

### Token Usage Monitoring

```typescript
const { text, usage } = await generateText({
  model: metaLlama('Llama-4-Maverick-17B-128E-Instruct-FP8'),
  prompt: 'Write a story',
});

console.log('Input tokens:', usage.inputTokens);
console.log('Output tokens:', usage.outputTokens);
console.log('Total tokens:', usage.totalTokens);
```

### Response Metadata

```typescript
const { text, response } = await generateText({
  model: metaLlama('Llama-4-Maverick-17B-128E-Instruct-FP8'),
  prompt: 'Hello',
});

console.log('Request ID:', response.id);
console.log('Model used:', response.model);
console.log('Finish reason:', response.finishReason);
```

## API Compatibility

This provider is fully compatible with:
- Vercel AI SDK 3.x and above
- All AI SDK functions (`generateText`, `streamText`, `generateObject`, etc.)
- All AI SDK UI frameworks (React, Vue, Svelte, Solid)
- Edge Runtime and Node.js environments

## Contributing

We welcome contributions! Please see our [Contributing Guide](CONTRIBUTING.md) for details.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## Support

- 📧 Email: support@catalystlabs.io
- 🐛 Issues: [GitHub Issues](https://github.com/CatalystPracticeLab/ai-sdk-meta-llama/issues)
- 💬 Discord: [Join our community](https://discord.gg/catalystlabs)

## License

MIT © [Catalyst Labs](https://catalystlabs.io)

## Acknowledgments

- [Vercel AI SDK](https://sdk.vercel.ai/) for the excellent SDK framework
- [Meta](https://ai.meta.com/) for the Llama models
- The open-source community for continuous support

---

Built with ❤️ by [Catalyst Labs](https://catalystlabs.io)