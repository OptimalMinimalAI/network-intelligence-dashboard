import React, { useEffect, useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import { calculateNetworkHealth, type RelationshipMetrics } from '@/lib/analytics';
import { ConnectionCard } from './ConnectionCard';
import { ArchetypeCard } from './ArchetypeCard';
import { ContentInfluenceCard } from './ContentInfluenceCard';
import { TopPostCard } from './TopPostCard';

export const Dashboard: React.FC = () => {
    const [connections, setConnections] = useState<RelationshipMetrics[]>([]);
    const [loading, setLoading] = useState(true);

    const loadData = async () => {
        setLoading(true);
        // Add artificial delay for UX/animation smoothness or to simulate compute
        try {
            const data = await calculateNetworkHealth();
            setConnections(data);
        } catch (error) {
            console.error("Failed to load analytics", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center h-64">
                <Loader2 className="w-8 h-8 animate-spin text-primary mb-2" />
                <p className="text-muted-foreground">Analyzing your network...</p>
            </div>
        );
    }

    if (connections.length === 0) {
        return (
            <div className="text-center p-12 border rounded-xl bg-card">
                <h3 className="text-lg font-semibold">No data found</h3>
                <p className="text-muted-foreground mb-4">Upload your LinkedIn exports to see insights.</p>
            </div>
        );
    }

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Network Health</h2>
                    <p className="text-muted-foreground">
                        Your relationships ranked by urgency. Half-life set to 180 days.
                    </p>
                </div>
                <button
                    onClick={loadData}
                    className="flex items-center gap-2 px-4 py-2 text-sm font-medium border rounded-md hover:bg-muted transition-colors"
                >
                    <RefreshCw className="w-4 h-4" /> Refresh
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <ArchetypeCard />
                <ContentInfluenceCard />
            </div>

            <TopPostCard />

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {connections.map((conn, idx) => (
                    <ConnectionCard key={conn.url || idx} data={conn} />
                ))}
            </div>
        </div>
    );
};
