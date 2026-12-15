const requested = new URLSearchParams(location.search).get("lang");
const lang = ["ja", "en"].includes(requested) ? requested : document.documentElement.lang;
document.documentElement.lang = lang;
for (const node of document.querySelectorAll("[data-en], [data-ja]")) {
  node.hidden = !node.hasAttribute("data-" + lang);
}
for (const node of document.querySelectorAll("[data-" + lang + "-url]")) {
  node.setAttribute(node.matches("a") ? "href" : "src", node.getAttribute("data-" + lang + "-url"));
}
for (const video of document.querySelectorAll("video")) {
  video.load();
  video.addEventListener("play", () => {
    for (const other of document.querySelectorAll("video")) if (video !== other) other.pause();
  });
}
document.querySelector("#" + lang + "-link").setAttribute("aria-current", "page");
if (document.querySelector(".shelf") && ["#video-title", "#home-run-title"].includes(location.hash)) {
  location.replace("./media/?lang=" + lang + location.hash);
}
