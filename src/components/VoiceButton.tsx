"use client";

import { useRef, useCallback, useState } from "react";

interface VoiceButtonProps {
  onTranscript: (transcript: string) => void;
  isRecording: boolean;
  setIsRecording: (isRecording: boolean) => void;
  disabled?: boolean;
}

// Get supported audio mime type
function getSupportedMimeType(): string {
  const types = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
    "audio/wav",
  ];

  for (const type of types) {
    if (MediaRecorder.isTypeSupported(type)) {
      return type;
    }
  }
  return "audio/webm"; // fallback
}

export function VoiceButton({
  onTranscript,
  isRecording,
  setIsRecording,
  disabled,
}: VoiceButtonProps) {
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = getSupportedMimeType();

      const mediaRecorder = new MediaRecorder(stream, { mimeType });

      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(chunksRef.current, { type: mimeType });
        stream.getTracks().forEach((track) => track.stop());

        if (audioBlob.size === 0) {
          console.error("No audio data recorded");
          return;
        }

        setIsProcessing(true);

        // Send to transcription API
        const formData = new FormData();
        // Use appropriate extension based on mimeType
        const extension = mimeType.includes("webm")
          ? "webm"
          : mimeType.includes("mp4")
          ? "mp4"
          : mimeType.includes("ogg")
          ? "ogg"
          : "wav";
        formData.append("audio", audioBlob, `recording.${extension}`);

        try {
          const response = await fetch("/api/transcribe", {
            method: "POST",
            body: formData,
          });

          if (response.ok) {
            const data = await response.json();
            console.log("Transcription result:", data);
            if (data.transcript && data.transcript.trim()) {
              onTranscript(data.transcript);
            } else {
              console.warn("Empty transcript received");
            }
          } else {
            const errorData = await response.json();
            console.error("Transcription failed:", errorData);
          }
        } catch (error) {
          console.error("Transcription error:", error);
        } finally {
          setIsProcessing(false);
        }
      };

      // Request data every second to ensure we capture audio
      mediaRecorder.start(1000);
      setIsRecording(true);
    } catch (error) {
      console.error("Failed to start recording:", error);
      alert(
        "Could not access microphone. Please check your browser permissions and ensure you're using HTTPS or localhost."
      );
    }
  }, [onTranscript, setIsRecording]);

  const stopRecording = useCallback(() => {
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  }, [setIsRecording]);

  const handleClick = () => {
    if (disabled || isProcessing) return;

    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={disabled || isProcessing}
      className={`p-2 rounded-xl transition-all duration-200 ${
        isRecording
          ? "bg-red-500/20 text-red-400 animate-pulse-glow"
          : isProcessing
          ? "bg-[var(--accent)]/20 text-[var(--accent)]"
          : "hover:bg-[var(--surface-elevated)] text-[var(--foreground-muted)] hover:text-[var(--accent)]"
      } disabled:opacity-50 disabled:cursor-not-allowed`}
      title={
        isRecording
          ? "Click to stop recording"
          : isProcessing
          ? "Processing your voice..."
          : "Click to start voice input"
      }
    >
      {isRecording ? (
        <div className="voice-wave">
          <span></span>
          <span></span>
          <span></span>
          <span></span>
          <span></span>
        </div>
      ) : isProcessing ? (
        <svg
          className="w-5 h-5 animate-spin"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
          />
        </svg>
      ) : (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"
          />
        </svg>
      )}
    </button>
  );
}
