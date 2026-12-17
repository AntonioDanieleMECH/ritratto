/* Coupon pre-fill from creator links (Antonio, 2026-12-17).
   Landing with ?coupon=CODE (or ?code=CODE) stores the code and
   auto-fills + validates the coupon field at checkout, so creator
   links like /ck?coupon=KNIDLEWICK10 apply the discount and the
   order is tracked for commission. */
(function () {
  "use strict";
  var KEY = "adn_coupon";
  var MAX_AGE = 90 * 24 * 60 * 60; /* 90 days, seconds */

  function clean(v) {
    v = (v || "").trim().toUpperCase();
    return /^[A-Z0-9_-]{2,32}$/.test(v) ? v : "";
  }
  function store(code) {
    try { localStorage.setItem(KEY, code); } catch (e) {}
    try {
      document.cookie = KEY + "=" + encodeURIComponent(code) +
        "; path=/; max-age=" + MAX_AGE + "; SameSite=Lax";
    } catch (e) {}
  }
  function stored() {
    try {
      var v = clean(localStorage.getItem(KEY));
      if (v) return v;
    } catch (e) {}
    var m = document.cookie.match(new RegExp("(?:^|; )" + KEY + "=([^;]*)"));
    return m ? clean(decodeURIComponent(m[1])) : "";
  }

  var code = "";
  try {
    var q = new URLSearchParams(window.location.search);
    code = clean(q.get("coupon") || q.get("code"));
  } catch (e) {}
  if (code) store(code);
  else code = stored();
  /* Direct-buy checkout (no coupon field on product pages) reads this. */
  window.adnCoupon = function () { return code || stored(); };
  if (!code) return;

  function fill(el) {
    if (!el || el.dataset.adnCouponFilled) return;
    el.dataset.adnCouponFilled = "1";
    if (!el.value.trim()) {
      el.value = code;
      /* Fire the existing validators (product page + cart drawer
         both listen for 'input'). */
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
    }
    /* A code the shopper types themselves replaces the stored one. */
    el.addEventListener("change", function () {
      var v = clean(el.value);
      if (v && v !== code) { code = v; store(v); }
    });
  }
  function tryFill() {
    fill(document.getElementById("coupon"));
    fill(document.getElementById("cartCoupon"));
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", tryFill);
  } else {
    tryFill();
  }
  /* Cart drawer is built by cart.js; retry briefly in case it
     appears after this script runs. Each field fills only once. */
  [300, 1000, 2500].forEach(function (ms) { setTimeout(tryFill, ms); });
})();
