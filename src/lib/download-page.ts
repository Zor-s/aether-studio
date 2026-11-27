/** Download the prepared page without changing the saved draft. */
export function downloadPage(html: string, title: string) {
  if (!html) return;
  const name = title.trim().replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "").slice(0, 64) || "my-page";
  const url = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${name}.html`;
  document.body.appendChild(link);
  try {
    link.click();
  } finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
