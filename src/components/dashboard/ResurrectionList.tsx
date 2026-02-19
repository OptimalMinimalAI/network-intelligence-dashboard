import React, { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { Loader2, MessageCircle, Copy, Check, ChevronDown, ChevronUp, Sparkles, ExternalLink } from 'lucide-react';
import { getResurrectionCandidates, getPostsSinceDate, type ResurrectionCandidate } from '@/lib/analytics';
import { getAIConfig, createAIProvider } from '@/lib/aiService';

export const ResurrectionList: React.FC = () => {
    const [candidates, setCandidates] = useState<ResurrectionCandidate[]>([]);
    const [loading, setLoading] = useState(true);
    const [draftingFor, setDraftingFor] = useState<string | null>(null); // URL of person we are drafting for
    const [drafts, setDrafts] = useState<Record<string, string>>({}); // Map URL -> Draft
    const [expandedContext, setExpandedContext] = useState<Set<string>>(new Set());
    const [copied, setCopied] = useState<string | null>(null);
    const [postCounts, setPostCounts] = useState<Record<string, number>>({});

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        setLoading(true);
        try {
            const data = await getResurrectionCandidates();
            setCandidates(data);

            // Compute posts since last contact for each candidate
            const counts: Record<string, number> = {};
            for (const c of data) {
                counts[c.connection.url] = await getPostsSinceDate(c.lastMessageDate);
            }
            setPostCounts(counts);
        } catch (error) {
            console.error("Failed to load resurrection candidates", error);
        } finally {
            setLoading(false);
        }
    };

    const toggleContext = (url: string) => {
        const newSet = new Set(expandedContext);
        if (newSet.has(url)) newSet.delete(url);
        else newSet.add(url);
        setExpandedContext(newSet);
    };

    const handleGenerateDraft = async (candidate: ResurrectionCandidate) => {
        const aiConfig = await getAIConfig();
        if (!aiConfig || !aiConfig.enabled || !aiConfig.apiKey) {
            alert("Please configure your AI API Key in Settings first!");
            return;
        }

        setDraftingFor(candidate.connection.url);
        try {
            const provider = createAIProvider(aiConfig);
            const draft = await provider.generateResurrectionDraft(
                candidate.lastMessageText,
                candidate.context
            );
            setDrafts(prev => ({ ...prev, [candidate.connection.url]: draft }));
        } catch (error) {
            console.error("Failed to draft", error);
        } finally {
            setDraftingFor(null);
        }
    };

    const copyToClipboard = (text: string, id: string) => {
        navigator.clipboard.writeText(text);
        setCopied(id);
        setTimeout(() => setCopied(null), 2000);
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center h-64">
                <Loader2 className="w-8 h-8 animate-spin text-primary mb-2" />
                <p className="text-muted-foreground">Hunting for ghosts...</p>
            </div>
        );
    }

    if (candidates.length === 0) {
        return (
            <div className="text-center p-12 border rounded-xl bg-card">
                <div className="w-12 h-12 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-4">
                    <Sparkles className="w-6 h-6 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-semibold">No dormant threads found</h3>
                <p className="text-muted-foreground max-w-md mx-auto">
                    You're either extremely responsive, or we couldn't find any threads older than 90 days that need reviving!
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    {/* Header handled by parent or here? keeping purely list here */}
                </div>
            </div>

            <div className="grid grid-cols-1 gap-6">
                {candidates.map((c) => (
                    <div key={c.connection.url} className="bg-card border rounded-xl p-6 shadow-sm hover:shadow-md transition-all">
                        <div className="flex flex-col md:flex-row gap-6">
                            {/* Left: Info */}
                            <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between">
                                    <div>
                                        <h3 className="text-lg font-semibold truncate hover:underline">
                                            <a href={c.connection.url} target="_blank" rel="noreferrer">{c.connection.name}</a>
                                        </h3>
                                        <p className="text-sm text-muted-foreground truncate">{c.connection.title} at {c.connection.company}</p>
                                    </div>
                                    <div className="flex flex-col items-end">
                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-secondary text-secondary-foreground">
                                            Score: {c.vouchScore}
                                        </span>
                                        <span className="text-xs text-muted-foreground mt-1">
                                            {c.daysSince} days silent
                                        </span>
                                        {(postCounts[c.connection.url] || 0) > 0 && (
                                            <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                                                📝 {postCounts[c.connection.url]} post{postCounts[c.connection.url] > 1 ? 's' : ''} since
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <div className="mt-4 bg-muted/30 p-3 rounded-lg border border-border/50">
                                    <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground mb-1">
                                        <MessageCircle className="w-3 h-3" /> Last Message ({format(c.lastMessageDate, 'MMM d, yyyy')})
                                    </div>
                                    <p className="text-sm italic text-foreground/80 line-clamp-2">"{c.lastMessageText}"</p>

                                    <button
                                        onClick={() => toggleContext(c.connection.url)}
                                        className="text-xs text-primary hover:underline mt-2 flex items-center gap-1"
                                    >
                                        {expandedContext.has(c.connection.url) ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                                        {expandedContext.has(c.connection.url) ? "Hide Context" : "Show Conversation Context"}
                                    </button>

                                    {expandedContext.has(c.connection.url) && (
                                        <div className="mt-3 space-y-2 pl-2 border-l-2 border-primary/20">
                                            {c.context.map((msg, i) => (
                                                <p key={i} className="text-xs text-muted-foreground whitespace-pre-wrap font-mono">{msg}</p>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Right: Action */}
                            <div className="w-full md:w-1/3 flex flex-col gap-3">
                                {drafts[c.connection.url] ? (
                                    <div className="flex-1 bg-primary/5 border border-primary/20 rounded-lg p-4 relative animate-in fade-in duration-300">
                                        <h4 className="text-xs font-semibold text-primary mb-2 flex items-center gap-2">
                                            <Sparkles className="w-3 h-3" /> AI Draft
                                        </h4>
                                        <p className="text-sm whitespace-pre-wrap">{drafts[c.connection.url]}</p>
                                        <button
                                            onClick={() => copyToClipboard(drafts[c.connection.url], c.connection.url)}
                                            className="absolute top-2 right-2 p-1.5 hover:bg-primary/10 rounded-md transition-colors"
                                            title="Copy to clipboard"
                                        >
                                            {copied === c.connection.url ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4 text-primary" />}
                                        </button>
                                        <div className="mt-4 flex gap-2">
                                            <button
                                                onClick={() => handleGenerateDraft(c)}
                                                className="text-xs text-muted-foreground hover:text-foreground text-center w-full"
                                            >
                                                Regenerate
                                            </button>
                                            <a
                                                href={c.connection.url}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="text-xs text-primary font-medium hover:underline text-center w-full flex items-center justify-center gap-1"
                                            >
                                                Open LinkedIn <ExternalLink className="w-3 h-3" />
                                            </a>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="flex-1 rounded-lg border border-dashed flex items-center justify-center p-6 bg-muted/10">
                                        <button
                                            onClick={() => handleGenerateDraft(c)}
                                            disabled={draftingFor === c.connection.url}
                                            className="flex flex-col items-center gap-2 text-muted-foreground hover:text-primary transition-colors disabled:opacity-50"
                                        >
                                            {draftingFor === c.connection.url ? (
                                                <Loader2 className="w-8 h-8 animate-spin" />
                                            ) : (
                                                <Sparkles className="w-8 h-8" />
                                            )}
                                            <span className="font-medium text-sm">
                                                {draftingFor === c.connection.url ? "Drafting..." : "Generate Resurrection Draft"}
                                            </span>
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};
