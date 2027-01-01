// Counts visits with Cloudflare Web Analytics: no cookies, and only on the live site.
// The token isn't a secret. It only says which site the visit is for.
if (/^(www\.)?thenexusleague\.ca$/.test(window.location.hostname)) {
  const script = document.createElement("script");
  script.type = "module";
  script.src = "https://static.cloudflareinsights.com/beacon.min.js";
  script.setAttribute("data-cf-beacon", '{"token": "b7fb60eee772470caa7124f18203c5cf"}');
  document.body.append(script);
}
