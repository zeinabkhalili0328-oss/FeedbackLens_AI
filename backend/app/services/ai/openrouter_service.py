import os
from dotenv import load_dotenv
from openai import OpenAI

load_dotenv()


def get_openrouter_client():
    api_key = os.getenv("OPENROUTER_API_KEY")

    if not api_key:
        raise RuntimeError("OPENROUTER_API_KEY was not found in .env")

    return OpenAI(
        base_url="https://openrouter.ai/api/v1",
        api_key=api_key
    )


def test_openrouter_connection():
    client = get_openrouter_client()

    try:
        response = client.chat.completions.create(
            model="openrouter/free",
            messages=[
                {
                    "role": "user",
                    "content": "Reply with exactly: FeedbackLens AI connected successfully."
                }
            ],
            max_tokens=100
        )

        print("Connection successful!")
        print("Model:", response.model)
        print("Message:", response.choices[0].message.content)

        return response.choices[0].message.content

    except Exception as error:
        print("OpenRouter connection failed!")
        print("Error type:", type(error).__name__)
        print("Status code:", getattr(error, "status_code", "Unknown"))

        error_response = getattr(error, "response", None)

        if error_response is not None:
            print("Full error response:")
            print(error_response.text)
        else:
            print("Error message:", str(error))

        raise