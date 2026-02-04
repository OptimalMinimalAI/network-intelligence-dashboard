import React, { useEffect, useState } from 'react';
import { Share2, Zap, Briefcase, Users, Anchor, Info } from 'lucide-react';
import { calculateNetworkArchetype, type NetworkArchetype } from '@/lib/analytics';
import { cn } from '@/lib/utils';

export const ArchetypeCard: React.FC = () => {
    const [data, setData] = useState<NetworkArchetype | null>(null);

    useEffect(() => {
        calculateNetworkArchetype().then(setData);
    }, []);

    if (!data) return null;

    const icons = {
        'Super Connector': Share2,
        'Specialist': Briefcase,
        'Rising Star': Zap,
        'Dormant Giant': Anchor,
        'Observer': Users
    };

    const colors = {
        'Super Connector': 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300',
        'Specialist': 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
        'Rising Star': 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300',
        'Dormant Giant': 'bg-stone-100 text-stone-700 dark:bg-stone-900/40 dark:text-stone-300',
        'Observer': 'bg-slate-100 text-slate-700 dark:bg-slate-900/40 dark:text-slate-300'
    };

    const Icon = icons[data.type] || Users;

    return (
        <div className="bg-card border rounded-xl p-6 shadow-sm hover:shadow-md transition-all relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-5">
                <Icon className="w-32 h-32" />
            </div>

            <div className="relative z-10">
                <div className="flex items-center gap-3 mb-4">
                    <div className={cn("p-2.5 rounded-lg", colors[data.type])}>
                        <Icon className="w-6 h-6" />
                    </div>
                    <div>
                        <h3 className="font-bold text-lg">Network Archetype</h3>
                        <p className="text-sm text-muted-foreground font-medium uppercase tracking-wider">{data.type}</p>
                    </div>
                </div>

                <p className="text-sm text-foreground mb-4 font-medium">
                    {data.description}
                </p>

                <div className="grid grid-cols-3 gap-2 py-3 border-y border-border/50 mb-4">
                    <div className="text-center">
                        <div className="text-xs text-muted-foreground uppercase">Size</div>
                        <div className="font-mono text-lg font-bold">{data.stats.totalConnections}</div>
                    </div>
                    <div className="text-center border-l border-border/50">
                        <div className="text-xs text-muted-foreground uppercase">Cos</div>
                        <div className="font-mono text-lg font-bold">{data.stats.companyCount}</div>
                    </div>
                    <div className="text-center border-l border-border/50">
                        <div className="text-xs text-muted-foreground uppercase">Active</div>
                        <div className="font-mono text-lg font-bold">{Math.round(data.stats.activeRatio * 100)}%</div>
                    </div>
                </div>

                <div className="flex gap-2 items-start bg-muted/40 p-3 rounded-lg text-sm text-muted-foreground">
                    <Info className="w-4 h-4 flex-shrink-0 mt-0.5 text-primary" />
                    <span className="italic">{data.advice}</span>
                </div>
            </div>
        </div>
    );
};
