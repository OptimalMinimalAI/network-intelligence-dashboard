import React, { useEffect, useState } from 'react';
import { calculateVouchScore, type VouchScoreMetrics } from '@/lib/analytics';
import { Loader2, Zap, Star } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

export const VouchScoreList: React.FC = () => {
    const [metrics, setMetrics] = useState<VouchScoreMetrics[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            const data = await calculateVouchScore();
            setMetrics(data.slice(0, 50)); // Showing top 50 for performance
            setLoading(false);
        };
        load();
    }, []);

    if (loading) return <div className="flex justify-center p-12"><Loader2 className="animate-spin" /></div>;

    const getBadgeColor = (badge: string) => {
        switch (badge) {
            case 'Advocate': return 'bg-purple-500/10 text-purple-600 border-purple-200 hover:bg-purple-500/20';
            case 'Warm': return 'bg-green-500/10 text-green-600 border-green-200 hover:bg-green-500/20';
            case 'Lukewarm': return 'bg-yellow-500/10 text-yellow-600 border-yellow-200 hover:bg-yellow-500/20';
            default: return 'bg-slate-500/10 text-slate-600 border-slate-200 hover:bg-slate-500/20';
        }
    };

    return (
        <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <div className="bg-card border rounded-lg p-4 flex flex-col justify-between">
                    <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2"><Star className="w-4 h-4 text-purple-500" /> Top Advocates</h4>
                    <p className="text-2xl font-bold">{metrics.filter(m => m.badge === 'Advocate').length}</p>
                </div>
                <div className="bg-card border rounded-lg p-4 flex flex-col justify-between">
                    <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2"><Zap className="w-4 h-4 text-green-500" /> Warm Connects</h4>
                    <p className="text-2xl font-bold">{metrics.filter(m => m.badge === 'Warm').length}</p>
                </div>
            </div>

            <div className="rounded-md border">
                <div className="p-4 bg-muted/50 border-b font-medium text-sm grid grid-cols-13 gap-4">
                    <div className="col-span-5">Connection</div>
                    <div className="col-span-2 text-center">Score</div>
                    <div className="col-span-1 text-center" title="Recency">R</div>
                    <div className="col-span-1 text-center" title="Frequency/Depth">F</div>
                    <div className="col-span-1 text-center" title="Endorsements">E</div>
                    <div className="col-span-1 text-center" title="Recommendations">Rec</div>
                    <div className="col-span-1 text-center" title="History">H</div>
                    <div className="col-span-1 text-center" title="Visibility">V</div>
                </div>
                {metrics.map((item) => (
                    <div key={item.connection.url} className="p-4 border-b last:border-0 grid grid-cols-13 gap-4 items-center hover:bg-muted/30 transition-colors">
                        <div className="col-span-5">
                            <div className="flex items-center gap-3">
                                <div>
                                    <div className="font-medium">{item.connection.name}</div>
                                    <div className="text-xs text-muted-foreground line-clamp-1">{item.connection.title}</div>
                                </div>
                                <Badge variant="outline" className={cn("ml-auto text-[10px] h-5 px-1.5", getBadgeColor(item.badge))}>
                                    {item.badge}
                                </Badge>
                            </div>
                        </div>
                        <div className="col-span-2 flex justify-center">
                            <div className="relative w-12 h-12 flex items-center justify-center rounded-full border-4 border-muted"
                                style={{ borderColor: `hsl(${item.overallScore * 1.2}, 70%, 50%)` }}>
                                <span className="text-sm font-bold">{item.overallScore}</span>
                            </div>
                        </div>
                        {/* Factor bars */}
                        <div className="col-span-1 flex justify-center"><div className="w-1.5 bg-blue-500 rounded-full" style={{ height: `${Math.max(4, item.factors.recency / 4)}px` }} title={`Recency: ${item.factors.recency}`} /></div>
                        <div className="col-span-1 flex justify-center"><div className="w-1.5 bg-indigo-500 rounded-full" style={{ height: `${Math.max(4, item.factors.depth / 4)}px` }} title={`Depth: ${item.factors.depth}`} /></div>
                        <div className="col-span-1 flex justify-center"><div className="w-1.5 bg-pink-500 rounded-full" style={{ height: `${Math.max(4, item.factors.endorsements / 4)}px` }} title={`Endorsements: ${item.factors.endorsements}`} /></div>
                        <div className="col-span-1 flex justify-center"><div className="w-1.5 bg-amber-500 rounded-full" style={{ height: `${Math.max(4, item.factors.recommendations / 4)}px` }} title={`Recommendations: ${item.factors.recommendations}`} /></div>
                        <div className="col-span-1 flex justify-center"><div className="w-1.5 bg-slate-500 rounded-full" style={{ height: `${Math.max(4, item.factors.history / 4)}px` }} title={`History: ${item.factors.history}`} /></div>
                        <div className="col-span-1 flex justify-center"><div className="w-1.5 bg-emerald-500 rounded-full" style={{ height: `${Math.max(4, item.factors.visibility / 4)}px` }} title={`Visibility: ${item.factors.visibility}`} /></div>
                    </div>
                ))}
            </div>
        </div>
    );
};
