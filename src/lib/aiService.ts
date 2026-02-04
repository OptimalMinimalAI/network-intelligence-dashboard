

export interface AIProvider {
    name: 'openai' | 'gemini';
    classifyMessageDepth(messages: string[]): Promise<'Shallow' | 'Deep'>;
    validateKey(apiKey: string): Promise<boolean>;
}

const STORAGE_KEY = 'ni_ai_config';

interface AIConfig {
    provider: 'openai' | 'gemini';
    apiKey: string;
    enabled: boolean;
}

export async function getAIConfig(): Promise<AIConfig | null> {
    const configStr = localStorage.getItem(STORAGE_KEY);
    return configStr ? JSON.parse(configStr) : null;
}

export async function saveAIConfig(config: AIConfig): Promise<void> {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
}

// --- OpenAI Provider ---
class OpenAIProvider implements AIProvider {
    name = 'openai' as const;
    private apiKey: string;

    constructor(apiKey: string) {
        this.apiKey = apiKey;
    }

    async validateKey(apiKey: string): Promise<boolean> {
        try {
            const res = await fetch('https://api.openai.com/v1/models', {
                headers: { Authorization: `Bearer ${apiKey}` },
            });
            return res.ok;
        } catch (e) {
            return false;
        }
    }

    async classifyMessageDepth(messages: string[]): Promise<'Shallow' | 'Deep'> {
        const conversationText = messages.join('\n---\n');
        try {
            const res = await fetch('https://api.openai.com/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${this.apiKey}`,
                },
                body: JSON.stringify({
                    model: 'gpt-4o-mini',
                    messages: [
                        {
                            role: 'system',
                            content: `You are a classifier for LinkedIn messages. 
              Classify the following message as either "Shallow" or "Deep".
              
              Definitions:
              - "Shallow": Automated greetings, "Happy Birthday", "Congrats", simple scheduling ("Let's chat at 2"), or low-effort emoji reactions.
              - "Deep": Substantive professional advice, specific feedback, emotional support, detailed collaboration, or thoughtful personal catch-ups.

              Output strictly one word: "Shallow" or "Deep".`,
                        },
                        {
                            role: 'user',
                            content: conversationText.substring(0, 1000), // Truncate for cost
                        },
                    ],
                    temperature: 0,
                    max_tokens: 10,
                }),
            });

            if (!res.ok) return 'Shallow'; // Fail safe

            const data = await res.json();
            const content = data.choices?.[0]?.message?.content?.trim();
            return content === 'Deep' ? 'Deep' : 'Shallow';
        } catch (e) {
            console.error("AI Classification failed", e);
            return 'Shallow';
        }
    }
}

// --- Gemini Provider ---
class GeminiProvider implements AIProvider {
    name = 'gemini' as const;
    private apiKey: string;

    constructor(apiKey: string) {
        this.apiKey = apiKey;
    }

    async validateKey(apiKey: string): Promise<boolean> {
        // Simple validation by calling a lightweight model list or test endpoint
        // For Gemini, we often check by trying to generate content with a dummy prompt
        try {
            const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${apiKey}`;
            const res = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ contents: [{ parts: [{ text: 'Test' }] }] })
            });
            return res.ok;
        } catch {
            return false;
        }
    }

    async classifyMessageDepth(messages: string[]): Promise<'Shallow' | 'Deep'> {
        const conversationText = messages.join('\n---\n');
        try {
            const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${this.apiKey}`;
            const res = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{
                        parts: [{
                            text: `Classify this LinkedIn conversation excerpt as "Shallow" (automated/greeting/scheduling) or "Deep" (substantive/professional/personal). Output only one word. Conversation:\n"${conversationText.substring(0, 1000)}"`
                        }]
                    }]
                }),
            });

            if (!res.ok) return 'Shallow';

            const data = await res.json();
            const content = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
            // Gemini can be chatty, so we check inclusion
            if (content?.toLowerCase().includes('deep')) return 'Deep';
            return 'Shallow';
        } catch (e) {
            console.error("Gemini Classification failed", e);
            return 'Shallow';
        }
    }
}

// --- Factory ---
export function createAIProvider(config: AIConfig): AIProvider {
    if (config.provider === 'gemini') {
        return new GeminiProvider(config.apiKey);
    }
    return new OpenAIProvider(config.apiKey);
}
