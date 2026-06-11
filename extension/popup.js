document.addEventListener("DOMContentLoaded", async () => {
  const status = document.getElementById("status");

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab && tab.url && /docs\.google\.com\/document\/d\//.test(tab.url)) {
      status.textContent = "Active on this Google Doc.";
      status.classList.add("active");
    } else {
      status.textContent = "Open a Google Doc to use this extension.";
    }
  } catch {
    status.textContent = "Could not check the current tab.";
  }
});
