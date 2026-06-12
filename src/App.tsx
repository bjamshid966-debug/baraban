import { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Square, RefreshCw, Settings, Save, Trash2, Mic, Palette, Volume2, VolumeX } from 'lucide-react';

// Audio context with proper initialization
class DrumAudioEngine {
  private audioContext: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private reverbGain: GainNode | null = null;
  private reverbBuffer: AudioBuffer | null = null;
  private sampleRate = 44100;

  async init() {
    if (this.audioContext) return;
    this.audioContext = new AudioContext({ sampleRate: this.sampleRate });

    this.masterGain = this.audioContext.createGain();
    this.masterGain.gain.value = 0.8;

    this.compressor = this.audioContext.createDynamicsCompressor();
    this.compressor.threshold.value = -24;
    this.compressor.knee.value = 30;
    this.compressor.ratio.value = 12;
    this.compressor.attack.value = 0.003;
    this.compressor.release.value = 0.25;

    this.reverbGain = this.audioContext.createGain();
    this.reverbGain.gain.value = 0.15;

    this.reverbBuffer = await this.createReverb(2, 0.5);

    const reverbConvolver = this.audioContext.createConvolver();
    reverbConvolver.buffer = this.reverbBuffer;

    reverbConvolver.connect(this.reverbGain);
    this.reverbGain.connect(this.compressor);

    this.masterGain.connect(this.compressor);
    this.compressor.connect(this.audioContext.destination);
  }

  async createReverb(duration: number, decay: number): Promise<AudioBuffer> {
    const length = this.sampleRate * duration;
    const impulse = this.audioContext!.createBuffer(2, length, this.sampleRate);

    for (let channel = 0; channel < 2; channel++) {
      const channelData = impulse.getChannelData(channel);
      for (let i = 0; i < length; i++) {
        channelData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
      }
    }
    return impulse;
  }

