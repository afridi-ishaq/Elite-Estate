
"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bot,
  Send,
  Sparkles,
  X,
  MapPin,
  Bed,
  Bath,
  CheckCircle2,
} from "lucide-react";

const GREETING = {
  role: "assistant",
  greeting: true,
  content:
    "Hello! I'm the Elite Estates AI assistant. Tell me what you're looking for: city, budget, or property type. I'll help you find matching listings.",
};

const SUGGESTIONS = [
  "3 bedroom house in Islamabad under 5 Crore",
  "Commercial space in Lahore",
  "Plot in Peshawar",
  "I want to talk to an agent",
];

function formatPKR(value) {
  const number = Number(value);

  if (!Number.isFinite(number) || number <= 0) {
    return "Price on request";
  }

  if (number >= 1e7) {
    return `PKR ${(number / 1e7).toFixed(2)} Crore`;
  }

  if (number >= 1e5) {
    return `PKR ${(number / 1e5).toFixed(2)} Lakh`;
  }

  return `PKR ${number.toLocaleString("en-PK")}`;
}

function PropertyCard({ property }) {
  return (
    <Link
      href={`/properties/${property.id}`}
      className="flex w-52 shrink-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white text-slate-900 shadow-sm transition hover:shadow-md"
    >
      <div className="relative h-24 w-full bg-slate-100">
        {property.image && (
          <Image
            src={property.image}
            alt={property.title || "Property"}
            fill
            sizes="208px"
            className="object-cover"
          />
        )}
      </div>

      <div className="space-y-1.5 p-3">
        <p className="truncate text-sm font-bold">
          {property.title}
        </p>

        <p className="flex items-center gap-1 text-xs text-slate-500">
          <MapPin size={12} />
          {property.city}
        </p>

        <p className="text-sm font-bold text-[#0F4C5C]">
          {formatPKR(property.price)}
        </p>

        <div className="flex items-center gap-3 text-xs text-slate-600">
          {property.bedrooms > 0 && (
            <span className="flex items-center gap-1">
              <Bed size={12} />
              {property.bedrooms}
            </span>
          )}

          {property.bathrooms > 0 && (
            <span className="flex items-center gap-1">
              <Bath size={12} />
              {property.bathrooms}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

export default function FloatingAIAssistant() {
  const pathname = usePathname();

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([GREETING]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [leadSaved, setLeadSaved] = useState(false);

  const scrollRef = useRef(null);
  const inputRef = useRef(null);

  // Hide the floating assistant on admin pages.
  const isAdminPage = pathname?.startsWith("/admin");

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop =
        scrollRef.current.scrollHeight;
    }
  }, [messages, loading, open]);

  useEffect(() => {
    if (!open) return;

    function handleEscape(event) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 150);

      return () => clearTimeout(timer);
    }
  }, [open]);

  async function send(text) {
    const content = text.trim();

    if (!content || loading) return;

    const userMessage = {
      role: "user",
      content,
    };

    const nextMessages = [...messages, userMessage];

    setMessages(nextMessages);
    setInput("");
    setLoading(true);

    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages: nextMessages
            .filter((message) => !message.greeting)
            .map(({ role, content }) => ({
              role,
              content,
            })),
          leadSaved,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Something went wrong."
        );
      }

      if (data.leadSaved) {
        setLeadSaved(true);
      }

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: data.reply,
          properties: data.properties || [],
          leadSaved: data.leadSaved,
        },
      ]);
    } catch (error) {
      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content:
            error.message ||
            "Sorry, something went wrong. Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  if (isAdminPage) return null;

  const showSuggestions = messages.length === 1;

  return (
    <div className="fixed bottom-5 right-5 z-[90] flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
      {open && (
        <section
          aria-label="Elite Estates AI chat"
          className="flex h-[min(620px,calc(100dvh-110px))] w-[min(390px,calc(100vw-32px))] flex-col overflow-hidden rounded-2xl border border-[#D9C7A7]/60 bg-white shadow-2xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between bg-gradient-to-r from-[#0A3641] to-[#0F4C5C] px-4 py-4 text-white">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-[#E0B554]">
                <Bot size={22} />
              </div>

              <div>
                <p className="text-sm font-bold">
                  Elite Estates Assistant
                </p>

                <p className="flex items-center gap-1.5 text-xs text-white/75">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  Online · AI Property Advisor
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close assistant"
              className="rounded-lg p-2 text-white/80 transition hover:bg-white/10 hover:text-white"
            >
              <X size={20} />
            </button>
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            className="flex-1 space-y-4 overflow-y-auto bg-[#F8F7F4] px-3 py-4"
            aria-live="polite"
            aria-relevant="additions"
          >
            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex flex-col ${
                  message.role === "user"
                    ? "items-end"
                    : "items-start"
                }`}
              >
                <div
                  className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                    message.role === "user"
                      ? "rounded-br-sm bg-[#0F4C5C] text-white"
                      : "rounded-bl-sm border border-slate-100 bg-white text-slate-800 shadow-sm"
                  }`}
                >
                  {message.content}
                </div>

                {message.properties?.length > 0 && (
                  <div className="mt-2 flex max-w-full gap-2 overflow-x-auto pb-2">
                    {message.properties.map((property) => (
                      <PropertyCard
                        key={property.id}
                        property={property}
                      />
                    ))}
                  </div>
                )}

                {message.leadSaved && (
                  <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                    <CheckCircle2 size={14} />
                    Request sent. An agent will contact you soon.
                  </p>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex items-start">
                <div className="flex items-center gap-1 rounded-2xl bg-white px-4 py-3 shadow-sm">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-[#0F4C5C] [animation-delay:-0.3s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-[#0F4C5C] [animation-delay:-0.15s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-[#0F4C5C]" />
                </div>
              </div>
            )}
          </div>

          {/* Suggestions */}
          {showSuggestions && (
            <div className="flex flex-wrap gap-2 border-t border-slate-100 bg-white px-3 py-3">
              {SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  disabled={loading}
                  onClick={() => send(suggestion)}
                  className="rounded-full border border-[#D9C7A7] px-3 py-1.5 text-left text-xs text-[#0F4C5C] transition hover:bg-[#F8F7F4] disabled:opacity-50"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <form
            onSubmit={(event) => {
              event.preventDefault();
              send(input);
            }}
            className="flex items-center gap-2 border-t border-slate-200 bg-white p-3"
          >
            <label htmlFor="floating-ai-input" className="sr-only">
              Message the AI assistant
            </label>

            <input
              id="floating-ai-input"
              ref={inputRef}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              maxLength={500}
              placeholder="Ask about properties..."
              className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none focus:border-[#0F4C5C] focus:ring-2 focus:ring-[#0F4C5C]/15"
            />

            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#C89B3C] text-white transition hover:bg-[#B58A2F] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send size={18} />
            </button>
          </form>

          <div className="bg-white px-3 pb-2 text-center text-[10px] text-slate-400">
            AI suggestions are a guide. An agent confirms availability and prices.
          </div>
        </section>
      )}

      {/* Floating button */}
      <button
        type="button"
        onClick={() => setOpen((previous) => !previous)}
        aria-label={
          open ? "Close AI assistant" : "Open AI assistant"
        }
        aria-expanded={open}
        className="group relative flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#D9C7A7] bg-[#0F4C5C] text-white shadow-xl transition duration-300 hover:scale-105 hover:bg-[#0A3641] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C89B3C]"
      >
        {open ? (
          <X size={24} />
        ) : (
          <>
            <Bot size={25} />
            <Sparkles
              size={13}
              className="absolute right-2 top-2 text-[#E0B554]"
            />
          </>
        )}

        {!open && (
          <span className="absolute -top-1 -right-1 h-3.5 w-3.5 rounded-full border-2 border-white bg-emerald-400" />
        )}
      </button>

      {!open && (
        <span className="absolute bottom-[68px] right-0 whitespace-nowrap rounded-lg bg-[#0F4C5C] px-3 py-2 text-xs font-semibold text-white opacity-0 shadow-lg transition group-hover:opacity-100">
          Chat with our AI assistant
        </span>
      )}
    </div>
  );
}
