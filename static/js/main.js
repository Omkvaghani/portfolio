/**
 * Portfolio entry-point. Wires up:
 *  - background + section three.js scenes
 *  - GSAP scroll animations & reveals
 *  - small UI behaviors (sticky nav, mobile menu, contact form)
 */

import { bootScenes } from "./scenes.js";
import { setupAnimations } from "./animations.js";

function setupNav() {
  const nav = document.querySelector(".nav");
  const links = document.querySelector(".nav__links");
  const menu = document.getElementById("nav-menu");

  const onScroll = () => {
    if (!nav) return;
    nav.classList.toggle("is-scrolled", window.scrollY > 12);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  if (menu && links) {
    menu.addEventListener("click", () => {
      const open = links.classList.toggle("is-open");
      menu.setAttribute("aria-expanded", String(open));
    });
    links.addEventListener("click", (e) => {
      if (e.target.tagName === "A") {
        links.classList.remove("is-open");
        menu.setAttribute("aria-expanded", "false");
      }
    });
  }
}

function setupContactForm() {
  const form = document.getElementById("contact-form");
  const status = document.getElementById("contact-status");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    status.textContent = "Sending…";
    status.removeAttribute("data-state");

    const data = Object.fromEntries(new FormData(form).entries());
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        const detail = body.detail
          ? Array.isArray(body.detail) ? body.detail.map((d) => d.msg).join(", ") : body.detail
          : "Something went wrong, please try again.";
        throw new Error(detail);
      }
      const body = await res.json();
      status.textContent = body.message || "Sent!";
      status.dataset.state = "ok";
      form.reset();
    } catch (err) {
      status.textContent = err.message || "Failed to send.";
      status.dataset.state = "error";
    }
  });
}

function setupYear() {
  const el = document.getElementById("year");
  if (el) el.textContent = String(new Date().getFullYear());
}

function init() {
  setupYear();
  setupNav();
  setupContactForm();
  bootScenes();
  setupAnimations();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init, { once: true });
} else {
  init();
}
