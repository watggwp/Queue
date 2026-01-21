// Queue Service - Queue management logic
import storageService from './storageService';
import syncService, { SYNC_EVENTS } from './syncService';

class QueueService {
    constructor() {
        this.queues = storageService.getQueues();
        this.currentQueue = storageService.getCurrentQueue();
        this.channels = storageService.getChannels();
    }

    // Get all queues
    getQueues() {
        return storageService.getQueues();
    }

    // Get queues by channel
    getQueuesByChannel(channelId) {
        const queues = this.getQueues();
        return queues.filter(q => q.channelId === channelId && q.status === 'waiting');
    }

    // Get current queue
    getCurrentQueue() {
        return storageService.getCurrentQueue();
    }

    // Add new queue
    addQueue(channelId) {
        const queues = this.getQueues();
        const queueNumber = storageService.incrementQueueCounter();

        const newQueue = {
            id: Date.now(),
            number: queueNumber,
            channelId: channelId,
            status: 'waiting', // waiting, calling, completed, skipped
            createdAt: new Date().toISOString(),
            calledAt: null
        };

        queues.push(newQueue);
        storageService.setQueues(queues);
        syncService.broadcast(SYNC_EVENTS.QUEUE_ADDED, newQueue);

        return newQueue;
    }

    // Call next queue for a specific channel
    callNextQueue(channelId) {
        const queues = this.getQueues();
        const waitingQueues = queues.filter(
            q => q.channelId === channelId && q.status === 'waiting'
        ).sort((a, b) => a.number - b.number);

        if (waitingQueues.length === 0) {
            return null;
        }

        const nextQueue = waitingQueues[0];
        nextQueue.status = 'calling';
        nextQueue.calledAt = new Date().toISOString();

        // Update previous calling queue to completed
        const previousQueue = storageService.getCurrentQueue();
        if (previousQueue && previousQueue.channelId === channelId) {
            const prevIndex = queues.findIndex(q => q.id === previousQueue.id);
            if (prevIndex !== -1) {
                queues[prevIndex].status = 'completed';
                queues[prevIndex].completedAt = new Date().toISOString();
            }
        }

        storageService.setQueues(queues);
        storageService.setCurrentQueue(nextQueue);
        syncService.broadcast(SYNC_EVENTS.QUEUE_CALLED, nextQueue);

        return nextQueue;
    }

    // Skip current queue
    skipQueue(queueId, reason = 'ไม่มา') {
        const queues = this.getQueues();
        const queueIndex = queues.findIndex(q => q.id === queueId);

        if (queueIndex === -1) {
            return null;
        }

        queues[queueIndex].status = 'skipped';
        queues[queueIndex].skipReason = reason;
        queues[queueIndex].skippedAt = new Date().toISOString();

        storageService.setQueues(queues);

        const skippedQueue = queues[queueIndex];
        syncService.broadcast(SYNC_EVENTS.QUEUE_SKIPPED, skippedQueue);

        return skippedQueue;
    }

    // Complete a queue
    completeQueue(queueId) {
        const queues = this.getQueues();
        const queueIndex = queues.findIndex(q => q.id === queueId);

        if (queueIndex === -1) {
            return null;
        }

        queues[queueIndex].status = 'completed';
        queues[queueIndex].completedAt = new Date().toISOString();

        storageService.setQueues(queues);
        return queues[queueIndex];
    }

    // Remove a queue
    removeQueue(queueId) {
        const queues = this.getQueues();
        const filteredQueues = queues.filter(q => q.id !== queueId);
        storageService.setQueues(filteredQueues);
        syncService.broadcast(SYNC_EVENTS.QUEUE_REMOVED, queueId);
    }

    // Clear completed queues
    clearCompleted() {
        const queues = this.getQueues();
        const activeQueues = queues.filter(q =>
            q.status === 'waiting' || q.status === 'calling'
        );
        storageService.setQueues(activeQueues);
    }

    // Clear all queues
    clearAll() {
        storageService.setQueues([]);
        storageService.setCurrentQueue(null);
        storageService.setQueueCounter(1);
    }

    // Get queue statistics
    getStats() {
        const queues = this.getQueues();
        return {
            total: queues.length,
            waiting: queues.filter(q => q.status === 'waiting').length,
            calling: queues.filter(q => q.status === 'calling').length,
            completed: queues.filter(q => q.status === 'completed').length,
            skipped: queues.filter(q => q.status === 'skipped').length
        };
    }

    // Get next queue number for a channel
    getNextQueueNumber(channelId) {
        const queues = this.getQueuesByChannel(channelId);
        if (queues.length === 0) {
            return null;
        }
        return Math.min(...queues.map(q => q.number));
    }

    // Channel management
    getChannels() {
        return storageService.getChannels();
    }

    addChannel(name, color) {
        const channels = this.getChannels();
        const newChannel = {
            id: Date.now(),
            name,
            color,
            enabled: true
        };
        channels.push(newChannel);
        storageService.setChannels(channels);
        syncService.broadcast(SYNC_EVENTS.CHANNELS_UPDATED, channels);
        return newChannel;
    }

    updateChannel(channelId, updates) {
        const channels = this.getChannels();
        const channelIndex = channels.findIndex(c => c.id === channelId);

        if (channelIndex === -1) {
            return null;
        }

        channels[channelIndex] = { ...channels[channelIndex], ...updates };
        storageService.setChannels(channels);
        syncService.broadcast(SYNC_EVENTS.CHANNELS_UPDATED, channels);
        return channels[channelIndex];
    }

    removeChannel(channelId) {
        const channels = this.getChannels();
        const filteredChannels = channels.filter(c => c.id !== channelId);
        storageService.setChannels(filteredChannels);
        syncService.broadcast(SYNC_EVENTS.CHANNELS_UPDATED, filteredChannels);
    }
}

export default new QueueService();
