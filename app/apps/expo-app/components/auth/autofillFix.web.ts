/**
 * Chrome and Safari paint autofilled fields with their own opaque light
 * background and dark text, which overrides the app's dark "glass" inputs and
 * makes a returning user's saved email/password look like bright white chips.
 * There's no React style hook for `:-webkit-autofill`, so we inject the override
 * once, globally, on web. The long transition delay is the standard trick to
 * stop the browser from repainting its own background after focus.
 */
if (typeof document !== "undefined" && !document.getElementById("pls-autofill-fix")) {
  const style = document.createElement("style");
  style.id = "pls-autofill-fix";
  style.textContent = `
    input:-webkit-autofill,
    input:-webkit-autofill:hover,
    input:-webkit-autofill:focus,
    input:-webkit-autofill:active {
      -webkit-text-fill-color: #F6ECF9 !important;
      /* Match the field's dark "glass" fill on the auth gradient (was a bright
         purple built for the old modal panel). Solid inset covers Chrome's own
         opaque autofill background. Radius matches the field container so the
         fill box aligns under the rounded border instead of cutting its corners. */
      -webkit-box-shadow: 0 0 0 1000px #1A0F24 inset !important;
      border-radius: 14px !important;
      caret-color: #F6ECF9;
      transition: background-color 9999s ease-in-out 0s;
      font-family: Inter, sans-serif;
    }
    /* Drop the browser's default blue focus ring — the field draws its own gold
       ring on focus, which is the visible focus indicator. */
    input:focus,
    input:focus-visible {
      outline: none !important;
    }
  `;
  document.head.appendChild(style);
}

export {};
