
import { getSettings } from "@/lib/settings-service";

const API_VERSION = process.env.WHATSAPP_API_VERSION || "v21.0";

async function getConfig() {
  let s = null;

  try {
    s = await getSettings();
  } catch (err) {
    console.error("Could not read settings:", err.message);
  }

  return {
    token: s?.whatsappToken || process.env.WHATSAPP_TOKEN,
    phoneId: s?.whatsappPhoneId || process.env.WHATSAPP_PHONE_ID,
    to: String(
      s?.whatsappNumber || process.env.WHATSAPP_NUMBER || ""
    ).replace(/\D/g, ""),
  };
}

async function postMessage(cfg, recipient, payload) {
  const url = `https://graph.facebook.com/${API_VERSION}/${cfg.phoneId}/messages`;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: recipient,
      ...payload,
    }),
  });

  const responseText = await res.text();

  let data;
  try {
    data = JSON.parse(responseText);
  } catch {
    data = { rawResponse: responseText };
  }

  if (!res.ok) {
    throw new Error(
      `WhatsApp error ${res.status}: ${JSON.stringify(data)}`
    );
  }

  return data;
}

function assertBaseConfig(cfg) {
  if (!cfg.token || !cfg.phoneId) {
    throw new Error(
      "WhatsApp is not configured. Fill in the Phone ID and token in Settings."
    );
  }
}

function assertConfigured(cfg) {
  assertBaseConfig(cfg);

  if (!cfg.to) {
    throw new Error(
      "WhatsApp is not configured. Fill in the WhatsApp number in Settings."
    );
  }
}

function formatBudget(budget) {
  if (!budget) return "Not given";

  if (budget >= 10000000) {
    return `${(budget / 10000000).toFixed(2).replace(/\.00$/, "")} Crore`;
  }

  if (budget >= 100000) {
    return `${(budget / 100000).toFixed(1).replace(/\.0$/, "")} Lakh`;
  }

  return String(budget);
}

const clean = (v) =>
  String(v ?? "")
    .replace(/[\n\t\r]+/g, " ")
    .replace(/ {2,}/g, " ")
    .trim() || "N/A";

export async function sendTestMessage() {
  const cfg = await getConfig();
  assertConfigured(cfg);

  return await postMessage(cfg, cfg.to, {
    type: "template",
    template: {
      name: "hello_world",
      language: {
        code: "en_US",
      },
    },
  });
}

export async function sendHotLeadAlert(lead) {
  const cfg = await getConfig();
  assertConfigured(cfg);

  const budget = lead.budgetRange || formatBudget(lead.budget);
  const templateName = process.env.WHATSAPP_TEMPLATE_NAME;

  if (templateName) {
    return await postMessage(cfg, cfg.to, {
      type: "template",
      template: {
        name: templateName,
        language: {
          code: process.env.WHATSAPP_TEMPLATE_LANG || "en",
        },
        components: [
          {
            type: "body",
            parameters: [
              { type: "text", text: clean(lead.name) },
              { type: "text", text: clean(budget) },
              { type: "text", text: clean(lead.aiScore) },
              { type: "text", text: clean(lead.phone) },
            ],
          },
        ],
      },
    });
  }

  const body = [
    "🔥 HOT LEAD",
    "",
    `Name: ${lead.name}`,
    `Phone: ${lead.phone}`,
    `Budget: ${budget}`,
    `City: ${lead.city || "Not given"}`,
    `Score: ${lead.aiScore}`,
    "",
    `Summary: ${lead.aiSummary}`,
    "",
    `Next step: ${lead.aiRecommendation}`,
  ].join("\n");

  return await postMessage(cfg, cfg.to, {
    type: "text",
    text: { body },
  });
}

export async function sendFollowUpReminder(followUp) {
  const cfg = await getConfig();
  assertBaseConfig(cfg);

  const agent = followUp.agent;
  const recipient = String(agent?.phone || "").replace(/\D/g, "");

  if (!agent) {
    throw new Error("This follow-up has no assigned agent.");
  }

  if (!recipient || !/^\d{8,15}$/.test(recipient)) {
    throw new Error(
      `Agent ${agent.name || ""} does not have a valid international WhatsApp number.`
    );
  }

  if (!followUp.lead) {
    throw new Error("Customer information is missing from this follow-up.");
  }

  const dueAt = new Date(followUp.dueAt);

  if (Number.isNaN(dueAt.getTime())) {
    throw new Error("The follow-up has an invalid meeting date or time.");
  }

  const date = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Karachi",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(dueAt);

  const time = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Karachi",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(dueAt);

  return await postMessage(cfg, recipient, {
    type: "template",
    template: {
      name: "followup_meeting_reminder",
      language: {
        code: "en_US",
      },
      components: [
        {
          type: "body",
          parameters: [
            { type: "text", text: clean(agent.name) },
            { type: "text", text: clean(followUp.lead.name) },
            { type: "text", text: clean(followUp.title) },
            { type: "text", text: date },
            { type: "text", text: time },
          ],
        },
      ],
    },
  });
}
