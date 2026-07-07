import os
from google import genai
from google.genai import types

class GeminiService:
    def __init__(self):
        self.client = genai.Client()
        # Upgraded to 2.5 for improved grounding citation accuracy
        self.model_name = "gemini-2.5-flash"

    def generate_text(
        self, 
        prompt: str, 
        system_instruction: str = None, 
        enable_search: bool = False,
        response_mime_type: str = None  # Added hook for structured JSON payloads
    ) -> str:
        """
        Sends a prompt to the Gemini API.
        Set enable_search=True to let Gemini query live Google Search results.
        Set response_mime_type="application/json" for structural responses.
        """
        try:
            tools = None
            if enable_search:
                try:
                    tools = [types.Tool(google_search=types.GoogleSearch())]
                except Exception:
                    tools = [types.Tool(google_search=types.GoogleSearchRetrieval())]

            # Use lower temperature when parsing strict data structures to prevent formatting drift
            execution_temp = 0.2 if response_mime_type == "application/json" else 0.7

            config = types.GenerateContentConfig(
                system_instruction=system_instruction,
                temperature=execution_temp,
                tools=tools,
                response_mime_type=response_mime_type, # Forces the model API to respond strictly in format
            )

            response = self.client.models.generate_content(
                model=self.model_name,
                contents=prompt,
                config=config,
            )
            return response.text

        except Exception as e:
            print(f"Gemini Service Error: {e}")
            raise e