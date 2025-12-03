import { GoogleGenAI, Type } from "@google/genai";
import { Asset } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export const parseHoldingsImage = async (base64Image: string): Promise<Partial<Asset>[]> => {
  if (!process.env.API_KEY) {
    console.warn("API Key missing for Gemini");
    alert("API Key is missing. Please check your configuration.");
    return [];
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          role: "user",
          parts: [
            {
              text: "Analyze this image of a stock portfolio or spreadsheet. Extract the stock symbol, quantity held, and average purchase price (avgPrice). Return ONLY a JSON array. If the company name is visible but not symbol, infer the symbol."
            },
            {
              inlineData: {
                mimeType: "image/png",
                data: base64Image
              }
            }
          ]
        }
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              symbol: { type: Type.STRING },
              quantity: { type: Type.NUMBER },
              avgPrice: { type: Type.NUMBER },
              name: { type: Type.STRING }
            }
          }
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text);
    }
    return [];
  } catch (error) {
    console.error("Gemini Image Parse Error:", error);
    alert("Failed to analyze image. Please try again with a clearer image.");
    return [];
  }
};

export const generateMarketScenario = async (assets: Asset[], scenarioPrompt: string): Promise<string> => {
  if (!process.env.API_KEY) return "AI Service Unavailable (Missing Key)";
  if (assets.length === 0) return "분석할 자산이 없습니다. 포트폴리오를 먼저 구성해주세요.";

  const portfolioSummary = assets.map(a => `${a.symbol}: ${a.quantity} shares @ $${a.avgPrice}`).join(', ');

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: `
        Act as a senior Wall Street quantitative analyst.
        My Portfolio: [${portfolioSummary}]
        
        Scenario to Analyze: "${scenarioPrompt}"
        
        Provide a concise, professional risk assessment and projected impact in Korean.
        Focus on specific sector vulnerabilities and hedging opportunities.
        Format the output with Markdown for headers and bullet points.
      `,
      config: {
        thinkingConfig: { thinkingBudget: 2048 }
      }
    });

    return response.text || "분석을 완료할 수 없습니다.";
  } catch (error) {
    console.error("Gemini Scenario Error:", error);
    return "시스템 오류로 인해 분석을 생성할 수 없습니다. 잠시 후 다시 시도해주세요.";
  }
};