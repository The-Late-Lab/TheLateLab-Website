const form = document.querySelector("form");
const files = document.querySelector(".files");
const statusLine = document.querySelector('[role="status"]');
const field = document.querySelector("#pin");
const text = (en, ja) => document.documentElement.lang === "ja" ? ja : en;
let key;
async function decrypt(id, material) {
  const res = await fetch("./" + id + ".bin", { cache: "no-store" });
  if (!res.ok) throw new Error("Unavailable");
  const bytes = new Uint8Array(await res.arrayBuffer());
  const aes = await crypto.subtle.deriveKey({
    name: "PBKDF2", salt: bytes.subarray(0, 16), iterations: 600000, hash: "SHA-256"
  }, material, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
  return crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes.subarray(16, 28) }, aes, bytes.subarray(28));
}
form.addEventListener("submit", async event => {
  event.preventDefault();
  form.querySelector("button").disabled = true;
  statusLine.textContent = text("Checking code…", "確認中…");
  try {
    const code = field.value.toUpperCase().replace(/[\s-]/g, "");
    const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(code), "PBKDF2", false, ["deriveKey"]);
    await decrypt("check", material);
    key = material;
    field.value = "";
    form.hidden = true;
    files.hidden = false;
    statusLine.textContent = text("Choose your device.", "端末を選んでください。");
    files.querySelector("button").focus();
  } catch (e) {
    statusLine.textContent = e.name === "OperationError" ? text("Check the code and try again.", "コードをもう一度確認してください。") :
      text("Downloads unavailable. Try the browser demo.", "ダウンロードできません。ブラウザ版をお試しください。");
  } finally { form.querySelector("button").disabled = false; }
});
for (const button of files.querySelectorAll("button")) {
  button.addEventListener("click", async () => {
    const id = button.dataset.file;
    const win = id === "windows";
    for (const b of files.querySelectorAll("button")) b.disabled = true;
    statusLine.textContent = text("Preparing your download… Keep this tab open.", "ダウンロードを準備しています。このページを閉じないでください。");
    try {
      const data = await decrypt(id, key);
      const a = document.createElement("a");
      a.download = win ? "Arcade-Lab-Windows.zip" : "Arcade-Lab-Android.apk";
      a.href = URL.createObjectURL(new Blob([data],{type:win ? "application/zip" : "application/vnd.android.package-archive"}));
      a.textContent = text("Save ", "保存 ") + a.download;
      statusLine.replaceChildren(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); if (a.isConnected) statusLine.replaceChildren(); }, 180000);
    } catch { statusLine.textContent = text("Download failed. Retry or play in the browser.", "もう一度試すか、ブラウザで遊んでください。"); }
    finally { for (const b of files.querySelectorAll("button")) b.disabled = false; }
  });
}
