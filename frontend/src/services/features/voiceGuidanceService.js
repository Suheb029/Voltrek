// src/services/features/voiceGuidanceService.js
// Service for voice-guided navigation

class VoiceGuidanceService {
  constructor() {
    this.synth = null;
    this.isEnabled = true;
    this.isSpeaking = false;
    this.queue = [];
    this.currentUtterance = null;

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.synth = window.speechSynthesis;
    }
  }

  /**
   * Initialize voice guidance
   */
  init() {
    if (!this.synth) {
      console.warn('Speech synthesis not supported');
      return false;
    }

    // Load voices
    this.loadVoices();
    
    if (this.synth.onvoiceschanged !== undefined) {
      this.synth.onvoiceschanged = () => this.loadVoices();
    }

    return true;
  }

  /**
   * Load available voices
   */
  loadVoices() {
    this.voices = this.synth.getVoices();
    
    // Prefer English voices
    this.englishVoice = this.voices.find(voice => 
      voice.lang.startsWith('en') && voice.name.includes('Google')
    ) || this.voices.find(voice => 
      voice.lang.startsWith('en')
    ) || this.voices[0];
  }

  /**
   * Speak a navigation instruction
   * @param {string} text - Text to speak
   * @param {number} priority - Priority level (0-2, higher = more important)
   */
  speak(text, priority = 1) {
    if (!this.isEnabled || !this.synth) return;

    // Cancel current speech for high priority instructions
    if (priority >= 2 && this.isSpeaking) {
      this.synth.cancel();
      this.queue = [];
    }

    // Add to queue
    this.queue.push({ text, priority });

    // Process queue
    this.processQueue();
  }

  /**
   * Process speech queue
   */
  processQueue() {
    if (this.isSpeaking || this.queue.length === 0) return;

    const { text, priority } = this.queue.shift();

    // Sort queue by priority
    this.queue.sort((a, b) => b.priority - a.priority);

    this.speakText(text);
  }

  /**
   * Speak text using speech synthesis
   */
  speakText(text) {
    if (!this.synth) return;

    this.currentUtterance = new SpeechSynthesisUtterance(text);
    
    if (this.englishVoice) {
      this.currentUtterance.voice = this.englishVoice;
    }

    this.currentUtterance.rate = 0.9; // Slightly slower for clarity
    this.currentUtterance.pitch = 1.0;
    this.currentUtterance.volume = 1.0;

    this.currentUtterance.onstart = () => {
      this.isSpeaking = true;
    };

    this.currentUtterance.onend = () => {
      this.isSpeaking = false;
      this.currentUtterance = null;
      // Process next in queue
      setTimeout(() => this.processQueue(), 100);
    };

    this.currentUtterance.onerror = (event) => {
      console.error('Speech synthesis error:', event.error);
      this.isSpeaking = false;
      this.currentUtterance = null;
      setTimeout(() => this.processQueue(), 100);
    };

    this.synth.speak(this.currentUtterance);
  }

  /**
   * Speak turn instruction
   */
  speakTurnInstruction(direction, distance) {
    const text = this.formatTurnInstruction(direction, distance);
    this.speak(text, 2); // High priority
  }

  /**
   * Format turn instruction for speech
   */
  formatTurnInstruction(direction, distance) {
    const distanceText = distance < 1 
      ? `${Math.round(distance * 1000)} meters`
      : `${distance.toFixed(1)} kilometers`;

    const directionText = this.getDirectionText(direction);

    return `In ${distanceText}, ${directionText}`;
  }

  /**
   * Get spoken direction text
   */
  getDirectionText(direction) {
    const lower = direction.toLowerCase();
    
    if (lower.includes('left')) {
      if (lower.includes('u-turn')) return 'make a U-turn to the left';
      return 'turn left';
    }
    if (lower.includes('right')) {
      if (lower.includes('u-turn')) return 'make a U-turn to the right';
      return 'turn right';
    }
    if (lower.includes('straight') || lower.includes('continue')) {
      return 'continue straight';
    }
    if (lower.includes('roundabout')) {
      return 'take the roundabout';
    }
    
    return direction;
  }

  /**
   * Speak charging stop announcement
   */
  speakChargingStop(stationName, distance) {
    const distanceText = distance < 1
      ? `${Math.round(distance * 1000)} meters`
      : `${distance.toFixed(1)} kilometers`;

    const text = `In ${distanceText}, you will reach ${stationName}. This is a charging stop. ${stationName} has multiple charging ports available.`;
    this.speak(text, 2);
  }

  /**
   * Speak arrival message
   */
  speakArrival(message = 'You have arrived at your destination') {
    this.speak(message, 3); // Highest priority
  }

  /**
   * Speak charging complete message
   */
  speakChargingComplete() {
    this.speak('Charging complete. You can now continue your journey.', 2);
  }

  /**
   * Enable/disable voice guidance
   */
  setEnabled(enabled) {
    this.isEnabled = enabled;
    
    if (!enabled && this.synth) {
      this.synth.cancel();
      this.queue = [];
      this.isSpeaking = false;
    }
  }

  /**
   * Toggle voice guidance
   */
  toggle() {
    this.setEnabled(!this.isEnabled);
    return this.isEnabled;
  }

  /**
   * Check if voice guidance is enabled
   */
  getIsEnabled() {
    return this.isEnabled;
  }

  /**
   * Stop all speech
   */
  stop() {
    if (this.synth) {
      this.synth.cancel();
    }
    this.queue = [];
    this.isSpeaking = false;
  }

  /**
   * Check if currently speaking
   */
  getIsSpeaking() {
    return this.isSpeaking;
  }
}

// Export singleton instance
export default new VoiceGuidanceService();