const chatBox = document.getElementById("chatBox");
const input = document.getElementById("message");

/* =========================
   Mode (Scholarships / Courses)
========================= */

let currentMode = localStorage.getItem("scholarAI_mode") || "scholarship";

let chatHistories = {
    scholarship: [],
    courses: []
};

function storageKeyFor(mode) {
    return "scholarAI_chat_" + mode;
}

function setMode(mode) {

    currentMode = mode;

    localStorage.setItem("scholarAI_mode", mode);

    document.querySelectorAll(".mode-btn").forEach(btn => {
        btn.classList.toggle("active", btn.dataset.mode === mode);
    });

    // Clear the visible chat box when switching assistants,
    // the saved history for each mode still lives in localStorage
    // and is still sent to the backend for context.
    chatBox.innerHTML = "";

    if (mode === "courses") {

        addWelcomeMessage(
            "Welcome 👋",
            "I'm <b>ScholarAI Courses Assistant</b>.",
            [
                "🧑‍💻 Choosing the right course",
                "📝 Step-by-step registration help",
                "🎓 Coursera, edX, Udemy, Udacity...",
                "💸 Free vs paid & financial aid"
            ]
        );

    } else {

        addWelcomeMessage(
            "Welcome 👋",
            "I'm <b>ScholarAI</b>.",
            [
                "🎓 Fully Funded Scholarships",
                "🌍 Study Abroad",
                "📄 CV Review",
                "✍ Motivation Letter",
                "📝 SOP",
                "📚 IELTS & TOEFL",
                "🏫 Universities"
            ]
        );
    }

    loadHistory();
}

function addWelcomeMessage(title, subtitle, items) {

    const list = items.map(item => `<li>${item}</li>`).join("");

    chatBox.insertAdjacentHTML("beforeend", `
        <div class="bot-message">
            <div class="avatar">🤖</div>
            <div class="message">
                <h5>${title}</h5>
                <p>${subtitle}</p>
                <p>I can help you with:</p>
                <ul>${list}</ul>
            </div>
        </div>
    `);
}

/* =========================
   Quick Questions
========================= */

function fillQuestion(text) {

    input.value = text;
    input.focus();

}

/* =========================
   Scroll
========================= */

function scrollBottom() {

    chatBox.scrollTop = chatBox.scrollHeight;

}

/* =========================
   User Message
========================= */

function addUserMessage(text) {

    chatBox.insertAdjacentHTML("beforeend", `
        <div class="user-message">
            <div class="message">${text}</div>
            <div class="avatar">👤</div>
        </div>
    `);

    scrollBottom();

}

/* =========================
   Bot Message
========================= */

function addBotMessage() {

    chatBox.insertAdjacentHTML("beforeend", `
        <div class="bot-message">
            <div class="avatar">🤖</div>
            <div class="message bot-text"></div>
        </div>
    `);

    scrollBottom();

    const messages = document.querySelectorAll(".bot-text");

    return messages[messages.length - 1];

}

/* =========================
   Typing Animation
========================= */

async function typeMessage(element, text, speed = 18) {

    element.innerHTML = "";

    for (let i = 0; i < text.length; i++) {

        if (text[i] === "\n") {

            element.innerHTML += "<br>";

        } else {

            element.innerHTML += text[i];

        }

        scrollBottom();

        await new Promise(resolve => setTimeout(resolve, speed));

    }

}

/* =========================
   Thinking Indicator
========================= */

function showTypingIndicator() {

    chatBox.insertAdjacentHTML("beforeend", `
        <div class="bot-message typing-row">
            <div class="avatar">🤖</div>

            <div class="message">

                <div class="typing-indicator">

                    <span></span>
                    <span></span>
                    <span></span>

                </div>

            </div>

        </div>
    `);

    scrollBottom();

}

function removeTypingIndicator() {

    const typing = document.querySelector(".typing-row");

    if (typing) {

        typing.remove();

    }

}

/* =========================
   Save Messages
========================= */

