/* ============================================================
   Shahwal Sabri — Hire Me page
   Small JavaScript interactions. Nothing here is required for the
   page to work — the site still looks fine if this file is missing.
   ============================================================ */

// ---------------------------------------------------------
// 1) Auto-update the year in the footer
//    (so you never have to edit "2026" by hand again)
// ---------------------------------------------------------
const yearSpan = document.getElementById("year");
if (yearSpan) {
  yearSpan.textContent = new Date().getFullYear();
}

// ---------------------------------------------------------
// 2) Fade sections in as the visitor scrolls down
//    Elements with class="reveal" start invisible (see style.css)
//    and get class "show" when they enter the screen.
// ---------------------------------------------------------
const revealItems = document.querySelectorAll(".reveal");

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("show");
          observer.unobserve(entry.target); // animate only once
        }
      });
    },
    { threshold: 0.15 }
  );

  revealItems.forEach((item) => observer.observe(item));
} else {
  // Very old browsers: just show everything
  revealItems.forEach((item) => item.classList.add("show"));
}

// ---------------------------------------------------------
// 3) Copy email button helper
//    (kept simple: clicking the email link still opens the mail app)
// ---------------------------------------------------------
// Nothing extra needed — the mailto: link in index.html handles this.
