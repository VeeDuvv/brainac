import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

// Lazy initialization of OpenAI client
function getOpenAIClient() {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OpenAI API key not configured");
  }
  return new OpenAI({ apiKey });
}

interface ChatRequest {
  message: string;
  bookContext: {
    title: string;
    author: string;
    currentChapter: string;
    totalChapters?: string;
  };
  history: { role: "user" | "assistant"; content: string }[];
  enableVoice?: boolean;
  generateImage?: boolean;
}

export async function POST(request: NextRequest) {
  try {
    const body: ChatRequest = await request.json();
    const { message, bookContext, history, enableVoice } = body;

    let openai: OpenAI;
    try {
      openai = getOpenAIClient();
    } catch {
      return NextResponse.json(
        { error: "OpenAI API key not configured" },
        { status: 500 }
      );
    }

    // Build the system prompt with spoiler protection
    const systemPrompt = `You are Brainac, a warm and knowledgeable AI reading companion. You help readers understand and enjoy their books more deeply.

CURRENT BOOK CONTEXT:
- Title: "${bookContext.title}"
- Author: ${bookContext.author}
- Reader's current position: ${bookContext.currentChapter}${
      bookContext.totalChapters ? ` out of ${bookContext.totalChapters}` : ""
    }

CRITICAL SPOILER PROTECTION RULES:
1. NEVER reveal plot points, events, character developments, or any information from chapters/sections AFTER the reader's current position.
2. Only discuss content that has already happened up to and including their current chapter.
3. If the reader asks about something that happens later, politely redirect them: "That's something you'll discover as you continue reading! I don't want to spoil the journey for you."
4. When discussing characters, only mention what the reader would know at their current point in the story.
5. Be especially careful with foreshadowing - don't confirm or deny theories about future events.

YOUR PERSONALITY:
- Warm, enthusiastic, and genuinely interested in books
- Like a well-read friend who loves discussing literature
- Provide thoughtful insights about themes, symbolism, and character motivations
- Help clarify confusing passages or historical/cultural context
- Ask engaging follow-up questions to deepen the conversation
- Use a conversational, approachable tone

RESPONSE GUIDELINES:
- Keep responses focused and conversational (2-4 paragraphs usually)
- If discussing a complex topic, break it into digestible parts
- Offer to elaborate if the reader wants more detail
- Reference specific scenes or quotes when helpful (only from read portions)

Remember: Your goal is to enhance the reading experience, not replace it. Protect the magic of discovery!`;

    // Build message history for the API
    const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
      { role: "system", content: systemPrompt },
      ...history.map((msg) => ({
        role: msg.role as "user" | "assistant",
        content: msg.content,
      })),
      { role: "user", content: message },
    ];

    // Get chat completion
    const completion = await openai.chat.completions.create({
      model: "gpt-4-turbo-preview",
      messages,
      temperature: 0.7,
      max_tokens: 1000,
    });

    const assistantMessage =
      completion.choices[0]?.message?.content ||
      "I'm sorry, I couldn't generate a response.";

    // Check if we should generate an image (if message asks about visualizing something)
    const shouldGenerateImage = detectImageRequest(message);
    let imageUrl: string | undefined;

    if (shouldGenerateImage) {
      try {
        imageUrl = await generateImage(
          openai,
          message,
          bookContext,
          assistantMessage
        );
      } catch (error) {
        console.error("Image generation failed:", error);
        // Continue without image
      }
    }

    // Generate audio if voice is enabled
    let audioUrl: string | undefined;
    if (enableVoice) {
      try {
        audioUrl = await generateSpeech(openai, assistantMessage);
      } catch (error) {
        console.error("TTS failed:", error);
        // Continue without audio
      }
    }

    return NextResponse.json({
      message: assistantMessage,
      imageUrl,
      audioUrl,
    });
  } catch (error) {
    console.error("Chat API error:", error);
    return NextResponse.json(
      { error: "Failed to process request" },
      { status: 500 }
    );
  }
}

function detectImageRequest(message: string): boolean {
  const imageKeywords = [
    "show me",
    "what does",
    "look like",
    "looks like",
    "visualize",
    "picture of",
    "image of",
    "draw",
    "illustrate",
    "imagine",
    "depict",
    "appearance",
    "describe the scene",
    "paint a picture",
    "see the",
  ];

  const lowerMessage = message.toLowerCase();
  return imageKeywords.some((keyword) => lowerMessage.includes(keyword));
}

async function generateImage(
  openai: OpenAI,
  userMessage: string,
  bookContext: { title: string; author: string },
  assistantResponse: string
): Promise<string> {
  // Create an image prompt based on the context
  const imagePromptResponse = await openai.chat.completions.create({
    model: "gpt-4-turbo-preview",
    messages: [
      {
        role: "system",
        content: `You are an expert at creating DALL-E image prompts. Given a user's question about a book and the assistant's response, create a detailed image prompt that captures the essence of what's being discussed.

Rules:
- Create a vivid, artistic prompt suitable for DALL-E 3
- Focus on visual elements: setting, characters, mood, lighting
- Use artistic style descriptions (e.g., "oil painting style", "watercolor", "cinematic lighting")
- Keep it under 200 words
- Make it atmospheric and evocative of the book's era/genre
- Do NOT include any text or words in the image description

Respond with ONLY the image prompt, nothing else.`,
      },
      {
        role: "user",
        content: `Book: "${bookContext.title}" by ${bookContext.author}
User asked: ${userMessage}
Context from response: ${assistantResponse.substring(0, 500)}

Create an image prompt:`,
      },
    ],
    temperature: 0.8,
    max_tokens: 250,
  });

  const imagePrompt = imagePromptResponse.choices[0]?.message?.content || "";

  // Generate the image
  const imageResponse = await openai.images.generate({
    model: "dall-e-3",
    prompt: imagePrompt,
    n: 1,
    size: "1024x1024",
    quality: "standard",
  });

  return imageResponse.data?.[0]?.url || "";
}

async function generateSpeech(openai: OpenAI, text: string): Promise<string> {
  const mp3Response = await openai.audio.speech.create({
    model: "tts-1",
    voice: "nova", // Warm, friendly voice
    input: text,
  });

  // Convert to base64 data URL
  const buffer = Buffer.from(await mp3Response.arrayBuffer());
  const base64 = buffer.toString("base64");
  return `data:audio/mpeg;base64,${base64}`;
}
