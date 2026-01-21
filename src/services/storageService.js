// Storage Service - Handles localStorage operations
const STORAGE_KEYS = {
  CHANNELS: 'queue_channels',
  QUEUES: 'queue_list',
  CURRENT_QUEUE: 'current_queue',
  SOUND_SETTINGS: 'sound_settings',
  YOUTUBE_URL: 'youtube_url',
  SYSTEM_SETTINGS: 'system_settings',
  QUEUE_COUNTER: 'queue_counter'
};

class StorageService {
  // Get data from localStorage
  get(key) {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error(`Error reading ${key} from localStorage:`, error);
      return null;
    }
  }

  // Set data to localStorage
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error(`Error writing ${key} to localStorage:`, error);
      return false;
    }
  }

  // Remove data from localStorage
  remove(key) {
    try {
      localStorage.removeItem(key);
      return true;
    } catch (error) {
      console.error(`Error removing ${key} from localStorage:`, error);
      return false;
    }
  }

  // Clear all queue system data
  clearAll() {
    Object.values(STORAGE_KEYS).forEach(key => {
      this.remove(key);
    });
  }

  // Service Channels
  getChannels() {
    return this.get(STORAGE_KEYS.CHANNELS) || this.getDefaultChannels();
  }

  setChannels(channels) {
    return this.set(STORAGE_KEYS.CHANNELS, channels);
  }

  getDefaultChannels() {
    return [
      { id: 1, name: 'ช่อง 1', color: '#dc2626', enabled: true },
      { id: 2, name: 'ช่อง 2', color: '#3b82f6', enabled: true }
    ];
  }

  // Queues
  getQueues() {
    return this.get(STORAGE_KEYS.QUEUES) || [];
  }

  setQueues(queues) {
    return this.set(STORAGE_KEYS.QUEUES, queues);
  }

  // Current Queue
  getCurrentQueue() {
    return this.get(STORAGE_KEYS.CURRENT_QUEUE);
  }

  setCurrentQueue(queue) {
    return this.set(STORAGE_KEYS.CURRENT_QUEUE, queue);
  }

  // Sound Settings
  getSoundSettings() {
    return this.get(STORAGE_KEYS.SOUND_SETTINGS) || this.getDefaultSoundSettings();
  }

  setSoundSettings(settings) {
    return this.set(STORAGE_KEYS.SOUND_SETTINGS, settings);
  }

  getDefaultSoundSettings() {
    return {
      enabled: true,
      volume: 0.7,
      selectedSound: 'bell'
    };
  }

  // YouTube URL
  getYoutubeUrl() {
    return this.get(STORAGE_KEYS.YOUTUBE_URL) || 'dQw4w9WgXcQ'; // Default video ID
  }

  setYoutubeUrl(url) {
    return this.set(STORAGE_KEYS.YOUTUBE_URL, url);
  }

  // System Settings
  getSystemSettings() {
    return this.get(STORAGE_KEYS.SYSTEM_SETTINGS) || this.getDefaultSystemSettings();
  }

  setSystemSettings(settings) {
    return this.set(STORAGE_KEYS.SYSTEM_SETTINGS, settings);
  }

  getDefaultSystemSettings() {
    return {
      language: 'th',
      theme: 'dark',
      autoCallNext: false
    };
  }

  // Queue Counter
  getQueueCounter() {
    return this.get(STORAGE_KEYS.QUEUE_COUNTER) || 1;
  }

  setQueueCounter(counter) {
    return this.set(STORAGE_KEYS.QUEUE_COUNTER, counter);
  }

  incrementQueueCounter() {
    const current = this.getQueueCounter();
    this.setQueueCounter(current + 1);
    return current;
  }
}

export default new StorageService();
export { STORAGE_KEYS };
