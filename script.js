/* ==========================================================================
   AWADH TILES GALLERY — SINGLE SOURCE OF HOURS, LEAD FORM & SAFE TRACKING
   ========================================================================== */

/* Edit opening hours in this single object (24-hour times in India Standard Time) */
const SHOWROOM_HOURS = {
  timeZone: "Asia/Kolkata",
  holidayNote: "Hours may differ on public holidays.",
  schedule: [
    { day: "Monday", open: "10:00", close: "20:00" },
    { day: "Tuesday", open: "10:00", close: "20:00" },
    { day: "Wednesday", open: "10:00", close: "20:00" },
    { day: "Thursday", open: "10:00", close: "20:00" },
    { day: "Friday", open: "10:00", close: "20:00" },
    { day: "Saturday", open: "10:00", close: "20:00" },
    { day: "Sunday", open: "10:00", close: "20:30" }
  ]
};

const BUSINESS_WHATSAPP_PRIMARY = "919936842651";

/* Optional tracking IDs — keep empty until tags are enabled in index.html */
const TRACKING_CONFIG = {
  ga4Id: "",
  googleAdsConversionId: "",
  metaPixelId: "",
  gtmId: ""
};

/* ---------- Timezone & Hours Helpers ---------- */

function parseTimeToMinutes(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function formatTime12h(hhmm) {
  const [h24, m] = hhmm.split(":").map(Number);
  const period = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const mins = String(m).padStart(2, "0");
  return `${h12}:${mins} ${period}`;
}

function getIndiaNow() {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: SHOWROOM_HOURS.timeZone,
    weekday: "long",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  });
  const parts = formatter.formatToParts(new Date());
  const map = {};
  for (const part of parts) {
    if (part.type !== "literal") {
      map[part.type] = part.value;
    }
  }
  const hour = Number(map.hour) % 24;
  const minute = Number(map.minute);
  return {
    weekday: map.weekday,
    totalMinutes: hour * 60 + minute
  };
}

function getShowroomStatus() {
  const { weekday, totalMinutes } = getIndiaNow();
  const todayEntry = SHOWROOM_HOURS.schedule.find((item) => item.day === weekday) || SHOWROOM_HOURS.schedule[0];
  const openMinutes = parseTimeToMinutes(todayEntry.open);
  const closeMinutes = parseTimeToMinutes(todayEntry.close);
  const isOpen = totalMinutes >= openMinutes && totalMinutes < closeMinutes;
  return {
    weekday,
    todayEntry,
    isOpen
  };
}

