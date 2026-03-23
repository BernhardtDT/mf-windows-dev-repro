const resultEl = document.getElementById("result")!;

try {
  const remote = await import("remote_app/hello");
  // Workaround: named exports are collapsed into .default
  // This is a bug in @module-federation/vite — see https://github.com/module-federation/vite/issues/516
  const mod = remote.default ?? remote;
  resultEl.textContent = mod.greet();
  resultEl.style.color = "green";
} catch (err) {
  resultEl.textContent = `Failed to load remote: ${err}`;
  resultEl.style.color = "red";
  console.error(err);
}
