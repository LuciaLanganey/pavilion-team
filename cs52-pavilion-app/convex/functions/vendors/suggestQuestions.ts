import { v } from "convex/values";
import { action, internalMutation, internalQuery } from "../../_generated/server";
import { internal } from "../../_generated/api";
import { nodeEnv } from "../../lib/nodeEnv";

// ── Cache lookup ───────────────────────────────────────────────────────────────

export const getCachedQuestions = internalQuery({
  args: { vendorKey: v.string() },
  returns: v.union(
    v.object({
      _id: v.id("suggestedQuestions"),
      _creationTime: v.number(),
      vendorKey: v.string(),
      questions: v.array(v.string()),
      generatedAt: v.number(),
    }),
    v.null(),
  ),
  handler: async (ctx, { vendorKey }) => {
    return ctx.db
      .query("suggestedQuestions")
      .withIndex("by_vendorKey", (q) => q.eq("vendorKey", vendorKey))
      .unique();
  },
});

// ── Cache write ────────────────────────────────────────────────────────────────

export const saveQuestions = internalMutation({
  args: { vendorKey: v.string(), questions: v.array(v.string()) },
  returns: v.null(),
  handler: async (ctx, { vendorKey, questions }) => {
    const existing = await ctx.db
      .query("suggestedQuestions")
      .withIndex("by_vendorKey", (q) => q.eq("vendorKey", vendorKey))
      .unique();
    if (existing) {
      await ctx.db.patch(existing._id, { questions, generatedAt: Date.now() });
    } else {
      await ctx.db.insert("suggestedQuestions", {
        vendorKey,
        questions,
        generatedAt: Date.now(),
      });
    }
    return null;
  },
});

// ── Public action: return cached questions or call Gemini ──────────────────────

export const getOrGenerateSuggestedQuestions = action({
  args: {
    vendorKey: v.string(),
    vendorName: v.string(),
    description: v.string(),
    categories: v.array(v.string()),
  },
  returns: v.array(v.string()),
  handler: async (ctx, { vendorKey, vendorName, description, categories }): Promise<string[]> => {
    // Return cached result immediately if available
    const cached: { questions: string[] } | null = await ctx.runQuery(
      internal.functions.vendors.suggestQuestions.getCachedQuestions,
      { vendorKey },
    );
    if (cached) return cached.questions;

    const apiKey = nodeEnv("OPENROUTER_API_KEY");
    if (!apiKey) throw new Error("OPENROUTER_API_KEY environment variable not set");

    const prompt = `You are helping a public procurement buyer prepare to message vendor "${vendorName}".

Vendor description: ${description}
Service categories: ${categories.join(", ")}

Generate exactly 4 concise, practical questions a procurement buyer would ask this vendor. Requirements:
- Specific to their products or services
- Focus on procurement concerns: pricing, lead times, bulk discounts, contracts, compliance, or delivery
- Each question must be under 15 words
- Start with a capital letter and end with a question mark

Return ONLY a valid JSON array of 4 strings. No markdown, no explanation, no other text.
Example: ["Do you offer volume discounts for annual contracts?", "What is your typical lead time for large orders?", "Are you certified for government procurement programs?", "Can you provide itemized pricing for our budget review?"]`;

    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
        "HTTP-Referer": "https://pavilion.app",
        "X-Title": "Pavilion Procurement",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.5,
        max_tokens: 400,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`OpenRouter API error ${response.status}: ${errText.slice(0, 200)}`);
    }

    const data = await response.json() as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const rawText = data.choices?.[0]?.message?.content ?? "";

    // Extract the JSON array, handling any surrounding markdown code fences
    const jsonMatch = rawText.match(/\[[\s\S]*?\]/);
    if (!jsonMatch) throw new Error("Gemini returned no parseable JSON array");

    const questions: unknown = JSON.parse(jsonMatch[0]);
    if (!Array.isArray(questions) || questions.length === 0) {
      throw new Error("Gemini returned empty or invalid questions array");
    }

    const finalQuestions = questions.slice(0, 5).map(String);

    await ctx.runMutation(
      internal.functions.vendors.suggestQuestions.saveQuestions,
      { vendorKey, questions: finalQuestions },
    );

    return finalQuestions;
  },
});
