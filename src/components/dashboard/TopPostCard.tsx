import React, { useEffect, useState } from 'react';
import { Loader2, Trophy, ExternalLink, Sparkles, BarChart3 } from 'lucide-react';
import { getTopPost, type TopPostData } from '@/lib/analytics';
import { getAIConfig, createAIProvider } from '@/lib/aiService';
import { cn } from '@/lib/utils';

export const TopPostCard: React.FC = () => {
    const [topPost, setTopPost] = useState<TopPostData | null>(null);
    const [analysis, setAnalysis] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [analyzing, setAnalyzing] = useState(false);

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            const post = await getTopPost(30);
            setTopPost(post);
            setLoading(false);

            // Auto-run AI analysis if configured
            if (post) {
                const aiConfig = await getAIConfig();
                if (aiConfig?.enabled && aiConfig.apiKey) {
                    setAnalyzing(true);
                    try {
                        const provider = createAIProvider(aiConfig);
                        const result = await provider.analyzeTopPost(
                            post.postUrl,
                            post.engagements,
                            post.impressions,
                            post.publishDate
                        );
                        setAnalysis(result);
                    } catch (e) {
                        console.error('Top post analysis failed', e);
                        // Fallback analysis
                        setAnalysis(getFallback(post));
                    } finally {
                        setAnalyzing(false);
                    }
                } else {
                    // No AI configured, show stat-based fallback
                    setAnalysis(getFallback(post));
                }
            }
        };
        load();
    }, []);

    if (loading) {
        return (
            <div className="bg-card border rounded-xl p-6 flex items-center justify-center h-52">
                <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
            </div>
        );
    }

    if (!topPost) return null;

    const formattedDate = new Date(topPost.publishDate).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    });

    return (
        <div className="bg-card border rounded-xl overflow-hidden">
            {/* Header */}
            <div className="px-6 pt-5 pb-3 flex items-center gap-3">
                <div className="p-2 rounded-lg bg-amber-500/10">
                    <Trophy className="w-5 h-5 text-amber-500" />
                </div>
                <div className="flex-1">
                    <h3 className="font-semibold text-lg">Top Post Spotlight</h3>
                    <span className="text-xs text-muted-foreground">Last 30 days</span>
                </div>
                <a
                    href={topPost.postUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors"
                >
                    View Post <ExternalLink className="w-3 h-3" />
                </a>
            </div>

            {/* Stats Row */}
            <div className="px-6 pb-4 grid grid-cols-3 gap-3">
                <div className="bg-muted/50 rounded-lg p-3 text-center">
                    <div className="text-xl font-bold">{topPost.impressions.toLocaleString()}</div>
                    <div className="text-[10px] text-muted-foreground uppercase tracking-wider">Impressions</div>
                </div>
                <div className="bg-muted/50 rounded-lg p-3 text-center">
                    <div className="text-xl font-bold">{topPost.engagements}</div>
                    <div className="text-[10px] text-muted-foreground uppercase tracking-wider">Engagements</div>
                </div>
                <div className="bg-muted/50 rounded-lg p-3 text-center">
                    <div className="text-xl font-bold">{(topPost.engagementRate * 100).toFixed(1)}%</div>
                    <div className="text-[10px] text-muted-foreground uppercase tracking-wider">Eng. Rate</div>
                </div>
            </div>

            {/* Published date */}
            <div className="px-6 pb-3">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <BarChart3 className="w-3 h-3" />
                    Published {formattedDate}
                </div>
            </div>

            {/* AI Analysis */}
            <div className="border-t px-6 py-4 bg-muted/20">
                <div className="flex items-center gap-2 mb-2">
                    <Sparkles className={cn("w-4 h-4", analyzing ? "text-muted-foreground animate-pulse" : "text-amber-500")} />
                    <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                        {analyzing ? 'Analyzing...' : 'Why It Worked'}
                    </span>
                </div>
                {analyzing ? (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Loader2 className="w-3 h-3 animate-spin" /> Generating insights...
                    </div>
                ) : (
                    <div className="text-sm leading-relaxed whitespace-pre-line text-foreground/80">
                        {analysis}
                    </div>
                )}
            </div>
        </div>
    );
};

function getFallback(post: TopPostData): string {
    const rate = post.impressions > 0 ? ((post.engagements / post.impressions) * 100).toFixed(1) : '0';
    const day = new Date(post.publishDate).toLocaleDateString('en-US', { weekday: 'long' });
    const lines = [
        `• ${rate}% engagement rate — ${parseFloat(rate) > 2 ? 'above' : 'near'} LinkedIn's ~2% average`,
        `• Published on ${day} — ${['Tuesday', 'Wednesday', 'Thursday'].includes(day) ? 'a peak visibility window' : 'off-peak, but strong enough to gain traction'}`,
        `• ${post.engagements} engagements suggest the algorithm boosted this post's reach early`
    ];
    return lines.join('\n');
}
