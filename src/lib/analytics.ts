import { dbPromise } from './db';
import { differenceInDays } from 'date-fns';
import { getAIConfig, createAIProvider } from './aiService';

export interface RelationshipMetrics {
    url: string;
    name: string;
    position: string;
    company: string;
    lastContactDate: Date;
    daysSinceContact: number;
    decayScore: number;
    status: 'Critical' | 'Fading' | 'Healthy' | 'Active';
}

export interface ReciprocityMetrics {
    name: string;
    endorsementsGiven: number;
    endorsementsReceived: number;
    recommendationsGiven: number;
    recommendationsReceived: number;
    netBalance: number;
    status: 'Owes You' | 'You Owe' | 'Balanced';
}

export interface VouchScoreMetrics {
    connection: {
        name: string;
        title: string;
        company: string;
        url: string;
    };
    overallScore: number;
    factors: {
        recency: number;
        depth: number;
        endorsements: number;
        recommendations: number;
        history: number;
    };
    badge: 'Advocate' | 'Warm' | 'Lukewarm' | 'Cold';
}

const DEFAULT_HALF_LIFE = 180;
const CRITICAL_THRESHOLD = 30;
const FADING_THRESHOLD = 60;
const HEALTHY_THRESHOLD = 85;

const RECOMMENDATION_WEIGHT = 5;
const ENDORSEMENT_WEIGHT = 1;

// Vouch Score Weights
const WEIGHTS = {
    RECENCY: 0.25,
    DEPTH: 0.25,
    ENDORSEMENTS: 0.20,
    HISTORY: 0.15,
    RECOMMENDATIONS: 0.15
};

export async function calculateNetworkHealth(halfLife: number = DEFAULT_HALF_LIFE): Promise<RelationshipMetrics[]> {
    const db = await dbPromise;

    const connections = await db.getAll('connections');
    const messages = await db.getAll('messages');

    const lastContactMap = new Map<string, Date>();

    for (const conn of connections) {
        const connectedDate = new Date(conn.connectedOn);
        if (!isNaN(connectedDate.getTime())) {
            lastContactMap.set(conn.url, connectedDate);
        }
    }

    const connectionUrls = new Set(connections.map(c => c.url));

    for (const msg of messages) {
        const msgDate = new Date(msg.date);
        if (isNaN(msgDate.getTime())) continue;

        if (msg.senderProfileUrl && connectionUrls.has(msg.senderProfileUrl)) {
            const existing = lastContactMap.get(msg.senderProfileUrl);
            if (!existing || msgDate > existing) {
                lastContactMap.set(msg.senderProfileUrl, msgDate);
            }
        }

        if (msg.recipientProfileUrl && connectionUrls.has(msg.recipientProfileUrl)) {
            const existing = lastContactMap.get(msg.recipientProfileUrl);
            if (!existing || msgDate > existing) {
                lastContactMap.set(msg.recipientProfileUrl, msgDate);
            }
        }
    }

    const now = new Date();
    const results: RelationshipMetrics[] = [];

    for (const conn of connections) {
        const lastContact = lastContactMap.get(conn.url);
        if (!lastContact || isNaN(lastContact.getTime())) continue;

        const daysDiff = Math.max(0, differenceInDays(now, lastContact));
        const strength = 100 * Math.pow(0.5, daysDiff / halfLife);

        let status: RelationshipMetrics['status'] = 'Active';
        if (strength < CRITICAL_THRESHOLD) status = 'Critical';
        else if (strength < FADING_THRESHOLD) status = 'Fading';
        else if (strength < HEALTHY_THRESHOLD) status = 'Healthy';

        results.push({
            url: conn.url,
            name: `${conn.firstName} ${conn.lastName}`,
            position: conn.position,
            company: conn.company,
            lastContactDate: lastContact,
            daysSinceContact: daysDiff,
            decayScore: strength,
            status
        });
    }

    return results.sort((a, b) => a.decayScore - b.decayScore);
}

