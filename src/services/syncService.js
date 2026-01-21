// Sync Service - Real-time synchronization between tabs/pages
class SyncService {
    constructor() {
        this.listeners = new Map();
        this.broadcastChannel = null;
        this.init();
    }

    init() {
        // Use BroadcastChannel API for same-browser sync
        if ('BroadcastChannel' in window) {
            this.broadcastChannel = new BroadcastChannel('queue_sync');
            this.broadcastChannel.onmessage = (event) => {
                this.handleMessage(event.data);
            };
        }

        // Fallback to storage events for cross-tab sync
        window.addEventListener('storage', (event) => {
            if (event.key && event.newValue) {
                try {
                    const data = JSON.parse(event.newValue);
                    this.handleMessage({ type: event.key, data });
                } catch (error) {
                    console.error('Error parsing storage event:', error);
                }
            }
        });
    }

    // Subscribe to sync events
    subscribe(eventType, callback) {
        if (!this.listeners.has(eventType)) {
            this.listeners.set(eventType, []);
        }
        this.listeners.get(eventType).push(callback);

        // Return unsubscribe function
        return () => {
            const callbacks = this.listeners.get(eventType);
            const index = callbacks.indexOf(callback);
            if (index > -1) {
                callbacks.splice(index, 1);
            }
        };
    }

    // Broadcast message to all tabs/pages
    broadcast(eventType, data) {
        const message = { type: eventType, data, timestamp: Date.now() };

        // Send via BroadcastChannel
        if (this.broadcastChannel) {
            this.broadcastChannel.postMessage(message);
        }

        // Also trigger local listeners
        this.handleMessage(message);
    }

    // Handle incoming messages
    handleMessage(message) {
        const { type, data } = message;
        const callbacks = this.listeners.get(type);

        if (callbacks) {
            callbacks.forEach(callback => {
                try {
                    callback(data);
                } catch (error) {
                    console.error('Error in sync callback:', error);
                }
            });
        }
    }

    // Cleanup
    destroy() {
        if (this.broadcastChannel) {
            this.broadcastChannel.close();
        }
        this.listeners.clear();
    }
}

// Sync event types
export const SYNC_EVENTS = {
    QUEUE_CALLED: 'queue_called',
    QUEUE_SKIPPED: 'queue_skipped',
    QUEUE_ADDED: 'queue_added',
    QUEUE_REMOVED: 'queue_removed',
    CHANNELS_UPDATED: 'channels_updated',
    SOUND_UPDATED: 'sound_updated',
    YOUTUBE_UPDATED: 'youtube_updated',
    SETTINGS_UPDATED: 'settings_updated'
};

export default new SyncService();
