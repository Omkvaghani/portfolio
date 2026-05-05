/**
 * GSAP-driven scroll animations and small UI behaviors.
 *
 * GSAP and ScrollTrigger are loaded via <script> tags in the HTML, so
 * we read them from the global `window.gsap` / `window.ScrollTrigger`
 * once they're ready.
 */

import { prefersReducedMotion } from "./utils.js";

function whenGSAPReady() {
  return new Promise((resolve) => {
    const ready = () => window.gsap && window.ScrollTrigger;
    if (ready()) return resolve();
    let tries = 0;
    const t = setInterval(() => {
      if (ready() || tries++ > 60) {
        clearInterval(t);
        resolve();
      }
    }, 50);
  });
}

export async function setupAnimations() {
  await whenGSAPReady();
  const reduced = prefersReducedMotion();

  // Reveal-on-scroll using a plain IntersectionObserver — works without
  // GSAP and is the cheapest possible reveal.
  const reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduced) {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("is-visible");
            io.unobserve(e.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -10% 0px" }
    );
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("is-visible"));
  }

  if (!window.gsap || reduced) return;
  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);

  // Hero entrance — staggered fade/slide for the title chunks.
  gsap.from(".hero__eyebrow, .hero__title-line, .hero__subtitle, .hero__tagline, .hero__cta .btn", {
    y: 24,
    opacity: 0,
    duration: 0.9,
    ease: "power3.out",
    stagger: 0.08,
    delay: 0.1,
  });

  // Section heading reveal.
  gsap.utils.toArray(".section__heading").forEach((heading) => {
    gsap.from(heading, {
      scrollTrigger: { trigger: heading, start: "top 85%", once: true },
      y: 30,
      opacity: 0,
      duration: 0.8,
      ease: "power3.out",
    });
  });

  // Timeline cards slide in from the side as they enter the viewport.
  gsap.utils.toArray(".timeline__item").forEach((item, i) => {
    gsap.from(item, {
      scrollTrigger: { trigger: item, start: "top 85%", once: true },
      x: -32,
      opacity: 0,
      duration: 0.8,
      ease: "power3.out",
      delay: i * 0.05,
    });
  });

  // Project cards: subtle parallax tilt on mouse move + entrance pop.
  gsap.utils.toArray(".project").forEach((card, i) => {
    gsap.from(card, {
      scrollTrigger: { trigger: card, start: "top 90%", once: true },
      y: 40,
      opacity: 0,
      scale: 0.96,
      duration: 0.8,
      ease: "power3.out",
      delay: i * 0.06,
    });

    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * 100;
      const y = ((e.clientY - r.top) / r.height) * 100;
      card.style.setProperty("--mx", `${x}%`);
      card.style.setProperty("--my", `${y}%`);
    });
    card.addEventListener("pointerleave", () => {
      card.style.removeProperty("--mx");
      card.style.removeProperty("--my");
    });
  });

  // Hero parallax — the inner content moves slower than the canvas as
  // the user scrolls, giving a sense of depth.
  const heroInner = document.querySelector(".hero__inner");
  if (heroInner) {
    gsap.to(heroInner, {
      scrollTrigger: {
        trigger: "#hero",
        start: "top top",
        end: "bottom top",
        scrub: 0.6,
      },
      y: 80,
      opacity: 0.6,
      ease: "none",
    });
  }
}