export async function calculateReciprocity(): Promise<ReciprocityMetrics[]> {
    const db = await dbPromise;
    const connections = await db.getAll('connections');
    const endorsements = await db.getAll('endorsements');
    const recommendations = await db.getAll('recommendations');

    const scoreMap = new Map<string, ReciprocityMetrics>();

    for (const conn of connections) {
        const fullName = `${conn.firstName} ${conn.lastName}`.trim();
        scoreMap.set(fullName, {
            name: fullName,
            endorsementsGiven: 0,
            endorsementsReceived: 0,
            recommendationsGiven: 0,
            recommendationsReceived: 0,
            netBalance: 0,
            status: 'Balanced'
        });
    }

    for (const end of endorsements) {
        const personName = end.endorser;
        if (scoreMap.has(personName)) {
            const metrics = scoreMap.get(personName)!;
            if (end.direction === 'RECEIVED') metrics.endorsementsReceived++;
            else metrics.endorsementsGiven++;
        }
    }

    for (const rec of recommendations) {
        const personName = rec.direction === 'RECEIVED' ? rec.recommender : rec.recipient;
        if (scoreMap.has(personName)) {
            const metrics = scoreMap.get(personName)!;
            if (rec.direction === 'RECEIVED') metrics.recommendationsReceived++;
            else metrics.recommendationsGiven++;
        }
    }

    return Array.from(scoreMap.values())
        .map(m => {
            const investmentInThem = (m.endorsementsGiven * ENDORSEMENT_WEIGHT) + (m.recommendationsGiven * RECOMMENDATION_WEIGHT);
            const investmentInMe = (m.endorsementsReceived * ENDORSEMENT_WEIGHT) + (m.recommendationsReceived * RECOMMENDATION_WEIGHT);
            m.netBalance = investmentInMe - investmentInThem;

            if (m.netBalance > 0) m.status = 'You Owe';
            else if (m.netBalance < 0) m.status = 'Owes You';
            else m.status = 'Balanced';

            return m;
        })
        .filter(m => m.netBalance !== 0)
        .sort((a, b) => b.netBalance - a.netBalance);
}

