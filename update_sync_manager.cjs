const fs = require('fs');
let code = fs.readFileSync('src/services/realtimeSyncManager.ts', 'utf-8');

const newCode = `import { db } from '../lib/firebase';
import { collection, doc, setDoc, deleteDoc, onSnapshot } from 'firebase/firestore';

export type SyncEventPayload = {
  type: 'ENTITY_MUTATION' | 'USER_MUTATION' | 'ORG_MUTATION' | 'REMOTE_LOGOUT' | 'NOTIFICATION';
  entityType?: string;
  action?: 'CREATE' | 'UPDATE' | 'DELETE';
  data?: any;
  deviceId?: string;
  timestamp: string;
};

class RealtimeSyncManager {
  private channel: BroadcastChannel | null = null;
  public listeners: ((event: SyncEventPayload) => void)[] = [];
  private isOnlineStatus: boolean = navigator.onLine;
  private firestoreInitialized = false;

  constructor() {
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      this.channel = new BroadcastChannel('bizerp_realtime_sync_channel');
      this.channel.onmessage = (e: MessageEvent<SyncEventPayload>) => {
        this.notifyListeners(e.data);
      };
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        this.isOnlineStatus = true;
        this.notifyListeners({
          type: 'NOTIFICATION',
          data: { title: 'Network Reconnected', message: 'Online. Background synchronization resumed.', type: 'sync' },
          timestamp: new Date().toISOString(),
        });
      });

      window.addEventListener('offline', () => {
        this.isOnlineStatus = false;
        this.notifyListeners({
          type: 'NOTIFICATION',
          data: { title: 'Network Disconnected', message: 'Working in Offline Mode. All changes saved locally.', type: 'sync' },
          timestamp: new Date().toISOString(),
        });
      });
    }
    
    // Auto-init firestore sync
    setTimeout(() => this.initFirestoreSync(), 1000);
  }

  public get isOnline(): boolean {
    return this.isOnlineStatus;
  }

  public initFirestoreSync() {
    if (this.firestoreInitialized) return;
    this.firestoreInitialized = true;
    
    const collectionsToSync = [
      { col: 'customers', type: 'customer' },
      { col: 'financialRecords', type: 'financialRecord' },
      { col: 'expenses', type: 'expense' },
      { col: 'projects', type: 'project' },
      { col: 'upiTransactions', type: 'upiTransaction' },
      { col: 'invoices', type: 'invoice' },
      { col: 'products', type: 'product' },
    ];

    collectionsToSync.forEach(({ col, type }) => {
      onSnapshot(collection(db, col), (snapshot) => {
        snapshot.docChanges().forEach((change) => {
          if (change.doc.metadata.hasPendingWrites) return; // Skip local echoes
          const data = change.doc.data();
          const action = change.type === 'removed' ? 'DELETE' : 'UPDATE';
          this.notifyListeners({
            type: 'ENTITY_MUTATION',
            entityType: type,
            action,
            data,
            deviceId: 'remote',
            timestamp: new Date().toISOString(),
          });
        });
      });
    });

    onSnapshot(collection(db, 'users'), (snapshot) => {
      snapshot.docChanges().forEach((change) => {
        if (change.doc.metadata.hasPendingWrites) return;
        const data = change.doc.data();
        const action = change.type === 'removed' ? 'DELETE' : 'UPDATE';
        this.notifyListeners({
          type: 'USER_MUTATION',
          action,
          data,
          deviceId: 'remote',
          timestamp: new Date().toISOString(),
        });
      });
    });
  }

  public subscribe(callback: (event: SyncEventPayload) => void) {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== callback);
    };
  }

  public broadcast(payload: Omit<SyncEventPayload, 'timestamp'>) {
    const fullPayload: SyncEventPayload = {
      ...payload,
      timestamp: new Date().toISOString(),
    };

    if (this.channel) {
      try {
        this.channel.postMessage(fullPayload);
      } catch (err) {
        console.warn('BroadcastChannel error:', err);
      }
    }

    // Write to Firestore
    if (payload.type === 'ENTITY_MUTATION' && payload.entityType && payload.data) {
      const colName = payload.entityType + 's';
      if (payload.action === 'CREATE' || payload.action === 'UPDATE') {
        setDoc(doc(db, colName, payload.data.id), payload.data).catch(console.error);
      } else if (payload.action === 'DELETE') {
        deleteDoc(doc(db, colName, payload.data.id)).catch(console.error);
      }
    }

    if (payload.type === 'USER_MUTATION' && payload.data) {
      if (payload.action === 'CREATE' || payload.action === 'UPDATE') {
        setDoc(doc(db, 'users', payload.data.id), payload.data).catch(console.error);
      } else if (payload.action === 'DELETE') {
        deleteDoc(doc(db, 'users', payload.data.id)).catch(console.error);
      }
    }
  }

  public notifyListeners(payload: SyncEventPayload) {
    this.listeners.forEach((fn) => {
      try {
        fn(payload);
      } catch (e) {
        console.error('Sync listener error:', e);
      }
    });
  }
}

export const realtimeSyncManager = new RealtimeSyncManager();
`;

fs.writeFileSync('src/services/realtimeSyncManager.ts', newCode);
console.log('RealtimeSyncManager updated with Firestore sync.');
