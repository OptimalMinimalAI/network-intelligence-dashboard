import Papa from 'papaparse';
import { dbPromise } from './db';

// Types representing the raw CSV rows
interface ConnectionRow {
    'First Name': string;
    'Last Name': string;
    'URL': string;
    'Email Address': string;
    'Company': string;
    'Position': string;
    'Connected On': string;
}

interface MessageRow {
    'CONVERSATION ID': string;
    'CONVERSATION TITLE': string;
    'FROM': string;
    'SENDER PROFILE URL': string;
    'TO': string;
    'RECIPIENT PROFILE URL': string;
    'DATE': string;
    'SUBJECT': string;
    'CONTENT': string;
    'FOLDER': string;
}

// Endorsement/Recommendation row interfaces removed as they are typed loosely in logic


export interface ParseResult {
    file: string;
    count: number;
    status: 'success' | 'error';
    error?: string;
}

export async function processFile(file: File): Promise<ParseResult> {
    const fileName = file.name.toLowerCase();

    if (fileName === 'connections.csv') {
        return processConnections(file);
    } else if (fileName === 'messages.csv') {
        return processMessages(file);
    } else if (fileName.includes('endorsement_received')) {
        return processEndorsements(file, 'RECEIVED');
    } else if (fileName.includes('endorsement_given')) {
        return processEndorsements(file, 'GIVEN');
    } else if (fileName.includes('recommendations_received')) {
        return processRecommendations(file, 'RECEIVED');
    } else if (fileName.includes('recommendations_given')) {
        return processRecommendations(file, 'GIVEN');
    } else if (fileName.includes('top posts')) {
        return processPosts(file);
    } else {
        return { file: file.name, count: 0, status: 'error', error: 'Unsupported file type' };
    }
}

async function processConnections(file: File): Promise<ParseResult> {
    try {
        const text = await file.text();
        // LinkedIn CSVs sometimes have unrelated text at the top (e.g. "Notes:...")
        // We look for the "First Name" header to start parsing
        const headerIndex = text.indexOf('First Name');

        if (headerIndex === -1) {
            console.error("Connections.csv: Could not find 'First Name' header in file");
            return { file: file.name, count: 0, status: 'error', error: 'Invalid Format: "First Name" header missing' };
        }

        const cleanCsv = text.substring(headerIndex);

        return new Promise((resolve) => {
            Papa.parse<ConnectionRow>(cleanCsv, {
                header: true,
                skipEmptyLines: true,
                complete: async (results) => {
                    try {
                        const db = await dbPromise;
                        const tx = db.transaction('connections', 'readwrite');
                        const store = tx.objectStore('connections');

                        let count = 0;
                        const promises: Promise<string>[] = [];

                        // Debug logging
                        if (results.data.length > 0) {
                            console.log("Connections.csv - First Row Parsed:", results.data[0]);
                        } else {
                            console.warn("Connections.csv - No rows parsed");
                        }

                        await store.clear();

                        for (const row of results.data) {
                            // Loose check: sometimes "Connected On" matches, sometimes keys are slightly diff
                            // We construct the object carefully
                            if (row['First Name']) {
                                promises.push(store.put({
                                    firstName: row['First Name'],
                                    lastName: row['Last Name'] || '',
                                    url: row['URL'] || '',
                                    emailAddress: row['Email Address'] || '',
                                    company: row['Company'] || '',
                                    position: row['Position'] || '',
                                    connectedOn: row['Connected On'] || new Date().toISOString()
                                }));
                                count++;
                            }
                        }
                        await Promise.all(promises);
                        await tx.done;
                        resolve({ file: file.name, count, status: 'success' });
                    } catch (e) {
                        console.error("Connections DB Error", e);
                        resolve({ file: file.name, count: 0, status: 'error', error: (e as Error).message });
                    }
                },
                error: (error: any) => resolve({ file: file.name, count: 0, status: 'error', error: error.message })
            });
        });
    } catch (e) {
        return { file: file.name, count: 0, status: 'error', error: 'Failed to read file text' };
    }
}

