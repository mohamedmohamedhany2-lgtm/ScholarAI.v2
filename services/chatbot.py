import json

from rapidfuzz import fuzz

from services.gemini_service import (
    ask_gemini,
    SCHOLARSHIP_SYSTEM_PROMPT,
    COURSES_SYSTEM_PROMPT,
)
from services.tavily_service import search_courses


def _load_knowledge(path):

    with open(path, "r", encoding="utf-8") as file:
        return json.load(file)


scholarship_knowledge = _load_knowledge("knowledge/scholarships.json")
courses_knowledge = _load_knowledge("knowledge/courses.json")


def _search_json(question, knowledge):

    question = question.lower()

    best_score = 0
    best_answer = None

    for item in knowledge:

        for keyword in item["keywords"]:

            score = fuzz.partial_ratio(
                question,
                keyword.lower()
            )

            if score > best_score:

                best_score = score
                best_answer = item

    if best_score >= 70:

        return f"""
🎓 {best_answer["title"]}

{best_answer["answer"]}

🌐 Official Website:
{best_answer["website"]}
"""

    return None


def _build_message_with_context(question, search_context):

    if not search_context:
        return question

    return f"""Web search results (use if relevant, ignore if not related):
{search_context}

User question: {question}"""


def get_answer(question, history=None, mode="scholarship"):
    """
    mode: "scholarship" -> the scholarship assistant (Gemini only)
          "courses"     -> the courses assistant (Tavily search -> Gemini)

    history: the prior conversation turns sent by the front-end,
             so Gemini keeps context (e.g. remembers the user's name).
    """

    if mode == "courses":

        system_prompt = COURSES_SYSTEM_PROMPT
        knowledge = courses_knowledge

        search_context = None

        try:
            search_context = search_courses(question)
        except Exception as e:
            print("Tavily Error:", e)

        message_for_model = _build_message_with_context(question, search_context)

    else:

        system_prompt = SCHOLARSHIP_SYSTEM_PROMPT
        knowledge = scholarship_knowledge
        message_for_model = question

    # أولًا: Gemini
    try:

        return ask_gemini(message_for_model, history, system_prompt=system_prompt)

    except Exception as e:

        print("Gemini Error:", e)

    # ثانيًا: JSON
    answer = _search_json(question, knowledge)

    if answer:

        return answer

    return """
❌ عذرًا! لم أجد إجابة لسؤالك، حاول تصيغه بطريقة تانية.

❌ Sorry! I couldn't find an answer. Please try asking your question in another way.
"""
