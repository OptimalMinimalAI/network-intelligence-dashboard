import { openDB, type DBSchema, type IDBPDatabase } from 'idb';

interface NetworkDB extends DBSchema {
    connections: {
        key: string;
        value: {
            firstName: string;
            lastName: string;
            url: string;
            emailAddress: string;
            company: string;
            position: string;
            connectedOn: string;
        };
    };
    messages: {
        key: number;
        value: {
            id?: number;
            conversationId: string;
            conversationTitle: string;
            from: string;
            senderProfileUrl: string;
            to: string;
            recipientProfileUrl: string;
            date: string;
            subject: string;
            content: string;
            folder: string;
            ai_depth?: 'Shallow' | 'Deep';
        };
        indexes: { 'by-conversation': string };
    };
    positions: {
        key: number;
        value: {
            sys_id?: number;
            companyName: string;
            title: string;
            description: string;
            location: string;
            startedOn: string;
            finishedOn: string;
        }
    };
    endorsements: {
        key: number;
        value: {
            id?: number;
            skill: string;
            endorser: string; // Name (LinkedIn export doesn't give URL here usually)
            endorserUrl?: string; // Sometimes available or we infer
            date: string;
            direction: 'GIVEN' | 'RECEIVED';
            status: 'ACCEPTED' | 'PENDING';
        };
        indexes: { 'by-endorser': string; 'by-direction': string };
    };
    recommendations: {
        key: number;
        value: {
            id?: number;
            recommender: string; // Name
            recommenderUrl?: string;
            recipient: string; // Name
            recipientUrl?: string;
            text: string;
            date: string;
            direction: 'GIVEN' | 'RECEIVED';
        };
        indexes: { 'by-direction': string };
    };
    posts: {
        key: string;
        value: {
            postUrl: string;
            publishDate: string;
            engagements: number;
            impressions: number;
        };
    };
}

const DB_NAME = 'network-intelligence-db';
const DB_VERSION = 4; // Incrementing version

export async function initDB(): Promise<IDBPDatabase<NetworkDB>> {
    return openDB<NetworkDB>(DB_NAME, DB_VERSION, {
        upgrade(db, _oldVersion, _newVersion, transaction) {
            if (!db.objectStoreNames.contains('connections')) {
                db.createObjectStore('connections', { keyPath: 'url' });
            }
            if (!db.objectStoreNames.contains('messages')) {
                const messageStore = db.createObjectStore('messages', { keyPath: 'id', autoIncrement: true });
                messageStore.createIndex('by-conversation', 'conversationId');
            }
            if (!db.objectStoreNames.contains('positions')) {
                db.createObjectStore('positions', { keyPath: 'sys_id', autoIncrement: true });
            }
            // Endorsements
            if (!db.objectStoreNames.contains('endorsements')) {
                const endorsementStore = db.createObjectStore('endorsements', { keyPath: 'id', autoIncrement: true });
                endorsementStore.createIndex('by-endorser', 'endorser');
                endorsementStore.createIndex('by-direction', 'direction');
            } else {
                // Upgrade path for v3
                const endorsementStore = transaction.objectStore('endorsements');
                if (!endorsementStore.indexNames.contains('by-direction')) {
                    endorsementStore.createIndex('by-direction', 'direction');
                }
            }

            // Recommendations
            if (!db.objectStoreNames.contains('recommendations')) {
                const recStore = db.createObjectStore('recommendations', { keyPath: 'id', autoIncrement: true });
                recStore.createIndex('by-direction', 'direction');
            } else {
                // Upgrade path for v3
                const recStore = transaction.objectStore('recommendations');
                if (!recStore.indexNames.contains('by-direction')) {
                    recStore.createIndex('by-direction', 'direction');
                }
            }

            // Posts (v4)
            if (!db.objectStoreNames.contains('posts')) {
                db.createObjectStore('posts', { keyPath: 'postUrl' });
            }
        },
    });
}

export const dbPromise = initDB();