  setVolume(value: number) {
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(value, this.audioContext!.currentTime, 0.01);
    }
  }

  // Synthesized drum sounds
  private createKickSound(time: number, velocity: number): OscillatorNode | null {
    if (!this.audioContext || !this.masterGain) return null;

    const osc = this.audioContext.createOscillator();
    const gain = this.audioContext.createGain();
    const osc2 = this.audioContext.createOscillator();
    const gain2 = this.audioContext.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(150 * velocity, time);
    osc.frequency.exponentialRampToValueAtTime(35, time + 0.08);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(80 * velocity, time);
    osc2.frequency.exponentialRampToValueAtTime(20, time + 0.1);

    gain.gain.setValueAtTime(0.8 * velocity, time);
    gain.gain.exponentialRampToValueAtTime(0.01, time + 0.4);

    gain2.gain.setValueAtTime(0.6 * velocity, time);
    gain2.gain.exponentialRampToValueAtTime(0.01, time + 0.3);

    const clickOsc = this.audioContext.createOscillator();
    const clickGain = this.audioContext.createGain();
    clickOsc.type = 'triangle';
    clickOsc.frequency.setValueAtTime(1200, time);
    clickOsc.frequency.exponentialRampToValueAtTime(60, time + 0.02);
    clickGain.gain.setValueAtTime(0.2 * velocity, time);
    clickGain.gain.exponentialRampToValueAtTime(0.01, time + 0.015);

    osc.connect(gain);
    osc2.connect(gain2);
    clickOsc.connect(clickGain);
    gain.connect(this.masterGain);
    gain2.connect(this.masterGain);
    clickGain.connect(this.masterGain);

    osc.start(time);
    osc.stop(time + 0.5);
    osc2.start(time);
    osc2.stop(time + 0.4);
    clickOsc.start(time);
    clickOsc.stop(time + 0.02);

    return osc;
  }

  private createSnareSound(time: number, velocity: number) {
    if (!this.audioContext || !this.masterGain) return;

    const noiseBuffer = this.audioContext.createBuffer(1, this.audioContext.sampleRate * 0.2, this.audioContext.sampleRate);
    const noiseData = noiseBuffer.getChannelData(0);
    for (let i = 0; i < noiseData.length; i++) {
      noiseData[i] = Math.random() * 2 - 1;
    }

    // Noise part
    const noiseSource = this.audioContext.createBufferSource();
    noiseSource.buffer = noiseBuffer;
    const noiseFilter = this.audioContext.createBiquadFilter();
    noiseFilter.type = 'highpass';
    noiseFilter.frequency.value = 1500;
    const noiseGain = this.audioContext.createGain();
    noiseGain.gain.setValueAtTime(0.25 * velocity, time);
    noiseGain.gain.exponentialRampToValueAtTime(0.01, time + 0.2);

    noiseSource.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this.masterGain);

    // Tone part
    const osc = this.audioContext.createOscillator();
    const oscGain = this.audioContext.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180 * velocity, time);
    osc.frequency.exponentialRampToValueAtTime(80, time + 0.05);
    oscGain.gain.setValueAtTime(0.7 * velocity, time);
    oscGain.gain.exponentialRampToValueAtTime(0.01, time + 0.15);

    osc.connect(oscGain);
    oscGain.connect(this.masterGain);

    // Snare rattle
    const rattleBuffer = this.audioContext.createBuffer(1, this.audioContext.sampleRate * 0.1, this.audioContext.sampleRate);
    const rattleData = rattleBuffer.getChannelData(0);
    for (let i = 0; i < rattleData.length; i++) {
      rattleData[i] = Math.random() * 2 - 1;
    }
    const rattleSource = this.audioContext.createBufferSource();
    rattleSource.buffer = rattleBuffer;
    const rattleGain = this.audioContext.createGain();
    rattleGain.gain.setValueAtTime(0.15 * velocity, time);
    rattleGain.gain.setValueAtTime(0.01, time + 0.05);

    rattleSource.connect(rattleGain);
    rattleGain.connect(this.masterGain);

    noiseSource.start(time);
    noiseSource.stop(time + 0.3);
    osc.start(time);
    osc.stop(time + 0.2);
    rattleSource.start(time);
    rattleSource.stop(time + 0.12);

    return noiseSource;
  }

  private createHiHatSound(time: number, velocity: number, open: boolean = false) {
    if (!this.audioContext || !this.masterGain) return;

    const noiseBuffer = this.audioContext.createBuffer(1, this.audioContext.sampleRate * (open ? 0.4 : 0.1), this.audioContext.sampleRate);
    const noiseData = noiseBuffer.getChannelData(0);
    for (let i = 0; i < noiseData.length; i++) {
      noiseData[i] = Math.random() * 2 - 1;
      if (open) {
        noiseData[i] *= Math.pow(1 - i / (noiseData.length * 0.7), 0.5);
      }
    }

    const noiseSource = this.audioContext.createBufferSource();
    noiseSource.buffer = noiseBuffer;

    const filter = this.audioContext.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 7000;

    const filter2 = this.audioContext.createBiquadFilter();
    filter2.type = 'bandpass';
    filter2.frequency.value = 10000;
    filter2.Q.value = 1;

    const gain = this.audioContext.createGain();
    gain.gain.setValueAtTime(open ? 0.12 * velocity : 0.2 * velocity, time);
    gain.gain.exponentialRampToValueAtTime(0.01, time + (open ? 0.35 : 0.08));

    noiseSource.connect(filter);
    filter.connect(filter2);
    filter2.connect(gain);
    gain.connect(this.masterGain);

    noiseSource.start(time);
    noiseSource.stop(time + (open ? 0.5 : 0.15));

    return noiseSource;
  }

  private createTomSound(time: number, velocity: number, pitchMultiplier: number) {
    if (!this.audioContext || !this.masterGain) return;

    const osc = this.audioContext.createOscillator();
    const osc2 = this.audioContext.createOscillator();
    const gain = this.audioContext.createGain();

    const baseFreq = 100 / pitchMultiplier;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq * 2 * velocity, time);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.8, time + 0.08);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(baseFreq * 2.5 * velocity, time);
    osc2.frequency.exponentialRampToValueAtTime(baseFreq * 1.2, time + 0.06);

    const attack = this.audioContext.createGain();
    attack.gain.setValueAtTime(0.6 * velocity, time);
    attack.gain.exponentialRampToValueAtTime(0.01, time + 0.3);

    const clickOsc = this.audioContext.createOscillator();
    const clickGain = this.audioContext.createGain();
    clickOsc.type = 'square';
    clickOsc.frequency.setValueAtTime(800, time);
    clickOsc.frequency.exponentialRampToValueAtTime(200, time + 0.01);
    clickGain.gain.setValueAtTime(0.1 * velocity, time);
    clickGain.gain.setValueAtTime(0.01, time + 0.01);

    osc.connect(attack);
    osc2.connect(attack);
    clickOsc.connect(clickGain);
    attack.connect(this.masterGain);
    clickGain.connect(this.masterGain);

    osc.start(time);
    osc.stop(time + 0.4);
    osc2.start(time);
    osc2.stop(time + 0.3);
    clickOsc.start(time);
    clickOsc.stop(time + 0.02);

    return osc;
  }

  private createCymbalSound(time: number, velocity: number, decay: number) {
    if (!this.audioContext || !this.masterGain) return;

    const bufferLength = this.audioContext.sampleRate * decay;
    const noiseBuffer = this.audioContext.createBuffer(1, bufferLength, this.audioContext.sampleRate);
    const noiseData = noiseBuffer.getChannelData(0);

    const partials = [1800, 3000, 4500, 6600, 8900, 10050, 11280];

    for (let i = 0; i < noiseData.length; i++) {
      let sample = 0;
      partials.forEach((freq, idx) => {
        const amplitude = Math.pow(0.5, idx) * 0.16;
        sample += Math.sin(i * 2 * Math.PI * freq / this.audioContext!.sampleRate) * amplitude;
        sample += Math.cos(i * 2 * Math.PI * freq * 1.5 / this.audioContext!.sampleRate) * amplitude * 0.5;
      });
      noiseData[i] = (sample * velocity + Math.random() * 0.15 * velocity) * Math.pow(1 - i / bufferLength, 1.5);
    }

    const noiseSource = this.audioContext.createBufferSource();
    noiseSource.buffer = noiseBuffer;

    const highpass = this.audioContext.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = 400;
    highpass.Q.value = 0.5;

    const gain = this.audioContext.createGain();
    gain.gain.setValueAtTime(0.08 * velocity, time);
    gain.gain.exponentialRampToValueAtTime(0.01, time + decay);

    noiseSource.connect(highpass);
    highpass.connect(gain);
    gain.connect(this.masterGain);

    noiseSource.start(time);
    noiseSource.stop(time + decay);

    return noiseSource;
  }

  private createRimSound(time: number, velocity: number) {
    if (!this.audioContext || !this.masterGain) return;

    const osc = this.audioContext.createOscillator();
    const gain = this.audioContext.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(800 * velocity, time);
    osc.frequency.exponentialRampToValueAtTime(400, time + 0.05);

    gain.gain.setValueAtTime(0.2 * velocity, time);
    gain.gain.exponentialRampToValueAtTime(0.01, time + 0.1);

    const filter = this.audioContext.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 800;
    filter.Q.value = 5;

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(time);
    osc.stop(time + 0.15);

    return osc;
  }

  playDrum(drumId: string, velocity: number = 1) {
    if (!this.audioContext) return;

    const now = this.audioContext.currentTime + 0.005;
    const normalizedVelocity = Math.max(0.3, Math.min(1, velocity));

    switch (drumId) {
      case 'kick': this.createKickSound(now, normalizedVelocity); break;
      case 'snare': this.createSnareSound(now, normalizedVelocity); break;
      case 'hihat': this.createHiHatSound(now, normalizedVelocity, false); break;
      case 'hihat-open': this.createHiHatSound(now, normalizedVelocity, true); break;
      case 'tom1': this.createTomSound(now, normalizedVelocity, 1.3); break;
      case 'tom2': this.createTomSound(now, normalizedVelocity, 1.0); break;
      case 'tom3': this.createTomSound(now, normalizedVelocity, 0.7); break;
      case 'crash': this.createCymbalSound(now, normalizedVelocity, 2.5); break;
      case 'ride': this.createCymbalSound(now, normalizedVelocity, 1.8); break;
      case 'rim': this.createRimSound(now, normalizedVelocity); break;
    }
  }
}