function saveMessage(sender, text) {

    chatHistories[currentMode].push({

        sender: sender,

        text: text

    });

    localStorage.setItem(

        storageKeyFor(currentMode),

        JSON.stringify(chatHistories[currentMode])

    );

}

/* =========================
   Send Message
========================= */

async function sendMessage() {

    const text = input.value.trim();

    if (!text) return;

    // Snapshot of everything said so far in THIS mode's conversation,
    // sent along so Gemini keeps context (e.g. remembers the user's name).
    const historyForRequest = [...chatHistories[currentMode]];

    addUserMessage(text);
    saveMessage("user", text);

    input.value = "";

    input.focus();

    showTypingIndicator();

    try {

        const response = await fetch("/chat", {

            method: "POST",

            headers: {

                "Content-Type": "application/json"

            },

            body: JSON.stringify({

                message: text,

                history: historyForRequest,

                mode: currentMode

            })

        });

        const data = await response.json();

        removeTypingIndicator();

        const bot = addBotMessage();

        await typeMessage(bot, data.reply);

        saveMessage("bot", data.reply);

    } catch (error) {

        removeTypingIndicator();

        const bot = addBotMessage();

        await typeMessage(bot, "Sorry, something went wrong.");

    }

}

/* =========================
   Enter Key
========================= */

input.addEventListener("keydown", function (e) {

    if (e.key === "Enter" && !e.shiftKey) {

        e.preventDefault();

        sendMessage();

    }

});

/* =========================
   Clear Chat
========================= */

function clearChat() {

    if (!confirm("Clear this chat?")) return;

    localStorage.removeItem(storageKeyFor(currentMode));

    chatHistories[currentMode] = [];

    location.reload();

}

/* =========================
   New Chat
========================= */

function newChat() {

    clearChat();

}

/* =========================
   Dark Mode
========================= */

function toggleDarkMode() {

    document.body.classList.toggle("dark");

    localStorage.setItem(

        "scholarAI_dark",

        document.body.classList.contains("dark")

    );

}

if (localStorage.getItem("scholarAI_dark") === "true") {

    document.body.classList.add("dark");

}

/* =========================
   Chat History
========================= */

function toggleHistory() {

    const panel = document.getElementById("historyPanel");

    panel.style.display =
        panel.style.display === "block"
            ? "none"
            : "block";

}

function loadHistory() {

    const saved = localStorage.getItem(storageKeyFor(currentMode));

    chatHistories[currentMode] = saved ? JSON.parse(saved) : [];

    const list = document.getElementById("historyList");

    list.innerHTML = "";

    chatHistories[currentMode].forEach(item => {

        const li = document.createElement("li");

        li.textContent = item.sender.toUpperCase() + ": " + item.text.substring(0, 40);

        list.appendChild(li);

    });

}

/* =========================
   About
========================= */

function showAbout() {

    document.getElementById("aboutModal").style.display = "flex";

    if (window.innerWidth <= 900) {

        const sidebar = document.querySelector(".sidebar");

        if (sidebar) {
            sidebar.classList.remove("mobile-open");
        }

    }

}

function closeAbout() {

    document.getElementById("aboutModal").style.display = "none";

}

window.onclick = function(event){

    const modal = document.getElementById("aboutModal");

    if(event.target === modal){

        modal.style.display = "none";

    }

};

/* =========================
   Init
========================= */

setMode(currentMode);

/* =========================
Mobile Sidebar
========================= */

function toggleMobileSidebar() {

    const sidebar = document.querySelector(".sidebar");

    if (sidebar) {
        sidebar.classList.toggle("mobile-open");
    }

}

document.addEventListener("click", function(event) {

    if (window.innerWidth > 900) return;

    const sidebar = document.querySelector(".sidebar");
    const menuButton = document.querySelector(".mobile-menu-btn");

    if (!sidebar || !menuButton) return;

    if (
        sidebar.classList.contains("mobile-open") &&
        !sidebar.contains(event.target) &&
        !menuButton.contains(event.target)
    ) {
        sidebar.classList.remove("mobile-open");
    }

});