async function processMessages(file: File): Promise<ParseResult> {
    return new Promise((resolve) => {
        Papa.parse<MessageRow>(file, {
            header: true,
            skipEmptyLines: true,
            complete: async (results) => {
                try {
                    const db = await dbPromise;
                    const tx = db.transaction('messages', 'readwrite');
                    const store = tx.objectStore('messages');

                    let count = 0;
                    const promises: Promise<number>[] = [];

                    await store.clear();

                    for (const row of results.data) {
                        if (row['CONVERSATION ID']) {
                            promises.push(store.put({
                                conversationId: row['CONVERSATION ID'],
                                conversationTitle: row['CONVERSATION TITLE'],
                                from: row['FROM'],
                                senderProfileUrl: row['SENDER PROFILE URL'],
                                to: row['TO'],
                                recipientProfileUrl: row['RECIPIENT PROFILE URL'],
                                date: row['DATE'],
                                subject: row['SUBJECT'],
                                content: row['CONTENT'],
                                folder: row['FOLDER']
                            }));
                            count++;
                        }
                    }
                    await Promise.all(promises);
                    await tx.done;
                    resolve({ file: file.name, count, status: 'success' });
                } catch (e) {
                    resolve({ file: file.name, count: 0, status: 'error', error: (e as Error).message });
                }
            },
            error: (error) => resolve({ file: file.name, count: 0, status: 'error', error: error.message })
        });
    });
}

async function processEndorsements(file: File, direction: 'GIVEN' | 'RECEIVED'): Promise<ParseResult> {
    return new Promise((resolve) => {
        Papa.parse(file, {
            header: true,
            skipEmptyLines: true,
            complete: async (results) => {
                try {
                    const db = await dbPromise;
                    const tx = db.transaction('endorsements', 'readwrite');
                    const store = tx.objectStore('endorsements');
                    let count = 0;
                    const promises: Promise<number>[] = [];

                    // Selective clear: delete only records matching the current direction
                    const index = store.index('by-direction');
                    const keys = await index.getAllKeys(direction);
                    await Promise.all(keys.map(key => store.delete(key)));

                    for (const row of results.data as any[]) {
                        // Normalize keys based on file type
                        const firstName = direction === 'RECEIVED' ? row['Endorser First Name'] : row['Endorsee First Name'];
                        const lastName = direction === 'RECEIVED' ? row['Endorser Last Name'] : row['Endorsee Last Name'];
                        const skill = row['Skill Name'];
                        const date = row['Endorsement Date'];
                        const status = row['Endorsement Status'];

                        if (firstName && skill) {
                            promises.push(store.put({
                                skill,
                                endorser: `${firstName} ${lastName}`.trim(),
                                date,
                                direction,
                                status: status === 'Accepted' ? 'ACCEPTED' : 'PENDING'
                            }));
                            count++;
                        }
                    }
                    await Promise.all(promises);
                    await tx.done;
                    resolve({ file: file.name, count, status: 'success' });
                } catch (e) {
                    resolve({ file: file.name, count: 0, status: 'error', error: (e as Error).message });
                }
            },
            error: (error) => resolve({ file: file.name, count: 0, status: 'error', error: error.message })
        });
    });
}

async function processRecommendations(file: File, direction: 'GIVEN' | 'RECEIVED'): Promise<ParseResult> {
    return new Promise((resolve) => {
        Papa.parse(file, {
            header: true,
            skipEmptyLines: true,
            complete: async (results) => {
                try {
                    const db = await dbPromise;
                    const tx = db.transaction('recommendations', 'readwrite');
                    const store = tx.objectStore('recommendations');
                    let count = 0;
                    const promises: Promise<number>[] = [];

                    // Selective clear: delete only records matching the current direction
                    const index = store.index('by-direction');
                    const keys = await index.getAllKeys(direction);
                    await Promise.all(keys.map(key => store.delete(key)));

                    for (const row of results.data as any[]) {
                        const firstName = direction === 'RECEIVED' ? row['Recommender First Name'] : row['Recommendee First Name'];
                        const lastName = direction === 'RECEIVED' ? row['Recommender Last Name'] : row['Recommendee Last Name'];
                        const text = row['Recommendation Text'];
                        const date = row['Recommendation Creation Date'];

                        if (firstName && text) {
                            promises.push(store.put({
                                recommender: direction === 'RECEIVED' ? `${firstName} ${lastName}`.trim() : 'Me',
                                recipient: direction === 'GIVEN' ? `${firstName} ${lastName}`.trim() : 'Me',
                                text,
                                date,
                                direction
                            }));
                            count++;
                        }
                    }
                    await Promise.all(promises);
                    await tx.done;
                    resolve({ file: file.name, count, status: 'success' });
                } catch (e) {
                    resolve({ file: file.name, count: 0, status: 'error', error: (e as Error).message });
                }
            },
            error: (error) => resolve({ file: file.name, count: 0, status: 'error', error: error.message })
        });
    });
}