// Drum definitions
interface DrumPiece {
  id: string;
  name: string;
  key: string;
  secondaryKey?: string;
  emoji: string;
}

const drumPieces: DrumPiece[] = [
  { id: 'kick', name: 'Kick', key: 'Enter', emoji: '🥁' },
  { id: 'snare', name: 'Snare', key: 'Space', emoji: '🥁' },
  { id: 'hihat', name: 'Hi-Hat', key: 'h', emoji: '🎩' },
  { id: 'hihat-open', name: 'Hi-Hat Open', key: 'x', emoji: '🎩' },
  { id: 'tom1', name: 'Tom 1', key: 'a', emoji: '🥁' },
  { id: 'tom2', name: 'Tom 2', key: 's', emoji: '🥁' },
  { id: 'tom3', name: 'Tom 3', key: 'd', emoji: '🥁' },
  { id: 'crash', name: 'Crash', key: 'c', emoji: '🔔' },
  { id: 'ride', name: 'Ride', key: 'r', emoji: '🔔' },
  { id: 'rim', name: 'Rim', key: 'z', emoji: '🎵' },
];

// Preset patterns
interface Pattern {
  name: string;
  bpm: number;
  beats: number;
  steps: number;
  notes: { drumId: string; step: number }[];
}

const presetPatterns: Pattern[] = [
  {
    name: 'Basic Rock',
    bpm: 100,
    beats: 4,
    steps: 16,
    notes: [
      { drumId: 'kick', step: 0 },
      { drumId: 'kick', step: 8 },
      { drumId: 'snare', step: 4 },
      { drumId: 'snare', step: 12 },
      { drumId: 'hihat', step: 0 }, { drumId: 'hihat', step: 2 }, { drumId: 'hihat', step: 4 }, { drumId: 'hihat', step: 6 },
      { drumId: 'hihat', step: 8 }, { drumId: 'hihat', step: 10 }, { drumId: 'hihat', step: 12 }, { drumId: 'hihat', step: 14 },
    ]
  },
  {
    name: 'Funk',
    bpm: 100,
    beats: 4,
    steps: 16,
    notes: [
      { drumId: 'kick', step: 0 }, { drumId: 'kick', step: 3 }, { drumId: 'kick', step: 6 },
      { drumId: 'snare', step: 4 }, { drumId: 'snare', step: 12 },
      { drumId: 'hihat', step: 0 }, { drumId: 'hihat', step: 2 }, { drumId: 'hihat', step: 4 }, { drumId: 'hihat', step: 6 },
      { drumId: 'hihat', step: 8 }, { drumId: 'hihat', step: 10 }, { drumId: 'hihat', step: 12 }, { drumId: 'hihat', step: 14 },
    ]
  },
  {
    name: 'Disco',
    bpm: 120,
    beats: 4,
    steps: 16,
    notes: [
      { drumId: 'kick', step: 0 }, { drumId: 'kick', step: 4 }, { drumId: 'kick', step: 8 }, { drumId: 'kick', step: 12 },
      { drumId: 'snare', step: 2 }, { drumId: 'snare', step: 6 }, { drumId: 'snare', step: 10 }, { drumId: 'snare', step: 14 },
      { drumId: 'hihat', step: 0 }, { drumId: 'hihat', step: 2 }, { drumId: 'hihat', step: 4 }, { drumId: 'hihat', step: 6 },
      { drumId: 'hihat', step: 8 }, { drumId: 'hihat', step: 10 }, { drumId: 'hihat', step: 12 }, { drumId: 'hihat', step: 14 },
    ]
  },
  {
    name: 'Jazz Swing',
    bpm: 85,
    beats: 4,
    steps: 12,
    notes: [
      { drumId: 'ride', step: 0 }, { drumId: 'ride', step: 3 }, { drumId: 'ride', step: 4 }, { drumId: 'ride', step: 6 },
      { drumId: 'ride', step: 9 }, { drumId: 'ride', step: 10 },
      { drumId: 'hihat', step: 2 }, { drumId: 'hihat', step: 5 }, { drumId: 'hihat', step: 8 }, { drumId: 'hihat', step: 11 },
    ]
  },
];

