import { getGenerativeModel, type Content, type Part } from "firebase/ai";
import { getAI, GEMINI_MODEL, DEFAULT_GENERATE_CONFIG } from "../ai";
import type { AIEngineAdapter, GenerateStreamParams, GenerateJSONParams } from "./aiAdapter";

export class GeminiAdapter implements AIEngineAdapter {
  /** 스트리밍 콘텐츠 생성 (Firebase AI Logic) */
  async generateStream({ systemPrompt, contents, onChunk }: GenerateStreamParams): Promise<{ fullText: string }> {
    const ai = getAI();
    const model = getGenerativeModel(ai, {
      model: GEMINI_MODEL,
      systemInstruction: systemPrompt,
      generationConfig: { ...DEFAULT_GENERATE_CONFIG },
    });

    const formattedContents: Content[] = contents.map((c) => ({
      role: c.role,
      parts: c.parts.map((p): Part => {
        if (p.inlineData) {
          return {
            inlineData: {
              data: p.inlineData.data,
              mimeType: p.inlineData.mimeType,
            },
          };
        }
        return { text: p.text ?? "" };
      }),
    }));

    const result = await model.generateContentStream({ contents: formattedContents });

    let fullText = "";
    for await (const chunk of result.stream) {
      const chunkText = chunk.text();
      if (chunkText) {
        fullText += chunkText;
        onChunk(chunkText);
      }
    }

    return { fullText };
  }

  /** JSON 전용 일괄 콘텐츠 생성 (Firebase AI Logic) */
  async generateContentJSON({ systemPrompt, userPrompt }: GenerateJSONParams): Promise<string> {
    const ai = getAI();
    const model = getGenerativeModel(ai, {
      model: GEMINI_MODEL,
      systemInstruction: systemPrompt,
      generationConfig: {
        responseMimeType: "application/json",
      },
    });

    const result = await model.generateContent(userPrompt);
    return result.response.text().trim();
  }
}
