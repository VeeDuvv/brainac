"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { BookSetup } from "@/components/BookSetup";

export interface BookContext {
  title: string;
  author: string;
  currentChapter: string;
  totalChapters?: string;
}

interface ConversationTurn {
  userText: string;
  assistantText: string;
  imageUrl?: string;
}

export default function Home() {
  const [bookContext, setBookContext] = useState<BookContext | null>(null);
  const [isSetupOpen, setIsSetupOpen] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [currentTurn, setCurrentTurn] = useState<ConversationTurn | null>(null);
  const [conversationHistory, setConversationHistory] = useState<
    { role: "user" | "assistant"; content: string }[]
  >([]);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Use refs to access current state values in callbacks
  const bookContextRef = useRef<BookContext | null>(null);
  const conversationHistoryRef = useRef<
    { role: "user" | "assistant"; content: string }[]
  >([]);

  // Keep refs in sync with state
  useEffect(() => {
    bookContextRef.current = bookContext;
  }, [bookContext]);

  useEffect(() => {
    conversationHistoryRef.current = conversationHistory;
  }, [conversationHistory]);

  // Get supported audio mime type
  const getSupportedMimeType = (): string => {
    const types = [
      "audio/webm;codecs=opus",
      "audio/webm",
      "audio/mp4",
      "audio/ogg;codecs=opus",
    ];
    for (const type of types) {
      if (MediaRecorder.isTypeSupported(type)) {
        return type;
      }
    }
    return "audio/webm";
  };

  const handleBookSetup = (book: BookContext) => {
    setBookContext(book);
    setIsSetupOpen(false);
    setConversationHistory([]);
    setCurrentTurn(null);
  };

  const startRecording = useCallback(async () => {
    try {
      // Stop any playing audio
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
        setIsSpeaking(false);
      }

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

        await processVoiceInput(audioBlob, mimeType);
      };

      mediaRecorder.start(1000);
      setIsRecording(true);
    } catch (error) {
      console.error("Failed to start recording:", error);
      alert(
        "Could not access microphone. Please check your browser permissions."
      );
    }
  }, []);

  const stopRecording = useCallback(() => {
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  }, []);

  const processVoiceInput = async (audioBlob: Blob, mimeType: string) => {
    setIsProcessing(true);

    try {
      // Step 1: Transcribe audio
      const formData = new FormData();
      const extension = mimeType.includes("webm")
        ? "webm"
        : mimeType.includes("mp4")
        ? "mp4"
        : "ogg";
      formData.append("audio", audioBlob, `recording.${extension}`);

      const transcribeResponse = await fetch("/api/transcribe", {
        method: "POST",
        body: formData,
      });

      if (!transcribeResponse.ok) {
        throw new Error("Transcription failed");
      }

      const { transcript } = await transcribeResponse.json();

      if (!transcript || !transcript.trim()) {
        setIsProcessing(false);
        return;
      }

      // Update current turn with user's message
      setCurrentTurn({
        userText: transcript,
        assistantText: "",
        imageUrl: undefined,
      });

      // Step 2: Get AI response with voice
      const chatResponse = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: transcript,
          bookContext: bookContextRef.current,
          history: conversationHistoryRef.current,
          enableVoice: true,
        }),
      });

      if (!chatResponse.ok) {
        throw new Error("Chat request failed");
      }

      const { message, audioUrl, imageUrl } = await chatResponse.json();

      // Update conversation history
      setConversationHistory((prev) => [
        ...prev,
        { role: "user", content: transcript },
        { role: "assistant", content: message },
      ]);

      // Update current turn
      setCurrentTurn({
        userText: transcript,
        assistantText: message,
        imageUrl,
      });

      // Play audio response
      if (audioUrl) {
        setIsSpeaking(true);
        const audio = new Audio(audioUrl);
        audioRef.current = audio;
        audio.onended = () => {
          setIsSpeaking(false);
          audioRef.current = null;
        };
        audio.onerror = () => {
          setIsSpeaking(false);
          audioRef.current = null;
        };
        audio.play().catch(() => setIsSpeaking(false));
      }
    } catch (error) {
      console.error("Voice processing error:", error);
      setCurrentTurn({
        userText: currentTurn?.userText || "",
        assistantText:
          "I'm sorry, I had trouble understanding. Please try again.",
        imageUrl: undefined,
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleMicrophoneClick = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  const handleClearConversation = () => {
    setConversationHistory([]);
    setCurrentTurn(null);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setIsSpeaking(false);
  };

  return (
    <div className="h-screen flex flex-col bg-[var(--background)] bg-texture page-texture relative overflow-hidden">
      {/* Header */}
      <header className="flex-shrink-0 border-b border-[var(--border)] bg-[var(--background)]/80 backdrop-blur-sm">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[var(--accent)] to-[var(--accent-deep)] flex items-center justify-center">
              <svg
                className="w-5 h-5 text-[var(--background)]"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                />
              </svg>
            </div>
            <div>
              <h1
                className="text-lg font-serif font-semibold text-[var(--foreground)]"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Brainac
              </h1>
              {bookContext && (
                <p className="text-xs text-[var(--foreground-muted)] truncate max-w-[200px] md:max-w-none">
                  {bookContext.title} · {bookContext.currentChapter}
                </p>
              )}
            </div>
          </div>

          {bookContext && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsSetupOpen(true)}
                className="p-2 rounded-lg hover:bg-[var(--surface)] transition-colors group"
                title="Change book or progress"
              >
                <svg
                  className="w-5 h-5 text-[var(--foreground-muted)] group-hover:text-[var(--accent)]"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                </svg>
              </button>
              <button
                onClick={handleClearConversation}
                className="p-2 rounded-lg hover:bg-[var(--surface)] transition-colors group"
                title="Clear conversation"
              >
                <svg
                  className="w-5 h-5 text-[var(--foreground-muted)] group-hover:text-red-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                  />
                </svg>
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-6">
        {!bookContext ? (
          // Welcome Screen
          <div className="min-h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto animate-fade-in">
            <div className="mb-8">
              <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-br from-[var(--accent)] to-[var(--accent-deep)] flex items-center justify-center shadow-lg">
                <svg
                  className="w-12 h-12 text-[var(--background)]"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                  />
                </svg>
              </div>
              <h1
                className="text-4xl md:text-5xl font-serif font-semibold text-[var(--foreground)] mb-4"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Welcome to Brainac
              </h1>
              <p className="text-lg text-[var(--foreground-muted)] leading-relaxed">
                Your voice-powered reading companion. Just speak, and I'll help
                you understand your book — without spoilers.
              </p>
            </div>

            <button
              onClick={() => setIsSetupOpen(true)}
              className="group inline-flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-[var(--accent)] to-[var(--accent-deep)] text-[var(--background)] font-medium rounded-full hover:shadow-lg hover:shadow-[var(--accent)]/20 transition-all duration-300 hover:scale-105"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                />
              </svg>
              Start Reading a Book
            </button>
          </div>
        ) : (
          // Voice Interface
          <div className="flex flex-col items-center w-full max-w-2xl mx-auto min-h-full">
            {/* Current Conversation Display */}
            {currentTurn && (
              <div className="w-full mb-8 space-y-4 animate-fade-in flex-shrink-0">
                {/* User's message */}
                <div className="text-center">
                  <p className="text-sm text-[var(--foreground-muted)] mb-1">
                    You said:
                  </p>
                  <p className="text-[var(--foreground)] text-lg">
                    "{currentTurn.userText}"
                  </p>
                </div>

                {/* Brainac's response */}
                {currentTurn.assistantText && (
                  <div className="bg-[var(--surface)] rounded-2xl p-6 border border-[var(--border)]">
                    <p className="text-[var(--foreground)] leading-relaxed whitespace-pre-wrap">
                      {currentTurn.assistantText}
                    </p>

                    {/* AI Generated Image */}
                    {currentTurn.imageUrl && (
                      <div className="mt-4 rounded-xl overflow-hidden border border-[var(--border)]">
                        <img
                          src={currentTurn.imageUrl}
                          alt="AI generated illustration"
                          className="w-full max-w-md mx-auto"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Big Microphone Button */}
            <div className="flex flex-col items-center flex-1 justify-center py-8">
              <button
                onClick={handleMicrophoneClick}
                disabled={isProcessing}
                className={`w-32 h-32 rounded-full flex items-center justify-center transition-all duration-300 ${
                  isRecording
                    ? "bg-red-500 animate-pulse-glow scale-110"
                    : isProcessing
                    ? "bg-[var(--accent)]/50 cursor-wait"
                    : isSpeaking
                    ? "bg-[var(--accent)] animate-pulse"
                    : "bg-gradient-to-br from-[var(--accent)] to-[var(--accent-deep)] hover:scale-105 hover:shadow-lg hover:shadow-[var(--accent)]/30"
                } disabled:cursor-not-allowed`}
              >
                {isRecording ? (
                  // Recording - show waves
                  <div className="flex items-center gap-1">
                    {[...Array(5)].map((_, i) => (
                      <div
                        key={i}
                        className="w-2 bg-white rounded-full animate-wave"
                        style={{
                          height: "24px",
                          animationDelay: `${i * 0.1}s`,
                        }}
                      />
                    ))}
                  </div>
                ) : isProcessing ? (
                  // Processing - show spinner
                  <svg
                    className="w-12 h-12 text-[var(--background)] animate-spin"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                    />
                  </svg>
                ) : isSpeaking ? (
                  // Speaking - show sound waves
                  <svg
                    className="w-12 h-12 text-[var(--background)]"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"
                    />
                  </svg>
                ) : (
                  // Idle - show microphone
                  <svg
                    className="w-12 h-12 text-[var(--background)]"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"
                    />
                  </svg>
                )}
              </button>

              {/* Status Text */}
              <p className="mt-6 text-[var(--foreground-muted)] text-center">
                {isRecording
                  ? "Listening... Tap to stop"
                  : isProcessing
                  ? "Thinking..."
                  : isSpeaking
                  ? "Brainac is speaking..."
                  : "Tap to speak"}
              </p>
            </div>
          </div>
        )}
      </main>

      {/* Book Setup Modal */}
      {isSetupOpen && (
        <BookSetup
          onSubmit={handleBookSetup}
          onClose={() => setIsSetupOpen(false)}
          initialBook={bookContext}
        />
      )}
    </div>
  );
}