// Themes
interface Theme {
  name: string;
  primary: string;
  secondary: string;
  accent: string;
  glow: string;
  isDark: boolean;
}

const themes: Theme[] = [
  { name: 'Studio Black', primary: '#0d0d0d', secondary: '#1a1a1a', accent: '#ff6b35', glow: '#ff9500', isDark: true },
  { name: 'Ocean Blue', primary: '#0a1628', secondary: '#122a4e', accent: '#00d4ff', glow: '#00a8cc', isDark: true },
  { name: 'Forest', primary: '#0a150a', secondary: '#1a2e1a', accent: '#4ade80', glow: '#22c55e', isDark: true },
  { name: 'Sunset', primary: '#1a0a0a', secondary: '#2e1a14', accent: '#f97316', glow: '#ea580c', isDark: true },
  { name: 'Arctic', primary: '#f0f4f8', secondary: '#ffffff', accent: '#0ea5e9', glow: '#38bdf8', isDark: false },
  { name: 'Midnight Gold', primary: '#0a0a14', secondary: '#1a1a2e', accent: '#fbbf24', glow: '#f59e0b', isDark: true },
];

// Recording interface
interface RecordedHit {
  drumId: string;
  time: number;
  velocity: number;
}

// Drum component
function DrumPad({
  drum,
  onHit,
  isActive,
  size = 'normal'
}: {
  drum: DrumPiece;
  onHit: (id: string, velocity: number) => void;
  isActive: boolean;
  size?: 'small' | 'normal' | 'large';
}) {
  const getDrumClasses = () => {
    const baseClasses = 'drum-pad drum-head transition-all duration-75 flex flex-col items-center justify-center ';
    const activeClasses = isActive ? 'scale-90 brightness-125 ' : '';

    switch (drum.id) {
      case 'kick':
        return baseClasses + activeClasses + 'w-40 h-40 lg:w-48 lg:h-48 bg-gradient-to-br from-stone-900 via-stone-800 to-stone-900 shadow-drum ' +
          'border-4 border-stone-700 hover:border-stone-500';
      case 'snare':
        return baseClasses + activeClasses + 'w-24 h-24 lg:w-32 lg:h-32 bg-gradient-to-br from-amber-200 via-amber-100 to-amber-200 shadow-drum ' +
          'border-4 border-amber-300 hover:border-amber-400';
      case 'hihat':
      case 'hihat-open':
        return 'cymbal cursor-pointer transition-all duration-100 ' + activeClasses +
          'w-20 h-20 lg:w-24 lg:h-24 rounded-full shadow-lg border border-yellow-300 ' +
          'flex flex-col items-center justify-center';
      case 'crash':
      case 'ride':
        return 'cymbal cursor-pointer transition-all duration-100 ' + activeClasses +
          'w-28 h-28 lg:w-36 lg:h-36 rounded-full shadow-lg border border-yellow-300 ' +
          'flex flex-col items-center justify-center';
      case 'tom1':
        return baseClasses + activeClasses + 'w-24 h-20 lg:w-28 lg:h-24 bg-gradient-to-br from-amber-700 via-amber-600 to-amber-800 shadow-drum ' +
          'border-4 border-amber-500 hover:border-amber-400';
      case 'tom2':
        return baseClasses + activeClasses + 'w-26 h-22 lg:w-30 lg:h-26 bg-gradient-to-br from-amber-800 via-amber-700 to-amber-900 shadow-drum ' +
          'border-4 border-amber-600 hover:border-amber-500';
      case 'tom3':
        return baseClasses + activeClasses + 'w-28 h-24 lg:w-32 lg:h-28 bg-gradient-to-br from-amber-900 via-amber-800 to-amber-950 shadow-drum ' +
          'border-4 border-amber-700 hover:border-amber-600';
      case 'rim':
        return baseClasses + activeClasses + 'w-16 h-16 lg:w-20 lg:h-20 bg-gradient-to-br from-zinc-400 via-zinc-300 to-zinc-400 shadow-drum ' +
          'border-4 border-zinc-200 hover:border-zinc-100';
      default:
        return baseClasses + activeClasses;
    }
  };

  const handleHit = useCallback((e: React.MouseEvent | React.TouchEvent, velocity: number = 1) => {
    e.preventDefault();
    e.stopPropagation();
    if ('touches' in e) {
      const touch = e.touches[0];
      if (drum.id === 'kick' && onHit) {
        // Larger surface for kick, use pressure approximation
        onHit(drum.id, velocity * 1.2);
      } else {
        onHit(drum.id, velocity);
      }
    } else {
      onHit(drum.id, velocity);
    }
  }, [drum, onHit]);

  return (
    <button
      onMouseDown={(e) => handleHit(e)}
      onTouchStart={(e) => handleHit(e)}
      className={getDrumClasses() + (isActive ? ' active' : '')}
    >
      <span className="text-xs font-medium text-gray-400 select-none">{drum.name}</span>
      <span className="text-base font-mono text-gray-500 select-none bg-black/30 px-1.5 py-0.5 rounded mt-1">
        {drum.key.toUpperCase()}
      </span>
      {isActive && (
        <div className="absolute inset-0 rounded-full animate-pulse pointer-events-none">
          <div className="absolute inset-0 rounded-full bg-white/20 animate-ripple" />
        </div>
      )}
    </button>
  );
}

