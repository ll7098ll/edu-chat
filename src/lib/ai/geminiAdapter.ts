import { getAI, GEMINI_MODEL, DEFAULT_GENERATE_CONFIG } from "../ai";
import type { AIEngineAdapter, GenerateStreamParams, GenerateJSONParams } from "./aiAdapter";

export class GeminiAdapter implements AIEngineAdapter {
  /** 스트리밍 콘텐츠 생성 */
  async generateStream({ systemPrompt, contents, onChunk }: GenerateStreamParams): Promise<{ fullText: string }> {
    const ai = getAI();
    const config = { ...DEFAULT_GENERATE_CONFIG, systemInstruction: systemPrompt };

    const response = await ai.models.generateContentStream({
      model: GEMINI_MODEL,
      config,
      contents: contents.map((c) => ({
        role: c.role,
        parts: c.parts.map((p) => {
          if (p.inlineData) {
            return {
              inlineData: {
                data: p.inlineData.data,
                mimeType: p.inlineData.mimeType,
              },
            };
          }
          return { text: p.text };
        }),
      })),
    });

    let fullText = "";
    for await (const chunk of response) {
      if (chunk.text) {
        fullText += chunk.text;
        onChunk(chunk.text);
      }
    }

    return { fullText };
  }

  /** JSON 전용 일괄 콘텐츠 생성 */
  async generateContentJSON({ systemPrompt, userPrompt }: GenerateJSONParams): Promise<string> {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      config: {
        responseMimeType: "application/json",
      },
      contents: [
        {
          role: "user",
          parts: [{ text: systemPrompt + "\n\n" + userPrompt }],
        },
      ],
    });

    return response.text?.trim() ?? "";
  }
}
