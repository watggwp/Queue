import { useState, useEffect } from 'react';
import { Settings, Volume2, Youtube, List, Plus, Trash2, Edit, Play, X } from 'lucide-react';
import queueService from '../../services/queueService';
import storageService from '../../services/storageService';
import syncService, { SYNC_EVENTS } from '../../services/syncService';
import './AdminPanel.css';

function AdminPanel() {
    const [activeTab, setActiveTab] = useState('queue');
    const [channels, setChannels] = useState([]);
    const [queues, setQueues] = useState([]);
    const [soundSettings, setSoundSettings] = useState(null);
    const [youtubeUrl, setYoutubeUrl] = useState('');
    const [newChannelName, setNewChannelName] = useState('');
    const [newChannelColor, setNewChannelColor] = useState('#dc2626');
    const [selectedChannel, setSelectedChannel] = useState(null);

    useEffect(() => {
        loadData();

        const unsubscribe = syncService.subscribe(SYNC_EVENTS.QUEUE_ADDED, loadData);
        return () => unsubscribe();
    }, []);

    const loadData = () => {
        setChannels(queueService.getChannels());
        setQueues(queueService.getQueues());
        setSoundSettings(storageService.getSoundSettings());
        setYoutubeUrl(storageService.getYoutubeUrl());

        if (!selectedChannel && queueService.getChannels().length > 0) {
            setSelectedChannel(queueService.getChannels()[0].id);
        }
    };

    // Channel Management
    const handleAddChannel = () => {
        if (!newChannelName.trim()) return;

        queueService.addChannel(newChannelName, newChannelColor);
        setNewChannelName('');
        setNewChannelColor('#dc2626');
        loadData();
    };

    const handleRemoveChannel = (channelId) => {
        if (confirm('ต้องการลบช่องบริการนี้?')) {
            queueService.removeChannel(channelId);
            loadData();
        }
    };

    const handleToggleChannel = (channelId) => {
        const channel = channels.find(c => c.id === channelId);
        queueService.updateChannel(channelId, { enabled: !channel.enabled });
        loadData();
    };

    // Queue Management
    const handleAddQueue = () => {
        if (!selectedChannel) return;

        queueService.addQueue(selectedChannel);
        loadData();
    };

    const handleCallQueue = (channelId) => {
        const queue = queueService.callNextQueue(channelId);
        if (queue) {
            loadData();
        } else {
            alert('ไม่มีคิวที่รอสำหรับช่องนี้');
        }
    };

    const handleSkipQueue = (queueId) => {
        if (confirm('ต้องการข้ามคิวนี้?')) {
            queueService.skipQueue(queueId, 'ไม่มา');
            loadData();
        }
    };

    const handleRemoveQueue = (queueId) => {
        if (confirm('ต้องการลบคิวนี้?')) {
            queueService.removeQueue(queueId);
            loadData();
        }
    };

    const handleClearCompleted = () => {
        if (confirm('ต้องการล้างคิวที่เสร็จสิ้นแล้ว?')) {
            queueService.clearCompleted();
            loadData();
        }
    };

    // Sound Settings
    const handleSoundChange = (key, value) => {
        const newSettings = { ...soundSettings, [key]: value };
        setSoundSettings(newSettings);
        storageService.setSoundSettings(newSettings);
        syncService.broadcast(SYNC_EVENTS.SOUND_UPDATED, newSettings);
    };

    // YouTube Settings
    const handleYoutubeUpdate = () => {
        storageService.setYoutubeUrl(youtubeUrl);
        syncService.broadcast(SYNC_EVENTS.YOUTUBE_UPDATED, youtubeUrl);
        alert('อัปเดต YouTube URL สำเร็จ');
    };

    const getChannelById = (channelId) => {
        return channels.find(c => c.id === channelId);
    };

    const stats = queueService.getStats();

    return (
        <div className="admin-panel">
            <header className="admin-header">
                <div className="admin-logo">
                    <Settings size={32} />
                    <h1>ระบบจัดการคิว - Admin Panel</h1>
                </div>
            </header>

            <div className="admin-content">
                {/* Tabs */}
                <div className="admin-tabs">
                    <button
                        className={`tab ${activeTab === 'queue' ? 'active' : ''}`}
                        onClick={() => setActiveTab('queue')}
                    >
                        <List size={20} />
                        จัดการคิว
                    </button>
                    <button
                        className={`tab ${activeTab === 'channels' ? 'active' : ''}`}
                        onClick={() => setActiveTab('channels')}
                    >
                        <Settings size={20} />
                        ช่องบริการ
                    </button>
                    <button
                        className={`tab ${activeTab === 'sound' ? 'active' : ''}`}
                        onClick={() => setActiveTab('sound')}
                    >
                        <Volume2 size={20} />
                        เสียง
                    </button>
                    <button
                        className={`tab ${activeTab === 'youtube' ? 'active' : ''}`}
                        onClick={() => setActiveTab('youtube')}
                    >
                        <Youtube size={20} />
                        YouTube
                    </button>
                </div>

                {/* Tab Content */}
                <div className="tab-content">
                    {/* Queue Management Tab */}
                    {activeTab === 'queue' && (
                        <div className="queue-tab">
                            <div className="stats-grid">
                                <div className="stat-card">
                                    <div className="stat-value">{stats.waiting}</div>
                                    <div className="stat-label">คิวที่รอ</div>
                                </div>
                                <div className="stat-card">
                                    <div className="stat-value">{stats.calling}</div>
                                    <div className="stat-label">กำลังเรียก</div>
                                </div>
                                <div className="stat-card">
                                    <div className="stat-value">{stats.completed}</div>
                                    <div className="stat-label">เสร็จสิ้น</div>
                                </div>
                                <div className="stat-card">
                                    <div className="stat-value">{stats.skipped}</div>
                                    <div className="stat-label">ข้ามคิว</div>
                                </div>
                            </div>

                            <div className="add-queue-section">
                                <h3>เพิ่มคิวใหม่</h3>
                                <div className="add-queue-form">
                                    <select
                                        value={selectedChannel || ''}
                                        onChange={(e) => setSelectedChannel(Number(e.target.value))}
                                        className="input"
                                    >
                                        {channels.filter(c => c.enabled).map(channel => (
                                            <option key={channel.id} value={channel.id}>
                                                {channel.name}
                                            </option>
                                        ))}
                                    </select>
                                    <button onClick={handleAddQueue} className="btn btn-primary">
                                        <Plus size={20} />
                                        เพิ่มคิว
                                    </button>
                                </div>
                            </div>

                            <div className="queue-list-section">
                                <div className="section-header">
                                    <h3>รายการคิว</h3>
                                    <button onClick={handleClearCompleted} className="btn btn-sm btn-outline">
                                        ล้างคิวที่เสร็จสิ้น
                                    </button>
                                </div>

                                <div className="queue-table">
                                    {queues.map(queue => {
                                        const channel = getChannelById(queue.channelId);
                                        return (
                                            <div key={queue.id} className={`queue-row status-${queue.status}`}>
                                                <div className="queue-info">
                                                    <div className="queue-num">{String(queue.number).padStart(3, '0')}</div>
                                                    <div className="queue-channel-badge" style={{ backgroundColor: channel?.color }}>
                                                        {channel?.name}
                                                    </div>
                                                    <div className={`queue-status-badge status-${queue.status}`}>
                                                        {queue.status === 'waiting' && 'รอ'}
                                                        {queue.status === 'calling' && 'กำลังเรียก'}
                                                        {queue.status === 'completed' && 'เสร็จสิ้น'}
                                                        {queue.status === 'skipped' && 'ข้าม'}
                                                    </div>
                                                </div>
                                                <div className="queue-actions">
                                                    {queue.status === 'waiting' && (
                                                        <>
                                                            <button
                                                                onClick={() => handleCallQueue(queue.channelId)}
                                                                className="btn btn-sm btn-success"
                                                            >
                                                                <Play size={16} />
                                                                เรียก
                                                            </button>
                                                            <button
                                                                onClick={() => handleSkipQueue(queue.id)}
                                                                className="btn btn-sm btn-outline"
                                                            >
                                                                ข้าม
                                                            </button>
                                                        </>
                                                    )}
                                                    <button
                                                        onClick={() => handleRemoveQueue(queue.id)}
                                                        className="btn btn-sm btn-outline"
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Channels Tab */}
                    {activeTab === 'channels' && (
                        <div className="channels-tab">
                            <div className="add-channel-section">
                                <h3>เพิ่มช่องบริการใหม่</h3>
                                <div className="add-channel-form">
                                    <input
                                        type="text"
                                        placeholder="ชื่อช่องบริการ"
                                        value={newChannelName}
                                        onChange={(e) => setNewChannelName(e.target.value)}
                                        className="input"
                                    />
                                    <input
                                        type="color"
                                        value={newChannelColor}
                                        onChange={(e) => setNewChannelColor(e.target.value)}
                                        className="color-input"
                                    />
                                    <button onClick={handleAddChannel} className="btn btn-primary">
                                        <Plus size={20} />
                                        เพิ่ม
                                    </button>
                                </div>
                            </div>

                            <div className="channels-list">
                                <h3>ช่องบริการทั้งหมด</h3>
                                {channels.map(channel => (
                                    <div key={channel.id} className="channel-item">
                                        <div className="channel-info">
                                            <div
                                                className="channel-color"
                                                style={{ backgroundColor: channel.color }}
                                            />
                                            <span className="channel-name">{channel.name}</span>
                                            <span className={`channel-status ${channel.enabled ? 'enabled' : 'disabled'}`}>
                                                {channel.enabled ? 'เปิดใช้งาน' : 'ปิดใช้งาน'}
                                            </span>
                                        </div>
                                        <div className="channel-actions">
                                            <button
                                                onClick={() => handleToggleChannel(channel.id)}
                                                className="btn btn-sm btn-secondary"
                                            >
                                                {channel.enabled ? 'ปิด' : 'เปิด'}
                                            </button>
                                            <button
                                                onClick={() => handleRemoveChannel(channel.id)}
                                                className="btn btn-sm btn-outline"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Sound Tab */}
                    {activeTab === 'sound' && soundSettings && (
                        <div className="sound-tab">
                            <h3>ตั้งค่าเสียง</h3>

                            <div className="setting-item">
                                <label className="label">เปิดใช้งานเสียง</label>
                                <label className="switch">
                                    <input
                                        type="checkbox"
                                        checked={soundSettings.enabled}
                                        onChange={(e) => handleSoundChange('enabled', e.target.checked)}
                                    />
                                    <span className="slider"></span>
                                </label>
                            </div>

                            <div className="setting-item">
                                <label className="label">ระดับเสียง: {Math.round(soundSettings.volume * 100)}%</label>
                                <input
                                    type="range"
                                    min="0"
                                    max="1"
                                    step="0.1"
                                    value={soundSettings.volume}
                                    onChange={(e) => handleSoundChange('volume', parseFloat(e.target.value))}
                                    className="slider-input"
                                />
                            </div>

                            <div className="setting-item">
                                <label className="label">เลือกเสียง</label>
                                <select
                                    value={soundSettings.selectedSound}
                                    onChange={(e) => handleSoundChange('selectedSound', e.target.value)}
                                    className="input"
                                >
                                    <option value="bell">กระดิ่ง (Bell)</option>
                                    <option value="chime">ระฆัง (Chime)</option>
                                    <option value="ding">ดิง (Ding)</option>
                                </select>
                            </div>
                        </div>
                    )}

                    {/* YouTube Tab */}
                    {activeTab === 'youtube' && (
                        <div className="youtube-tab">
                            <h3>ตั้งค่า YouTube</h3>

                            <div className="setting-item">
                                <label className="label">YouTube URL หรือ Video ID</label>
                                <input
                                    type="text"
                                    placeholder="dQw4w9WgXcQ หรือ https://www.youtube.com/watch?v=..."
                                    value={youtubeUrl}
                                    onChange={(e) => setYoutubeUrl(e.target.value)}
                                    className="input"
                                />
                                <button onClick={handleYoutubeUpdate} className="btn btn-primary">
                                    <Youtube size={20} />
                                    อัปเดต
                                </button>
                            </div>

                            <div className="youtube-info">
                                <p>💡 คุณสามารถใส่:</p>
                                <ul>
                                    <li>Video ID (เช่น: dQw4w9WgXcQ)</li>
                                    <li>URL เต็ม (เช่น: https://www.youtube.com/watch?v=dQw4w9WgXcQ)</li>
                                    <li>Short URL (เช่น: https://youtu.be/dQw4w9WgXcQ)</li>
                                </ul>
                                <p>วิดีโอจะเปลี่ยนทันทีบนหน้าจอแสดงผล</p>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default AdminPanel;