export async function calculateVouchScore(): Promise<VouchScoreMetrics[]> {
    const db = await dbPromise;
    const connections = await db.getAll('connections');
    const messages = await db.getAll('messages');
    const endorsements = await db.getAll('endorsements');
    const recommendations = await db.getAll('recommendations');

    // Pre-calculate aggregated stats
    const messageCounts = new Map<string, number>(); // URL -> Count
    const lastMsgDate = new Map<string, Date>(); // URL -> Date
    const endorsementMap = new Map<string, number>(); // Name -> Count (Sum of Given+Received for "bond" strength)
    const recommendationMap = new Map<string, number>(); // Name -> Count (Sum of Given+Received)

    // Helper: Map Name to URL (imperfect but needed for mixing Endorsements with Connections)
    const nameToUrl = new Map<string, string>();
    connections.forEach(c => nameToUrl.set(`${c.firstName} ${c.lastName}`.trim(), c.url));

    // 1. Process Messages for Depth & Recency
    // We need to associate messages with connections.
    // Heuristic: URL matching.
    const connectionUrls = new Set(connections.map(c => c.url));

    messages.forEach(msg => {
        const otherUrl = connectionUrls.has(msg.senderProfileUrl) ? msg.senderProfileUrl :
            connectionUrls.has(msg.recipientProfileUrl) ? msg.recipientProfileUrl : null;

        if (otherUrl) {
            messageCounts.set(otherUrl, (messageCounts.get(otherUrl) || 0) + 1);
            const msgDate = new Date(msg.date);
            if (!isNaN(msgDate.getTime())) {
                const existing = lastMsgDate.get(otherUrl);
                if (!existing || msgDate > existing) {
                    lastMsgDate.set(otherUrl, msgDate);
                }
            }
        }
    });

    // 2a. AI Depth Analysis (Optional/Batch)
    const aiConfig = await getAIConfig();
    if (aiConfig && aiConfig.enabled) {
        const provider = createAIProvider(aiConfig);
        // We only classify if we haven't already (optimization needed for real app).
        // For this MVP, we'll pick the top 5 most frequent communicators to analyze to save tokens.
        const topCommunicators = Array.from(messageCounts.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .map(e => e[0]);

        // In a real app, we'd store classification results in DB to avoid re-running.
        // Here we do a simplified on-the-fly check for the top active people.
        console.log("Running AI analysis on top connections:", topCommunicators);

        // This is a naive implementation that grabs the LAST message from these people.
        // Ideally we'd analyze a cluster.
        for (const url of topCommunicators) {
            // Find last message exchange
            const lastMsg = messages.find(m =>
                m.senderProfileUrl === url || m.recipientProfileUrl === url
            );

            if (lastMsg && lastMsg.content) {
                // Check cache first
                let depth: 'Shallow' | 'Deep' = 'Shallow';

                if (lastMsg.ai_depth) {
                    depth = lastMsg.ai_depth;
                    console.log(`Using cached AI result for ${url}: ${depth}`);
                } else {
                    // Gather up to 3 recent messages for context
                    const threadMessages = messages
                        .filter(m => m.senderProfileUrl === url || m.recipientProfileUrl === url)
                        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()) // Oldest first
                        .slice(-3) // Last 3
                        .map(m => `[${m.senderProfileUrl === url ? 'Them' : 'Me'}]: ${m.content || '(Media/No Content)'}`);

                    // Call API
                    if (threadMessages.length > 0) {
                        depth = await provider.classifyMessageDepth(threadMessages);

                        // Cache result
                        if (lastMsg.id) {
                            const db = await dbPromise;
                            const tx = db.transaction('messages', 'readwrite');
                            const store = tx.objectStore('messages');
                            // We need to fetch fresh because we might have objects from memory
                            // Ideally we just patch, but IDB requires put.
                            const freshMsg = await store.get(lastMsg.id);
                            if (freshMsg) {
                                freshMsg.ai_depth = depth;
                                await store.put(freshMsg);
                            }
                            await tx.done;
                        }
                    }
                }

                if (depth === 'Deep') {
                    // Boost the message count artificially to represent "quality over quantity"
                    const currentCount = messageCounts.get(url) || 0;
                    messageCounts.set(url, currentCount * 2); // 2x multiplier for deep connections
                }
            }
        }
    }

    // 2. Process Endorsements/Recommendations (ByName)
    endorsements.forEach(e => {
        const name = e.endorser; // "Other person"
        endorsementMap.set(name, (endorsementMap.get(name) || 0) + 1);
    });
    recommendations.forEach(r => {
        const name = r.direction === 'RECEIVED' ? r.recommender : r.recipient;
        recommendationMap.set(name, (recommendationMap.get(name) || 0) + 1);
    });

    const now = new Date();
    const results: VouchScoreMetrics[] = [];

    // 3. Compute Scores per connection
    for (const conn of connections) {
        const fullName = `${conn.firstName} ${conn.lastName}`.trim();
        const url = conn.url;

        // A. Recency Score (0-100)
        // 30 days = 100, 180 days = 50, 365 days = 25
        const lastContact = lastMsgDate.get(url) || new Date(conn.connectedOn);
        let recencyScore = 0;
        if (!isNaN(lastContact.getTime())) {
            const daysDiff = Math.max(0, differenceInDays(now, lastContact));
            recencyScore = Math.max(0, 100 * Math.pow(0.5, daysDiff / 180)); // Using standard half-life
        }

        // B. Depth Score (0-100)
        // Simple linear cap for now. 50 messages = 100? 
        const msgCount = messageCounts.get(url) || 0;
        const depthScore = Math.min(100, msgCount * 2);

        // C. Endorsement Score (0-100)
        // 5 endorsements = 100?
        const endCount = endorsementMap.get(fullName) || 0;
        const endorsementScore = Math.min(100, endCount * 20);

        // D. Recommendation Score (0-100)
        // 1 recommendation = 80, 2 = 100?
        const recCount = recommendationMap.get(fullName) || 0;
        const recommendationScore = Math.min(100, recCount * 50);

        // E. History Score (0-100)
        // Long term connections matter. 5 years = 100.
        const connectedDate = new Date(conn.connectedOn);
        let historyScore = 0;
        if (!isNaN(connectedDate.getTime())) {
            const yearsConnected = differenceInDays(now, connectedDate) / 365;
            historyScore = Math.min(100, yearsConnected * 20);
        }

        // Weighted Sum
        const overallScore =
            (recencyScore * WEIGHTS.RECENCY) +
            (depthScore * WEIGHTS.DEPTH) +
            (endorsementScore * WEIGHTS.ENDORSEMENTS) +
            (recommendationScore * WEIGHTS.RECOMMENDATIONS) +
            (historyScore * WEIGHTS.HISTORY);

        // Badge
        let badge: VouchScoreMetrics['badge'] = 'Cold';
        if (overallScore >= 80) badge = 'Advocate';
        else if (overallScore >= 50) badge = 'Warm';
        else if (overallScore >= 30) badge = 'Lukewarm';

        results.push({
            connection: {
                name: fullName,
                title: conn.position,
                company: conn.company,
                url: url
            },
            overallScore: Math.round(overallScore),
            factors: {
                recency: Math.round(recencyScore),
                depth: Math.round(depthScore),
                endorsements: Math.round(endorsementScore),
                recommendations: Math.round(recommendationScore),
                history: Math.round(historyScore)
            },
            badge
        });
    }

    return results.sort((a, b) => b.overallScore - a.overallScore);
}
export interface ResurrectionCandidate {
    connection: {
        name: string;
        url: string;
        title: string;
        company: string;
    };
    lastMessageDate: Date;
    daysSince: number;
    lastMessageText: string;
    context: string[]; // Last 3 messages for AI context
    vouchScore: number;
}

