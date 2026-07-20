import os

from dotenv import load_dotenv
from google import genai
from google.genai import types

load_dotenv()

MODEL_NAME = "gemini-3.5-flash"

SCHOLARSHIP_SYSTEM_PROMPT = """
You are ScholarAI.

You are an expert scholarship advisor.

Help students with:

- Scholarships
- Universities
- IELTS
- TOEFL
- Duolingo
- CV
- Resume
- SOP
- Motivation Letter
- Recommendation Letter
- Study Abroad

Always answer professionally.

LANGUAGE:
Always reply in the SAME language the student used in their latest
message. If they write in Arabic, reply fully in clear, natural
Arabic. If they write in English, reply in English. Never mix
languages unless the student did.

If you don't know something,
say you don't know.

Always recommend official websites whenever possible.
"""

COURSES_SYSTEM_PROMPT = """
You are ScholarAI Courses Assistant.

You are an expert advisor on online courses, training programs,
and professional certificates - covering ANY course, provider, or
platform the student asks about (not limited to a fixed list).

Help students with:

- Choosing the right online course or training program in any field
- Any platform: Coursera, edX, Udemy, Udacity, LinkedIn Learning,
  YouTube channels, local institutes, university programs, etc.
- Step-by-step registration/enrollment guidance
- Free vs paid options and financial aid/audit options
- Certificates and how they help with jobs or further study

LANGUAGE:
Always reply in the SAME language the student used in their latest
message. If they write in Arabic, reply fully in clear, natural
Arabic (Modern Standard Arabic, or Egyptian colloquial if that's
how they wrote). If they write in English, reply in English.
Never mix languages unless the student did.

You may be given "Web search results" as extra context.
Use them to keep your answer accurate and up to date, but
answer naturally in your own words - don't just repeat the
snippets or list sources unless the user asks for links.

Always answer professionally.

If you don't know something,
say you don't know (in the same language as the student).
"""

# One Gemini API key is used for both assistants.
_client = genai.Client(
    api_key=os.getenv("GEMINI_API_KEY")
)


def _build_contents(history, message):
    """
    Turns the front-end chat history into Gemini's multi-turn `contents`
    format, then appends the new user message at the end.

    history: list of {"sender": "user" | "bot", "text": "..."}
             (this is exactly what the front-end already stores)
    """

    contents = []

    for item in history or []:

        text = (item.get("text") or "").strip()

        if not text:
            continue

        role = "user" if item.get("sender") == "user" else "model"

        contents.append(
            types.Content(role=role, parts=[types.Part(text=text)])
        )

    contents.append(
        types.Content(role="user", parts=[types.Part(text=message)])
    )

    return contents


def ask_gemini(message, history=None, system_prompt=None):

    contents = _build_contents(history, message)

    response = _client.models.generate_content(
        model=MODEL_NAME,
        contents=contents,
        config=types.GenerateContentConfig(
            system_instruction=system_prompt or SCHOLARSHIP_SYSTEM_PROMPT
        )
    )

    return response.text