// Metronome component
function Metronome({ isPlaying, bpm }: { isPlaying: boolean; bpm: number }) {
  const [beat, setBeat] = useState(0);
  const lastTimeRef = useRef<number>(0);

  useEffect(() => {
    if (!isPlaying) {
      setBeat(0);
      return;
    }

    const interval = 60000 / bpm;
    lastTimeRef.current = Date.now();

    const timer = setInterval(() => {
      setBeat(prev => (prev + 1) % 4);
    }, interval);

    return () => clearInterval(timer);
  }, [isPlaying, bpm]);

  return (
    <div className="flex gap-2">
      {[0, 1, 2, 3].map(i => (
        <div
          key={i}
          className={`w-3 h-3 rounded-full transition-all duration-75 ${
            i === beat && isPlaying
              ? i === 0
                ? 'bg-red-500 shadow-lg shadow-red-500/50'
                : 'bg-studio-accent shadow-lg shadow-studio-accent/50'
              : 'bg-gray-700'
          }`}
        />
      ))}
    </div>
  );
}

// Recording waveform
function WaveformDisplay({ isActive, height = 60 }: { isActive: boolean; height?: number }) {
  const [bars, setBars] = useState<number[]>(Array(40).fill(3));

  useEffect(() => {
    if (!isActive) {
      setBars(Array(40).fill(3));
      return;
    }

    const interval = setInterval(() => {
      setBars(prev => prev.map(() => Math.random() * (height - 8) + 2));
    }, 100);

    return () => clearInterval(interval);
  }, [isActive, height]);

  return (
    <div className="flex items-center justify-center gap-0.5 w-full" style={{ height }}>
      {bars.map((h, i) => (
        <div
          key={i}
          className="w-1 rounded-full bg-gradient-to-t from-studio-accent to-yellow-400 transition-all duration-75"
          style={{ height: `${h}px` }}
        />
      ))}
    </div>
  );
}

