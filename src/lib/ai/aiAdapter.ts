export interface ChatMessagePart {
  text?: string;
  inlineData?: {
    data: string;
    mimeType: string;
  };
}

export interface ChatMessage {
  role: "user" | "model";
  parts: ChatMessagePart[];
}

export interface GenerateStreamParams {
  systemPrompt: string;
  contents: ChatMessage[];
  onChunk: (text: string) => void;
}

export interface GenerateJSONParams {
  systemPrompt: string;
  userPrompt: string;
}

/**
 * AI Engine Adapter Interface
 * 
 * 특정 AI SDK 종속성을 제거하여 확장성과 테스트 가능성을 확보합니다.
 */
export interface AIEngineAdapter {
  /** 스트리밍 콘텐츠 생성 */
  generateStream(params: GenerateStreamParams): Promise<{ fullText: string }>;

  /** JSON 전용 일괄(Non-streaming) 콘텐츠 생성 */
  generateContentJSON(params: GenerateJSONParams): Promise<string>;
}
