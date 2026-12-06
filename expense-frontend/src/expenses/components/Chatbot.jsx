import { Fragment, useEffect, useRef, useState } from "react";
import { useAskGemini } from "../../customHooks/useChatbotApi";
import { useApp } from "../../context/AppContext";

const WELCOME_MESSAGE =
  "Hi! I'm your Gemini AI assistant. Ask me anything about budgeting, saving tips, or managing your expenses.";

const QUICK_PROMPTS = [
  "Tips to cut monthly expenses",
  "How to build a 50/30/20 budget?",
  "Ways to save on food & fuel",
];

function formatTimestamp(date = new Date()) {
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function renderFormattedLine(line, lineKey) {
  const parts = line.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return (
    <Fragment key={lineKey}>
      {parts.map((part, idx) => {
        if (part.startsWith("`") && part.endsWith("`") && part.length >= 2) {
          return <code key={idx}>{part.slice(1, -1)}</code>;
        }
        if (part.startsWith("**") && part.endsWith("**") && part.length >= 4) {
          return <strong key={idx}>{part.slice(2, -2)}</strong>;
        }
        return <Fragment key={idx}>{part}</Fragment>;
      })}
    </Fragment>
  );
}

function FormattedBotMessage({ text }) {
  const lines = String(text || "").split("\n");
  return (
    <>
      {lines.map((line, index) => (
        <Fragment key={index}>
          {renderFormattedLine(line, index)}
          {index < lines.length - 1 && <br />}
        </Fragment>
      ))}
    </>
  );
}

function createInitialMessages() {
  return [
    {
      id: "welcome",
      role: "bot",
      text: WELCOME_MESSAGE,
      time: formatTimestamp(),
      isError: false,
    },
  ];
}

export function ChatbotToggleButton() {
  const { chatOpen, setChatOpen } = useApp();

  return (
    <button
      type="button"
      className={`floating-bot-btn${chatOpen ? " is-open" : ""}`}
      id="chatbotToggleBtn"
      aria-label="Open AI Assistant"
      aria-expanded={chatOpen}
      aria-controls="chatbotWindow"
      title="Ask AI Assistant"
      onClick={() => setChatOpen((prev) => !prev)}
    >
      <i
        className={`bi ${chatOpen ? "bi-x-lg" : "bi-robot"}`}
        id="chatbotToggleIcon"
      />
    </button>
  );
}

export function Chatbot() {
  const { chatOpen, setChatOpen, chatbotResetKey } = useApp();
  const { askAssistant, loading: isWaitingForReply } = useAskGemini();

  const [messages, setMessages] = useState(createInitialMessages);
  const [showSuggestions, setShowSuggestions] = useState(true);
  const [input, setInput] = useState("");

  const messagesRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    setMessages(createInitialMessages());
    setShowSuggestions(true);
    setInput("");
    if (inputRef.current) {
      inputRef.current.style.height = "auto";
    }
  }, [chatbotResetKey]);

  useEffect(() => {
    if (messagesRef.current) {
      messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
    }
  }, [messages, isWaitingForReply, chatOpen]);

  useEffect(() => {
    if (chatOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [chatOpen]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && chatOpen) {
        setChatOpen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [chatOpen, setChatOpen]);

  const submitPrompt = async (rawPrompt) => {
    const prompt = String(rawPrompt || "").trim();
    if (!prompt || isWaitingForReply) return;

    setShowSuggestions(false);
    setInput("");
    if (inputRef.current) {
      inputRef.current.style.height = "auto";
    }

    const userMsg = {
      id: `user_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      role: "user",
      text: prompt,
      time: formatTimestamp(),
      isError: false,
    };
    setMessages((prev) => [...prev, userMsg]);

    try {
      const data = await askAssistant(prompt);
      if (data?.success === false) {
        throw new Error(
          data?.error || data?.message || "Failed to generate a response.",
        );
      }

      const rawReply =
        data?.reply ?? data?.message ?? data?.text ?? data?.data ?? "";
      const reply =
        typeof rawReply === "string" && rawReply.trim()
          ? rawReply.trim()
          : "I received an empty response. Please try asking again.";

      setMessages((prev) => [
        ...prev,
        {
          id: `bot_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          role: "bot",
          text: reply,
          time: formatTimestamp(),
          isError: false,
        },
      ]);
    } catch (error) {
      console.error("Failed to get Gemini reply:", error);
      const errorMessage =
        error?.response?.data?.error ||
        error?.response?.data?.message ||
        error?.message ||
        "Unable to reach the AI assistant. Please try again.";

      setMessages((prev) => [
        ...prev,
        {
          id: `bot_err_${Date.now()}`,
          role: "bot",
          text: errorMessage,
          time: formatTimestamp(),
          isError: true,
        },
      ]);
    } finally {
      if (chatOpen && inputRef.current) {
        inputRef.current.focus();
      }
    }
  };

  const handleClear = () => {
    if (isWaitingForReply) return;
    setMessages(createInitialMessages());
    setShowSuggestions(true);
    if (inputRef.current) {
      inputRef.current.focus();
    }
  };

  const handleInputChange = (e) => {
    setInput(e.target.value);
    if (inputRef.current) {
      inputRef.current.style.height = "auto";
      inputRef.current.style.height = `${Math.min(inputRef.current.scrollHeight, 96)}px`;
    }
  };

  const handleInputKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submitPrompt(input);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    submitPrompt(input);
  };

  if (!chatOpen) return null;

  return (
    <section
      id="chatbotWindow"
      className="chatbot-window"
      role="dialog"
      aria-label="Gemini AI Assistant"
      aria-hidden={!chatOpen}
    >
      <div className="chatbot-header">
        <div className="chatbot-header-info">
          <div className="chatbot-header-avatar">
            <i className="bi bi-robot" />
            <span className="chatbot-status-dot" aria-hidden="true" />
          </div>
          <div>
            <h6 className="chatbot-title mb-0">AI Assistant</h6>
            <small className="chatbot-subtitle">Powered by Gemini</small>
          </div>
        </div>

        <div className="chatbot-header-actions">
          <button
            type="button"
            className="chatbot-header-btn"
            id="chatbotClearBtn"
            aria-label="Clear conversation"
            title="Clear conversation"
            onClick={handleClear}
          >
            <i className="bi bi-trash3" />
          </button>
          <button
            type="button"
            className="chatbot-header-btn"
            id="chatbotCloseBtn"
            aria-label="Close AI Assistant"
            title="Close"
            onClick={() => setChatOpen(false)}
          >
            <i className="bi bi-x-lg" />
          </button>
        </div>
      </div>

      <div
        ref={messagesRef}
        className="chatbot-messages"
        id="chatbotMessages"
        aria-live="polite"
      >
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`chatbot-msg-row chatbot-msg-${msg.role}`}
          >
            {msg.role === "bot" && (
              <div className="chatbot-msg-avatar">
                <i className="bi bi-robot" />
              </div>
            )}

            <div className="chatbot-msg-content">
              <div
                className={`chatbot-bubble${msg.isError ? " is-error" : ""}`}
              >
                {msg.role === "bot" && !msg.isError ? (
                  <FormattedBotMessage text={msg.text} />
                ) : (
                  msg.text
                )}
              </div>
              <span className="chatbot-msg-time">{msg.time}</span>
            </div>
          </div>
        ))}

        {showSuggestions && (
          <div className="chatbot-suggestions" id="chatbotSuggestions">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                className="chatbot-suggestion-btn"
                onClick={() => submitPrompt(prompt)}
              >
                {prompt}
              </button>
            ))}
          </div>
        )}

        {isWaitingForReply && (
          <div
            className="chatbot-msg-row chatbot-msg-bot"
            id="chatbotTypingIndicator"
          >
            <div className="chatbot-msg-avatar">
              <i className="bi bi-robot" />
            </div>
            <div className="chatbot-msg-content">
              <div
                className="chatbot-bubble chatbot-typing"
                aria-label="Gemini is typing"
              >
                <span />
                <span />
                <span />
              </div>
            </div>
          </div>
        )}
      </div>

      <form
        className="chatbot-input-form"
        id="chatbotForm"
        onSubmit={handleSubmit}
      >
        <textarea
          ref={inputRef}
          id="chatbotInput"
          className="chatbot-input"
          rows={1}
          placeholder="Ask Gemini anything..."
          aria-label="Chat prompt"
          value={input}
          onChange={handleInputChange}
          onKeyDown={handleInputKeyDown}
          required
        />
        <button
          type="submit"
          id="chatbotSendBtn"
          className="chatbot-send-btn"
          aria-label="Send message"
          disabled={isWaitingForReply}
        >
          <i className="bi bi-send-fill" />
        </button>
      </form>
    </section>
  );
}
