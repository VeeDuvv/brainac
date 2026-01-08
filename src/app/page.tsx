"use client";

import { useState, useRef, useEffect } from "react";
import { BookSetup } from "@/components/BookSetup";
import { ChatInterface } from "@/components/ChatInterface";
import { Header } from "@/components/Header";

export interface BookContext {
  title: string;
  author: string;
  currentChapter: string;
  totalChapters?: string;
}

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  imageUrl?: string;
  timestamp: Date;
}

export default function Home() {
  const [bookContext, setBookContext] = useState<BookContext | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isSetupOpen, setIsSetupOpen] = useState(false);

  const handleBookSetup = (book: BookContext) => {
    setBookContext(book);
    setIsSetupOpen(false);
    
    // Welcome message from Brainac
    const welcomeMessage: Message = {
      id: crypto.randomUUID(),
      role: "assistant",
      content: `Wonderful! I'm now your companion for "${book.title}" by ${book.author}. You're on ${book.currentChapter}${book.totalChapters ? ` of ${book.totalChapters}` : ''}. Ask me anything about the characters, plot, or situations you've encountered so far — I'll be careful not to spoil what's ahead. What would you like to know?`,
      timestamp: new Date(),
    };
    setMessages([welcomeMessage]);
  };

  const handleNewMessage = (message: Message) => {
    setMessages((prev) => [...prev, message]);
  };

  const handleClearChat = () => {
    setMessages([]);
    setBookContext(null);
  };

  return (
    <div className="h-screen flex flex-col bg-[var(--background)] bg-texture page-texture relative overflow-hidden">
      <Header 
        bookContext={bookContext} 
        onSetupClick={() => setIsSetupOpen(true)}
        onClearChat={handleClearChat}
      />
      
      <main className="flex-1 flex flex-col overflow-hidden">
        {!bookContext ? (
          <div className="flex-1 flex items-center justify-center p-6">
            <div className="text-center max-w-lg animate-fade-in">
              <div className="mb-8">
                <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-br from-[var(--accent)] to-[var(--accent-deep)] flex items-center justify-center shadow-lg">
                  <svg className="w-12 h-12 text-[var(--background)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                </div>
                <h1 className="text-4xl md:text-5xl font-serif font-semibold text-[var(--foreground)] mb-4" style={{ fontFamily: 'var(--font-display)' }}>
                  Welcome to Brainac
                </h1>
                <p className="text-lg text-[var(--foreground-muted)] leading-relaxed">
                  Your AI reading companion. I help you understand characters, situations, and storylines — without spoiling what's ahead.
                </p>
              </div>
              
              <button
                onClick={() => setIsSetupOpen(true)}
                className="group inline-flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-[var(--accent)] to-[var(--accent-deep)] text-[var(--background)] font-medium rounded-full hover:shadow-lg hover:shadow-[var(--accent)]/20 transition-all duration-300 hover:scale-105"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                Start Reading a Book
              </button>
              
              <div className="mt-12 grid grid-cols-3 gap-6 text-center">
                <div className="p-4">
                  <div className="w-10 h-10 mx-auto mb-3 rounded-full bg-[var(--surface)] flex items-center justify-center">
                    <svg className="w-5 h-5 text-[var(--accent)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  </div>
                  <p className="text-sm text-[var(--foreground-muted)]">Understand<br/>Characters</p>
                </div>
                <div className="p-4">
                  <div className="w-10 h-10 mx-auto mb-3 rounded-full bg-[var(--surface)] flex items-center justify-center">
                    <svg className="w-5 h-5 text-[var(--accent)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                    </svg>
                  </div>
                  <p className="text-sm text-[var(--foreground-muted)]">Spoiler<br/>Protection</p>
                </div>
                <div className="p-4">
                  <div className="w-10 h-10 mx-auto mb-3 rounded-full bg-[var(--surface)] flex items-center justify-center">
                    <svg className="w-5 h-5 text-[var(--accent)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                    </svg>
                  </div>
                  <p className="text-sm text-[var(--foreground-muted)]">Voice<br/>Conversation</p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <ChatInterface
            bookContext={bookContext}
            messages={messages}
            onNewMessage={handleNewMessage}
          />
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