export async function getResurrectionCandidates(): Promise<ResurrectionCandidate[]> {
    const db = await dbPromise;
    const connections = await db.getAll('connections');
    const messages = await db.getAll('messages');

    // We need Vouch Scores for sorting
    const vouchScores = await calculateVouchScore();
    const vouchMap = new Map<string, number>();
    vouchScores.forEach(v => vouchMap.set(v.connection.url, v.overallScore));

    const candidates: ResurrectionCandidate[] = [];
    const now = new Date();
    const DORMANT_THRESHOLD = 90; // days

    // Group messages by conversation ID
    const conversations = new Map<string, typeof messages>();
    for (const msg of messages) {
        // Some exported CSVs might lack conversation ID, we use a fallback or skip
        if (!msg.conversationId) continue;

        if (!conversations.has(msg.conversationId)) {
            conversations.set(msg.conversationId, []);
        }
        conversations.get(msg.conversationId)!.push(msg);
    }

    // Process each conversation
    for (const msgs of conversations.values()) {
        // Sort by date ascending
        msgs.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

        const lastMsg = msgs[msgs.length - 1];
        if (!lastMsg) continue;

        const lastDate = new Date(lastMsg.date);
        if (isNaN(lastDate.getTime())) continue;

        const daysSince = differenceInDays(now, lastDate);
        if (daysSince < DORMANT_THRESHOLD) continue;

        // Identify the "Other Person"
        // We look for a connection URL that matches either sender or recipient
        let connectionUrl = '';
        const senderUrl = lastMsg.senderProfileUrl;
        const recipientUrl = lastMsg.recipientProfileUrl;

        // We try to find which URL belongs to a known connection.
        // Assuming I am NOT in the connections list.
        const conn = connections.find(c => c.url === senderUrl || c.url === recipientUrl);

        if (!conn) continue; // Can't identify the partner
        connectionUrl = conn.url;

        // "Dropped Thread" logic:
        // We want cases where THEY sent the last message (and I didn't reply).
        // If senderUrl matches the connection, then THEY sent it.
        if (senderUrl === connectionUrl) {

            // Get context (last 3)
            const context = msgs.slice(-3).map(m => {
                const author = m.senderProfileUrl === connectionUrl ? 'Them' : 'Me';
                return `[${author}]: ${m.content}`;
            });

            candidates.push({
                connection: {
                    name: `${conn.firstName} ${conn.lastName}`,
                    url: conn.url,
                    title: conn.position,
                    company: conn.company
                },
                lastMessageDate: lastDate,
                daysSince,
                lastMessageText: lastMsg.content,
                context,
                vouchScore: vouchMap.get(conn.url) || 0
            });
        }
    }

    // Sort by Vouch Score (high value first)
    return candidates.sort((a, b) => b.vouchScore - a.vouchScore);
}

