
import { GoogleGenAI, Type } from "@google/genai";

const getAIClient = () => {
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

export const validateDataEntry = async (data: any) => {
  const ai = getAIClient();
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Analiza estos datos para una hoja de cálculo: ${JSON.stringify(data)}.
    Verifica si el email es válido y si el monto parece razonable. Responde solo en JSON.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          isValid: { type: Type.BOOLEAN },
          reason: { type: Type.STRING },
          confidence: { type: Type.NUMBER }
        },
        required: ["isValid", "reason"]
      }
    }
  });
  
  return JSON.parse(response.text || '{"isValid": false, "reason": "Error en IA"}');
};

export const debugGASScript = async (script: string) => {
  const ai = getAIClient();
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: `El usuario tiene un problema: Su web lee datos de Google Sheets pero no puede escribir. 
    A pesar de que el frontend dice 'Ok', los datos no se guardan.
    Analiza este código de Google Apps Script y encuentra por qué falla el 'doPost':
    
    ${script}
    
    Proporciona un análisis de errores y la versión corregida del código.`,
    config: {
      thinkingConfig: { thinkingBudget: 10000 }
    }
  });
  
  return response.text;
};
