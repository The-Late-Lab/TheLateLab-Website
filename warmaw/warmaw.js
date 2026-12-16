const requested = new URLSearchParams(location.search).get("lang");
const lang = ["en", "es"].includes(requested) ? requested : document.documentElement.lang;
document.documentElement.lang = lang;
for (const node of document.querySelectorAll("[data-en], [data-es]")) {
  node.hidden = !node.hasAttribute("data-" + lang);
}
document.querySelector("#" + lang + "-link").setAttribute("aria-current", "page");
