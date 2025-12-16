import { GoogleGenAI, GenerateContentResponse, Modality } from "@google/genai";

// Helper to check for API key
export const checkApiKey = async (): Promise<boolean> => {
  if (process.env.API_KEY) return true;
  if ((window as any).aistudio && (window as any).aistudio.hasSelectedApiKey) {
      return await (window as any).aistudio.hasSelectedApiKey();
  }
  return false;
};

export const promptApiKey = async (): Promise<void> => {
  if ((window as any).aistudio && (window as any).aistudio.openSelectKey) {
    await (window as any).aistudio.openSelectKey();
  } else {
    alert("Please set your API_KEY in the environment or use the AI Studio selector.");
  }
};

const getAIClient = (): GoogleGenAI => {
    // Re-instantiate to ensure latest key is used
    return new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
};

// --- Text / Chat ---
export const generateChatResponse = async (
  message: string, 
  history: { role: string, parts: { text: string }[] }[]
): Promise<string> => {
  const ai = getAIClient();
  const chat = ai.chats.create({
    model: 'gemini-3-pro-preview',
    history: history,
    config: {
      thinkingConfig: { thinkingBudget: 1024 }, // Enable some thinking for better reasoning
    }
  });

  const response: GenerateContentResponse = await chat.sendMessage({ message });
  return response.text || "I couldn't generate a response.";
};

// --- Image Generation ---
export const generateImage = async (prompt: string, aspectRatio: string = "1:1", size: string = "1K"): Promise<string> => {
  const ai = getAIClient();
  // Using gemini-3-pro-image-preview for high quality
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-image-preview',
    contents: {
      parts: [{ text: prompt }],
    },
    config: {
      imageConfig: {
        aspectRatio: aspectRatio,
        imageSize: size,
      },
    },
  });

  // Extract image
  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  throw new Error("No image generated");
};

// --- Video Generation (Veo) ---
export const generateVideo = async (prompt: string): Promise<string> => {
  const ai = getAIClient();
  
  let operation = await ai.models.generateVideos({
    model: 'veo-3.1-fast-generate-preview',
    prompt: prompt,
    config: {
      numberOfVideos: 1,
      resolution: '720p',
      aspectRatio: '16:9'
    }
  });

  // Polling
  while (!operation.done) {
    await new Promise(resolve => setTimeout(resolve, 5000));
    operation = await ai.operations.getVideosOperation({ operation: operation });
  }

  const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
  if (!videoUri) throw new Error("Video generation failed");

  // Fetch with key to get blob
  const response = await fetch(`${videoUri}&key=${process.env.API_KEY}`);
  const blob = await response.blob();
  return URL.createObjectURL(blob);
};

// --- Text to Speech ---
export const generateSpeech = async (text: string): Promise<string> => {
  const ai = getAIClient();
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: 'Kore' },
        },
      },
    },
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) throw new Error("Audio generation failed");
  
  return base64Audio;
};