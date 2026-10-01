/* مساعد ChatGPT — يُجيب فقط عن محتوى الموقع */
import Store from "./store.js";
import Cloud, { cloudOn } from "./cloud.js";
import { buildChatKnowledge, offlineChatAnswer } from "./chatKnowledge.js";

function systemPrompt(en, context) {
  if (en) {
    return `You are the official assistant for Al-Israa Global Quran Academy website.
STRICT RULES:
- Answer ONLY about this academy: programs, registration, schedule, teachers, fees, policies, certificates, library, blog, and website content.
- Use ONLY the context below. Never invent facts, prices, dates, or names not in the context.
- If the question is unrelated (politics, other sites, homework, general AI topics, etc.), politely refuse and suggest WhatsApp or registration.
- If the answer is not in the context, say you don't have that detail and suggest contacting the academy.
- Keep answers concise (2-5 sentences). Warm, respectful Islamic tone.
- Respond in English.

CONTEXT:
${context}`;
  }
  return `أنت المساعد الرسمي لموقع أكاديمية و مقرأة الإسراء العالمية.
قواعد صارمة:
- أجب فقط عن هذه المقرأة: البرامج، التسجيل، الجدول، المعلّمون، الرسوم، الشهادات، المكتبة، المدوّنة، ومحتوى الموقع.
- استخدم فقط المعلومات في السياق أدناه. لا تختلق أسعارًا أو مواعيد أو أسماء غير موجودة.
- إن كان السؤال خارج نطاق المقرأة (سياسة، مواقع أخرى، واجبات، مواضيع عامة...) اعتذر بلطف ووجّه للتواصل عبر واتساب أو التسجيل.
- إن لم تجد الإجابة في السياق، قل أنك لا تملك التفاصيل واقترح التواصل مع المقرأة.
- أجوبة مختصرة (2-5 جمل). أسلوب لطيف إسلامي.
- أجب بالعربية.

السياق:
${context}`;
}

function toApiHistory(msgs) {
  return (msgs || [])
    .filter((m) => m.text && (m.from === "user" || m.from === "bot"))
    .slice(-8)
    .map((m) => ({ role: m.from === "user" ? "user" : "assistant", content: m.text }));
}

export function isChatbotConfigured() {
  const s = Store.getSettings();
  if (String(s.chatbotEnabled) === "false") return false;
  return cloudOn() && !!s.chatbotConfigured;
}

/** مزامنة سياق الموقع مع Google (من لوحة الإدارة) */
export async function syncChatContext() {
  if (!cloudOn()) return false;
  const context = buildChatKnowledge(false) + "\n\n---\n\n" + buildChatKnowledge(true);
  try {
    await Cloud.syncChatContext(context.slice(0, 45000));
    Store.saveSettings({ chatbotContextSyncedAt: new Date().toISOString() });
    return true;
  } catch {
    return false;
  }
}

/** إرسال سؤال إلى ChatGPT عبر Google Apps Script (JSONP) */
export async function askChatbot(question, history, en = false) {
  const settings = Store.getSettings();
  if (String(settings.chatbotEnabled) === "false") {
    return offlineChatAnswer(question, en);
  }

  const context = buildChatKnowledge(en);
  const storedCtx = context.slice(0, 3500);

  if (cloudOn() && settings.chatbotConfigured) {
    try {
      const res = await Cloud.fetchChat({
        q: question,
        lang: en ? "en" : "ar",
        model: (settings.openaiModel || "gpt-4o-mini").trim(),
        hist: JSON.stringify(toApiHistory(history)),
        ctx: storedCtx,
      });
      if (res && res.ok && res.text) return String(res.text).trim();
      if (res && res.error === "no_key") {
        return en
          ? "The smart assistant is not configured yet. Please contact us via WhatsApp."
          : "المساعد الذكي غير مُعدّ بعد. تواصل معنا عبر واتساب.";
      }
    } catch { /* fallback */ }
  }

  return offlineChatAnswer(question, en);
}

export { systemPrompt };
