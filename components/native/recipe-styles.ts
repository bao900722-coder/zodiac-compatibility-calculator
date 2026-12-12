// The site's own visual recipe, written by the design stage and owned by the
// site's engineer from then on. PageRenderer links it in every page's <head>.
// The page's geometry is the platform's layout kit (app/frame.css); the site's
// look is this recipe and the styles its engineer writes. Rules that fetch,
// execute or cover the page are not allowed in it.
export const recipeStyles: string = `
:root{
  --background:#0C2A2E;--paper:#FAF6ED;--surface:var(--paper);--surface-alt:#123C41;
  --text:#F4EFE4;--text-muted:#B7C9C7;
  --ink:#14262A;--ink-muted:#5C5443;
  --accent:#E9B44C;--accent-bright:#F2C463;--accent-deep:#B98F35;--on-accent:#14262A;
  --line:#2C555B;--paper-line:#E7DFCB;
  --error:#A12830;--error-ink:#7A5B16;
  --radius:14px;--radius-small:10px;--radius-control:10px;
  --font-display:'Gloock',Georgia,serif;
  --font-body:'Instrument Sans','Segoe UI',sans-serif;
  --step-ring:280px;
}
body{background:var(--background);color:var(--text);font-family:var(--font-body);-webkit-font-smoothing:antialiased}
h1,h2,h3{font-family:var(--font-display);font-weight:400;letter-spacing:-.01em;color:var(--text)}
::selection{background:var(--accent);color:var(--on-accent)}

/* chrome: skip link, header, footer */
.skip-link{position:absolute;left:-9999px;top:0;z-index:100;background:var(--accent);color:var(--on-accent);padding:10px 18px;border-radius:0 0 var(--radius-small) 0;font-weight:600}
.skip-link:focus{left:0}
.ss-header{color:var(--text)}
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
.ss-header-drawer{position:absolute;top:calc(100% + 10px);inset-inline-end:0;z-index:60;display:grid;min-width:230px;padding:10px;background:var(--surface-alt);border:1px solid var(--line);border-radius:var(--radius);box-shadow:0 18px 44px rgba(4,13,15,.5)}
.ss-header-drawer a{display:block}
.ss-footer{background:#0A2124}
.ss-footer a{color:var(--text-muted);text-decoration:none;display:inline-block;padding:4px 0;transition:color .15s ease}
.ss-footer a:hover{color:var(--accent)}
.ss-footer-group{display:grid;gap:6px;align-content:start}
.ss-footer-group h2{font-family:var(--font-body);font-size:14px;font-weight:600;color:var(--text);margin:0 0 4px}
.ss-footer-small{color:var(--text-muted);font-size:14px;line-height:1.55}

/* controls */
button.ss-primary{background:var(--accent);color:var(--on-accent);border:0;border-radius:var(--radius-small);min-height:48px;font-weight:600;padding:0 28px;cursor:pointer;transition:background .15s ease,transform .15s ease}
button.ss-primary:hover{background:var(--accent-bright)}
button.ss-primary:active{background:#DCA43E}
button.ss-primary[aria-disabled='true']{background:var(--accent-deep);color:#2E2410;cursor:not-allowed}
button.ss-primary:focus-visible{outline:3px solid var(--text);outline-offset:2px}
button.ss-secondary{background:transparent;color:var(--text);border:1.5px solid #6E9AA1;border-radius:var(--radius-small);min-height:44px;padding:0 18px;font-weight:600;font-size:15px;cursor:pointer;transition:border-color .15s ease,color .15s ease,background .15s ease}
button.ss-secondary:hover{border-color:var(--accent);color:var(--accent);background:rgba(233,180,76,.08)}
button.ss-secondary:active{background:rgba(233,180,76,.18)}
button.ss-secondary:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
.ss-link{background:none;border:0;color:var(--accent);font:inherit;font-weight:600;text-decoration:underline;text-underline-offset:3px;padding:10px 4px;cursor:pointer}
.ss-link:hover{color:var(--accent-bright)}
.ss-link:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
a:focus-visible,summary:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
/* Paper grounds re-map the ink tokens: cream is the ink of the teal ground,
   the warm paper cards read in the site's dark ink. */
.ss-tool,.ss-plan,.ss-band,.zdc-table table,textarea,input[type='email'],input[type='text'],input[type='number'],select{
  --text:var(--ink);--text-muted:var(--ink-muted);
}
.ss-plan{color:var(--ink)}
select,input[type='text'],input[type='number']{background:var(--surface);color:var(--ink);border:2px solid #6E6552;border-radius:var(--radius-small);min-height:48px;padding:0 14px;font-family:var(--font-body);font-size:16px}
select:hover,input[type='text']:hover,input[type='number']:hover{border-color:var(--ink)}
.ss-tool select:focus-visible,.ss-tool input:focus-visible{outline-color:var(--error-ink)}
.element-dot{width:10px;height:10px;border-radius:50%;display:inline-block}
.element-dot.fire{background:#E4693B}.element-dot.earth{background:#7C9A5A}.element-dot.air{background:#D9C25E}.element-dot.water{background:#5E9BB0}

/* the tool: paper bench on the night ground; the answer lands in a night well */
.ss-tool{background:var(--surface);color:var(--ink);border-radius:var(--radius)}
.ss-tool .ss-field-label{color:var(--ink-muted)}
.ss-tool .ss-hint{color:var(--ink-muted)}
.zdc-form{display:grid;gap:16px}
.zdc-result:empty{display:none}
.zdc-well{background:var(--surface-alt);border-radius:8px;padding:18px;display:grid;gap:12px;color:var(--text)}
.zdc-ring-wrap{display:grid;place-items:center}
.zdc-ring{width:min(var(--step-ring),100%);height:auto}
.zdc-ring-track{fill:none;stroke:#2C555B;stroke-width:1.5}
.zdc-tick line{stroke:#3C646B;stroke-width:1.5}
.zdc-tick text{fill:#A9BFBD;font-size:11px;font-family:var(--font-body)}
.zdc-tick.is-in line{stroke:var(--accent)}
.zdc-tick.is-in text{fill:var(--accent);font-weight:600}
.zdc-chord{stroke:var(--accent);stroke-width:3.5;stroke-linecap:round;stroke-dasharray:240;animation:zdc-draw .45s ease-out both}
.zdc-node.fire{fill:#E4693B}.zdc-node.earth{fill:#7C9A5A}.zdc-node.air{fill:#D9C25E}.zdc-node.water{fill:#5E9BB0}
.zdc-score{fill:var(--accent);font-family:var(--font-display);font-size:54px;text-anchor:middle;animation:zdc-pop .4s ease-out both}
.zdc-score-word{fill:var(--text);font-size:12.5px;font-weight:600;font-family:var(--font-body);text-anchor:middle;animation:zdc-pop .4s ease-out both}
.zdc-pair{font-family:var(--font-display);font-size:26px;line-height:1.15;margin:0}
.zdc-verdict{color:var(--accent);font-weight:600;font-size:15px;margin:0}
.zdc-aspect{color:#AEC3C1;font-size:14px;margin:0}
.zdc-reading{font-size:15.5px;line-height:1.6;margin:0}
.zdc-actions{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:4px}
.zdc-notice{color:var(--accent-bright);font-size:14px;margin:0}
.zdc-element{display:inline-flex;align-items:center;gap:8px;font-size:14px;color:var(--ink-muted);text-transform:capitalize}
.zdc-derived{color:var(--error-ink);font-weight:600;font-size:14px}
.zdc-warn{color:var(--error);font-weight:500;font-size:14px}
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
.zdc-table thead th{background:#EFE7D2;color:#4A4335;font-size:13px;font-weight:600}
.zdc-table tbody th{font-weight:600}
.zdc-table tbody tr:last-child th,.zdc-table tbody tr:last-child td{border-bottom:0}
.zdc-table td a,.zdc-table figcaption a{color:var(--accent-bright);text-decoration:underline;text-underline-offset:3px}
.home-ctas{display:flex;flex-wrap:wrap;gap:10px 26px;justify-content:center;margin:20px 0 0;padding:0 24px}
.home-ctas a{color:var(--accent);font-weight:600;text-decoration:underline;text-underline-offset:3px;padding:8px 2px}
.home-ctas a:hover{color:var(--accent-bright)}
.back-tool{margin:24px 0 0}
.back-tool a{color:var(--accent);font-weight:600;text-decoration:underline;text-underline-offset:3px;padding:8px 2px}
.back-tool a:hover{color:var(--accent-bright)}

@media (max-width:640px){
  .zdc-well{padding:16px}
  .zdc-actions{width:100%}
  .zdc-actions button{flex:1 1 auto}
}
/* Inner pages: contact form, pricing plan actions, legal documents */
textarea,input[type='email']{background:var(--surface);color:var(--ink);border:2px solid #6E6552;border-radius:var(--radius-small);font-family:var(--font-body);font-size:16px}
textarea{padding:12px 14px;line-height:1.55;min-height:150px}
input[type='email']{min-height:48px;padding:0 14px}
textarea:hover,input[type='email']:hover{border-color:var(--ink)}
textarea:focus-visible,input[type='email']:focus-visible{outline:3px solid var(--accent);outline-offset:2px;border-color:var(--ink)}
.zdc-form-row{display:flex;flex-direction:column}
.zdc-form-row label{font-weight:600;font-size:15px;margin-bottom:8px}
.zdc-form-row input,.zdc-form-row textarea{width:100%}
.zdc-contact-form{max-width:640px;display:flex;flex-direction:column;gap:18px}
.zdc-contact-form button:disabled{opacity:.7;cursor:wait}
.zdc-contact-status{min-height:22px;font-size:15px;color:#5C5443}
.zdc-checked{font-size:14px;color:#5C5443;margin-top:10px}
.ss-plan-action a.ss-primary{display:inline-flex;align-items:center;justify-content:center;background:var(--accent);color:var(--on-accent);border:0;border-radius:var(--radius-small);min-height:48px;padding:0 28px;font-weight:600;text-decoration:none;cursor:pointer;transition:background .15s ease}
.ss-plan-action a.ss-primary:hover{background:var(--accent-bright)}
.ss-plan-action a.ss-primary:active{background:#DCA43E}
.ss-plan-action a.ss-primary:focus-visible{outline:3px solid var(--text);outline-offset:2px}
.ss-plan-action a.ss-secondary{display:inline-flex;align-items:center;justify-content:center;background:transparent;color:var(--text);border:1.5px solid #6E9AA1;border-radius:var(--radius-small);min-height:44px;padding:0 18px;font-weight:600;font-size:15px;text-decoration:none;cursor:pointer;transition:border-color .15s ease,color .15s ease,background .15s ease}
.ss-plan-action a.ss-secondary:hover{border-color:var(--accent);color:var(--accent);background:rgba(233,180,76,.08)}
.ss-plan-action a.ss-secondary:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
@media (prefers-reduced-motion: reduce){*{transition:none!important;animation:none!important}}
`;
