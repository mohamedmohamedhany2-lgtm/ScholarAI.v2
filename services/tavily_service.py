import os

from dotenv import load_dotenv
from tavily import TavilyClient

load_dotenv()

_client = TavilyClient(api_key=os.getenv("TAVILY_API_KEY"))


def search_courses(query, max_results=5):
    """
    Searches the web for up-to-date information related to the user's
    question (courses, platforms, registration steps, etc.) and returns
    a short text block that can be handed to Gemini as extra context.

    Returns None if there's nothing useful (so the caller can fall back
    gracefully instead of passing empty context to the model).
    """

    response = _client.search(
        query,
        max_results=max_results,
        include_answer=True
    )

    lines = []

    quick_answer = response.get("answer")

    if quick_answer:
        lines.append(f"Quick answer: {quick_answer}")

    for result in response.get("results", []):

        title = result.get("title", "")
        url = result.get("url", "")
        content = result.get("content", "")

        if not (title or content):
            continue

        lines.append(f"- {title}: {content}\n  Source: {url}")

    if not lines:
        return None

    return "\n".join(lines)
