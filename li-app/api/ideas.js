export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  try {
    const { focus, recentTopics = [], recentPosts = [], today } = req.body || {};

    const prompt = `You are a LinkedIn content strategist helping a Salesforce / CRM / RevOps professional build authority for Head-of or Lead roles in Revenue Operations.

Today's date: ${today || new Date().toISOString().slice(0, 10)}

Positioning and focus areas (written by the author):
${focus || "Head of Revenue Operations / CRM leader in B2B SaaS"}

Topics already in the author's backlog or recently posted (do NOT repeat these):
${recentTopics.length ? recentTopics.map(t => "- " + t).join("\n") : "- none yet"}

Openings of recent published posts (match the author's voice, avoid repetition):
${recentPosts.length ? recentPosts.map(t => "- " + t).join("\n") : "- none yet"}

Step 1: Use web search (at most 3 searches) to see what is currently being discussed this week in RevOps leadership, CRM, forecasting, Salesforce/Agentforce and AI in sales operations.
Step 2: Propose exactly 6 post ideas for NEXT week that build leadership authority: ownership, decisions, forecasting, governance, AI adoption, vendor and budget management, org design. Each idea needs one clear opinion or lesson, not a generic tip.

Rules:
- Never include company names, customer names, deal details or internal numbers. Patterns and lessons only.
- Vary tone and hook across the 6 ideas.
- tone must be one of: Thought leadership, Storytelling, Educational, Conversational, Data-driven
- hook must be one of: Bold statement, Question, Controversial take, Personal story, Stat/Data

Return ONLY a JSON array, no other text, no code fences. Each item:
{"topic":"one or two sentences the author could write a post about","why":"why this is timely or positions the author for a Head role (one sentence)","tone":"...","hook":"..."}`;

    const call = async (withSearch) => {
      const body = {
        model: "claude-sonnet-5-5",
        max_tokens: 3000,
        messages: [{ role: "user", content: prompt }]
      };
      if (withSearch) body.tools = [{ type: "web_search_20250305", name: "web_search", max_uses: 3 }];
      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": process.env.ANTHROPIC_API_KEY,
          "anthropic-version": "2023-06-01"
        },
        body: JSON.stringify(body)
      });
      return r.json();
    };

    let data = await call(true);
    let usedSearch = true;
    if (data.error) {
      // Web search may not be enabled for this API key: fall back to ideas without live trends
      data = await call(false);
      usedSearch = false;
    }
    if (data.error) return res.status(500).json({ error: data.error.message });

    const text = (data.content || []).filter(b => b.type === "text").map(b => b.text).join("");
    const start = text.indexOf("[");
    const end = text.lastIndexOf("]");
    if (start < 0 || end < 0) return res.status(500).json({ error: "Could not read ideas from the response. Try again." });
    const ideas = JSON.parse(text.slice(start, end + 1));
    res.status(200).json({ ideas, usedSearch });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
}
