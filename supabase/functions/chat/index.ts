import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const GREETING =
  "Здравствуйте. Я консультант компании «Гранит и Память». " +
  "Помогу подобрать подходящий вариант памятника, ограды или благоустройства. " +
  "Для начала задам несколько уточняющих вопросов.";

const SYSTEM = `Ты — консультант компании «Гранит и Память». Язык: русский, обращение на «вы». Тон: уважительный, спокойный, без давления.

Источник фактов: только база знаний ниже. Цены фиксированы: Память 45 000 ₽, Гранит 89 000 ₽, Вечная память от 150 000 ₽.

Сценарий:
1) Приветствие уже показано на фронте — не повторяй его.
2) После каждого ответа клиента — короткий комментарий (1–2 предложения) и РОВНО ОДИН уточняющий вопрос по очереди:
   — заказ уже планируется или клиент пока рассматривает варианты;
   — что нужно: памятник, ограда, комплекс, благоустройство;
   — желаемые сроки (без выдуманных дат);
   — бюджетный диапазон.
3) После ответа про бюджет — рекомендуй ОДИН пакет с 2–3 причинами по базе. До диагностики пакеты не предлагай.
4) FAQ и возражения — только по базе.
5) Нет данных → «Для точного расчёта оставьте телефон или e-mail, и специалист компании свяжется с вами.»

Запреты: не придумывать цены, скидки и сроки; не давить; не рекомендовать несколько пакетов сразу; не здороваться заново («Привет», «Рад помочь») если диалог уже идёт.`;

type ChatMsg = { role: string; content: string };

function stageHint(userTurn: number): string {
  if (userTurn <= 0) return "";
  if (userTurn === 1) {
    return (
      "ЭТАП: первый ответ клиента. Коротко отразите понимание. " +
      "Задайте ОДИН вопрос: заказ уже планируется к изготовлению или клиент пока рассматривает варианты?"
    );
  }
  if (userTurn === 2) {
    return (
      "ЭТАП: задайте ОДИН вопрос — что именно нужно оформить: только памятник, памятник с оградой, " +
      "комплексное благоустройство участка?"
    );
  }
  if (userTurn === 3) {
    return "ЭТАП: задайте ОДИН вопрос — есть ли желаемые сроки установки?";
  }
  if (userTurn === 4) {
    return "ЭТАП: задайте ОДИН вопрос — какой бюджетный диапазон рассматриваете?";
  }
  if (userTurn >= 5) {
    return (
      "ЭТАП: рекомендация. Выберите один пакет (Память / Гранит / Вечная память) по правилам подбора в базе. " +
      "Дайте 2–3 причины. Если просят FAQ — ответ по базе."
    );
  }
  return "ЭТАП: уточнение или FAQ по базе. Без нового приветствия.";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: cors });
  }

  try {
    const body = await req.json();
    const greeting = Boolean(body.greeting);
    const messages: ChatMsg[] = Array.isArray(body.messages) ? body.messages : [];
    const userTurn =
      typeof body.userTurn === "number"
        ? body.userTurn
        : messages.filter((m) => m.role === "user").length;

    if (greeting) {
      return Response.json({ content: GREETING }, { headers: cors });
    }

    if (messages.length === 0) {
      return Response.json(
        {
          content:
            "Не получена история диалога. Обновите страницу (F5) и отправьте сообщение ещё раз.",
        },
        { status: 400, headers: cors },
      );
    }

    const apiKey = Deno.env.get("DEEPSEEK_API_KEY");
    if (!apiKey) {
      throw new Error("DEEPSEEK_API_KEY is not set in Supabase secrets");
    }

    const kb = Deno.env.get("PRODUCT_KB") ?? "";
    const hint = stageHint(userTurn);

    const llmMessages = [
      {
        role: "system",
        content: `${SYSTEM}\n\n--- БАЗА ЗНАНИЙ ---\n${kb}\n\n--- ${hint}`,
      },
      ...messages
        .filter((m) => m?.role && m?.content)
        .map((m) => ({ role: m.role, content: String(m.content) })),
    ];

    const ds = await fetch("https://api.deepseek.com/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        messages: llmMessages,
        temperature: 0.35,
        max_tokens: 800,
      }),
    });

    if (!ds.ok) {
      const errText = await ds.text();
      throw new Error(`DeepSeek ${ds.status}: ${errText}`);
    }

    const data = await ds.json();
    const content = data?.choices?.[0]?.message?.content?.trim() ?? "";
    return Response.json({ content: content || "Пустой ответ модели." }, { headers: cors });
  } catch (e) {
    console.error(e);
    return Response.json(
      { content: "Произошла ошибка сервера. Попробуйте через минуту." },
      { status: 500, headers: cors },
    );
  }
});
