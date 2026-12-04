// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useChillAudio } from "@/modules/home/components/landing/hooks/use-chill-audio";

describe("Âm thanh Home chỉ phát sau nút Phát", () => {
  const resume = vi.fn();
  const suspend = vi.fn();
  const close = vi.fn();
  const parameter = {
    setValueAtTime: vi.fn(),
    setTargetAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
  };
  const nodes: { start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn> }[] = [];
  /**
   * Tạo audio node có thể theo dõi lịch phát mà không cần loa thật.
   * @returns Node giả với AudioParam và các phương thức kết nối.
   */
  function node() {
    const value = {
      gain: parameter,
      frequency: parameter,
      Q: parameter,
      connect: vi.fn(),
      disconnect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    };
    nodes.push(value);
    return value;
  }
  beforeEach(() => {
    localStorage.clear();
    nodes.length = 0;
    resume.mockReset().mockResolvedValue(undefined);
    suspend.mockReset().mockResolvedValue(undefined);
    close.mockReset().mockResolvedValue(undefined);
    vi.stubGlobal(
      "AudioContext",
      class {
        state = "running";
        currentTime = 0;
        sampleRate = 44100;
        destination = {};
        createGain = node;
        createOscillator = node;
        createBiquadFilter = node;
        resume = resume;
        suspend = suspend;
        close = close;
      },
    );
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });
  it("thao tác ngoài không tự phát; node tiếp tục qua rerender rồi dừng/đóng khi unmount", async () => {
    const view = renderHook(() => useChillAudio({ suggestedTrack: "lofi" }));
    act(() => {
      window.dispatchEvent(new Event("pointerdown"));
      window.dispatchEvent(new Event("keydown"));
    });
    expect(nodes).toHaveLength(0);
    await act(async () => {
      await view.result.current.togglePlay();
    });
    expect(view.result.current.isPlaying).toBe(true);
    expect(nodes.some((value) => value.start.mock.calls.length)).toBe(true);
    view.rerender();
    expect(close).not.toHaveBeenCalled();
    await act(async () => {
      await view.result.current.togglePlay();
    });
    expect(view.result.current.isPlaying).toBe(false);
    expect(suspend).toHaveBeenCalledOnce();
    view.unmount();
    expect(close).toHaveBeenCalledOnce();
  });
  it("không báo đang phát nếu trình duyệt từ chối resume", async () => {
    resume.mockRejectedValue(new Error("NotAllowed"));
    const { result } = renderHook(() => useChillAudio({ suggestedTrack: "lofi" }));
    await act(async () => {
      await result.current.togglePlay();
    });
    await waitFor(() => expect(result.current.audioUnavailable).toBe(true));
    expect(result.current.isPlaying).toBe(false);
    expect(nodes.some((value) => value.start.mock.calls.length)).toBe(false);
  });
});
