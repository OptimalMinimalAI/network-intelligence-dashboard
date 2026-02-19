

export interface AIProvider {
    name: 'openai' | 'gemini';
    classifyMessageDepth(messages: string[]): Promise<'Shallow' | 'Deep'>;
    generateResurrectionDraft(lastMessage: string, context: string[]): Promise<string>;
    analyzeTopPost(postUrl: string, engagements: number, impressions: number, publishDate: string): Promise<string>;
    validateKey(apiKey: string): Promise<boolean>;
}

const STORAGE_KEY = 'ni_ai_config';

export interface AIConfig {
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
                            content: `You are a helpful career assistant. 
              Classify the following message as either "Shallow" or "Deep".
              definitions:
              - "Shallow": Automated greetings, "Happy Birthday", "Congrats", simple scheduling, or low-effort emoji reactions.
              - "Deep": Substantive professional advice, specific feedback, emotional support, detailed collaboration, or thoughtful personal catch-ups.

              Output strictly one word: "Shallow" or "Deep".`,
                        },
                        {
                            role: 'user',
                            content: conversationText.substring(0, 1000),
                        },
                    ],
                    temperature: 0,
                    max_tokens: 10,
                }),
            });

            if (!res.ok) return 'Shallow';

            const data = await res.json();
            const content = data.choices?.[0]?.message?.content?.trim();
            return content === 'Deep' ? 'Deep' : 'Shallow';
        } catch (e) {
            console.error("AI Classification failed", e);
            return 'Shallow';
        }
    }

    async generateResurrectionDraft(lastMessage: string, context: string[]): Promise<string> {
        const conversationText = [...context, `Last Message: ${lastMessage}`].join('\n---\n');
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
                            content: `You are a helpful networking assistant.
                            The user wants to reconnect with an old contact after a few months of silence.
                            Read the provided conversation history context.
                            Draft a short, casual, warm, 1-sentence message to re-open the thread.
                            1. Acknowledge the time gap naturally (e.g. "Been a while!").
                            2. Reference the last topic discussed if relevant/appropriate.
                            3. Ask a low-friction question or propose a quick catch-up.
                            4. Tone: Professional but friendly. No "Dear Sir/Madam".`,
                        },
                        {
                            role: 'user',
                            content: conversationText.substring(0, 1500),
                        },
                    ],
                    temperature: 0.7,
                    max_tokens: 60,
                }),
            });

            if (!res.ok) return "Hey, it's been a while! Hope you're doing well.";

            const data = await res.json();
            return data.choices?.[0]?.message?.content?.trim() || "Hey, it's been a while! Hope you're doing well.";
        } catch (e) {
            console.error("AI Draft failed", e);
            return "Hey, it's been a while! Hope you're doing well.";
        }
    }

    async analyzeTopPost(_postUrl: string, engagements: number, impressions: number, publishDate: string): Promise<string> {
        const engagementRate = impressions > 0 ? ((engagements / impressions) * 100).toFixed(1) : '0';
        try {
            const res = await fetch('https://api.openai.com/v1/chat/completions', {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${this.apiKey}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    model: 'gpt-4o-mini',
                    messages: [
                        {
                            role: 'system',
                            content: `You are a LinkedIn content strategist. Analyze a user's top-performing post and explain why it likely resonated. Be concise, insightful, and actionable. Use 2-3 short bullet points. Focus on timing, engagement patterns, and content strategy signals. Do NOT speculate about the actual content — focus on what the numbers tell us.`,
                        },
                        {
                            role: 'user',
                            content: `My top LinkedIn post stats:\n- Published: ${publishDate}\n- Impressions: ${impressions}\n- Engagements: ${engagements}\n- Engagement Rate: ${engagementRate}%\n\nWhy did this post likely perform well?`,
                        },
                    ],
                    temperature: 0.7,
                    max_tokens: 150,
                }),
            });

            if (!res.ok) return this.fallbackAnalysis(engagements, impressions, publishDate);

            const data = await res.json();
            return data.choices?.[0]?.message?.content?.trim() || this.fallbackAnalysis(engagements, impressions, publishDate);
        } catch (e) {
            console.error("AI Post Analysis failed", e);
            return this.fallbackAnalysis(engagements, impressions, publishDate);
        }
    }

    private fallbackAnalysis(engagements: number, impressions: number, publishDate: string): string {
        const rate = impressions > 0 ? ((engagements / impressions) * 100).toFixed(1) : '0';
        const day = new Date(publishDate).toLocaleDateString('en-US', { weekday: 'long' });
        return `• ${rate}% engagement rate — ${parseFloat(rate) > 2 ? 'above' : 'near'} LinkedIn average\n• Published on ${day} — ${['Tuesday', 'Wednesday', 'Thursday'].includes(day) ? 'peak visibility window' : 'off-peak, but still gained traction'}\n• ${engagements} engagements suggest strong early interaction signaling the algorithm to boost reach`;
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
            if (content?.toLowerCase().includes('deep')) return 'Deep';
            return 'Shallow';
        } catch (e) {
            console.error("Gemini Classification failed", e);
            return 'Shallow';
        }
    }

    async generateResurrectionDraft(lastMessage: string, context: string[]): Promise<string> {
        const conversationText = [...context, `Last Message: ${lastMessage}`].join('\n---\n');
        try {
            const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${this.apiKey}`;
            const res = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{
                        parts: [{
                            text: `Draft a short, casual, professional 1-sentence message to reconnect with this person after a few months. Reference the last topic if relevant. Context:\n"${conversationText.substring(0, 1500)}"`
                        }]
                    }]
                }),
            });

            if (!res.ok) return "Hey, it's been a while! Hope you're doing well.";

            const data = await res.json();
            return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "Hey, it's been a while! Hope you're doing well.";
        } catch (e) {
            console.error("Gemini Draft failed", e);
            return "Hey, it's been a while! Hope you're doing well.";
        }
    }

    async analyzeTopPost(_postUrl: string, engagements: number, impressions: number, publishDate: string): Promise<string> {
        const engagementRate = impressions > 0 ? ((engagements / impressions) * 100).toFixed(1) : '0';
        try {
            const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${this.apiKey}`;
            const res = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{
                        parts: [{
                            text: `You are a LinkedIn content strategist. Analyze this top-performing post and explain why it likely resonated. 2-3 short bullet points. Focus on timing, engagement patterns, and content strategy signals. Do NOT speculate about the actual content.\n\nStats:\n- Published: ${publishDate}\n- Impressions: ${impressions}\n- Engagements: ${engagements}\n- Engagement Rate: ${engagementRate}%`
                        }]
                    }]
                }),
            });

            if (!res.ok) return this.fallbackAnalysis(engagements, impressions, publishDate);

            const data = await res.json();
            return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || this.fallbackAnalysis(engagements, impressions, publishDate);
        } catch (e) {
            console.error("Gemini Post Analysis failed", e);
            return this.fallbackAnalysis(engagements, impressions, publishDate);
        }
    }

    private fallbackAnalysis(engagements: number, impressions: number, publishDate: string): string {
        const rate = impressions > 0 ? ((engagements / impressions) * 100).toFixed(1) : '0';
        const day = new Date(publishDate).toLocaleDateString('en-US', { weekday: 'long' });
        return `• ${rate}% engagement rate — ${parseFloat(rate) > 2 ? 'above' : 'near'} LinkedIn average\n• Published on ${day} — ${['Tuesday', 'Wednesday', 'Thursday'].includes(day) ? 'peak visibility window' : 'off-peak, but still gained traction'}\n• ${engagements} engagements suggest strong early interaction signaling the algorithm to boost reach`;
    }
}

// --- Factory ---
export function createAIProvider(config: AIConfig): AIProvider {
    if (config.provider === 'gemini') {
        return new GeminiProvider(config.apiKey);
    }
    return new OpenAIProvider(config.apiKey);
}