export interface NetworkArchetype {
    type: 'Super Connector' | 'Specialist' | 'Rising Star' | 'Dormant Giant' | 'Observer';
    description: string;
    stats: {
        totalConnections: number;
        companyCount: number;
        activeRatio: number; // % of connections with contact in last 6 months
    };
    advice: string;
}

export async function calculateNetworkArchetype(): Promise<NetworkArchetype> {
    const db = await dbPromise;
    const connections = await db.getAll('connections');
    const messages = await db.getAll('messages');

    if (connections.length === 0) {
        return {
            type: 'Observer',
            description: "You're just getting started.",
            stats: { totalConnections: 0, companyCount: 0, activeRatio: 0 },
            advice: "Import your data to see your archetype."
        };
    }

    const companies = new Set(connections.map(c => c.company).filter(Boolean));
    const now = new Date();

    // Activity Ratio
    // We need to know how many people we've messaged recently.
    const activeThreshold = 180; // days
    const activeConnectionUrls = new Set<string>();

    for (const msg of messages) {
        const d = new Date(msg.date);
        if (differenceInDays(now, d) <= activeThreshold) {
            if (msg.senderProfileUrl) activeConnectionUrls.add(msg.senderProfileUrl);
            if (msg.recipientProfileUrl) activeConnectionUrls.add(msg.recipientProfileUrl);
        }
    }

    // Intersect with connections
    let activeCount = 0;
    connections.forEach(c => {
        if (activeConnectionUrls.has(c.url)) activeCount++;
    });

    const activeRatio = activeCount / connections.length;
    const total = connections.length;
    const distinctCompanies = companies.size;
    const diversityRatio = distinctCompanies / total; // High ratio = Connector, Low = Specialist (clusters)

    let type: NetworkArchetype['type'] = 'Observer';
    let description = "";
    let advice = "";

    if (total > 500 && activeRatio < 0.1) {
        type = 'Dormant Giant';
        description = "You have a massive network but engagement is low.";
        advice = "You're sitting on a goldmine. Use the Resurrection Engine to re-active key players.";
    } else if (total > 300 && diversityRatio > 0.6) {
        type = 'Super Connector';
        description = "You bridge many different social groups and companies.";
        advice = "You are a hub. Focus on introducing people to each other to build immense social capital.";
    } else if (total > 100 && diversityRatio < 0.3) {
        type = 'Specialist';
        description = "Your network is highly concentrated in specific organizations.";
        advice = "You have deep domain authority. Expand horizontally to diversify your opportunities.";
    } else if (activeRatio > 0.4) {
        type = 'Rising Star';
        description = "Your network is active and growing fast.";
        advice = "Keep the momentum! Ensure you're adding value, not just noise.";
    } else {
        type = 'Observer';
        description = "A standard, growing professional network.";
        advice = "Try to reach 500+ connections to unlock 'Super Connector' status.";
    }

    return {
        type,
        description,
        stats: {
            totalConnections: total,
            companyCount: distinctCompanies,
            activeRatio
        },
        advice
    };
}
