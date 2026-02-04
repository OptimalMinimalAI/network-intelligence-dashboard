import React, { useState, useEffect } from 'react';
import { Save, CheckCircle, AlertCircle, Loader2, Bot, Key } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { getAIConfig, saveAIConfig, createAIProvider } from '@/lib/aiService';

export const Settings: React.FC = () => {
    const [provider, setProvider] = useState<'openai' | 'gemini'>('openai');
    const [apiKey, setApiKey] = useState('');
    const [enabled, setEnabled] = useState(false);
    const [status, setStatus] = useState<'idle' | 'validating' | 'success' | 'error'>('idle');

    useEffect(() => {
        getAIConfig().then(config => {
            if (config) {
                setProvider(config.provider);
                setApiKey(config.apiKey);
                setEnabled(config.enabled);
            }
        });
    }, []);

    const handleSave = async () => {
        setStatus('validating');

        if (!apiKey) {
            setStatus('error');
            return;
        }

        const providerInstance = createAIProvider({ provider, apiKey, enabled: true });
        const isValid = await providerInstance.validateKey(apiKey);

        if (isValid) {
            await saveAIConfig({ provider, apiKey, enabled });
            setStatus('success');
            setTimeout(() => setStatus('idle'), 2000);
        } else {
            setStatus('error');
        }
    };

    return (
        <div className="max-w-2xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="space-y-2">
                <h2 className="text-3xl font-bold tracking-tight">Settings</h2>
                <p className="text-muted-foreground">Configure AI integration to unlock deeper insights.</p>
            </div>

            <div className="p-6 bg-card border rounded-xl shadow-sm space-y-6">
                <div className="flex items-center gap-3 pb-4 border-b">
                    <div className="p-2 bg-primary/10 rounded-lg text-primary">
                        <Bot className="w-6 h-6" />
                    </div>
                    <div>
                        <h3 className="font-semibold text-lg">AI Analysis Engine</h3>
                        <p className="text-sm text-muted-foreground">
                            Classify "Shallow" vs "Deep" messages to improve Vouch Score accuracy.
                        </p>
                    </div>
                </div>

                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <label className="text-sm font-medium">Enable AI Features</label>
                        <div
                            className={cn(
                                "w-11 h-6 bg-muted rounded-full relative cursor-pointer transition-colors",
                                enabled ? "bg-primary" : "bg-muted"
                            )}
                            onClick={() => setEnabled(!enabled)}
                        >
                            <div className={cn(
                                "absolute w-5 h-5 bg-background rounded-full top-0.5 transition-transform shadow-sm",
                                enabled ? "left-[22px]" : "left-0.5"
                            )} />
                        </div>
                    </div>

                    {enabled && (
                        <div className="space-y-4 pt-4 animate-in fade-in slide-in-from-top-2">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">AI Provider</label>
                                <div className="grid grid-cols-2 gap-4">
                                    <button
                                        onClick={() => setProvider('openai')}
                                        className={cn(
                                            "flex items-center justify-center py-3 border rounded-lg transition-all",
                                            provider === 'openai' ? "border-primary bg-primary/5 ring-1 ring-primary" : "hover:bg-muted"
                                        )}
                                    >
                                        OpenAI
                                    </button>
                                    <button
                                        onClick={() => setProvider('gemini')}
                                        className={cn(
                                            "flex items-center justify-center py-3 border rounded-lg transition-all",
                                            provider === 'gemini' ? "border-primary bg-primary/5 ring-1 ring-primary" : "hover:bg-muted"
                                        )}
                                    >
                                        Google Gemini
                                    </button>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-medium flex items-center gap-2">
                                    API Key <Key className="w-3 h-3 text-muted-foreground" />
                                </label>
                                <input
                                    type="password"
                                    value={apiKey}
                                    onChange={(e) => {
                                        setApiKey(e.target.value);
                                        setStatus('idle');
                                    }}
                                    placeholder={provider === 'openai' ? "sk-..." : "AIza..."}
                                    className="w-full px-3 py-2 bg-background border rounded-md focus:outline-none focus:ring-2 focus:ring-primary/50"
                                />
                                <p className="text-xs text-muted-foreground">
                                    Keys are stored locally in your browser and never sent to our servers.
                                </p>
                            </div>

                            <div className="pt-2">
                                <Button
                                    onClick={handleSave}
                                    disabled={!apiKey || status === 'validating'}
                                    className="w-full"
                                >
                                    {status === 'validating' ? (
                                        <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Validating...</>
                                    ) : (
                                        <><Save className="w-4 h-4 mr-2" /> Save Configuration</>
                                    )}
                                </Button>
                            </div>

                            {status === 'success' && (
                                <div className="flex items-center gap-2 text-green-600 text-sm bg-green-500/10 p-3 rounded-md">
                                    <CheckCircle className="w-4 h-4" /> configuration saved and verified!
                                </div>
                            )}
                            {status === 'error' && (
                                <div className="flex items-center gap-2 text-red-600 text-sm bg-red-500/10 p-3 rounded-md">
                                    <AlertCircle className="w-4 h-4" /> Invalid API Key. Please check and try again.
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
