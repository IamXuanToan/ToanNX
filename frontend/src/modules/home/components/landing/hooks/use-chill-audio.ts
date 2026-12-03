"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { useStoredPreference } from "@/shares/hooks/use-stored-preference";

/**
 * Các không gian âm thanh được tổng hợp nội bộ.
 */
export type ChillTrack = "lofi" | "rain" | "storm" | "ocean";

/**
 * Thuộc tính của hook `useChillAudio`.
 */
export interface UseChillAudioProps {
  /** Giao diện đang ở chế độ ban ngày hay ban đêm */
  isDay?: boolean;
  /** Track âm thanh được hệ thống thời tiết gợi ý */
  suggestedTrack?: ChillTrack;
  /** Tín hiệu kích hoạt tiếng sấm sét từ canvas */
  thunderTrigger?: number;
}

const VOLUME_STORAGE_KEY = "audio_volume";
const MUTED_STORAGE_KEY = "audio_muted";

/**
 * Kiểm tra âm lượng lấy từ storage.
 *
 * @param value - Giá trị chưa tin cậy.
 * @returns True khi là số hữu hạn trong khoảng 0–100.
 */
const isValidVolume = (value: unknown): value is number =>
  typeof value === "number" && !Number.isNaN(value) && value >= 0 && value <= 100;

/**
 * Kiểm tra lựa chọn tắt tiếng lấy từ storage.
 *
 * @param value - Giá trị chưa tin cậy.
 * @returns True khi là boolean.
 */
const isBoolean = (value: unknown): value is boolean => typeof value === "boolean";

/**
 * Hook quản lý toàn bộ hệ thống âm thanh Web Audio API Synthesizer cho ChillAudio:
 * - Khởi tạo AudioContext an toàn.
 * - Bộ tổng hợp âm thanh Lofi Melody, Mưa rơi, Dông bão & Sấm sét, Sóng biển.
 * - Điều khiển Play/Pause, âm lượng và Mute kèm lưu vào LocalStorage.
 *
 * @param props - Thuộc tính `UseChillAudioProps`.
 * @param props.suggestedTrack - Track âm thanh được hệ thống thời tiết gợi ý
 * @param props.thunderTrigger - Tín hiệu kích hoạt tiếng sấm sét từ canvas
 * @returns Trạng thái phát nhạc, track đang chọn, âm lượng, trạng thái mute và các handler điều khiển.
 */