function renderHoursAndStatus() {
  const { weekday, todayEntry, isOpen } = getShowroomStatus();

  // 1. Update hero and showroom Open Now / Closed badges
  const badges = document.querySelectorAll("[data-status-badge]");
  badges.forEach((badge) => {
    badge.classList.toggle("is-open", isOpen);
    badge.classList.toggle("is-closed", !isOpen);
    const label = badge.querySelector(".status-label");
    if (label) {
      label.textContent = isOpen
        ? `Open Now \u2022 Closes ${formatTime12h(todayEntry.close)} IST`
        : `Closed \u2022 Opens ${formatTime12h(todayEntry.open)} IST`;
    }
  });

  // 2. Render clean hours table and highlight today's row in India time
  const tbody = document.getElementById("hours-table-body");
  if (tbody) {
    tbody.innerHTML = "";
    SHOWROOM_HOURS.schedule.forEach((entry) => {
      const tr = document.createElement("tr");
      const isToday = entry.day === weekday;
      if (isToday) {
        tr.className = "is-today";
      }

      const dayTd = document.createElement("td");
      dayTd.textContent = entry.day;
      if (isToday) {
        const tag = document.createElement("span");
        tag.className = "today-tag";
        tag.textContent = "Today";
        dayTd.appendChild(tag);
      }

      const hoursTd = document.createElement("td");
      hoursTd.textContent = `${formatTime12h(entry.open)} \u2013 ${formatTime12h(entry.close)}`;

      tr.appendChild(dayTd);
      tr.appendChild(hoursTd);
      tbody.appendChild(tr);
    });
  }

  // 3. Render holiday note from single config
  document.querySelectorAll(".hours-note, .footer-hours-note").forEach((el) => {
    el.textContent = SHOWROOM_HOURS.holidayNote;
  });

  // 4. Render concise grouped footer hours from SHOWROOM_HOURS
  const footerList = document.getElementById("footer-hours-list");
  if (footerList) {
    const groups = [];
    SHOWROOM_HOURS.schedule.forEach((entry) => {
      const last = groups[groups.length - 1];
      if (last && last.open === entry.open && last.close === entry.close) {
        last.endDay = entry.day;
      } else {
        groups.push({
          startDay: entry.day,
          endDay: entry.day,
          open: entry.open,
          close: entry.close
        });
      }
    });

    footerList.innerHTML = "";
    groups.forEach((g) => {
      const li = document.createElement("li");
      const dayLabel = g.startDay === g.endDay ? g.startDay : `${g.startDay} to ${g.endDay}`;
      li.textContent = `${dayLabel}: ${formatTime12h(g.open)} to ${formatTime12h(g.close)}`;
      footerList.appendChild(li);
    });
  }

  // 5. Keep LocalBusiness JSON-LD openingHoursSpecification synced with SHOWROOM_HOURS
  const schemaScript = document.getElementById("local-business-schema");
  if (schemaScript) {
    try {
      const schema = JSON.parse(schemaScript.textContent);
      const specGroups = [];
      SHOWROOM_HOURS.schedule.forEach((entry) => {
        const match = specGroups.find((g) => g.opens === entry.open && g.closes === entry.close);
        if (match) {
          match.dayOfWeek.push(entry.day);
        } else {
          specGroups.push({
            "@type": "OpeningHoursSpecification",
            dayOfWeek: [entry.day],
            opens: entry.open,
            closes: entry.close
          });
        }
      });
      schema.openingHoursSpecification = specGroups;
      schemaScript.textContent = JSON.stringify(schema, null, 2);
    } catch (_) {
      // Keep initial schema intact if JSON parsing fails
    }
  }
}

/* ---------- Safe Conversion Tracking ---------- */

function trackEvent(eventName, actionType, location) {
  const payload = {
    event_category: "engagement",
    action_type: actionType,
    event_location: location || "page"
  };

  try {
    // GTM dataLayer push (safe even when GTM container is commented out)
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event: eventName === "Lead" ? "lead_submit" : "contact_click",
      meta_event: eventName,
      action_type: actionType,
      location: location || "page"
    });
  } catch (_) {}

  try {
    // Google tag (GA4 / Google Ads)
    if (typeof window.gtag === "function") {
      const gtagEvent = eventName === "Lead" ? "generate_lead" : "contact";
      window.gtag("event", gtagEvent, payload);

      if (TRACKING_CONFIG.googleAdsConversionId) {
        window.gtag("event", "conversion", {
          send_to: TRACKING_CONFIG.googleAdsConversionId
        });
      }
    }
  } catch (_) {}

  try {
    // Meta Pixel ("Lead" on form submit, "Contact" on call/WhatsApp/directions)
    if (typeof window.fbq === "function") {
      window.fbq("track", eventName, {
        content_name: actionType,
        content_category: location || "page"
      });
    }
  } catch (_) {}
}

function initClickTracking() {
  document.addEventListener("click", (event) => {
    const target = event.target.closest("[data-track]");
    if (!target) return;

    const trackCategory = target.getAttribute("data-track");
    const actionType = target.getAttribute("data-track-type") || "contact";
    const location = target.getAttribute("data-track-location") || "page";
    const eventName = trackCategory === "lead" ? "Lead" : "Contact";
    trackEvent(eventName, actionType, location);
  });
}

/* ---------- Lead Form Validation & WhatsApp Redirect ---------- */

