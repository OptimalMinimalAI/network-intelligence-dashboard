import React from 'react';
import { format } from 'date-fns';
import { User, Briefcase, Calendar, Activity } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { RelationshipMetrics } from '@/lib/analytics';

interface ConnectionCardProps {
    data: RelationshipMetrics;
}

export const ConnectionCard: React.FC<ConnectionCardProps> = ({ data }) => {
    // Color coding based on status
    const statusColors = {
        'Critical': 'bg-red-100 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800',
        'Fading': 'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/30 dark:text-orange-300 dark:border-orange-800',
        'Healthy': 'bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800',
        'Active': 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800',
    };

    const progressColor =
        data.status === 'Critical' ? 'bg-red-500' :
            data.status === 'Fading' ? 'bg-orange-500' :
                data.status === 'Healthy' ? 'bg-green-500' : 'bg-blue-500';

    return (
        <div className="group relative flex flex-col justify-between p-5 bg-card border rounded-xl shadow-sm hover:shadow-md transition-all duration-200">
            <div className="flex items-start gap-4">
                <div className="flex-shrink-0">
                    <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center text-muted-foreground">
                        <User className="w-6 h-6" />
                    </div>
                </div>
                <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-lg leading-none truncate pr-2 w-full" title={data.name}>
                        {data.name}
                    </h3>
                    <div className="mt-1.5 flex items-center text-sm text-muted-foreground">
                        <Briefcase className="w-3.5 h-3.5 mr-1.5 flex-shrink-0" />
                        <span className="truncate" title={`${data.position} at ${data.company}`}>
                            {data.position} {data.company && `at ${data.company}`}
                        </span>
                    </div>
                    <div className="mt-2">
                        <span className={cn("inline-flex items-center px-2 py-0.5 rounded-full text-[10px] uppercase tracking-wider font-bold border", statusColors[data.status])}>
                            {data.status}
                        </span>
                    </div>
                </div>
            </div>

            <div className="mt-6 space-y-3">
                {/* Relationship Health Bar */}
                <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                        <span className="text-muted-foreground font-medium">Relationship Health</span>
                        <span className="font-semibold">{Math.round(data.decayScore)}%</span>
                    </div>
                    <div className="h-2 w-full bg-secondary rounded-full overflow-hidden">
                        <div
                            className={cn("h-full rounded-full transition-all duration-500", progressColor)}
                            style={{ width: `${Math.max(5, data.decayScore)}%` }}
                        />
                    </div>
                </div>

                <div className="flex items-center justify-between text-xs text-muted-foreground pt-2">
                    <div className="flex items-center" title="Last Contact">
                        <Calendar className="w-3.5 h-3.5 mr-1.5" />
                        {format(data.lastContactDate, 'MMM d, yyyy')}
                    </div>
                    <div className="flex items-center" title="Days since last contact">
                        <Activity className="w-3.5 h-3.5 mr-1.5" />
                        {data.daysSinceContact} days ago
                    </div>
                </div>
            </div>

            {/* Actions (Hover only ideally, but visible for now) */}
            <div className="mt-4 pt-4 border-t flex gap-2">
                <a
                    href={data.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 text-center text-xs font-medium py-2 px-3 rounded-md bg-secondary hover:bg-secondary/80 transition-colors"
                >
                    View Profile
                </a>
            </div>
        </div>
    );
};
