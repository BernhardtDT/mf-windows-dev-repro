const resultEl = document.getElementById("result")!;

try {
  const remote = await import("remote_app/hello");
  resultEl.textContent = remote.greet();
  resultEl.style.color = "green";
} catch (err) {
  resultEl.textContent = `Failed to load remote: ${err}`;
  resultEl.style.color = "red";
  console.error(err);
}