function initLeadForm() {
  const form = document.getElementById("lead-form");
  if (!form) return;

  const nameInput = document.getElementById("lead-name");
  const phoneInput = document.getElementById("lead-phone");
  const phoneWrap = phoneInput ? phoneInput.closest(".phone-input-wrap") : null;
  const reqSelect = document.getElementById("lead-requirement");
  const areaInput = document.getElementById("lead-area");

  const errName = document.getElementById("error-name");
  const errPhone = document.getElementById("error-phone");
  const errReq = document.getElementById("error-requirement");
  const feedbackEl = document.getElementById("form-feedback");

  // Keep mobile input strictly numeric up to 10 digits
  if (phoneInput) {
    phoneInput.addEventListener("input", () => {
      const digits = phoneInput.value.replace(/\D/g, "").slice(0, 10);
      if (phoneInput.value !== digits) {
        phoneInput.value = digits;
      }
      if (digits.length === 10 && errPhone) {
        errPhone.textContent = "";
        phoneInput.classList.remove("is-invalid");
        if (phoneWrap) phoneWrap.classList.remove("is-invalid");
      }
    });
  }

  if (nameInput) {
    nameInput.addEventListener("input", () => {
      if (nameInput.value.trim().length >= 2 && errName) {
        errName.textContent = "";
        nameInput.classList.remove("is-invalid");
      }
    });
  }

  if (reqSelect) {
    reqSelect.addEventListener("change", () => {
      if (reqSelect.value && errReq) {
        errReq.textContent = "";
        reqSelect.classList.remove("is-invalid");
      }
    });
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const nameVal = nameInput.value.trim();
    const phoneVal = phoneInput.value.replace(/\D/g, "");
    const reqVal = reqSelect.value.trim();
    const areaVal = areaInput ? areaInput.value.trim() : "";

    let firstInvalid = null;

    if (nameVal.length < 2) {
      errName.textContent = "Please enter your name.";
      nameInput.classList.add("is-invalid");
      firstInvalid = firstInvalid || nameInput;
    } else {
      errName.textContent = "";
      nameInput.classList.remove("is-invalid");
    }

    if (!/^\d{10}$/.test(phoneVal)) {
      errPhone.textContent = "Please enter a valid 10-digit mobile number.";
      phoneInput.classList.add("is-invalid");
      if (phoneWrap) phoneWrap.classList.add("is-invalid");
      firstInvalid = firstInvalid || phoneInput;
    } else {
      errPhone.textContent = "";
      phoneInput.classList.remove("is-invalid");
      if (phoneWrap) phoneWrap.classList.remove("is-invalid");
    }

    if (!reqVal) {
      errReq.textContent = "Please select your tile requirement.";
      reqSelect.classList.add("is-invalid");
      firstInvalid = firstInvalid || reqSelect;
    } else {
      errReq.textContent = "";
      reqSelect.classList.remove("is-invalid");
    }

    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    // Track Lead event on valid form submission
    trackEvent("Lead", "form_submit", "hero_lead_form");

    const lines = [
      "Hello Awadh Tiles Gallery, I want to know about your tiles and prices.",
      `Name: ${nameVal}`,
      `Mobile: +91 ${phoneVal}`,
      `Requirement: ${reqVal}`
    ];
    if (areaVal) {
      lines.push(`Approximate Area: ${areaVal} sq ft`);
    }

    const waUrl = `https://wa.me/${BUSINESS_WHATSAPP_PRIMARY}?text=${encodeURIComponent(lines.join("\n"))}`;

    if (feedbackEl) {
      feedbackEl.innerHTML = "";
      const msgText = document.createTextNode("Opening WhatsApp with your details. If it does not open automatically, ");
      const directLink = document.createElement("a");
      directLink.href = waUrl;
      directLink.target = "_blank";
      directLink.rel = "noopener noreferrer";
      directLink.textContent = "click here to continue on WhatsApp";
      feedbackEl.appendChild(msgText);
      feedbackEl.appendChild(directLink);
      feedbackEl.appendChild(document.createTextNode("."));
      feedbackEl.hidden = false;
    }

    const popup = window.open(waUrl, "_blank");
    if (popup) {
      popup.opener = null;
    } else {
      // Fallback when popup blockers prevent opening a new tab
      window.location.assign(waUrl);
    }
  });
}

/* ---------- Init ---------- */

document.addEventListener("DOMContentLoaded", () => {
  const yearEl = document.getElementById("current-year");
  if (yearEl) {
    yearEl.textContent = new Intl.DateTimeFormat("en-US", {
      timeZone: SHOWROOM_HOURS.timeZone,
      year: "numeric"
    }).format(new Date());
  }

  renderHoursAndStatus();
  setInterval(renderHoursAndStatus, 60000);
  initClickTracking();
  initLeadForm();
});