export function useChillAudio({ suggestedTrack, thunderTrigger }: UseChillAudioProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioUnavailable, setAudioUnavailable] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const pendingPlayRef = useRef(false);
  const [currentTrack, setCurrentTrack] = useState<ChillTrack>(suggestedTrack || "lofi");
  const [prevSuggestedTrack, setPrevSuggestedTrack] = useState(suggestedTrack);

  if (suggestedTrack && suggestedTrack !== prevSuggestedTrack) {
    setPrevSuggestedTrack(suggestedTrack);
    if (!isPlaying) {
      setCurrentTrack(suggestedTrack);
    }
  }

  const [volume, setVolume] = useStoredPreference<number>(VOLUME_STORAGE_KEY, 70, isValidVolume);
  const [isMuted, setIsMuted] = useStoredPreference<boolean>(MUTED_STORAGE_KEY, false, isBoolean);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const activeNodesRef = useRef<{ stop: () => void } | null>(null);

  const volumeRef = useRef(volume);
  const isMutedRef = useRef(isMuted);

  useEffect(() => {
    volumeRef.current = volume;
  }, [volume]);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  // Khởi tạo và truy xuất AudioContext chuẩn bảo mật trình duyệt
  /**
   * Lấy AudioContext dùng chung; khởi tạo context và master gain theo âm lượng hiện tại nếu chưa có.
   * @returns Object ctx/masterGain đang được giữ trong ref, nối tới đầu ra âm thanh.
   * @throws {Error} Khi trình duyệt không hỗ trợ hoặc không khởi tạo được AudioContext.
   */
  const getAudioContext = useCallback(() => {
    if (!audioCtxRef.current) {
      const AudioContextClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioContextClass();
      const masterGain = ctx.createGain();
      const currentGain = isMutedRef.current ? 0 : (volumeRef.current / 100) * 0.45;
      masterGain.gain.setValueAtTime(currentGain, ctx.currentTime);
      masterGain.connect(ctx.destination);

      audioCtxRef.current = ctx;
      masterGainRef.current = masterGain;
    }
    return { ctx: audioCtxRef.current, masterGain: masterGainRef.current! };
  }, []);

  // Mô phỏng âm thanh tiếng sấm sét điện ảnh chân thực 3 tầng
  /**
   * Phát hiệu ứng sấm qua master gain; bỏ qua khi đang tắt tiếng và tự bỏ qua lỗi Web Audio/autoplay.
   */
  const playThunderSound = useCallback(() => {
    if (isMutedRef.current) return;
    try {
      const { ctx, masterGain } = getAudioContext();
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      const now = ctx.currentTime;

      // ----------------------------------------------------
      // TẦNG 1: TIA SÉT NỔ ĐANH (Sharp Electric Snap / Crack)
      // ----------------------------------------------------
      const snapLen = Math.floor(ctx.sampleRate * 0.12);
      const snapBuffer = ctx.createBuffer(2, snapLen, ctx.sampleRate);
      const leftSnap = snapBuffer.getChannelData(0);
      const rightSnap = snapBuffer.getChannelData(1);
      for (let i = 0; i < snapLen; i++) {
        const decay = Math.exp(-i / (ctx.sampleRate * 0.022));
        leftSnap[i] = (Math.random() * 2 - 1) * decay;
        rightSnap[i] = (Math.random() * 2 - 1) * decay;
      }
      const snapSource = ctx.createBufferSource();
      snapSource.buffer = snapBuffer;

      const snapFilter = ctx.createBiquadFilter();
      snapFilter.type = "highpass";
      snapFilter.frequency.setValueAtTime(1400, now);

      const snapGain = ctx.createGain();
      snapGain.gain.setValueAtTime(0.4, now);
      snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

      snapSource.connect(snapFilter);
      snapFilter.connect(snapGain);
      snapGain.connect(masterGain);
      snapSource.start(now);

      // ----------------------------------------------------
      // TẦNG 2: SÓNG XUNG KÍCH BỘC PHÁT (Shockwave Boom / Impact)
      // ----------------------------------------------------
      const boomOsc = ctx.createOscillator();
      const boomGain = ctx.createGain();
      boomOsc.type = "sine";
      boomOsc.frequency.setValueAtTime(160, now + 0.02);
      boomOsc.frequency.exponentialRampToValueAtTime(32, now + 0.65);

      boomGain.gain.setValueAtTime(0.001, now);
      boomGain.gain.linearRampToValueAtTime(0.7, now + 0.035);
      boomGain.gain.exponentialRampToValueAtTime(0.005, now + 0.7);

      boomOsc.connect(boomGain);
      boomGain.connect(masterGain);
      boomOsc.start(now);
      boomOsc.stop(now + 0.75);

      // ----------------------------------------------------
      // TẦNG 3: SẤM RỀN SIÊU TRẦM KÉO DÀI (Deep Sub-bass Rolling Rumble)
      // ----------------------------------------------------
      const rumbleLen = Math.floor(ctx.sampleRate * 4.5);
      const rumbleBuffer = ctx.createBuffer(2, rumbleLen, ctx.sampleRate);
      const leftRumble = rumbleBuffer.getChannelData(0);
      const rightRumble = rumbleBuffer.getChannelData(1);

      let lastL = 0;
      let lastR = 0;
      for (let i = 0; i < rumbleLen; i++) {
        const whiteL = Math.random() * 2 - 1;
        const whiteR = Math.random() * 2 - 1;
        lastL = (lastL + 0.035 * whiteL) / 1.035;
        lastR = (lastR + 0.035 * whiteR) / 1.035;

        const tSec = i / ctx.sampleRate;
        const swell =
          Math.sin(tSec * 1.8) * 0.35 +
          Math.sin(tSec * 3.7 + 0.4) * 0.25 +
          Math.sin(tSec * 0.9) * 0.2;
        const env = Math.exp(-tSec / 1.6) * Math.max(0, 0.4 + swell);

        leftRumble[i] = lastL * 3.5 * env;
        rightRumble[i] = lastR * 3.5 * env;
      }

      const rumbleSource = ctx.createBufferSource();
      rumbleSource.buffer = rumbleBuffer;

      const rumbleFilter = ctx.createBiquadFilter();
      rumbleFilter.type = "lowpass";
      rumbleFilter.frequency.setValueAtTime(140, now);
      rumbleFilter.frequency.linearRampToValueAtTime(65, now + 4.2);

      const rumbleGain = ctx.createGain();
      rumbleGain.gain.setValueAtTime(0.01, now);
      rumbleGain.gain.linearRampToValueAtTime(0.75, now + 0.1);
      rumbleGain.gain.exponentialRampToValueAtTime(0.001, now + 4.4);

      rumbleSource.connect(rumbleFilter);
      rumbleFilter.connect(rumbleGain);
      rumbleGain.connect(masterGain);
      rumbleSource.start(now);
    } catch {
      // Bỏ qua lỗi audio context trên mobile/trình duyệt chặn autoplay
    }
  }, [getAudioContext]);

  // Lắng nghe tín hiệu sấm sét từ canvas
  useEffect(() => {
    if (isPlaying && thunderTrigger && thunderTrigger > 0) {
      playThunderSound();
    }
  }, [thunderTrigger, playThunderSound, isPlaying]);

  // 1. Synth Giai điệu Lofi Chill Hoài Niệm (Chords & Arpeggio)
  /**
   * Bắt đầu chuỗi hợp âm lofi bằng oscillator và timer lặp.
   * @param ctx - AudioContext dùng tạo và lên lịch các node âm thanh.
   * @param destination - AudioNode đầu ra để nối âm thanh của track.
   * @returns Object có stop để dừng timer, các oscillator và xóa tập voice đang hoạt động.
   */
  const playLofiMusic = useCallback((ctx: AudioContext, destination: AudioNode) => {
    const chords = [
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 261.63, 329.63, 392.0], // Am7
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [196.0, 246.94, 293.66, 349.23], // G7
    ];

    let isRunning = true;
    const voices = new Set<OscillatorNode>();
    let step = 0;
    let timerId: NodeJS.Timeout | null = null;

    /**
     * Lên lịch hợp âm kế tiếp khi trình phát còn hoạt động.
     */
    const stepLofi = () => {
      if (!isRunning) return;
      const currentChord = chords[step % chords.length];
      const now = ctx.currentTime;

      currentChord.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();

        osc.type = idx % 2 === 0 ? "sine" : "triangle";
        osc.frequency.setValueAtTime(freq, now + idx * 0.1);

        filter.type = "lowpass";
        filter.frequency.setValueAtTime(650, now);

        gain.gain.setValueAtTime(0.001, now + idx * 0.1);
        gain.gain.linearRampToValueAtTime(0.045, now + idx * 0.1 + 0.15);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.1 + 2.2);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(destination);

        voices.add(osc);
        osc.onended = () => {
          voices.delete(osc);
          osc.disconnect();
          filter.disconnect();
          gain.disconnect();
        };
        osc.start(now + idx * 0.1);
        osc.stop(now + idx * 0.1 + 2.4);
      });

      step++;
      timerId = setTimeout(stepLofi, 2400);
    };

    stepLofi();

    return {
      /** Dừng nguồn âm và timer thuộc track, không ảnh hưởng track mới. */
      stop: () => {
        isRunning = false;
        if (timerId) clearTimeout(timerId);
        for (const voice of voices) voice.stop();
        voices.clear();
      },
    };
  }, []);

  // 2. Synth Tiếng Mưa Rơi Êm Dịu (Soft Pink Noise Rain)
  /**
   * Phát tiếng mưa stereo lặp với bộ lọc và hiệu ứng tăng âm lượng.
   * @param ctx - AudioContext dùng tạo buffer, bộ lọc và gain của track.
   * @param destination - AudioNode đầu ra của tiếng mưa.
   * @returns Object có stop để giảm âm lượng rồi dừng nguồn sau 650 ms.
   */
  const playRainSound = useCallback((ctx: AudioContext, destination: AudioNode) => {
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(2, bufferSize, ctx.sampleRate);
    const dataL = buffer.getChannelData(0);
    const dataR = buffer.getChannelData(1);

    let b0L = 0,
      b1L = 0,
      b2L = 0;
    let b0R = 0,
      b1R = 0,
      b2R = 0;

    for (let i = 0; i < bufferSize; i++) {
      const whiteL = Math.random() * 2 - 1;
      b0L = 0.99886 * b0L + whiteL * 0.0555179;
      b1L = 0.99332 * b1L + whiteL * 0.0750759;
      b2L = 0.969 * b2L + whiteL * 0.153852;
      dataL[i] = (b0L + b1L + b2L + whiteL * 0.5362) * 0.065;

      const whiteR = Math.random() * 2 - 1;
      b0R = 0.99886 * b0R + whiteR * 0.0555179;
      b1R = 0.99332 * b1R + whiteR * 0.0750759;
      b2R = 0.969 * b2R + whiteR * 0.153852;
      dataR[i] = (b0R + b1R + b2R + whiteR * 0.5362) * 0.065;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1100, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.2, ctx.currentTime + 1.2);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(destination);

    noise.start();

    return {
      /** Dừng nguồn âm và timer thuộc track, không ảnh hưởng track mới. */
      stop: () => {
        gain.gain.linearRampToValueAtTime(0.001, ctx.currentTime + 0.6);
        setTimeout(() => noise.stop(), 650);
      },
    };
  }, []);

  // 3. Synth Tiếng Dông Bão & Sấm Sét (Heavy Rain, Wind Swells & Thunder)
  /**
   * Phát tiếng bão bằng cách ghép tiếng mưa với nguồn nhiễu mô phỏng gió.
   * @param ctx - AudioContext dùng tạo các nguồn âm của track.
   * @param destination - AudioNode đầu ra chung của tiếng mưa và gió.
   * @returns Object có stop để dừng phần mưa và nguồn gió của track.
   */
  const playStormSound = useCallback(
    (ctx: AudioContext, destination: AudioNode) => {
      const rain = playRainSound(ctx, destination);

      const bufferSize = ctx.sampleRate * 4;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0.0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 2.8;
      }

      const windNoise = ctx.createBufferSource();
      windNoise.buffer = buffer;
      windNoise.loop = true;

      const windFilter = ctx.createBiquadFilter();
      windFilter.type = "bandpass";
      windFilter.frequency.setValueAtTime(320, ctx.currentTime);
      windFilter.Q.setValueAtTime(2.5, ctx.currentTime);

      const windGain = ctx.createGain();
      windGain.gain.setValueAtTime(0.12, ctx.currentTime);

      windNoise.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(destination);

      windNoise.start();

      return {
        /** Dừng nguồn âm và timer thuộc track, không ảnh hưởng track mới. */
        stop: () => {
          rain.stop();
          windNoise.stop();
        },
      };
    },
    [playRainSound],
  );

  // 4. Synth Tiếng Sóng Biển Vỗ Bờ (Ocean Waves Periodic Swells)
  /**
   * Phát tiếng sóng biển bằng nguồn nhiễu lặp và LFO điều chỉnh gain.
   * @param ctx - AudioContext dùng tạo nguồn nhiễu và oscillator của track.
   * @param destination - AudioNode đầu ra của track sóng biển.
   * @returns Object có stop để dừng nguồn nhiễu và LFO.
   */
  const playOceanSound = useCallback((ctx: AudioContext, destination: AudioNode) => {
    const bufferSize = ctx.sampleRate * 4;
    const buffer = ctx.createBuffer(2, bufferSize, ctx.sampleRate);
    const dataL = buffer.getChannelData(0);
    const dataR = buffer.getChannelData(1);

    let lastL = 0;
    let lastR = 0;
    for (let i = 0; i < bufferSize; i++) {
      const whiteL = Math.random() * 2 - 1;
      const whiteR = Math.random() * 2 - 1;
      lastL = (lastL + 0.02 * whiteL) / 1.02;
      lastR = (lastR + 0.02 * whiteR) / 1.02;
      dataL[i] = lastL * 3.0;
      dataR[i] = lastR * 3.0;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(450, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.02, ctx.currentTime);

    const lfo = ctx.createOscillator();
    lfo.frequency.setValueAtTime(0.12, ctx.currentTime); // Chu kỳ sóng vỗ 8 giây
    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(0.14, ctx.currentTime);

    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(destination);

    noise.start();
    lfo.start();

    return {
      /** Dừng nguồn âm và timer thuộc track, không ảnh hưởng track mới. */
      stop: () => {
        noise.stop();
        lfo.stop();
      },
    };
  }, []);

  // Bật / tắt thanh âm thanh
  /** Phát sau thao tác rõ ràng, chỉ báo đang phát khi AudioContext thực sự chạy. */
  const togglePlay = useCallback(async () => {
    if (pendingPlayRef.current) return;
    pendingPlayRef.current = true;
    setIsStarting(true);
    try {
      setAudioUnavailable(false);
      const { ctx, masterGain } = getAudioContext();

      if (isPlaying) {
        if (activeNodesRef.current) {
          activeNodesRef.current.stop();
          activeNodesRef.current = null;
        }
        setIsPlaying(false);
        await ctx.suspend();
      } else {
        await ctx.resume();
        if (audioCtxRef.current !== ctx) return;
        if (ctx.state !== "running") throw new Error("Audio suspended");
        if (activeNodesRef.current) {
          activeNodesRef.current.stop();
        }

        if (currentTrack === "lofi") {
          activeNodesRef.current = playLofiMusic(ctx, masterGain);
        } else if (currentTrack === "rain") {
          activeNodesRef.current = playRainSound(ctx, masterGain);
        } else if (currentTrack === "storm") {
          activeNodesRef.current = playStormSound(ctx, masterGain);
        } else if (currentTrack === "ocean") {
          activeNodesRef.current = playOceanSound(ctx, masterGain);
        }
        setIsPlaying(true);
      }
    } catch {
      setIsPlaying(false);
      setAudioUnavailable(true);
    } finally {
      pendingPlayRef.current = false;
      setIsStarting(false);
    }
  }, [
    isPlaying,
    currentTrack,
    getAudioContext,
    playLofiMusic,
    playRainSound,
    playStormSound,
    playOceanSound,
  ]);

  // Chuyển đổi track âm thanh
  /**
   * Chọn track mới; nếu đang phát, dừng nguồn cũ và khởi động nguồn âm tương ứng.
   * @param track - Mã track cần chọn; trùng track hiện tại thì giữ nguyên.
   */
  const switchTrack = useCallback(
    (track: ChillTrack) => {
      if (currentTrack === track) return;
      setCurrentTrack(track);

      if (isPlaying) {
        const { ctx, masterGain } = getAudioContext();
        if (activeNodesRef.current) {
          activeNodesRef.current.stop();
        }

        if (track === "lofi") {
          activeNodesRef.current = playLofiMusic(ctx, masterGain);
        } else if (track === "rain") {
          activeNodesRef.current = playRainSound(ctx, masterGain);
        } else if (track === "storm") {
          activeNodesRef.current = playStormSound(ctx, masterGain);
        } else if (track === "ocean") {
          activeNodesRef.current = playOceanSound(ctx, masterGain);
        }
      }
    },
    [
      currentTrack,
      isPlaying,
      getAudioContext,
      playLofiMusic,
      playRainSound,
      playStormSound,
      playOceanSound,
    ],
  );

  // Chỉ giải phóng khi unmount: cleanup theo isPlaying từng làm node dừng ngay sau nút Phát.
  useEffect(
    () => () => {
      activeNodesRef.current?.stop();
      activeNodesRef.current = null;
      const context = audioCtxRef.current;
      audioCtxRef.current = null;
      masterGainRef.current = null;
      if (context && context.state !== "closed") void context.close().catch(() => undefined);
    },
    [],
  );

  // Xử lý thay đổi âm lượng

  /**
   * Đổi âm lượng và lưu lựa chọn trên thiết bị.
   *
   * @param newVal - Mức âm lượng 0–100 từ Slider.
   */
  const handleVolumeChange = (newVal: number) => {
    setVolume(newVal);
    const shouldMute = newVal === 0;
    setIsMuted(shouldMute);

    if (masterGainRef.current && audioCtxRef.current) {
      const targetGain = shouldMute ? 0 : (newVal / 100) * 0.45;
      masterGainRef.current.gain.setTargetAtTime(targetGain, audioCtxRef.current.currentTime, 0.05);
    }
  };

  /**
   * Đổi trạng thái tắt tiếng, không khởi tạo AudioContext mới.
   */
  const toggleMute = () => {
    if (isMuted) {
      const restored = volume === 0 ? 70 : volume;
      setVolume(restored);
      setIsMuted(false);
      if (masterGainRef.current && audioCtxRef.current) {
        const targetGain = (restored / 100) * 0.45;
        masterGainRef.current.gain.setTargetAtTime(
          targetGain,
          audioCtxRef.current.currentTime,
          0.05,
        );
      }
    } else {
      setIsMuted(true);
      if (masterGainRef.current && audioCtxRef.current) {
        masterGainRef.current.gain.setTargetAtTime(0, audioCtxRef.current.currentTime, 0.05);
      }
    }
  };

  return {
    isPlaying,
    audioUnavailable,
    isStarting,
    currentTrack,
    volume,
    isMuted,
    togglePlay,
    toggleMute,
    handleVolumeChange,
    switchTrack,
  };
}
