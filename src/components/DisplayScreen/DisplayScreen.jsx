import { useState, useEffect, useRef } from 'react';
import YouTube from 'react-youtube';
import { Bell, Volume2 } from 'lucide-react';
import queueService from '../../services/queueService';
import storageService from '../../services/storageService';
import syncService, { SYNC_EVENTS } from '../../services/syncService';
import './DisplayScreen.css';

function DisplayScreen() {
    const [currentQueue, setCurrentQueue] = useState(null);
    const [upcomingQueues, setUpcomingQueues] = useState([]);
    const [channels, setChannels] = useState([]);
    const [youtubeUrl, setYoutubeUrl] = useState('');
    const [soundSettings, setSoundSettings] = useState(null);
    const [skipNotification, setSkipNotification] = useState(null);
    const audioRef = useRef(null);

    useEffect(() => {
        // Load initial data
        loadData();

        // Subscribe to sync events
        const unsubscribeQueueCalled = syncService.subscribe(SYNC_EVENTS.QUEUE_CALLED, handleQueueCalled);
        const unsubscribeQueueSkipped = syncService.subscribe(SYNC_EVENTS.QUEUE_SKIPPED, handleQueueSkipped);
        const unsubscribeQueueAdded = syncService.subscribe(SYNC_EVENTS.QUEUE_ADDED, loadData);
        const unsubscribeChannelsUpdated = syncService.subscribe(SYNC_EVENTS.CHANNELS_UPDATED, loadData);
        const unsubscribeYoutubeUpdated = syncService.subscribe(SYNC_EVENTS.YOUTUBE_UPDATED, handleYoutubeUpdate);
        const unsubscribeSoundUpdated = syncService.subscribe(SYNC_EVENTS.SOUND_UPDATED, handleSoundUpdate);

        return () => {
            unsubscribeQueueCalled();
            unsubscribeQueueSkipped();
            unsubscribeQueueAdded();
            unsubscribeChannelsUpdated();
            unsubscribeYoutubeUpdated();
            unsubscribeSoundUpdated();
        };
    }, []);

    const loadData = () => {
        const current = queueService.getCurrentQueue();
        const queues = queueService.getQueues();
        const channelsList = queueService.getChannels();
        const youtube = storageService.getYoutubeUrl();
        const sound = storageService.getSoundSettings();

        setCurrentQueue(current);
        // Show called and skipped queues (history), sorted by most recent first
        const history = queues
            .filter(q => q.status === 'calling' || q.status === 'completed' || q.status === 'skipped')
            .sort((a, b) => new Date(b.calledAt || b.skippedAt) - new Date(a.calledAt || a.skippedAt))
            .slice(0, 5);
        setUpcomingQueues(history);
        setChannels(channelsList);
        setYoutubeUrl(youtube);
        setSoundSettings(sound);
    };

    const handleQueueCalled = (queue) => {
        setCurrentQueue(queue);
        loadData();
        playSound();
        speakQueue(queue);
    };

    const handleQueueSkipped = (queue) => {
        setSkipNotification(queue);
        setTimeout(() => {
            setSkipNotification(null);
        }, 5000);
        loadData();
    };

    const handleYoutubeUpdate = (url) => {
        setYoutubeUrl(url);
    };

    const handleSoundUpdate = (settings) => {
        setSoundSettings(settings);
    };

    const speakQueue = (queue) => {
        // Use Web Speech API for Thai voice announcement
        if ('speechSynthesis' in window) {
            const channel = getChannelById(queue.channelId);
            const text = `คิวที่ ${queue.number} ช่องบริการหมายเลข ${channel?.name || ''}`;

            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = 'th-TH';
            utterance.rate = 0.9;
            utterance.pitch = 1;
            utterance.volume = soundSettings?.volume || 0.7;

            // Cancel any ongoing speech
            window.speechSynthesis.cancel();

            // Speak after a short delay to ensure sound plays first
            setTimeout(() => {
                window.speechSynthesis.speak(utterance);
            }, 500);
        }
    };

    const playSound = () => {
        if (!soundSettings?.enabled) return;

        const soundFile = `/sounds/${soundSettings.selectedSound}.mp3`;

        if (audioRef.current) {
            audioRef.current.src = soundFile;
            audioRef.current.volume = soundSettings.volume;
            audioRef.current.play().catch(err => console.error('Error playing sound:', err));
        }
    };

    const getChannelById = (channelId) => {
        return channels.find(c => c.id === channelId);
    };

    const extractVideoId = (url) => {
        if (!url) return '';

        // If it's already just an ID
        if (url.length === 11 && !url.includes('/') && !url.includes('?')) {
            return url;
        }

        // Extract from various YouTube URL formats
        const patterns = [
            /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
            /^([a-zA-Z0-9_-]{11})$/
        ];

        for (const pattern of patterns) {
            const match = url.match(pattern);
            if (match) return match[1];
        }

        return url;
    };

    const youtubeOpts = {
        height: '100%',
        width: '100%',
        playerVars: {
            autoplay: 1,
            controls: 0,
            loop: 1,
            mute: 1,
            modestbranding: 1,
            showinfo: 0,
            rel: 0
        }
    };

    return (
        <div className="display-screen">
            <audio ref={audioRef} />

            {/* Header */}
            <header className="display-header">
                <div className="logo-section">
                    <Bell className="logo-icon" size={40} />
                    <h1>ระบบเรียกคิว</h1>
                </div>
                <div className="time-display">
                    {new Date().toLocaleTimeString('th-TH', {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit'
                    })} น.
                </div>
            </header>

            <div className="display-content">
                {/* Current Queue Section */}
                <div className="current-queue-section">
                    <div className="current-queue-card animate-glow">
                        <div className="queue-label">
                            <Bell size={32} />
                            <span>กำลังเรียกหมายเลข</span>
                        </div>

                        {currentQueue ? (
                            <>
                                <div className="queue-number animate-pulse">
                                    {String(currentQueue.number).padStart(3, '0')}
                                </div>
                                <div className="queue-channel" style={{
                                    backgroundColor: getChannelById(currentQueue.channelId)?.color
                                }}>
                                    <span>เรียกที่ช่องบริการ</span>
                                    <strong>{getChannelById(currentQueue.channelId)?.name}</strong>
                                </div>
                            </>
                        ) : (
                            <div className="no-queue">
                                <p>ยังไม่มีการเรียกคิว</p>
                            </div>
                        )}
                    </div>

                    {/* YouTube Video */}
                    <div className="youtube-section">
                        {youtubeUrl && (
                            <YouTube
                                videoId={extractVideoId(youtubeUrl)}
                                opts={youtubeOpts}
                                className="youtube-player"
                            />
                        )}
                    </div>
                </div>

                {/* Upcoming Queues Sidebar */}
                <div className="upcoming-queues-sidebar">
                    <h3>รายการเรียกคิวล่าสุด</h3>
                    <div className="queue-list">
                        {upcomingQueues.map((queue, index) => {
                            const channel = getChannelById(queue.channelId);
                            return (
                                <div
                                    key={queue.id}
                                    className="queue-item animate-slide-in-right"
                                    style={{ animationDelay: `${index * 0.1}s` }}
                                >
                                    <div className="queue-item-number">
                                        {String(queue.number).padStart(3, '0')}
                                    </div>
                                    <div
                                        className="queue-item-channel"
                                        style={{ backgroundColor: channel?.color }}
                                    >
                                        {channel?.name}
                                    </div>
                                    <div className="queue-item-status">
                                        {queue.status === 'calling' && <span className="status-badge status-calling">กำลังเรียก</span>}
                                        {queue.status === 'completed' && <span className="status-badge status-completed">เรียกแล้ว</span>}
                                        {queue.status === 'skipped' && <span className="status-badge status-skipped">ข้าม</span>}
                                    </div>
                                </div>
                            );
                        })}

                        {upcomingQueues.length === 0 && (
                            <div className="no-queues">
                                <p>ไม่มีคิวที่รอ</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Skip Notification */}
            {skipNotification && (
                <div className="skip-notification animate-fade-in">
                    <div className="skip-content">
                        <div className="skip-icon">⚠️</div>
                        <h2>ข้ามคิว</h2>
                        <div className="skip-queue-number">
                            {String(skipNotification.number).padStart(3, '0')}
                        </div>
                        <p className="skip-reason">{skipNotification.skipReason || 'ไม่มา'}</p>
                    </div>
                </div>
            )}
        </div>
    );
}

export default DisplayScreen;
