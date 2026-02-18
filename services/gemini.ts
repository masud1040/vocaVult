import { GoogleGenAI, Modality, Type } from "@google/genai";
import { StorageService } from "./storage";

// Helper to decode Base64 to ArrayBuffer
function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

// Global AudioContext to avoid recreation overhead (browser limit is typically 6)
let globalAudioCtx: AudioContext | null = null;

function getAudioContext() {
  if (!globalAudioCtx) {
    // Handle standard and webkit prefixed AudioContext for older mobile browsers
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (AudioContextClass) {
        // Remove hardcoded sampleRate in constructor to allow browser/OS to choose the native rate (usually 44.1kHz or 48kHz).
        // This improves compatibility on mobile devices (Android/iOS) where forcing 24kHz might fail or cause glitches.
        globalAudioCtx = new AudioContextClass();
    }
  }
  
  // Mobile Browsers (especially iOS) require resume() to be called inside a user interaction
  if (globalAudioCtx && globalAudioCtx.state === 'suspended') {
    globalAudioCtx.resume().catch(err => console.error("Failed to resume audio context:", err));
  }
  
  return globalAudioCtx;
}

// Helper to decode raw PCM audio data from Gemini
// The model returns raw 16-bit PCM at 24kHz
async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number = 24000,
  numChannels: number = 1,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  
  // We create the buffer with the SOURCE sample rate (24000).
  // The AudioContext (running at 44.1/48k) will handle resampling automatically during playback.
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

let aiInstance: GoogleGenAI | null = null;

const getAI = () => {
  // Mobile Optimization: Fail fast if offline
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
      throw new Error("No internet connection. Please check your network.");
  }

  if (!aiInstance) {
    // SECURITY: API Key must be injected via environment variables (e.g., Vercel Env Vars).
    // Do NOT hardcode keys in client-side code to avoid exposure.
    // Ensure your build process replaces process.env.API_KEY with the actual key.
    const apiKey = process.env.API_KEY;

    if (!apiKey) {
      console.error("Gemini API Key is missing. Please set API_KEY environment variable.");
      throw new Error("Service Configuration Error: API Key missing.");
    }
    
    aiInstance = new GoogleGenAI({ apiKey });
  }
  return aiInstance;
};

// Internal Helper: Fetch audio from API or return from cache
async function getOrFetchAudio(word: string): Promise<string> {
    const lower = word.toLowerCase();
    const cache = StorageService.getAudioCache();
    if (cache[lower]) return cache[lower];

    const ai = getAI();
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: word }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
          },
        },
    });
    
    const base64 = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64) throw new Error("No audio returned from Gemini");
    
    // Cache it for future use
    StorageService.setAudioCache(lower, base64);
    return base64;
}

export interface GenerateOptions {
    difficulty: string;
    theme: string;
    count: number;
}

export const GeminiService = {
  generateSentence: async (word: string): Promise<string> => {
    try {
      const ai = getAI();
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Generate a single, simple, easy-to-understand English example sentence using the word "${word}". Do not include the translation. Just the sentence.`,
      });
      return response.text?.trim() || "";
    } catch (error) {
      console.error("Gemini Text Error:", error);
      throw error; // Re-throw to handle in UI
    }
  },

  generateMeaning: async (word: string): Promise<string> => {
    try {
        const ai = getAI();
        const response = await ai.models.generateContent({
          model: 'gemini-3-flash-preview',
          contents: `What is the Bengali meaning of the English word "${word}"? Provide ONLY the Bengali meaning(s) separated by comma. Do not write any English explanation.`,
        });
        return response.text?.trim() || "";
      } catch (error) {
        console.error("Gemini Meaning Error:", error);
        throw error; // Re-throw to handle in UI
      }
  },

  generateVocabularyBatch: async (
      excludeWords: string[] = [], 
      options: GenerateOptions = { difficulty: 'Advanced (C1)', theme: 'Random', count: 10 }
    ): Promise<Array<{word: string, meaning: string, example: string}>> => {
    try {
      const ai = getAI();
      
      let themePrompt = "";
      if (options.theme === 'Random') {
        const themes = [
            "Academic & Research", "Emotions & Personality", "Business & Economics", 
            "Arts & Literature", "Science & Technology", "Nature & Environment", 
            "Social Issues", "Travel & Culture", "Abstract Concepts", "Daily Life Nuances"
        ];
        const randomTheme = themes[Math.floor(Math.random() * themes.length)];
        themePrompt = `Theme focus: ${randomTheme} (but include general words too).`;
      } else {
        themePrompt = `Theme focus: ${options.theme}.`;
      }

      // Limit exclusion list to avoid massive prompts (last 50 words - Mobile Optimization)
      const limitedExclusions = excludeWords.slice(-50).join(", ");

      const prompt = `Generate ${options.count} DISTINCT, ${options.difficulty} level English vocabulary words.
      ${themePrompt}
      ${limitedExclusions ? `IMPORTANT: Do NOT use these words: ${limitedExclusions}.` : ''}
      For each word, provide the Bengali meaning and one clear English example sentence.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                word: { type: Type.STRING },
                meaning: { type: Type.STRING, description: "Bengali meaning" },
                example: { type: Type.STRING }
              },
              required: ["word", "meaning", "example"]
            }
          }
        }
      });
      
      const jsonStr = response.text?.trim();
      if (!jsonStr) return [];
      return JSON.parse(jsonStr);
    } catch (error) {
      console.error("Gemini Batch Gen Error:", error);
      throw error;
    }
  },

  // Eagerly fetch audio when user is typing to reduce perceived latency on click
  prefetchAudio: async (word: string) => {
    if (!word) return;
    try {
        await getOrFetchAudio(word);
    } catch (e) {
        // Silently fail on prefetch; real error will appear if user clicks play and it fails then.
        console.debug("Audio prefetch failed:", e);
    }
  },

  playPronunciation: async (word: string): Promise<void> => {
    // 1. Initialize Context IMMEDIATELY (must be in the sync part of the click handler stack)
    const audioContext = getAudioContext();
    if (!audioContext) {
        console.error("AudioContext not supported");
        return;
    }

    // 2. Mobile Warm-up: Play a tiny silent buffer immediately.
    // This unlocks the audio engine on iOS even if the actual audio comes later via async fetch.
    try {
        const silentBuffer = audioContext.createBuffer(1, 1, 22050);
        const silentSource = audioContext.createBufferSource();
        silentSource.buffer = silentBuffer;
        silentSource.connect(audioContext.destination);
        silentSource.start();
    } catch(e) {
        // Ignore errors for silent warm-up
    }

    const playAudioBuffer = (buffer: AudioBuffer) => {
        const source = audioContext.createBufferSource();
        source.buffer = buffer;
        source.connect(audioContext.destination);
        source.onended = () => {
            source.disconnect(); // Clean up audio graph
        };
        source.start();
    };

    try {
        // 3. Get Audio (Cache hit or Fetch)
        const base64Audio = await getOrFetchAudio(word);

        // 4. Play
        const audioBuffer = await decodeAudioData(
            decode(base64Audio),
            audioContext
        );
        playAudioBuffer(audioBuffer);

    } catch (error) {
      console.error("Gemini Audio Error:", error);
      throw error;
    }
  }
};