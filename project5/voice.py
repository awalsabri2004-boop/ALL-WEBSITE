import os
from elevenlabs.client import ElevenLabs

client = ElevenLabs(api_key=os.environ["ELEVENLABS_API_KEY"])

def speak(text):
    audio = client.text_to_speech.convert(
        voice_id="JBFqnCBsd6RMkjVDRZzb",  # pick any voice ID from your ElevenLabs account
        model_id="eleven_multilingual_v2",
        text=text,
    )
    with open("reply.mp3", "wb") as f:
        for chunk in audio:
            f.write(chunk)
    os.startfile("reply.mp3")  # Windows: opens in your default player

speak("Hello, I am your assistant.")