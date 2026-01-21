import { useState, useEffect } from 'react';
import { Ticket, Plus, CheckCircle } from 'lucide-react';
import queueService from '../../services/queueService';
import storageService from '../../services/storageService';
import syncService, { SYNC_EVENTS } from '../../services/syncService';
import './GetQueue.css';

function GetQueue() {
    const [channels, setChannels] = useState([]);
    const [selectedChannel, setSelectedChannel] = useState(null);
    const [myQueue, setMyQueue] = useState(null);
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        loadData();

        // Check if user already has a queue in localStorage
        const savedQueue = storageService.get('my_queue');
        if (savedQueue) {
            // Get latest status from queueService
            const allQueues = queueService.getQueues();
            const latestQueue = allQueues.find(q => q.id === savedQueue.id);

            if (latestQueue) {
                setMyQueue(latestQueue);
                storageService.set('my_queue', latestQueue);
                setSelectedChannel(latestQueue.channelId);

                // Check if need to auto-reset
                checkAutoReset(latestQueue);
            } else {
                setMyQueue(savedQueue);
                setSelectedChannel(savedQueue.channelId);
            }
        }

        // Poll for status updates every 2 seconds
        const pollInterval = setInterval(() => {
            const currentSavedQueue = storageService.get('my_queue');
            if (currentSavedQueue) {
                const allQueues = queueService.getQueues();
                const updatedQueue = allQueues.find(q => q.id === currentSavedQueue.id);
                if (updatedQueue && updatedQueue.status !== currentSavedQueue.status) {
                    setMyQueue(updatedQueue);
                    storageService.set('my_queue', updatedQueue);
                    checkAutoReset(updatedQueue);
                }
            }
        }, 2000);

        // Subscribe to sync events
        const unsubscribeQueueCalled = syncService.subscribe(SYNC_EVENTS.QUEUE_CALLED, handleQueueUpdate);
        const unsubscribeQueueSkipped = syncService.subscribe(SYNC_EVENTS.QUEUE_SKIPPED, handleQueueUpdate);

        return () => {
            clearInterval(pollInterval);
            unsubscribeQueueCalled();
            unsubscribeQueueSkipped();
        };
    }, []);

    const loadData = () => {
        const channelsList = queueService.getChannels().filter(c => c.enabled);
        setChannels(channelsList);

        if (!selectedChannel && channelsList.length > 0) {
            setSelectedChannel(channelsList[0].id);
        }
    };


    const checkAutoReset = (queue) => {
        if (queue.status === 'completed' || queue.status === 'skipped') {
            const statusTime = new Date(queue.completedAt || queue.skippedAt);
            const now = new Date();
            const diffMinutes = (now - statusTime) / 1000 / 60;

            if (diffMinutes >= 1) {
                // Auto reset if more than 1 minute has passed
                storageService.remove('my_queue');
                setMyQueue(null);
            } else {
                // Set timer to auto-reset after remaining time
                const remainingMs = (1 - diffMinutes) * 60 * 1000;
                setTimeout(() => {
                    storageService.remove('my_queue');
                    setMyQueue(null);
                }, remainingMs);
            }
        }
    };

    const handleQueueUpdate = (updatedQueue) => {
        // Update status if it's our queue
        if (myQueue && updatedQueue.id === myQueue.id) {
            setMyQueue(updatedQueue);
            storageService.set('my_queue', updatedQueue);

            // Check if need to auto-reset
            checkAutoReset(updatedQueue);
        }
    };

    const handleGetQueue = () => {
        if (!selectedChannel) {
            alert('กรุณาเลือกช่องบริการ');
            return;
        }

        setIsLoading(true);

        // Add queue
        const newQueue = queueService.addQueue(selectedChannel);

        // Save to localStorage for persistence
        storageService.set('my_queue', newQueue);
        setMyQueue(newQueue);

        setIsLoading(false);
    };

    const handleReset = () => {
        if (confirm('ต้องการรับคิวใหม่? คิวเดิมจะถูกลบ')) {
            storageService.remove('my_queue');
            setMyQueue(null);
        }
    };

    const getChannelById = (channelId) => {
        return channels.find(c => c.id === channelId);
    };

    const channel = getChannelById(selectedChannel);

    return (
        <div className="get-queue-page">
            <div className="get-queue-container">
                <div className="get-queue-header">
                    <Ticket size={48} />
                    <h1>รับคิว</h1>
                    <p>กรุณาเลือกช่องบริการและกดรับคิว</p>
                </div>

                {!myQueue ? (
                    <div className="queue-form">
                        <div className="channel-selection">
                            <label className="form-label">เลือกช่องบริการ</label>
                            <div className="channel-grid">
                                {channels.map(ch => (
                                    <button
                                        key={ch.id}
                                        className={`channel-option ${selectedChannel === ch.id ? 'active' : ''}`}
                                        style={{
                                            backgroundColor: selectedChannel === ch.id ? ch.color : 'transparent',
                                            borderColor: ch.color,
                                            color: selectedChannel === ch.id ? 'white' : ch.color
                                        }}
                                        onClick={() => setSelectedChannel(ch.id)}
                                    >
                                        {ch.name}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <button
                            className="get-queue-btn"
                            onClick={handleGetQueue}
                            disabled={isLoading || !selectedChannel}
                        >
                            <Plus size={32} />
                            <span>รับคิว</span>
                        </button>
                    </div>
                ) : (
                    <div className="my-queue-display">
                        <div className="queue-success-icon">
                            <CheckCircle size={64} />
                        </div>

                        <h2>คิวของคุณ</h2>

                        <div className="my-queue-number">
                            {String(myQueue.number).padStart(3, '0')}
                        </div>

                        <div
                            className="my-queue-channel"
                            style={{ backgroundColor: getChannelById(myQueue.channelId)?.color }}
                        >
                            <span>ช่องบริการ</span>
                            <strong>{getChannelById(myQueue.channelId)?.name}</strong>
                        </div>

                        <div className={`my-queue-status status-${myQueue.status}`}>
                            {myQueue.status === 'waiting' && (
                                <>
                                    <div className="status-icon">⏳</div>
                                    <div className="status-text">กำลังรอ</div>
                                    <div className="status-desc">กรุณารอจนกว่าจะถูกเรียก</div>
                                </>
                            )}
                            {myQueue.status === 'calling' && (
                                <>
                                    <div className="status-icon">🔔</div>
                                    <div className="status-text">กำลังเรียกคุณ!</div>
                                    <div className="status-desc">กรุณาไปที่ช่องบริการ</div>
                                </>
                            )}
                            {myQueue.status === 'completed' && (
                                <>
                                    <div className="status-icon">✅</div>
                                    <div className="status-text">เสร็จสิ้น</div>
                                    <div className="status-desc">ขอบคุณที่ใช้บริการ</div>
                                </>
                            )}
                            {myQueue.status === 'skipped' && (
                                <>
                                    <div className="status-icon">⚠️</div>
                                    <div className="status-text">ข้ามคิว</div>
                                    <div className="status-desc">คิวของคุณถูกข้าม</div>
                                </>
                            )}
                        </div>

                        <button className="reset-btn" onClick={handleReset}>
                            รับคิวใหม่
                        </button>

                        <div className="queue-info">
                            <p>💡 เก็บหน้านี้ไว้เพื่อติดตามสถานะคิว</p>
                            <p>หากปิดหน้านี้ คิวของคุณจะยังคงอยู่เมื่อเข้ามาใหม่</p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export default GetQueue;
