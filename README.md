# 📚 Brainac

**Your AI Reading Companion** — Talk to Brainac about any book. Get insights on characters, storylines, and situations — without spoilers.

![Brainac](https://img.shields.io/badge/AI-Powered-d4a574?style=for-the-badge)
![Next.js](https://img.shields.io/badge/Next.js-15-black?style=for-the-badge)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?style=for-the-badge)

## ✨ Features

- 🎤 **Voice Conversation** — Speak to Brainac and hear responses back
- 🔒 **Spoiler Protection** — Only discusses content up to your current chapter
- 🎨 **AI-Generated Images** — Visualize characters, scenes, and moments
- 📖 **Works with Any Book** — From classics to the latest releases
- 💬 **Natural Conversations** — Ask questions like you would a well-read friend

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- OpenAI API key ([Get one here](https://platform.openai.com/api-keys))

### Installation

1. **Clone the repository**

   ```bash
   git clone https://github.com/VeeDuvv/brainac.git
   cd brainac
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Configure environment variables**

   ```bash
   cp .env.example .env.local
   ```

   Edit `.env.local` and add your OpenAI API key:

   ```
   OPENAI_API_KEY=sk-your-api-key-here
   ```

4. **Start the development server**

   ```bash
   npm run dev
   ```

5. **Open your browser**

   Navigate to [http://localhost:3000](http://localhost:3000)

## 🎯 How to Use

1. **Start a Book** — Click "Start Reading a Book" and enter:

   - Book title
   - Author name
   - Your current chapter
   - Total chapters (optional)

2. **Ask Questions** — Type or speak your questions:

   - _"Who is Gatsby and what do we know about him so far?"_
   - _"Can you explain the symbolism of the green light?"_
   - _"What's the relationship between Nick and Daisy?"_
   - _"Show me what the party at Gatsby's mansion looks like"_

3. **Get Insights** — Brainac responds with:
   - Thoughtful explanations (spoiler-free!)
   - Character analysis
   - Theme discussions
   - AI-generated illustrations (when you ask to visualize something)

## 🛠️ Tech Stack

| Technology         | Purpose                         |
| ------------------ | ------------------------------- |
| **Next.js 15**     | React framework with App Router |
| **TypeScript**     | Type-safe development           |
| **Tailwind CSS**   | Styling and design              |
| **OpenAI GPT-4**   | AI conversations                |
| **OpenAI Whisper** | Voice-to-text transcription     |
| **OpenAI TTS**     | Text-to-speech responses        |
| **DALL-E 3**       | AI image generation             |

## 📁 Project Structure

```
brainac/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── chat/         # Main chat endpoint
│   │   │   ├── transcribe/   # Voice-to-text
│   │   │   └── tts/          # Text-to-speech
│   │   ├── globals.css       # Global styles
│   │   ├── layout.tsx        # Root layout
│   │   └── page.tsx          # Main page
│   └── components/
│       ├── BookSetup.tsx     # Book configuration modal
│       ├── ChatInterface.tsx # Chat UI
│       ├── Header.tsx        # App header
│       ├── MessageBubble.tsx # Message display
│       └── VoiceButton.tsx   # Voice recording
├── public/                   # Static assets
├── .env.example             # Environment template
└── README.md
```

## 🎨 Design Philosophy

Brainac features a warm, literary aesthetic inspired by cozy reading spaces:

- **Warm Color Palette** — Rich browns, warm ambers, and cream tones
- **Elegant Typography** — Cormorant Garamond for headings, Source Sans for body
- **Atmospheric Background** — Subtle gradients and textures
- **Smooth Animations** — Gentle fade-ins and micro-interactions

## 🔐 Privacy & Data

- Your conversations are not stored permanently
- Book content is processed through OpenAI's API
- Voice recordings are transcribed and immediately discarded
- No personal reading data is collected

## 📝 License

MIT License — feel free to use and modify for your own projects!

---

**Happy Reading! 📖✨**
