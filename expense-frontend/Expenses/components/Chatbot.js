import { askGemini } from "../../api.js";

const WELCOME_MESSAGE =
  "Hi! I'm your Gemini AI assistant. Ask me anything about budgeting, saving tips, or managing your expenses.";

const QUICK_PROMPTS = [
  "Tips to cut monthly expenses",
  "How to build a 50/30/20 budget?",
  "Ways to save on food & fuel",
];

let isWaitingForReply = false;

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatBotMessage(text) {
  let safe = escapeHtml(text);
  safe = safe.replace(/`([^`]+)`/g, "<code>$1</code>");
  safe = safe.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  safe = safe.replace(/\n/g, "<br>");
  return safe;
}

function formatTimestamp(date = new Date()) {
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function renderSuggestionChips() {
  const buttons = QUICK_PROMPTS.map(
    (prompt) =>
      `<button type="button" class="chatbot-suggestion-btn" data-prompt="${escapeHtml(prompt)}">${escapeHtml(prompt)}</button>`,
  ).join("");

  return `<div class="chatbot-suggestions" id="chatbotSuggestions">${buttons}</div>`;
}

function createMessageElement({ role, text, isError = false }) {
  const row = document.createElement("div");
  row.className = `chatbot-msg-row chatbot-msg-${role}`;

  if (role === "bot") {
    const avatar = document.createElement("div");
    avatar.className = "chatbot-msg-avatar";
    avatar.innerHTML = '<i class="bi bi-robot"></i>';
    row.appendChild(avatar);
  }

  const content = document.createElement("div");
  content.className = "chatbot-msg-content";

  const bubble = document.createElement("div");
  bubble.className = `chatbot-bubble${isError ? " is-error" : ""}`;
  if (role === "bot" && !isError) {
    bubble.innerHTML = formatBotMessage(text);
  } else {
    bubble.textContent = text;
  }

  const time = document.createElement("span");
  time.className = "chatbot-msg-time";
  time.textContent = formatTimestamp();

  content.appendChild(bubble);
  content.appendChild(time);
  row.appendChild(content);

  return row;
}

function createTypingIndicator() {
  const row = document.createElement("div");
  row.className = "chatbot-msg-row chatbot-msg-bot";
  row.id = "chatbotTypingIndicator";

  row.innerHTML = `
    <div class="chatbot-msg-avatar">
      <i class="bi bi-robot"></i>
    </div>
    <div class="chatbot-msg-content">
      <div class="chatbot-bubble chatbot-typing" aria-label="Gemini is typing">
        <span></span><span></span><span></span>
      </div>
    </div>
  `;

  return row;
}

function scrollToBottom(container) {
  if (!container) return;
  container.scrollTop = container.scrollHeight;
}

function renderInitialMessages(messagesEl) {
  if (!messagesEl) return;
  messagesEl.innerHTML = "";
  messagesEl.appendChild(
    createMessageElement({ role: "bot", text: WELCOME_MESSAGE }),
  );
  messagesEl.insertAdjacentHTML("beforeend", renderSuggestionChips());
}

export function ChatbotToggleButton() {
  return `
    <button
      type="button"
      class="floating-bot-btn"
      id="chatbotToggleBtn"
      aria-label="Open AI Assistant"
      aria-expanded="false"
      aria-controls="chatbotWindow"
      title="Ask AI Assistant"
    >
      <i class="bi bi-robot" id="chatbotToggleIcon"></i>
    </button>
  `;
}

export function Chatbot() {
  return `
    <!-- AI CHATBOT WIDGET -->
    <section
      id="chatbotWindow"
      class="chatbot-window d-none"
      role="dialog"
      aria-label="Gemini AI Assistant"
      aria-hidden="true"
    >
      <div class="chatbot-header">
        <div class="chatbot-header-info">
          <div class="chatbot-header-avatar">
            <i class="bi bi-robot"></i>
            <span class="chatbot-status-dot" aria-hidden="true"></span>
          </div>
          <div>
            <h6 class="chatbot-title mb-0">AI Assistant</h6>
            <small class="chatbot-subtitle">Powered by Gemini</small>
          </div>
        </div>

        <div class="chatbot-header-actions">
          <button
            type="button"
            class="chatbot-header-btn"
            id="chatbotClearBtn"
            aria-label="Clear conversation"
            title="Clear conversation"
          >
            <i class="bi bi-trash3"></i>
          </button>
          <button
            type="button"
            class="chatbot-header-btn"
            id="chatbotCloseBtn"
            aria-label="Close AI Assistant"
            title="Close"
          >
            <i class="bi bi-x-lg"></i>
          </button>
        </div>
      </div>

      <div class="chatbot-messages" id="chatbotMessages" aria-live="polite">
        <!-- Rendered dynamically -->
      </div>

      <form class="chatbot-input-form" id="chatbotForm">
        <textarea
          id="chatbotInput"
          class="chatbot-input"
          rows="1"
          placeholder="Ask Gemini anything..."
          aria-label="Chat prompt"
          required
        ></textarea>
        <button
          type="submit"
          id="chatbotSendBtn"
          class="chatbot-send-btn"
          aria-label="Send message"
        >
          <i class="bi bi-send-fill"></i>
        </button>
      </form>
    </section>
  `;
}

function setChatOpen(isOpen) {
  const chatWindow = document.getElementById("chatbotWindow");
  const toggleBtn = document.getElementById("chatbotToggleBtn");
  const toggleIcon = document.getElementById("chatbotToggleIcon");
  const inputEl = document.getElementById("chatbotInput");
  const messagesEl = document.getElementById("chatbotMessages");

  if (!chatWindow || !toggleBtn) return;

  chatWindow.classList.toggle("d-none", !isOpen);
  chatWindow.setAttribute("aria-hidden", String(!isOpen));
  toggleBtn.setAttribute("aria-expanded", String(isOpen));
  toggleBtn.classList.toggle("is-open", isOpen);

  if (toggleIcon) {
    toggleIcon.className = isOpen ? "bi bi-x-lg" : "bi bi-robot";
  }

  if (isOpen) {
    scrollToBottom(messagesEl);
    if (inputEl) inputEl.focus();
  }
}

export function resetChatbot() {
  isWaitingForReply = false;
  const messagesEl = document.getElementById("chatbotMessages");
  const inputEl = document.getElementById("chatbotInput");
  const sendBtn = document.getElementById("chatbotSendBtn");

  if (inputEl) {
    inputEl.value = "";
    inputEl.style.height = "auto";
  }
  if (sendBtn) {
    sendBtn.disabled = false;
  }

  renderInitialMessages(messagesEl);
  setChatOpen(false);
}

export function initChatbot() {
  const toggleBtn = document.getElementById("chatbotToggleBtn");
  const closeBtn = document.getElementById("chatbotCloseBtn");
  const clearBtn = document.getElementById("chatbotClearBtn");
  const form = document.getElementById("chatbotForm");
  const inputEl = document.getElementById("chatbotInput");
  const sendBtn = document.getElementById("chatbotSendBtn");
  const messagesEl = document.getElementById("chatbotMessages");
  const chatWindow = document.getElementById("chatbotWindow");

  if (!toggleBtn || !form || !inputEl || !messagesEl || !chatWindow) return;

  renderInitialMessages(messagesEl);

  const submitPrompt = async (rawPrompt) => {
    const prompt = String(rawPrompt || "").trim();
    if (!prompt || isWaitingForReply) return;

    const suggestionsEl = document.getElementById("chatbotSuggestions");
    if (suggestionsEl) {
      suggestionsEl.remove();
    }

    messagesEl.appendChild(createMessageElement({ role: "user", text: prompt }));
    inputEl.value = "";
    inputEl.style.height = "auto";

    isWaitingForReply = true;
    sendBtn.disabled = true;

    const typingEl = createTypingIndicator();
    messagesEl.appendChild(typingEl);
    scrollToBottom(messagesEl);

    try {
      const data = await askGemini(prompt);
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

          console.log('replyyyyyy', reply);

      typingEl.remove();
      messagesEl.appendChild(createMessageElement({ role: "bot", text: reply }));
    } catch (error) {
      console.error("Failed to get Gemini reply:", error);
      typingEl.remove();

      const errorMessage =
        error?.response?.data?.error ||
        error?.response?.data?.message ||
        error?.message ||
        "Unable to reach the AI assistant. Please try again.";

      messagesEl.appendChild(
        createMessageElement({
          role: "bot",
          text: errorMessage,
          isError: true,
        }),
      );
    } finally {
      isWaitingForReply = false;
      sendBtn.disabled = false;
      scrollToBottom(messagesEl);
      if (!chatWindow.classList.contains("d-none")) {
        inputEl.focus();
      }
    }
  };

  toggleBtn.addEventListener("click", () => {
    const isCurrentlyOpen = !chatWindow.classList.contains("d-none");
    setChatOpen(!isCurrentlyOpen);
  });

  if (closeBtn) {
    closeBtn.addEventListener("click", () => setChatOpen(false));
  }

  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      if (isWaitingForReply) return;
      renderInitialMessages(messagesEl);
      inputEl.focus();
    });
  }

  messagesEl.addEventListener("click", (e) => {
    const suggestionBtn = e.target.closest(".chatbot-suggestion-btn");
    if (!suggestionBtn) return;
    const prompt = suggestionBtn.dataset.prompt;
    if (prompt) {
      submitPrompt(prompt);
    }
  });

  inputEl.addEventListener("input", () => {
    inputEl.style.height = "auto";
    inputEl.style.height = `${Math.min(inputEl.scrollHeight, 96)}px`;
  });

  inputEl.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      form.requestSubmit();
    }
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    submitPrompt(inputEl.value);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !chatWindow.classList.contains("d-none")) {
      setChatOpen(false);
    }
  });
}
