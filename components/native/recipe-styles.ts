// The site's own visual recipe, written by the design stage and owned by the
// site's engineer from then on. PageRenderer links it in every page's <head>.
// The page's geometry is the platform's layout kit (app/frame.css); the site's
// look is this recipe and the styles its engineer writes. Rules that fetch,
// execute or cover the page are not allowed in it.
export const recipeStyles: string = `
:root{
  --background:#0E262B;--paper:#173A41;--surface:#173A41;--surface-alt:#123036;
  --text:#EFE9DB;--text-muted:#A9BFBB;
  --ink:#EFE9DB;--ink-muted:#A9BFBB;
  --accent:#E7B04A;--accent-bright:#F0C26A;--accent-deep:#3A5459;--on-accent:#1B1A14;
  --line:#2A5158;--paper-line:#2A5158;
  --error:#A12830;--error-ink:#F0B9B9;
  --radius:18px;--radius-small:12px;--radius-control:12px;
  --font-display:'Marcellus',Georgia,serif;
  --font-body:'Public Sans','Segoe UI',sans-serif;
  --step-ring:280px;
}
body{background:var(--background);color:var(--text);font-family:var(--font-body);-webkit-font-smoothing:antialiased}
h1,h2,h3{font-family:var(--font-display);font-weight:400;letter-spacing:-.01em;color:var(--text)}
::selection{background:var(--accent);color:var(--on-accent)}

/* chrome: skip link, header, footer */
.skip-link{position:absolute;left:-9999px;top:0;z-index:100;background:var(--accent);color:var(--on-accent);padding:10px 18px;border-radius:0 0 var(--radius-small) 0;font-weight:600}
.skip-link:focus{left:0}
.ss-header{color:var(--text);background:var(--surface);border-bottom:1px solid var(--line)}
.ss-header a{color:var(--text);text-decoration:none;padding:8px 12px;border-radius:var(--radius-small);font-weight:500;transition:color .15s ease}
.ss-header a:hover{color:var(--accent)}
.ss-header a[aria-current='page']{color:var(--accent);font-weight:600}
.ss-brand{display:inline-flex;align-items:center;gap:10px}
.ss-brand img,.ss-brand svg{display:block}
.ss-brand-name{font-family:var(--font-display);font-size:20px;color:var(--text);letter-spacing:-.01em}
.ss-header-menu{position:relative}
.ss-header-menu summary{display:grid;place-items:center;width:40px;height:40px;border:1.5px solid var(--line);border-radius:var(--radius-small);cursor:pointer;color:var(--text);background:transparent;list-style:none}
.ss-header-menu summary::-webkit-details-marker{display:none}
.ss-header-menu summary:hover,.ss-header-menu[open] summary{border-color:var(--accent);color:var(--accent)}
.ss-header-drawer{position:absolute;top:calc(100% + 10px);inset-inline-end:0;z-index:60;display:grid;min-width:230px;padding:10px;background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);box-shadow:none}
.ss-header-drawer a{display:block}
.ss-footer{background:#0B1F23;color:var(--text)}
.ss-footer a{color:var(--text-muted);text-decoration:none;display:inline-block;padding:4px 0;transition:color .15s ease}
.ss-footer a:hover{color:var(--accent)}
.ss-footer-group{display:grid;gap:6px;align-content:start}
.ss-footer-group h2{font-family:var(--font-body);font-size:14px;font-weight:600;color:var(--text);margin:0 0 4px}
.ss-footer-small{color:var(--text-muted);font-size:14px;line-height:1.55}

/* controls */
button.ss-primary{background:var(--accent);color:var(--on-accent);border:0;border-radius:999px;min-height:48px;font-weight:600;padding:0 28px;cursor:pointer;transition:background .2s ease,transform .2s ease}
button.ss-primary:hover{background:var(--accent-bright)}
button.ss-primary:active{background:#C89A34}
button.ss-primary[aria-disabled='true']{background:#4E6B6E;color:var(--on-accent);cursor:not-allowed}
button.ss-primary:focus-visible{outline:3px solid var(--text);outline-offset:2px}
button.ss-secondary{background:var(--surface);color:var(--text);border:1px solid var(--line);border-radius:var(--radius-small);min-height:44px;padding:0 18px;font-weight:600;font-size:15px;cursor:pointer;transition:border-color .2s ease,color .2s ease,background .2s ease}
button.ss-secondary:hover{border-color:var(--accent);color:var(--accent);background:rgba(233,180,76,.08)}
button.ss-secondary:active{background:rgba(233,180,76,.18)}
button.ss-secondary:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
.ss-link{background:none;border:0;color:var(--accent);font:inherit;font-weight:600;text-decoration:underline;text-underline-offset:3px;padding:10px 4px;cursor:pointer}
.ss-link:hover{color:var(--accent-bright)}
.ss-link:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
a:focus-visible,summary:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
/* Paper grounds re-map the ink tokens: cream is the ink of the teal ground,
   the warm paper cards read in the site's dark ink. */
.ss-tool,.ss-plan,.ss-band,.zdc-table table,textarea,input[type='email'],input[type='text'],input[type='number'],input[type='date'],select{
  --text:var(--ink);--text-muted:var(--ink-muted);
}
.ss-plan{color:var(--ink)}
select,input[type='text'],input[type='number'],input[type='date']{background:var(--surface);color:var(--ink);border:1px solid var(--line);border-radius:var(--radius-small);min-height:48px;padding:0 14px;font-family:var(--font-body);font-size:16px}
select:hover,input[type='text']:hover,input[type='number']:hover,input[type='date']:hover{border-color:var(--ink)}
.ss-tool select:focus-visible,.ss-tool input:focus-visible{outline-color:var(--error-ink)}
.element-dot{width:10px;height:10px;border-radius:50%;display:inline-block}
.element-dot.fire{background:#E4693B}.element-dot.earth{background:#7C9A5A}.element-dot.air{background:#D9C25E}.element-dot.water{background:#5E9BB0}

/* the tool: paper bench on the night ground; the answer lands in a night well */
.ss-tool{background:var(--surface);color:var(--ink);border:1px solid var(--line);border-radius:var(--radius);box-shadow:none}
.ss-tool .ss-field-label{color:var(--ink-muted)}
.ss-tool .ss-hint{color:var(--ink-muted)}
.zdc-form{display:grid;gap:16px}
.zdc-result:empty{display:none}
.zdc-well{background:var(--surface-alt);border:1px solid var(--line);border-radius:14px;padding:18px;display:grid;gap:12px;color:var(--text)}
.zdc-ring-wrap{display:grid;place-items:center}
.zdc-ring{width:min(var(--step-ring),100%);height:auto}
.zdc-ring-track{fill:none;stroke:#2A5158;stroke-width:1.5}
.zdc-tick line{stroke:#2A5158;stroke-width:1.5}
.zdc-tick text{fill:var(--ink-muted);font-size:11px;font-family:var(--font-body)}
.zdc-tick.is-in line{stroke:var(--accent)}
.zdc-tick.is-in text{fill:var(--accent);font-weight:600}
.zdc-chord{stroke:var(--accent);stroke-width:3.5;stroke-linecap:round;stroke-dasharray:240;animation:zdc-draw .45s ease-out both}
.zdc-node.fire{fill:#E4693B}.zdc-node.earth{fill:#7C9A5A}.zdc-node.air{fill:#D9C25E}.zdc-node.water{fill:#5E9BB0}
.zdc-score{fill:var(--accent);font-family:var(--font-display);font-size:54px;text-anchor:middle;animation:zdc-pop .4s ease-out both}
.zdc-score-word{fill:var(--text);font-size:12.5px;font-weight:600;font-family:var(--font-body);text-anchor:middle;animation:zdc-pop .4s ease-out both}
.zdc-pair{font-family:var(--font-display);font-size:26px;line-height:1.15;margin:0}
.zdc-verdict{color:var(--accent);font-weight:600;font-size:15px;margin:0}
.zdc-aspect{color:var(--ink-muted);font-size:14px;margin:0}
.zdc-reading{font-size:15.5px;line-height:1.6;margin:0}
.zdc-actions{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:4px}
.zdc-notice{color:var(--accent-bright);font-size:14px;margin:0}
.zdc-element{display:inline-flex;align-items:center;gap:8px;font-size:14px;color:var(--ink-muted);text-transform:capitalize}
.zdc-derived{color:var(--error-ink);font-weight:600;font-size:14px}
.zdc-derived-wrap{display:flex;flex-direction:column;gap:6px}
.zdc-cusp{max-width:48ch;color:var(--ink-muted);font-size:12px;line-height:1.45}
.zdc-warn{color:var(--error);font-weight:500;font-size:14px}
.zdc-score-breakdown{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.zdc-score-breakdown>div{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 12px;background:var(--surface);border:1px solid var(--line);border-radius:10px;font-size:13px;color:var(--ink-muted)}
.zdc-score-breakdown strong{color:var(--accent);font-size:18px;font-variant-numeric:tabular-nums}
.zdc-dimensions{display:grid;gap:12px;margin-top:4px}
.zdc-dimensions h3{font:600 16px/1.3 var(--font-body);margin:0}
.zdc-dimension-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 18px}
.zdc-dimension{display:grid;gap:6px;min-width:0}
.zdc-dimension-label{display:flex;justify-content:space-between;gap:8px;font-size:13px;color:var(--ink)}
.zdc-dimension-label span:last-child{color:var(--ink-muted);font-variant-numeric:tabular-nums}
.zdc-dimension-track{height:8px;background:var(--line);border-radius:999px;overflow:hidden}
.zdc-dimension-track>span{display:block;height:100%;background:#6D946F;border-radius:inherit;transition:width .35s ease}
.zdc-dimension-note{font-size:11px;line-height:1.45;color:var(--ink-muted);margin:0}
.zdc-story-section{display:grid;gap:10px;margin-block:8px}
.zdc-story-section h3,.zdc-takeaway h3{font:600 19px/1.3 var(--font-display);margin:0}
.zdc-story-section p,.zdc-dimension-reading p{font-size:15px;line-height:1.72;margin:0;color:var(--ink)}
.zdc-dimension-readings{display:grid;gap:0;margin-block:8px}
.zdc-dimension-reading{display:grid;gap:10px;padding-block:20px;border-top:1px solid var(--line)}
.zdc-dimension-reading header{display:flex;align-items:baseline;justify-content:space-between;gap:16px}
.zdc-dimension-reading h3{font:400 25px/1.2 var(--font-display);margin:0}
.zdc-dimension-reading header strong{color:var(--accent);font:400 26px/1 var(--font-display);font-variant-numeric:tabular-nums}
.zdc-takeaways{display:grid;gap:12px}
.zdc-takeaway{padding:18px;background:var(--surface-alt);border:1px solid var(--line);border-radius:12px}
.zdc-takeaway h3{margin-block-end:10px}
.zdc-takeaway ul{display:grid;gap:10px;margin:0;padding-inline-start:20px}
.zdc-takeaway li{font-size:14px;line-height:1.6;color:var(--ink-muted)}
.zdc-takeaway.is-strength{border-inline-start:3px solid #6D946F}
.zdc-takeaway.is-challenge{border-inline-start:3px solid #C98462}
.zdc-takeaway.is-tip{border-inline-start:3px solid var(--accent)}
.zdc-credit{margin:0;color:var(--ink-muted);font-size:12px;line-height:1.5}
.zdc-credit a{color:var(--accent-bright);text-underline-offset:3px}
.zdc-next-step{display:grid;gap:10px;padding:20px;background:var(--surface-alt);border:1px solid var(--line);border-radius:14px}
.zdc-next-step>p{margin:0;color:var(--ink-muted);font-size:14px;line-height:1.55}
.zdc-next-step .zdc-next-step-kicker{color:var(--accent);font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase}
.zdc-next-offer{display:grid;justify-items:start;gap:7px}
.zdc-next-offer button{min-width:min(100%,280px)}
.zdc-next-offer button:disabled{background:#4E6B6E;color:var(--on-accent);cursor:not-allowed;opacity:.9}
.zdc-next-offer p{margin:0;color:var(--ink-muted);font-size:12px;line-height:1.45}
.zdc-next-step>div:last-child{display:flex;flex-wrap:wrap;gap:8px 20px}
.zdc-next-step>div:last-child a{color:var(--accent-bright);font-size:13px;font-weight:600;text-underline-offset:3px}
@keyframes zdc-draw{from{stroke-dashoffset:240}to{stroke-dashoffset:0}}
@keyframes zdc-pop{from{opacity:0}to{opacity:1}}

/* sections below the tool */
.ss-lead{color:var(--text-muted)}
.zdc-steps{list-style:none;counter-reset:zstep;margin:0;padding:0;display:grid;gap:20px;max-width:72ch}
.zdc-steps li{counter-increment:zstep;position:relative;padding-left:46px}
.zdc-steps li::before{content:counter(zstep);position:absolute;left:0;top:2px;width:30px;height:30px;display:grid;place-items:center;border:1.5px solid var(--accent);border-radius:50%;color:var(--accent);font-weight:600;font-size:15px}
.zdc-steps h3{font-size:19px;margin:0 0 6px}
.zdc-steps p{margin:0;color:var(--text-muted);line-height:1.6}
.zdc-table{margin:26px 0 0}
.zdc-table figcaption{color:var(--text-muted);font-size:14px;line-height:1.5;margin:0 0 12px}
.zdc-table table{width:100%;border-collapse:collapse;background:var(--surface);color:var(--ink);font-size:15px;border-radius:var(--radius-small);overflow:hidden}
.zdc-table th,.zdc-table td{padding:11px 16px;text-align:left;border-bottom:1px solid var(--paper-line)}
.zdc-table thead th{background:var(--surface-alt);color:var(--ink);font-size:13px;font-weight:600}
.zdc-table tbody th{font-weight:600}
.zdc-table tbody tr:last-child th,.zdc-table tbody tr:last-child td{border-bottom:0}
@media (max-width:47.99rem){.zdc-table th,.zdc-table td{padding:10px 8px}.zdc-table table{font-size:14px}}
.zdc-table td a,.zdc-table figcaption a{color:var(--accent-bright);text-decoration:underline;text-underline-offset:3px}
.home-ctas{display:flex;flex-wrap:wrap;gap:10px 26px;justify-content:center;margin:20px 0 0;padding:0 24px}
.home-ctas a{color:var(--accent);font-weight:600;text-decoration:underline;text-underline-offset:3px;padding:8px 2px}
.home-ctas a:hover{color:var(--accent-bright)}
.home-ctas a.ss-primary{display:inline-flex;align-items:center;background:var(--accent);color:var(--on-accent);text-decoration:none;border-radius:999px;min-height:48px;padding:0 28px}
.home-ctas a.ss-primary:hover{background:var(--accent-bright);color:var(--on-accent)}
.home-ctas a.ss-primary:active{background:#C89A34}
.home-ctas a.ss-primary:focus-visible{outline:3px solid var(--text);outline-offset:2px}
.home-cta-disabled{display:grid;justify-items:center;gap:7px}
.home-ctas button.ss-primary:disabled{background:#4E6B6E;color:var(--on-accent);cursor:not-allowed;opacity:.9}
.home-cta-hint{max-width:280px;color:var(--text-muted);font-size:13px;line-height:1.45}
.back-tool{margin:24px 0 0}
.back-tool a{color:var(--accent);font-weight:600;text-decoration:underline;text-underline-offset:3px;padding:8px 2px}
.back-tool a:hover{color:var(--accent-bright)}

@media (max-width:640px){
  .zdc-well{padding:16px}
  .zdc-actions{width:100%}
  .zdc-actions button{flex:1 1 auto}
}
/* Inner pages: contact form, pricing plan actions, legal documents */
textarea,input[type='email']{background:var(--surface);color:var(--ink);border:2px solid #3A5F66;border-radius:var(--radius-small);font-family:var(--font-body);font-size:16px}
textarea{padding:12px 14px;line-height:1.55;min-height:150px}
input[type='email']{min-height:48px;padding:0 14px}
textarea:hover,input[type='email']:hover{border-color:var(--ink)}
textarea:focus-visible,input[type='email']:focus-visible{outline:3px solid var(--accent);outline-offset:2px;border-color:var(--ink)}
.zdc-form-row{display:flex;flex-direction:column}
.zdc-form-row label{font-weight:600;font-size:15px;margin-bottom:8px}
.zdc-form-row input,.zdc-form-row textarea{width:100%}
.zdc-contact-form{max-width:640px;display:flex;flex-direction:column;gap:18px}
.zdc-contact-form button:disabled{opacity:.7;cursor:wait}
.zdc-contact-status{min-height:22px;font-size:15px;color:var(--ink-muted)}
.zdc-checked{font-size:14px;color:var(--ink-muted);margin-top:10px}
.ss-plan-action a.ss-primary{display:inline-flex;align-items:center;justify-content:center;background:var(--accent);color:var(--on-accent);border:0;border-radius:var(--radius-small);min-height:48px;padding:0 28px;font-weight:600;text-decoration:none;cursor:pointer;transition:background .15s ease}
.ss-plan-action a.ss-primary:hover{background:var(--accent-bright)}
.ss-plan-action a.ss-primary:active{background:#C89A34}
.ss-plan-action a.ss-primary:focus-visible{outline:3px solid var(--text);outline-offset:2px}
.ss-plan-action a.ss-secondary{display:inline-flex;align-items:center;justify-content:center;background:transparent;color:var(--text);border:1.5px solid #6E9AA1;border-radius:var(--radius-small);min-height:44px;padding:0 18px;font-weight:600;font-size:15px;text-decoration:none;cursor:pointer;transition:border-color .15s ease,color .15s ease,background .15s ease}
.ss-plan-action a.ss-secondary:hover{border-color:var(--accent);color:var(--accent);background:rgba(233,180,76,.08)}
.ss-plan-action a.ss-secondary:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
@media (prefers-reduced-motion: reduce){*{transition:none!important;animation:none!important}}

/* Warm editorial direction: an offset introduction, compact paired inputs,
   and a paper result surface keep the tool distinct from the reference. */
.ss-hero{background:transparent;border-bottom:1px solid var(--line);padding-block:clamp(44px,7vw,88px) clamp(48px,7vw,80px)}
.ss-hero-head>:is(h1,:has(h1)){justify-self:start;text-align:left;max-inline-size:15ch}
.ss-hero-tool .ss-tool{max-inline-size:56rem;margin-inline:auto}
.ss-tool-body[data-split]:not(:has(.zdc-result:not(:empty))){grid-template-columns:minmax(0,1fr)}
.ss-tool-body[data-split]:has(.zdc-result:not(:empty)){grid-template-columns:minmax(0,1fr)}
.zdc-result-main{padding-block:clamp(36px,6vw,76px);background:var(--background)}
.zdc-result-heading{max-inline-size:58rem;margin:0 auto 30px;padding-inline:24px;text-align:center}
.zdc-result-heading h1{font:400 clamp(34px,5vw,52px)/1.08 var(--font-display);margin:0 0 12px}
.zdc-result-heading>p:last-child{max-inline-size:58ch;margin:0 auto;color:var(--text-muted);font-size:17px;line-height:1.55}
.zdc-result-eyebrow{margin:0 0 12px;color:var(--accent);font-size:12px;font-weight:700;letter-spacing:.16em;text-transform:uppercase}
.zdc-result-page{width:min(calc(100vw - 48px),900px);max-width:900px;min-width:0;box-sizing:border-box;margin-inline:auto;padding-inline:24px}
.zdc-result-page [data-capability],.zdc-result-page .ss-tool,.zdc-result-page .ss-tool-body,.zdc-result-page .ss-tool-part,.zdc-result-page .zdc-result,.zdc-result-page .zdc-well{width:100%;min-width:0;box-sizing:border-box}
.zdc-result-page .ss-tool{max-inline-size:none;margin:0;padding:0;border:0;background:transparent;box-shadow:none}
.zdc-result-page .ss-tool-body{display:block}
.zdc-result-page .ss-tool-part{gap:0}
.zdc-result-page .zdc-well{max-inline-size:800px;margin-inline:auto;padding:clamp(20px,4vw,40px);gap:18px;background:var(--surface);box-shadow:none}
.zdc-result-empty{display:grid;justify-items:center;gap:16px;max-width:600px;margin:0 auto;padding:48px 24px;text-align:center;background:var(--surface);border:1px solid var(--line);border-radius:18px}
.zdc-result-empty p{margin:0;color:var(--text-muted);line-height:1.6}
.ss-hero-intro{margin-block-start:var(--space-s)}
.ss-hero-intro p{color:var(--text-muted)}
.zdc-mode-toggle{display:block;width:fit-content;margin-inline:auto;border:1px solid var(--line);border-radius:999px;background:var(--background);color:var(--text-muted);padding:8px 16px;font:inherit;font-size:14px;cursor:pointer}
.zdc-mode-toggle.is-active{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}
.zdc-mode-toggle:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.zdc-people{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:18px!important}
.zdc-person{grid-column:auto!important;display:flex;flex-direction:column;align-items:stretch;gap:10px;padding:18px;background:var(--surface);border:1px solid var(--line);border-radius:14px}
.zdc-person>label{font-weight:600;color:var(--text);font-size:14px}
.zdc-person>input{width:100%;min-height:48px;padding:0 14px;background:var(--surface);color:var(--ink);border:1px solid var(--line);border-radius:var(--radius-small);font:inherit}
.zdc-people .ss-field{display:flex;flex-direction:column;align-items:stretch;gap:8px;padding:0;border:0;background:transparent}
.zdc-people .ss-field-label{font-weight:600;color:var(--text)!important}
.zdc-people .ss-field-control{width:100%}
.zdc-people .ss-field-value{align-self:flex-start}
.ss-hero-tool .ss-primary{border-radius:999px}
.zdc-well{background:var(--surface-alt);color:var(--text)}
.zdc-score-word{fill:var(--text)}
.zdc-ring-track{stroke:#2A5158}
.zdc-tick line{stroke:#2A5158}
.zdc-tick text{fill:var(--ink-muted)}
.zdc-table td a,.zdc-table figcaption a{color:var(--accent-bright)}
.home-ctas a,.back-tool a{color:var(--accent-bright)}
@media(max-width:640px){.zdc-people{grid-template-columns:1fr!important}.ss-hero-head>:is(h1,:has(h1)){justify-self:center;text-align:center}}
@media(max-width:640px){.zdc-result-main{padding-block:32px}.zdc-result-page{padding-inline:14px}.zdc-result-heading{margin-bottom:22px;padding-inline:18px}.zdc-result-heading>p:last-child{font-size:15px}}
@media(min-width:760px){.zdc-takeaways{grid-template-columns:repeat(3,minmax(0,1fr))}.zdc-takeaway{padding:16px}}

/* shared reading measure: cap every section paragraph */
:where(.ss-section) p{max-inline-size:68ch}

/* score band scale: fill-toned chips, no outlines */
.zdc-band-scale{display:grid;gap:10px;margin:26px 0 0;max-inline-size:68ch}
.zdc-band-scale figcaption{font-size:15px;color:var(--text-muted);margin-bottom:2px}
.zdc-band{display:flex;align-items:center;gap:14px;padding:12px 16px;border-radius:var(--radius-small);background:var(--surface);color:var(--text);font-size:15px}
.zdc-band-chip{flex:0 0 auto;min-width:74px;text-align:center;padding:4px 10px;border-radius:999px;font-weight:600;color:var(--on-accent)}
.zdc-band-mixed{background:#4E6B6E}
.zdc-band-workable{background:#8A8A4A}
.zdc-band-strong{background:var(--accent)}
@media(max-width:640px){.zdc-band{flex-wrap:wrap}}
`;
