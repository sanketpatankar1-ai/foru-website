/**
 * FORU Interactive UI Controller
 * Owns mega-menus, the mobile navigation drawer and inquiry validation.
 * Tabs/scroll stories belong to foru-story.js; disclosures to foru-cards.js.
 */
(function () {
  "use strict";

  function emitAnalyticsEvent(name) {
    window.dispatchEvent(new CustomEvent("foru:analytics", { detail: { event: name } }));
  }

  document.addEventListener("click", (event) => {
    const link = event.target.closest?.("a[href]");
    if (link?.protocol === "tel:") {
      emitAnalyticsEvent("foru_phone_click");
    } else if (link?.hasAttribute("data-foru-directions")) {
      emitAnalyticsEvent("foru_directions_click");
    }
  });

  // 1. Desktop Mega-Menus & Keyboard Accessibility
  function initDropdowns() {
    const dropdowns = document.querySelectorAll(".navbar_dropdown");
    dropdowns.forEach((dd) => {
      const toggle = dd.querySelector(".w-dropdown-toggle");
      if (!toggle) return;

      toggle.setAttribute("aria-expanded", "false");

      toggle.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const isOpen = dd.classList.contains("is-open");
        dropdowns.forEach((other) => {
          other.classList.remove("is-open");
          const t = other.querySelector(".w-dropdown-toggle");
          if (t) t.setAttribute("aria-expanded", "false");
        });
        if (!isOpen) {
          dd.classList.add("is-open");
          toggle.setAttribute("aria-expanded", "true");
        }
      });
    });

    document.addEventListener("click", (e) => {
      if (!e.target.closest(".navbar_dropdown")) {
        dropdowns.forEach((dd) => {
          dd.classList.remove("is-open");
          const t = dd.querySelector(".w-dropdown-toggle");
          if (t) t.setAttribute("aria-expanded", "false");
        });
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        dropdowns.forEach((dd) => {
          dd.classList.remove("is-open");
          const t = dd.querySelector(".w-dropdown-toggle");
          if (t) t.setAttribute("aria-expanded", "false");
        });
      }
    });
  }

  // 2. Mobile Navigation Drawer
  function initMobileMenu() {
    const btn = document.querySelector(".w-nav-button");
    const menu = document.querySelector(".navbar_menu");
    if (!btn || !menu) return;

    btn.setAttribute("aria-label", "Toggle navigation menu");
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("role", "button");
    btn.tabIndex = 0;
    btn.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); btn.click(); }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && menu.classList.contains("is-mobile-open")) {
        btn.click(); btn.focus();
      }
    });

    btn.addEventListener("click", (e) => {
      e.preventDefault();
      const open = menu.classList.toggle("is-mobile-open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      document.body.style.overflow = open ? "hidden" : "";
    });

    menu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        menu.classList.remove("is-mobile-open");
        btn.setAttribute("aria-expanded", "false");
        document.body.style.overflow = "";
      });
    });
  }

  // 3. Inquiry Form Validation & Documented Integration Hook
  function initInquiryForm() {
    const form = document.getElementById("foru-inquiry-form");
    if (!form) return;

    let isSubmitting = false;
    let lastPayloadHash = "";
    let requestKey = "";
    let requestPayload = "";
    const statusBox = form.querySelector(".foru-form-status");
    const submitBtn = form.querySelector('button[type="submit"]');

    function setFieldError(name, msg) {
      const errEl = form.querySelector(`[data-error-for="${name}"]`);
      if (errEl) errEl.textContent = msg || "";
    }

    function showStatus(type, message) {
      if (!statusBox) return;
      statusBox.className = `foru-form-status is-visible foru-form-status--${type}`;
      statusBox.textContent = message;
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (isSubmitting) return;

      const data = {
        fullName: (form.fullName?.value || "").trim(),
        email: (form.email?.value || "").trim(),
        phone: (form.phone?.value || "").trim(),
        company: (form.company?.value || "").trim(),
        service: (form.service?.value || "").trim(),
        budget: (form.budget?.value || "").trim(),
        description: (form.description?.value || "").trim(),
      };

      const limits = {fullName:120,email:254,phone:20,company:160,service:120,budget:80,description:5000};
      if (Object.keys(limits).some(key => data[key].length > limits[key] || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(data[key]))) {
        showStatus("error", "Please shorten the supplied fields and remove invalid control characters.");
        return;
      }
      let valid = true;
      ["fullName", "email", "phone", "company", "service", "budget", "description"].forEach((k) => setFieldError(k, ""));

      if (data.fullName.length < 2) {
        setFieldError("fullName", "Please enter your full name.");
        valid = false;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
        setFieldError("email", "Please enter a valid business email address.");
        valid = false;
      }
      if (data.phone && !/^[+\d\s()-]{7,20}$/.test(data.phone)) {
        setFieldError("phone", "Please enter a valid phone number.");
        valid = false;
      }
      if (!data.service) {
        setFieldError("service", "Please select a required service.");
        valid = false;
      }
      if (data.description.length < 15) {
        setFieldError("description", "Please describe your project requirements (at least 15 characters).");
        valid = false;
      }

      if (!valid) {
        showStatus("error", "Please review the highlighted fields before submitting.");
        return;
      }

      const payloadHash = JSON.stringify(data);
      if (payloadHash === lastPayloadHash) {
        showStatus("info", "This inquiry payload has already been prepared in this session. Update your details to submit a new request.");
        return;
      }

      const endpoint = window.FORU_INQUIRY_ENDPOINT || form.getAttribute("data-endpoint") || "";
      isSubmitting = true;
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.dataset.originalText = submitBtn.textContent;
        submitBtn.textContent = "Submitting...";
      }

      if (requestPayload !== payloadHash) { requestPayload = payloadHash; requestKey = crypto.randomUUID(); }
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 30000);
      try {
        if (!endpoint) {
          // Documented integration point: no fake success message is shown when backend is unconfigured.
          showStatus(
            "info",
            "Online inquiries are currently unavailable. Your message has not been sent. Please try again later."
          );
        } else {
          const res = await fetch(endpoint, {
            method: "POST",
            signal: controller.signal,
            headers: { "Content-Type": "application/json", "Idempotency-Key": requestKey },
            body: JSON.stringify({...data, turnstileToken: form.querySelector('[name="cf-turnstile-response"]')?.value || ""}),
          });
          const result = await res.json().catch(() => null);
          if (res.status !== 202 || result?.ok !== true || result?.accepted !== true || !/^FORU-[A-F0-9]{16}$/.test(result?.reference || "")) {
            const messages = {400:"Please review the inquiry fields.",403:"Please complete the security check again.",429:"Too many attempts. Please wait before retrying.",502:"Inquiry service is temporarily unavailable.",503:"Inquiry service is temporarily unavailable."};
            throw new Error(messages[res.status] || "Unexpected inquiry response. No acceptance was confirmed.");
          }
          lastPayloadHash = payloadHash;
          showStatus("info", `Thank you for contacting FORU. Check your email for your welcome note. Your reference is ${result.reference}.`);
          form.reset();
          emitAnalyticsEvent("foru_inquiry_accepted");
        }
      } catch (err) {
        showStatus("error", `Unable to submit inquiry right now: ${err.message}`);
      } finally {
        clearTimeout(timeout);
        if (window.turnstile && form.querySelector(".cf-turnstile")) window.turnstile.reset();
        isSubmitting = false;
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = submitBtn.dataset.originalText || "Submit Project Inquiry";
        }
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initDropdowns();
    initMobileMenu();
    initInquiryForm();
  });
})();