/**
 * Parses LinkedIn's "TOP POSTS" CSV which has a dual-table layout:
 * Left side: Post URL | Post publish date | Engagements
 * (empty col)
 * Right side: Post URL | Post publish date | Impressions
 * First 2 rows are metadata/empty and are skipped.
 * We merge both sides by Post URL.
 */
async function processPosts(file: File): Promise<ParseResult> {
    return new Promise((resolve) => {
        Papa.parse(file, {
            skipEmptyLines: true,
            complete: async (results) => {
                try {
                    // LinkedIn "Top Posts" export often has metadata rows at the top.
                    // We need to find the header row.
                    // The structure is usually:
                    // Row 0: "Maximum of 50 posts..." (sometimes)
                    // Row 1: Post URL, Post publish date, Engagements, (empty), Post URL, Post publish date, Impressions

                    const rows = results.data as string[][];
                    if (rows.length < 2) {
                        resolve({ file: file.name, count: 0, status: 'error', error: 'File too short' });
                        return;
                    }

                    // Heuristic: Find the header row containing "Post URL"
                    let headerIndex = -1;
                    for (let i = 0; i < Math.min(rows.length, 10); i++) {
                        if (rows[i].includes('Post URL')) {
                            headerIndex = i;
                            break;
                        }
                    }

                    if (headerIndex === -1) {
                        // Fallback: assume row 1 (index 1) if row 0 is metadata
                        headerIndex = 1;
                    }

                    const dataRows = rows.slice(headerIndex + 1);
                    const postMap = new Map<string, { postUrl: string; publishDate: string; engagements: number; impressions: number }>();

                    for (const row of dataRows) {
                        // Left side: [0]=URL, [1]=Date, [2]=Engagements
                        const leftUrl = row[0]?.trim();
                        const leftDate = row[1]?.trim();
                        const leftEngagements = parseInt(row[2]?.replace(/,/g, '') || '0', 10); // Handle "1,000"

                        if (leftUrl && leftUrl.startsWith('http')) {
                            const existing = postMap.get(leftUrl);
                            if (existing) {
                                existing.engagements = leftEngagements || 0;
                            } else {
                                postMap.set(leftUrl, {
                                    postUrl: leftUrl,
                                    publishDate: leftDate || '',
                                    engagements: leftEngagements || 0,
                                    impressions: 0
                                });
                            }
                        }

                        // Right side: [4]=URL, [5]=Date, [6]=Impressions
                        // Note: If CSV structure shifts, we might need dynamic index finding based on header,
                        // but for now we follow the structure observed in the dual-table format.
                        const rightUrl = row[4]?.trim();
                        const rightDate = row[5]?.trim();
                        const rightImpressions = parseInt(row[6]?.replace(/,/g, '') || '0', 10);

                        if (rightUrl && rightUrl.startsWith('http')) {
                            const existing = postMap.get(rightUrl);
                            if (existing) {
                                existing.impressions = rightImpressions || 0;
                                if (!existing.publishDate && rightDate) {
                                    existing.publishDate = rightDate;
                                }
                            } else {
                                postMap.set(rightUrl, {
                                    postUrl: rightUrl,
                                    publishDate: rightDate || '',
                                    engagements: 0,
                                    impressions: rightImpressions || 0
                                });
                            }
                        }
                    }

                    const db = await dbPromise;
                    const tx = db.transaction('posts', 'readwrite');
                    const store = tx.objectStore('posts');
                    await store.clear();

                    const promises: Promise<string>[] = [];
                    for (const post of postMap.values()) {
                        promises.push(store.put(post));
                    }
                    await Promise.all(promises);
                    await tx.done;

                    resolve({ file: file.name, count: postMap.size, status: 'success' });
                } catch (e) {
                    console.error('Posts parse error', e);
                    resolve({ file: file.name, count: 0, status: 'error', error: (e as Error).message });
                }
            },
            error: (error) => resolve({ file: file.name, count: 0, status: 'error', error: error.message })
        });
    });
}
