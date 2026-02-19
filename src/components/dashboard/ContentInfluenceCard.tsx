import React, { useEffect, useState } from 'react';
import { Loader2, Megaphone, TrendingUp, Eye } from 'lucide-react';
import { calculateContentInfluence, type ContentInfluenceMetrics } from '@/lib/analytics';
import { cn } from '@/lib/utils';

export const ContentInfluenceCard: React.FC = () => {
    const [metrics, setMetrics] = useState<ContentInfluenceMetrics | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            const data = await calculateContentInfluence();
            setMetrics(data);
            setLoading(false);
        };
        load();
    }, []);

    if (loading) {
        return (
            <div className="bg-card border rounded-xl p-6 flex items-center justify-center h-48">
                <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
            </div>
        );
    }

    if (!metrics || metrics.totalPosts === 0) {
        return null; // Don't render if no post data imported
    }

    const labelColors: Record<string, string> = {
        'Active Voice': 'text-green-500',
        'Emerging Voice': 'text-amber-500',
        'Silent Networker': 'text-slate-400'
    };

    const labelIcons: Record<string, React.ReactNode> = {
        'Active Voice': <Megaphone className="w-5 h-5" />,
        'Emerging Voice': <TrendingUp className="w-5 h-5" />,
        'Silent Networker': <Eye className="w-5 h-5" />
    };

    return (
        <div className="bg-card border rounded-xl p-6 col-span-1 md:col-span-2 relative overflow-hidden">
            <div className="absolute -top-6 -right-6 w-24 h-24 bg-primary/5 rounded-full blur-2xl" />
            <div className="relative">
                <div className="flex items-center gap-2 mb-4">
                    <div className={cn("p-2 rounded-lg bg-primary/10", labelColors[metrics.label])}>
                        {labelIcons[metrics.label]}
                    </div>
                    <div>
                        <h3 className="font-semibold text-lg">Content Influence</h3>
                        <span className={cn("text-sm font-medium", labelColors[metrics.label])}>
                            {metrics.label}
                        </span>
                    </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                    <div className="text-center">
                        <div className="text-2xl font-bold">{metrics.totalPosts}</div>
                        <div className="text-xs text-muted-foreground">Posts</div>
                    </div>
                    <div className="text-center">
                        <div className="text-2xl font-bold">{metrics.totalImpressions.toLocaleString()}</div>
                        <div className="text-xs text-muted-foreground">Impressions</div>
                    </div>
                    <div className="text-center">
                        <div className="text-2xl font-bold">{(metrics.avgEngagementRate * 100).toFixed(1)}%</div>
                        <div className="text-xs text-muted-foreground">Engagement Rate</div>
                    </div>
                </div>
            </div>
        </div>
    );
};
