import React, { useEffect, useState } from 'react';
import { Loader2, Award, TrendingUp, TrendingDown, Minus, Users, ChevronDown, ChevronUp } from 'lucide-react';
import { calculateSkillReputation, type SkillReputationMetrics } from '@/lib/analytics';
import { cn } from '@/lib/utils';

export const SkillReputationMap: React.FC = () => {
    const [skills, setSkills] = useState<SkillReputationMetrics[]>([]);
    const [loading, setLoading] = useState(true);
    const [expandedSkill, setExpandedSkill] = useState<string | null>(null);

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            const data = await calculateSkillReputation();
            setSkills(data);
            setLoading(false);
        };
        load();
    }, []);

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64 text-muted-foreground">
                <Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading skill data...
            </div>
        );
    }

    if (skills.length === 0) {
        return (
            <div className="text-center py-16 text-muted-foreground space-y-3">
                <Award className="w-12 h-12 mx-auto opacity-30" />
                <p className="text-lg font-medium">No endorsement data imported yet</p>
                <p className="text-sm">Upload your LinkedIn endorsements CSV to see your Skill Reputation Map.</p>
            </div>
        );
    }

    const maxReceived = Math.max(...skills.map(s => s.receivedCount), 1);
    const totalReceived = skills.reduce((sum, s) => sum + s.receivedCount, 0);
    const totalGiven = skills.reduce((sum, s) => sum + s.givenCount, 0);
    const topSkill = skills[0];

    // Color tiers for bars
    const getBarColor = (index: number) => {
        if (index === 0) return 'bg-amber-500';
        if (index <= 2) return 'bg-accent'; // Electric Citron
        if (index <= 5) return 'bg-foreground'; // Obsidian
        return 'bg-muted-foreground/30';
    };

    const getGapIcon = (gap: number) => {
        if (gap > 0) return <TrendingUp className="w-3 h-3 text-green-500" />;
        if (gap < 0) return <TrendingDown className="w-3 h-3 text-red-400" />;
        return <Minus className="w-3 h-3 text-muted-foreground" />;
    };

    const getGapLabel = (gap: number) => {
        if (gap > 0) return `+${gap} net received`;
        if (gap < 0) return `${gap} (you owe)`;
        return 'balanced';
    };

    return (
        <div className="space-y-8">
            {/* Summary Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-card border rounded-xl p-5 relative overflow-hidden">
                    <div className="absolute -top-4 -right-4 w-16 h-16 bg-amber-500/10 rounded-full blur-xl" />
                    <div className="relative">
                        <div className="flex items-center gap-2 mb-1">
                            <Award className="w-4 h-4 text-amber-500" />
                            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Top Skill</span>
                        </div>
                        <div className="text-2xl font-bold">{topSkill.skill}</div>
                        <div className="text-xs text-muted-foreground mt-1">{topSkill.receivedCount} endorsements</div>
                    </div>
                </div>

                <div className="bg-card border rounded-xl p-5">
                    <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">Total Received</div>
                    <div className="text-2xl font-bold text-green-500">{totalReceived}</div>
                    <div className="text-xs text-muted-foreground mt-1">across {skills.filter(s => s.receivedCount > 0).length} skills</div>
                </div>

                <div className="bg-card border rounded-xl p-5">
                    <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">Total Given</div>
                    <div className="text-2xl font-bold text-blue-500">{totalGiven}</div>
                    <div className="text-xs text-muted-foreground mt-1">
                        {totalReceived > totalGiven
                            ? `You receive ${((totalReceived / Math.max(totalGiven, 1))).toFixed(1)}x more than you give`
                            : 'Generous endorser!'
                        }
                    </div>
                </div>
            </div>

            {/* Identity Statement */}
            {skills.length >= 3 && (
                <div className="bg-gradient-to-r from-secondary/50 to-secondary/10 border border-secondary rounded-xl p-5">
                    <div className="text-sm text-muted-foreground mb-1">Your network sees you as:</div>
                    <div className="text-lg font-semibold">
                        {skills.slice(0, 3).map((s, i) => (
                            <span key={s.skill}>
                                <span className={i === 0 ? 'text-amber-500' : 'text-foreground'}>
                                    {s.skill}
                                </span>
                                {i < 2 ? <span className="text-muted-foreground"> · </span> : ''}
                            </span>
                        ))}
                    </div>
                    <div className="text-xs text-muted-foreground mt-2">
                        Based on {totalReceived} endorsements from your professional network
                    </div>
                </div>
            )}

            {/* Skill Bars */}
            <div className="rounded-xl border bg-card overflow-hidden">
                <div className="p-4 bg-muted/50 border-b">
                    <h3 className="font-semibold">All Skills</h3>
                    <p className="text-xs text-muted-foreground">Click a skill to see who endorsed you</p>
                </div>
                <div className="divide-y">
                    {skills.map((skill, idx) => {
                        const barWidth = Math.max(8, (skill.receivedCount / maxReceived) * 100);
                        const isExpanded = expandedSkill === skill.skill;

                        return (
                            <div key={skill.skill}>
                                <button
                                    onClick={() => setExpandedSkill(isExpanded ? null : skill.skill)}
                                    className="w-full p-4 hover:bg-muted/30 transition-colors text-left"
                                >
                                    <div className="flex items-center justify-between mb-2">
                                        <div className="flex items-center gap-3">
                                            <span className={cn(
                                                "text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center",
                                                idx === 0 ? "bg-amber-500/20 text-amber-600" :
                                                    idx <= 2 ? "bg-accent/30 text-accent-foreground" :
                                                        "bg-muted text-muted-foreground"
                                            )}>
                                                {idx + 1}
                                            </span>
                                            <span className="font-medium text-sm">{skill.skill}</span>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                                {getGapIcon(skill.reciprocityGap)}
                                                <span>{getGapLabel(skill.reciprocityGap)}</span>
                                            </div>
                                            <span className="text-sm font-bold tabular-nums w-8 text-right">{skill.receivedCount}</span>
                                            {isExpanded ? (
                                                <ChevronUp className="w-4 h-4 text-muted-foreground" />
                                            ) : (
                                                <ChevronDown className="w-4 h-4 text-muted-foreground" />
                                            )}
                                        </div>
                                    </div>
                                    {/* Bar */}
                                    <div className="h-2 rounded-full bg-muted overflow-hidden">
                                        <div
                                            className={cn("h-full rounded-full transition-all duration-500", getBarColor(idx))}
                                            style={{ width: `${barWidth}%` }}
                                        />
                                    </div>
                                </button>

                                {/* Expanded: Endorsers */}
                                {isExpanded && skill.topEndorsers.length > 0 && (
                                    <div className="px-4 pb-4 pt-1 bg-muted/10">
                                        <div className="flex items-center gap-2 mb-2">
                                            <Users className="w-3 h-3 text-muted-foreground" />
                                            <span className="text-xs font-medium text-muted-foreground">Endorsed by:</span>
                                        </div>
                                        <div className="flex flex-wrap gap-2">
                                            {skill.topEndorsers.map(name => (
                                                <span
                                                    key={name}
                                                    className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-secondary text-secondary-foreground border border-secondary"
                                                >
                                                    {name}
                                                </span>
                                            ))}
                                            {skill.receivedCount > skill.topEndorsers.length && (
                                                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs text-muted-foreground bg-muted">
                                                    +{skill.receivedCount - skill.topEndorsers.length} more
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};
