import json
import os
import string
from datetime import datetime
from difflib import SequenceMatcher

FILE_NAME = "knowledge_teka.json"   # fail baru, formatnya lain daripada knowledge.json

SURE = 0.75    # skor ini ke atas: bot yakin, terus jawab
MAYBE = 0.50   # antara MAYBE dan SURE: bot tanya "maksud awak ini ke?"


# ---------- Buku nota (data) ----------
# Sekarang bot simpan AYAT PENUH sebagai contoh, bukan satu perkataan sahaja.
def load_knowledge():
    if os.path.exists(FILE_NAME):
        with open(FILE_NAME, "r", encoding="utf-8") as f:
            return json.load(f)
    return {
        "hello": "Hi! How can I help?",
        "what is your name": "I am your chatbot.",
        "what drinks do you have": "We have latte, mocha and americano.",
        "what time do you open": "We open from 8am to 10pm.",
    }


def save_knowledge(knowledge):
    with open(FILE_NAME, "w", encoding="utf-8") as f:
        json.dump(knowledge, f, indent=2, ensure_ascii=False)


# ---------- Bersihkan ayat ----------
def clean(text):
    text = text.lower()
    for mark in string.punctuation:
        text = text.replace(mark, "")
    return " ".join(text.split())


# ---------- Kira berapa mirip dua ayat (0 hingga 1) ----------
def similarity(a, b):
    # Skor 1: berapa mirip huruf/susunan ayat
    letters = SequenceMatcher(None, a, b).ratio()

    # Skor 2: berapa banyak perkataan yang sama
    words_a, words_b = set(a.split()), set(b.split())
    if words_a and words_b:
        words = len(words_a & words_b) / len(words_a | words_b)
    else:
        words = 0

    # Ambil yang lebih tinggi
    return max(letters, words)


# ---------- Teka jawapan terdekat ----------
def best_guess(text, knowledge):
    best_sentence = None
    best_score = 0
    for sentence in knowledge:
        score = similarity(text, sentence)
        if score > best_score:
            best_score = score
            best_sentence = sentence
    return best_sentence, best_score


# ---------- Ajar bot ----------
def teach(question, knowledge):
    answer = input("Bot: Type the answer (or press Enter to skip): ").strip()
    if not answer:
        print("Bot: Okay, skipped.")
        return
    knowledge[question] = answer
    save_knowledge(knowledge)
    print("Bot: Got it! I saved your sentence and its answer.")


# ---------- Program utama ----------
knowledge = load_knowledge()

print("Chatbot ready. Commands: list, forget, quit")
while True:
    raw = input("You: ").strip()
    if not raw:
        continue
    user = clean(raw)

    if user == "quit":
        print("Bot: Goodbye!")
        break

    if user == "list":
        for sentence, answer in knowledge.items():
            print(f"  {sentence}  ->  {answer}")
        continue

    if user == "forget":
        sentence = clean(input("Bot: Type the exact sentence to forget: "))
        if sentence in knowledge:
            del knowledge[sentence]
            save_knowledge(knowledge)
            print("Bot: Forgotten.")
        else:
            print("Bot: I don't have that sentence. Use 'list' to check.")
        continue

    # Jawapan yang berubah ikut masa
    if "time" in user.split() and "open" not in user.split():
        print("Bot: It is " + datetime.now().strftime("%I:%M %p"))
        continue

    guess, score = best_guess(user, knowledge)
    percent = round(score * 100)

    if guess and score >= SURE:
        print("Bot:", knowledge[guess])
        print(f"     (I matched this to: '{guess}', {percent}% similar)")
    elif guess and score >= MAYBE:
        yes = input(f"Bot: Did you mean '{guess}'? ({percent}% similar) yes/no: ").strip().lower()
        if yes in ("yes", "y"):
            print("Bot:", knowledge[guess])
            # Simpan ayat baru ini sebagai contoh tambahan supaya lain kali terus faham
            knowledge[user] = knowledge[guess]
            save_knowledge(knowledge)
            print("Bot: I will remember your way of asking.")
        else:
            print("Bot: Okay, let me learn it.")
            teach(user, knowledge)
    else:
        print("Bot: I don't know that yet. Want to teach me?")
        teach(user, knowledge)