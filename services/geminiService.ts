
import { GoogleGenAI } from "@google/genai";
import { SearchFilters, BusinessLead } from "../types";

export const searchBusinesses = async (filters: SearchFilters): Promise<{ leads: BusinessLead[], sources: any[] }> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const modelName = 'gemini-3-flash-preview';

  // Handle common city name variations (like Bangalore/Bengaluru)
  const cityQuery = filters.city.toLowerCase() === 'bengaluru' ? 'Bengaluru (Bangalore)' : filters.city;

  const prompt = `
    Find business leads for "${filters.keyword}" physically located in "${cityQuery}, ${filters.state}, ${filters.country}".
    
    STRICT FILTRATION RULES:
    1. STATUS: ONLY return businesses that are CURRENTLY OPERATIONAL. DO NOT return businesses marked as "Permanently Closed" or "Temporarily Closed".
    2. RATING: Focus on highly-rated businesses. Identify the average Google Maps rating for each.
    
    INSTRUCTIONS:
    - Search Google Maps and Google Business Profiles (GMB) for real, active businesses.
    - Ensure the listed physical address is within "${filters.city}".
    - For each business, extract: Name, Address, Phone, Website, Rating (number), and Email (from website if available).
    
    CRITERIA:
    - Include Website: ${filters.hasWebsite}
    - Include Phone: ${filters.hasPhone}
    - Include Email: ${filters.hasEmail}

    OUTPUT:
    Return a JSON array of objects (max 20) in a markdown code block. 
    Format: [{"name": "...", "email": "...", "phone": "...", "website": "...", "address": "...", "rating": 4.5, "isClosed": false}]
  `;

  try {
    const response = await ai.models.generateContent({
      model: modelName,
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        maxOutputTokens: 4000,
        temperature: 0.1, 
      }
    });

    const text = response.text || "";
    let leadsRaw: any[] = [];
    
    try {
      const jsonMatch = text.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        leadsRaw = JSON.parse(jsonMatch[0]);
      } else {
        leadsRaw = JSON.parse(text);
      }
    } catch (parseError) {
      const cleaned = text.replace(/```json|```/g, '').trim();
      try {
        leadsRaw = JSON.parse(cleaned);
      } catch (e) {
        console.error("JSON parse failed", e);
        leadsRaw = [];
      }
    }
    
    const leads: BusinessLead[] = (Array.isArray(leadsRaw) ? leadsRaw : []).map((item: any, index: number) => ({
      name: item.name || "Unknown",
      email: item.email || null,
      phone: item.phone || null,
      website: item.website || null,
      address: item.address || "No address provided",
      rating: typeof item.rating === 'number' ? item.rating : undefined,
      isClosed: !!item.isClosed,
      id: `lead-${index}-${Date.now()}`
    }));

    const sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];

    return { leads, sources };
  } catch (error: any) {
    console.error("Gemini Search Error:", error);
    throw error;
  }
};
