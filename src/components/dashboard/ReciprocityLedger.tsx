import React, { useEffect, useState } from 'react';
import { calculateReciprocity, type ReciprocityMetrics } from '@/lib/analytics';
import { Loader2, ThumbsUp, Medal, ArrowRightLeft } from 'lucide-react';
import { cn } from '@/lib/utils';

export const ReciprocityLedger: React.FC = () => {
    const [metrics, setMetrics] = useState<ReciprocityMetrics[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            const data = await calculateReciprocity();
            setMetrics(data);
            setLoading(false);
        };
        load();
    }, []);

    if (loading) return <div className="flex justify-center p-12"><Loader2 className="animate-spin" /></div>;

    const youOwe = metrics.filter(m => m.status === 'You Owe').sort((a, b) => b.netBalance - a.netBalance);
    const theyOwe = metrics.filter(m => m.status === 'Owes You').sort((a, b) => a.netBalance - b.netBalance);

    const LedgerItem = ({ item }: { item: ReciprocityMetrics }) => (
        <div className="flex items-center justify-between p-3 mb-2 bg-card border rounded-lg hover:shadow-sm transition-shadow">
            <div>
                <div className="font-medium text-sm">{item.name}</div>
                <div className="flex gap-3 text-xs text-muted-foreground mt-1">
                    <span className="flex items-center gap-1" title="Endorsements (You : Them)">
                        <ThumbsUp className="w-3 h-3" /> {item.endorsementsGiven} : {item.endorsementsReceived}
                    </span>
                    <span className="flex items-center gap-1" title="Recommendations (You : Them)">
                        <Medal className="w-3 h-3" /> {item.recommendationsGiven} : {item.recommendationsReceived}
                    </span>
                </div>
            </div>
            <div className={cn("font-bold text-lg", item.netBalance > 0 ? "text-red-500" : "text-green-500")}>
                {Math.abs(item.netBalance)}
            </div>
        </div>
    );

    return (
        <div className="grid md:grid-cols-2 gap-8">
            {/* Left Column: You Owe (Social Debt) */}
            <div className="space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-red-200 dark:border-red-900">
                    <ArrowRightLeft className="w-5 h-5 text-red-500" />
                    <h3 className="font-semibold text-lg text-red-600 dark:text-red-400">Social Debt (You Owe)</h3>
                    <span className="ml-auto text-xs font-mono bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-200 px-2 py-1 rounded">
                        -{youOwe.reduce((acc, curr) => acc + curr.netBalance, 0)} pts
                    </span>
                </div>
                {youOwe.length === 0 ? (
                    <p className="text-sm text-muted-foreground italic">You don't owe anyone. Generous user!</p>
                ) : (
                    youOwe.map(m => <LedgerItem key={m.name} item={m} />)
                )}
            </div>

            {/* Right Column: They Owe (Social Credit) */}
            <div className="space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-green-200 dark:border-green-900">
                    <ArrowRightLeft className="w-5 h-5 text-green-500" />
                    <h3 className="font-semibold text-lg text-green-600 dark:text-green-400">Social Capital (They Owe)</h3>
                    <span className="ml-auto text-xs font-mono bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200 px-2 py-1 rounded">
                        +{Math.abs(theyOwe.reduce((acc, curr) => acc + curr.netBalance, 0))} pts
                    </span>
                </div>
                {theyOwe.length === 0 ? (
                    <p className="text-sm text-muted-foreground italic">No one owes you. Time to give more!</p>
                ) : (
                    theyOwe.map(m => <LedgerItem key={m.name} item={m} />)
                )}
            </div>
        </div>
    );
};
