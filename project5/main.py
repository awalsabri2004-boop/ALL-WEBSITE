from datetime import datetime


def reply(text):
    text = text.lower()

    # ---------- Asas ----------
    if "hello" in text or "hi" in text.split():
        return "Hi! How can I help? Type 'help' to see what I know."
    if "help" in text:
        return ("Try asking about: time, date, news, weather, prayer, "
                "petrol, ringgit, economy, sports, tech, ai, health, "
                "education, traffic, jobs, cafe.")
    if "name" in text:
        return "I am your chatbot."
    if "time" in text:
        return "It is " + datetime.now().strftime("%I:%M %p")
    if "date" in text or "today" in text:
        return "Today is " + datetime.now().strftime("%A, %d %B %Y")

    # ---------- Isu semasa (rujukan sumber, bukan fakta tetap) ----------
    if "news" in text or "berita" in text:
        return "For latest news, check Bernama (bernama.com), The Star (thestar.com.my) or Astro Awani (astroawani.com)."
    if "weather" in text or "cuaca" in text or "rain" in text or "hujan" or "hot today" in text:
        return "For today's weather and warnings, check MET Malaysia at met.gov.my."
    if "prayer" in text or "solat" in text or "waktu" in text:
        return "For prayer times in your area, check e-solat.gov.my (JAKIM)."
    if "petrol" in text or "fuel" in text or "minyak" in text:
        return "Fuel prices are announced weekly. Check the latest on the official Malaysian government announcement or news sites."
    if "ringgit" in text or "exchange" in text or "currency" in text:
        return "For official exchange rates, check Bank Negara Malaysia at bnm.gov.my."
    if "economy" in text or "inflation" in text or "ekonomi" in text:
        return "For economic data (inflation, GDP), check the Department of Statistics Malaysia at dosm.gov.my."
    if "sport" in text or "football" in text or "bola" in text:
        return "For live scores and results, check a sports site like Astro Arena or the official league website."
    if "tech" in text or "technology" in text:
        return "For tech news, try sites like The Verge, TechCrunch or Lowyat.net."
    if "ai" in text.split() or "artificial intelligence" in text:
        return "AI changes fast. For the latest, check the official blogs of AI companies and trusted tech news sites."
    if "health" in text or "kesihatan" in text or "dengue" in text:
        return "For health updates and advisories, check the Ministry of Health Malaysia at moh.gov.my."
    if "education" in text or "spm" in text or "university" in text:
        return "For education announcements, check the Ministry of Education Malaysia at moe.gov.my."
    if "traffic" in text or "highway" in text or "trafik" in text:
        return "For live traffic, use Waze or Google Maps, or check LLM Traffic updates."
    if "job" in text or "freelance" in text or "upwork" in text:
        return "Freelance tip: start with small Web Development or Scripts jobs, and show a live project link in your proposal."
    if "scam" in text or "penipuan" in text:
        return "Be careful with scams. Never share OTP or banking passwords. You can verify numbers and accounts at semakmule.rmp.gov.my."

    # ---------- Cafe ----------
    if "cafe" in text or "menu" in text:
        return "We have latte, mocha and americano."
    if "open" in text:
        return "We open from 8am to 10pm."

    return "Sorry, I don't understand yet. Type 'help' to see topics."


print("Chatbot ready. Type 'quit' to stop.")
while True:
    user = input("You: ")
    if user.lower() == "quit":
        print("Bot: Goodbye!")
        break
    print("Bot:", reply(user))