
import os
from google import genai
from google.genai import types
from google.genai.errors import ClientError


class GeminiConfigError(Exception):
    """Raised when the Gemini API key is missing or invalid."""


class GeminiService:
    def __init__(self):
        api_key = os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")
        if not api_key:
            raise GeminiConfigError(
                "No Gemini API key found. Set GEMINI_API_KEY (or GOOGLE_API_KEY) "
                "in your environment and RESTART the server/worker process — "
                "changing .env alone does not update a running process."
            )
        # Pass the key explicitly instead of relying on implicit env lookup,
        # so we know exactly which key is in use.
        self.client = genai.Client(api_key=api_key)
        self.model_name = "gemini-2.5-flash"

    def generate_text(
        self,
        prompt: str,
        system_instruction: str = None,
        enable_search: bool = False,
        response_mime_type: str = None,
    ) -> str:
        try:
            tools = None
            if enable_search:
                try:
                    tools = [types.Tool(google_search=types.GoogleSearch())]
                except Exception:
                    tools = [types.Tool(google_search=types.GoogleSearchRetrieval())]

            execution_temp = 0.2 if response_mime_type == "application/json" else 0.7

            config = types.GenerateContentConfig(
                system_instruction=system_instruction,
                temperature=execution_temp,
                tools=tools,
                response_mime_type=response_mime_type,
            )

            response = self.client.models.generate_content(
                model=self.model_name,
                contents=prompt,
                config=config,
            )
            return response.text

        except ClientError as e:
            # google-genai raises ClientError for 401/403/invalid-key issues
            print(f"Gemini auth/client error: {e}")
            raise GeminiConfigError(
                "Gemini rejected the request — check that the API key is valid, "
                "unrestricted for the Generative Language API, and that the "
                "process was restarted after rotating it."
            ) from e
        except Exception as e:
            print(f"Gemini Service Error: {e}")
            raise e