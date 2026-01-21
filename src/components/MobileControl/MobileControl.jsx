import { useState, useEffect } from 'react';
import { Smartphone, Play, SkipForward, List } from 'lucide-react';
import queueService from '../../services/queueService';
import syncService, { SYNC_EVENTS } from '../../services/syncService';
import './MobileControl.css';

function MobileControl() {
    const [channels, setChannels] = useState([]);
    const [selectedChannel, setSelectedChannel] = useState(null);
    const [currentQueue, setCurrentQueue] = useState(null);
    const [upcomingQueues, setUpcomingQueues] = useState([]);

    useEffect(() => {
        loadData();

        const unsubscribeQueueCalled = syncService.subscribe(SYNC_EVENTS.QUEUE_CALLED, loadData);
        const unsubscribeQueueAdded = syncService.subscribe(SYNC_EVENTS.QUEUE_ADDED, loadData);
        const unsubscribeChannelsUpdated = syncService.subscribe(SYNC_EVENTS.CHANNELS_UPDATED, loadData);

        return () => {
            unsubscribeQueueCalled();
            unsubscribeQueueAdded();
            unsubscribeChannelsUpdated();
        };
    }, []);

    const loadData = () => {
        const channelsList = queueService.getChannels().filter(c => c.enabled);
        setChannels(channelsList);

        if (!selectedChannel && channelsList.length > 0) {
            setSelectedChannel(channelsList[0].id);
        }

        setCurrentQueue(queueService.getCurrentQueue());

        // Show called and skipped queues (history), not waiting queues
        const queues = queueService.getQueues();
        const history = queues
            .filter(q => q.status === 'calling' || q.status === 'completed' || q.status === 'skipped')
            .sort((a, b) => new Date(b.calledAt || b.skippedAt) - new Date(a.calledAt || a.skippedAt))
            .slice(0, 5);
        setUpcomingQueues(history);
    };

    const handleCallQueue = () => {
        if (!selectedChannel) {
            alert('กรุณาเลือกช่องบริการ');
            return;
        }

        const queue = queueService.callNextQueue(selectedChannel);
        if (queue) {
            loadData();
        } else {
            alert('ไม่มีคิวที่รอสำหรับช่องนี้');
        }
    };

    const handleSkipQueue = () => {
        if (!currentQueue) {
            alert('ไม่มีคิวที่กำลังเรียก');
            return;
        }

        // Only allow skipping if current queue is for the selected channel
        if (currentQueue.channelId !== selectedChannel) {
            alert(`คิวนี้เป็นของ ${getChannelById(currentQueue.channelId)?.name} ไม่ใช่ ${getChannelById(selectedChannel)?.name}`);
            return;
        }

        if (confirm(`ต้องการข้ามคิว ${String(currentQueue.number).padStart(3, '0')}?`)) {
            queueService.skipQueue(currentQueue.id, 'ไม่มา');
            loadData();
        }
    };


    const getChannelById = (channelId) => {
        return channels.find(c => c.id === channelId);
    };

    const selectedChannelData = getChannelById(selectedChannel);
    const nextQueueNumber = queueService.getNextQueueNumber(selectedChannel);

    return (
        <div className="mobile-control">
            <header className="mobile-header">
                <Smartphone size={32} />
                <h1>ควบคุมคิว</h1>
            </header>

            <div className="mobile-content">
                {/* Channel Selector */}
                <div className="channel-selector">
                    <label className="mobile-label">เลือกช่องบริการ</label>
                    <div className="channel-buttons">
                        {channels.map(channel => (
                            <button
                                key={channel.id}
                                className={`channel-btn ${selectedChannel === channel.id ? 'active' : ''}`}
                                style={{
                                    backgroundColor: selectedChannel === channel.id ? channel.color : 'transparent',
                                    borderColor: channel.color,
                                    color: selectedChannel === channel.id ? 'white' : channel.color
                                }}
                                onClick={() => setSelectedChannel(channel.id)}
                            >
                                {channel.name}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Current Queue Display */}
                {currentQueue && (
                    <div className="mobile-current-queue">
                        <div className="mobile-queue-label">กำลังเรียก</div>
                        <div className="mobile-queue-number">
                            {String(currentQueue.number).padStart(3, '0')}
                        </div>
                        <div
                            className="mobile-queue-channel"
                            style={{ backgroundColor: getChannelById(currentQueue.channelId)?.color }}
                        >
                            {getChannelById(currentQueue.channelId)?.name}
                        </div>
                    </div>
                )}

                {/* Next Queue Info */}
                {selectedChannelData && (
                    <div className="next-queue-info">
                        <div className="info-label">คิวถัดไปของ {selectedChannelData.name}</div>
                        <div className="info-value">
                            {nextQueueNumber ? String(nextQueueNumber).padStart(3, '0') : 'ไม่มีคิว'}
                        </div>
                    </div>
                )}

                {/* Control Buttons */}
                <div className="control-buttons">
                    <button
                        className="control-btn call-btn"
                        onClick={handleCallQueue}
                        disabled={!selectedChannel || !nextQueueNumber}
                    >
                        <Play size={32} />
                        <span>เรียกคิวถัดไป</span>
                    </button>

                    <button
                        className="control-btn skip-btn"
                        onClick={handleSkipQueue}
                        disabled={!currentQueue || currentQueue.channelId !== selectedChannel}
                    >
                        <SkipForward size={32} />
                        <span>ข้ามคิว</span>
                    </button>
                </div>

                {/* Queue List */}
                <div className="mobile-queue-list">
                    <h3>
                        <List size={20} />
                        คิวที่รอ
                    </h3>
                    <div className="mobile-queue-items">
                        {upcomingQueues.map(queue => {
                            const channel = getChannelById(queue.channelId);
                            return (
                                <div key={queue.id} className="mobile-queue-item">
                                    <div className="mobile-item-number">
                                        {String(queue.number).padStart(3, '0')}
                                    </div>
                                    <div
                                        className="mobile-item-channel"
                                        style={{ backgroundColor: channel?.color }}
                                    >
                                        {channel?.name}
                                    </div>
                                </div>
                            );
                        })}

                        {upcomingQueues.length === 0 && (
                            <div className="no-queues-mobile">
                                <p>ไม่มีคิวที่รอ</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default MobileControl;