// Main App
export default function App() {
  const [activeDrums, setActiveDrums] = useState<Set<string>>(new Set());
  const [isPlaying, setIsPlaying] = useState(false);
  const [bpm, setBpm] = useState(100);
  const [volume, setVolume] = useState(0.8);
  const [isMuted, setIsMuted] = useState(false);
  const [theme, setTheme] = useState<Theme>(themes[0]);
  const [isRecording, setIsRecording] = useState(false);
  const [recordings, setRecordings] = useState<RecordedHit[][]>([]);
  const [currentRecording, setCurrentRecording] = useState<RecordedHit[]>([]);
  const [recordingStartTime, setRecordingStartTime] = useState(0);
  const [currentPattern, setCurrentPattern] = useState<Pattern>(presetPatterns[0]);
  const [showVisualizer, setShowVisualizer] = useState(true);
  const [hasHit, setHasHit] = useState(false);
  const audioRef = useRef<DrumAudioEngine | null>(null);
  const patternStepRef = useRef(0);
  const patternTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize audio engine
  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new DrumAudioEngine();
      audioRef.current.init();
    }
  }, []);

  // Update audio volume
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.setVolume(isMuted ? 0 : volume);
    }
  }, [volume, isMuted]);

  // Handle drum hit
  const handleDrumHit = useCallback((drumId: string, velocity: number = 1) => {
    if (!audioRef.current) return;

    setHasHit(true);
    audioRef.current.playDrum(drumId, velocity);

    setActiveDrums(prev => new Set(prev).add(drumId));
    setTimeout(() => {
      setActiveDrums(prev => {
        const next = new Set(prev);
        next.delete(drumId);
        return next;
      });
    }, 150);

    if (isRecording) {
      const time = Date.now() - recordingStartTime;
      setCurrentRecording(prev => [...prev, { drumId, time, velocity }]);
    }
  }, [isRecording, recordingStartTime]);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;

      const drum = drumPieces.find(d =>
        d.key.toLowerCase() === e.key.toLowerCase() ||
        (d.secondaryKey && d.secondaryKey.toLowerCase() === e.key.toLowerCase())
      );

      if (drum) {
        e.preventDefault();
        const velocity = e.shiftKey ? 0.5 : 1;
        handleDrumHit(drum.id, velocity);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleDrumHit]);

  // Auto-play pattern
  useEffect(() => {
    if (!isPlaying || !currentPattern) {
      if (patternTimerRef.current) {
        clearInterval(patternTimerRef.current);
      }
      patternStepRef.current = 0;
      return;
    }

    const stepInterval = (60 * 1000) / bpm / (currentPattern.steps / currentPattern.beats);

    patternTimerRef.current = setInterval(() => {
      const currentStep = patternStepRef.current;

      currentPattern.notes.forEach(note => {
        if (note.step === currentStep) {
          handleDrumHit(note.drumId, 1);
        }
      });

      patternStepRef.current = (currentStep + 1) % currentPattern.steps;
    }, stepInterval);

    return () => {
      if (patternTimerRef.current) {
        clearInterval(patternTimerRef.current);
      }
    };
  }, [isPlaying, bpm, currentPattern, handleDrumHit]);

  // Recording handlers
  const startRecording = () => {
    setIsRecording(true);
    setRecordingStartTime(Date.now());
    setCurrentRecording([]);
  };

  const stopRecording = () => {
    setIsRecording(false);
    if (currentRecording.length > 0) {
      setRecordings(prev => [...prev, currentRecording]);
    }
    setCurrentRecording([]);
  };

  const playRecording = (recording: RecordedHit[]) => {
    recording.forEach(hit => {
      setTimeout(() => {
        handleDrumHit(hit.drumId, hit.velocity);
      }, hit.time);
    });
  };

  // Theme effect
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--color-bg-primary', theme.primary);
    root.style.setProperty('--color-bg-secondary', theme.secondary);
    root.style.setProperty('--color-accent', theme.accent);
    root.className = theme.isDark ? 'dark' : '';
  }, [theme]);

  return (
    <div
      className="min-h-screen w-full overflow-hidden relative"
      style={{ backgroundColor: theme.primary }}
    >
      {/* Background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="grid-overlay" />
        <div className="light-beam" style={{ top: '10%', left: '15%', width: '40%', height: '30%' }} />
        <div className="light-beam" style={{ top: '20%', right: '10%', width: '35%', height: '25%' }} />
      </div>

      <div className="relative z-10 min-h-screen flex flex-col">
        {/* Header */}
        <header className="p-4 border-b border-white/10 bg-black/30 backdrop-blur-md">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-4">
              <h1 className="text-2xl font-bold glow-text" style={{ color: theme.accent }}>
                🥁 Virtual Drum Studio Pro
              </h1>
              <Metronome isPlaying={isPlaying} bpm={bpm} />
            </div>

            <div className="flex items-center gap-4">
              {/* Volume */}
              <div className="slider-container">
                <button
                  onClick={() => setIsMuted(!isMuted)}
                  className="p-2 rounded-lg bg-white/5 hover:bg-white/10"
                >
                  {isMuted ? <VolumeX size={20} className="text-gray-400" /> : <Volume2 size={20} style={{ color: theme.accent }} />}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={isMuted ? 0 : volume}
                  onChange={(e) => {
                    setIsMuted(false);
                    setVolume(parseFloat(e.target.value));
                  }}
                  className="custom-slider w-24"
                  style={{ accentColor: theme.accent }}
                />
              </div>

              {/* BPM */}
              <div className="flex items-center gap-2 bg-white/5 px-3 py-2 rounded-lg backdrop-blur-sm">
                <span className="text-sm text-gray-400">BPM</span>
                <input
                  type="number"
                  min={40}
                  max={300}
                  value={bpm}
                  onChange={(e) => setBpm(parseInt(e.target.value) || 100)}
                  className="w-16 bg-transparent text-white text-center font-mono text-lg"
                />
              </div>

              {/* Pattern selector */}
              <select
                value={currentPattern.name}
                onChange={(e) => setCurrentPattern(presetPatterns.find(p => p.name === e.target.value) || presetPatterns[0])}
                className="bg-white/10 text-white px-3 py-2 rounded-lg border border-white/20 backdrop-blur-sm"
              >
                {presetPatterns.map(pattern => (
                  <option key={pattern.name} value={pattern.name} className="bg-gray-900">
                    {pattern.name}
                  </option>
                ))}
              </select>

              {/* Theme selector */}
              <div className="flex items-center gap-1 bg-white/5 px-2 py-1.5 rounded-lg">
                <Palette size={16} className="text-gray-400" />
                {themes.map(t => (
                  <button
                    key={t.name}
                    onClick={() => setTheme(t)}
                    className={`w-5 h-5 rounded-full border-2 transition-all ${
                      theme.name === t.name ? 'scale-110 border-white' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: t.accent }}
                    title={t.name}
                  />
                ))}
              </div>
            </div>
          </div>
        </header>

        {/* Main content */}
        <main className="flex-1 p-4">
          <div className="max-w-7xl mx-auto h-full flex gap-4">
            {/* Drum kit */}
            <div className="flex-1 flex flex-col items-center justify-center">
              {/* Cymbals row */}
              <div className="flex gap-8 mb-4 perspective-1000">
                <div className="transform-3d rotate-x-10">
                  <DrumPad
                    drum={drumPieces.find(d => d.id === 'crash')!}
                    onHit={handleDrumHit}
                    isActive={activeDrums.has('crash')}
                  />
                </div>
                <div className="transform-3d rotate-x-10">
                  <DrumPad
                    drum={drumPieces.find(d => d.id === 'hihat')!}
                    onHit={handleDrumHit}
                    isActive={activeDrums.has('hihat')}
                  />
                </div>
                <div className="transform-3d rotate-x-10">
                  <DrumPad
                    drum={drumPieces.find(d => d.id === 'ride')!}
                    onHit={handleDrumHit}
                    isActive={activeDrums.has('ride')}
                  />
                </div>
                <div className="transform-3d rotate-x-10">
                  <DrumPad
                    drum={drumPieces.find(d => d.id === 'hihat-open')!}
                    onHit={handleDrumHit}
                    isActive={activeDrums.has('hihat-open')}
                  />
                </div>
              </div>

              {/* Toms row */}
              <div className="flex gap-4 mb-4 perspective-1000">
                {['tom1', 'tom2', 'tom3'].map(id => (
                  <div key={id} className="transform-3d rotate-x-15">
                    <DrumPad
                      drum={drumPieces.find(d => d.id === id)!}
                      onHit={handleDrumHit}
                      isActive={activeDrums.has(id)}
                    />
                  </div>
                ))}
              </div>

              {/* Main drums row */}
              <div className="flex gap-8 items-end perspective-1000">
                <div className="transform-3d rotate-x-15">
                  <DrumPad
                    drum={drumPieces.find(d => d.id === 'kick')!}
                    onHit={handleDrumHit}
                    isActive={activeDrums.has('kick')}
                  />
                </div>
                <div>
                  <div className="flex gap-4 mb-3">
                    <div className="transform-3d rotate-x-15">
                      <DrumPad
                        drum={drumPieces.find(d => d.id === 'snare')!}
                        onHit={handleDrumHit}
                        isActive={activeDrums.has('snare')}
                      />
                    </div>
                    <div className="transform-3d rotate-x-15">
                      <DrumPad
                        drum={drumPieces.find(d => d.id === 'rim')!}
                        onHit={handleDrumHit}
                        isActive={activeDrums.has('rim')}
                      />
                    </div>
                  </div>
                  {/* Volume and visualizer */}
                  {showVisualizer && hasHit && (
                    <div className="panel p-2 w-60 h-20">
                      <WaveformDisplay isActive={activeDrums.size > 0} height={40} />
                    </div>
                  )}
                </div>
              </div>

              {/* Key hints */}
              <div className="mt-6 flex flex-wrap justify-center gap-2 text-xs text-gray-500">
                <span className="bg-white/5 px-2 py-1 rounded">Enter: Kick</span>
                <span className="bg-white/5 px-2 py-1 rounded">Space: Snare</span>
                <span className="bg-white/5 px-2 py-1 rounded">H/X: Hi-Hat/Hi-Hat Open</span>
                <span className="bg-white/5 px-2 py-1 rounded">A/S/D: Toms</span>
                <span className="bg-white/5 px-2 py-1 rounded">C/R: Crash/Ride</span>
                <span className="bg-white/5 px-2 py-1 rounded">Z: Rim</span>
              </div>
            </div>

            {/* Controls panel */}
            <div className="w-72 flex flex-col gap-4">
              {/* Controls */}
              <div className="panel p-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-gray-200">Controls</h3>
                  <button
                    onClick={() => setShowVisualizer(!showVisualizer)}
                    className={`control-button ${showVisualizer ? 'active' : ''}`}
                  >
                    Visualizer
                  </button>
                </div>

                {/* Pattern controls */}
                <div className="flex gap-2 mb-4">
                  <button
                    onClick={() => setIsPlaying(!isPlaying)}
                    className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg font-medium transition-all ${
                      isPlaying
                        ? 'bg-red-600 hover:bg-red-700'
                        : 'bg-green-600 hover:bg-green-700'
                    }`}
                  >
                    {isPlaying ? <Square size={18} /> : <Play size={18} />}
                    {isPlaying ? 'Stop' : 'Play'}
                  </button>
                  <button
                    onClick={() => {
                      setIsPlaying(false);
                      patternStepRef.current = 0;
                    }}
                    className="px-4 py-3 rounded-lg bg-white/10 hover:bg-white/15 transition-all"
                  >
                    <RefreshCw size={18} />
                  </button>
                </div>

                {/* Recording controls */}
                <div className="flex gap-2">
                  <button
                    onClick={isRecording ? stopRecording : startRecording}
                    className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg font-medium transition-all ${
                      isRecording
                        ? 'bg-red-500 animate-pulse'
                        : recordings.length < 5 ? 'bg-gradient-to-r from-studio-accent to-yellow-500 hover:from-studio-accent/80' : 'bg-gray-600'
                    }`}
                    disabled={recordings.length >= 5 && !isRecording}
                  >
                    <Mic size={18} />
                    {isRecording ? 'Stop' : 'Record'}
                  </button>
                  <button
                    onClick={() => {
                      setRecordings([]);
                      setCurrentRecording([]);
                    }}
                    className="px-4 py-3 rounded-lg bg-white/10 hover:bg-white/15 transition-all"
                    disabled={recordings.length === 0 && currentRecording.length === 0}
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>

              {/* Recordings */}
              {recordings.length > 0 && (
                <div className="panel p-4">
                  <h3 className="font-semibold text-gray-200 mb-3 flex items-center gap-2">
                    <Save size={16} />
                    Recordings
                  </h3>
                  <div className="space-y-2">
                    {recordings.map((recording, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-2 bg-white/5 rounded-lg p-2"
                      >
                        <span className="text-sm text-gray-300 flex-1">
                          Recording {idx + 1} ({recording.length} beats)
                        </span>
                        <button
                          onClick={() => playRecording(recording)}
                          className="p-1.5 rounded bg-studio-accent hover:bg-studio-accent/80"
                        >
                          <Play size={14} />
                        </button>
                        <button
                          onClick={() => setRecordings(prev => prev.filter((_, i) => i !== idx))}
                          className="p-1.5 rounded bg-red-500/50 hover:bg-red-500"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Current recording */}
              {isRecording && (
                <div className="panel p-4 animate-fade-in">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold text-studio-accent flex items-center gap-2">
                      <Mic size={16} className="recording-pulse" />
                      Recording
                    </h3>
                    <span className="text-sm text-gray-400">
                      {currentRecording.length} beats
                    </span>
                  </div>
                  <WaveformDisplay isActive={isRecording} height={30} />
                </div>
              )}

              {/* Info panel */}
              <div className="panel p-4 text-sm text-gray-400">
                <h3 className="font-semibold text-gray-200 mb-2">Quick Start</h3>
                <ul className="space-y-1">
                  <li>• Click drums or use keyboard</li>
                  <li>• Select a beat pattern and press Play</li>
                  <li>• Record your own beats</li>
                  <li>• Adjust BPM and volume</li>
                  <li>• Choose your color theme</li>
                </ul>
              </div>
            </div>
          </div>
        </main>

        {/* Footer */}
        <footer className="p-3 border-t border-white/10 bg-black/30 backdrop-blur-md">
          <div className="max-w-7xl mx-auto flex items-center justify-between text-xs text-gray-500">
            <span>Virtual Drum Studio Pro - Professional Drum Experience</span>
            <span>Touch, click or use keyboard to play</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
