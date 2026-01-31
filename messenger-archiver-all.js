// ==UserScript==
// @name         Facebook Messages Bulk Archive
// @namespace    https://facebook.com/messages
// @version      2026.03
// @description  Adds an Archive All button to Facebook Messages
// @match        https://www.facebook.com/messages/*
// @grant        none
// ==/UserScript==

(function () {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  console.log("[FB Archive] Userscript loaded");

  /* ---------------- TOAST ---------------- */

  function showToast(message, duration = 4000) {
    const toast = document.createElement("div");
    toast.textContent = message;

    toast.style.cssText = `
      position: fixed;
      bottom: 30px;
      right: 30px;
      z-index: 10000;
      background: rgba(24, 119, 242, 0.95);
      color: white;
      padding: 12px 16px;
      border-radius: 10px;
      font-size: 14px;
      font-weight: 500;
      box-shadow: 0 6px 20px rgba(0,0,0,0.25);
      opacity: 0;
      transform: translateY(10px);
      transition: opacity 0.3s ease, transform 0.3s ease;
      pointer-events: none;
    `;

    document.body.appendChild(toast);

    requestAnimationFrame(() => {
      toast.style.opacity = "1";
      toast.style.transform = "translateY(0)";
    });

    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateY(10px)";
      setTimeout(() => toast.remove(), 300);
    }, duration);
  }

  /* ---------------- BUTTON ---------------- */

  function createButton() {
    if (document.getElementById("fb-archive-all-btn")) return;

    const btn = document.createElement("button");
    btn.id = "fb-archive-all-btn";
    btn.textContent = "Archive ALL Chats";
    btn.style.cssText = `
      position: fixed;
      top: 80px;
      right: 20px;
      z-index: 9999;
      padding: 10px 14px;
      background: #1877f2;
      color: white;
      border: none;
      border-radius: 8px;
      font-weight: bold;
      cursor: pointer;
    `;

    btn.onclick = async () => {
      btn.disabled = true;
      btn.textContent = "Archiving...";
      showToast("📦 Archiving chats… this may take a while", 3000);

      await archiveAll();

      btn.textContent = "Done";
    };

    document.body.appendChild(btn);
  }

  /* ---------------- ARCHIVE LOGIC ---------------- */

  async function archiveAll() {
    console.log("[FB Archive] Starting full sweep");

    let archivedCount = 0;
    let safetyCounter = 0;

    while (safetyCounter < 5000) {
      safetyCounter++;

      const threads = document.querySelectorAll('[role="row"]');
      let archivedThisPass = false;

      for (const thread of threads) {
        try {
          thread.scrollIntoView({ block: "center" });
          await sleep(500);

          thread.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
          await sleep(500);

          const menuBtn = thread.querySelector(
            '[aria-label*="More"], [aria-label*="Actions"]',
          );
          if (!menuBtn) continue;

          menuBtn.click();
          await sleep(500);

          const archiveBtn = [
            ...document.querySelectorAll('[role="menuitem"]'),
          ].find((el) => /archive/i.test(el.textContent));

          if (!archiveBtn) {
            document.body.click();
            continue;
          }

          archiveBtn.click();
          archivedCount++;
          archivedThisPass = true;

          console.log(`[FB Archive] Archived #${archivedCount}`);
          await sleep(1200); // IMPORTANT: keep this slow

          break; // DOM changes → re-scan
        } catch {
          // ignore and continue
        }
      }

      if (!archivedThisPass) {
        const last = threads[threads.length - 1];
        if (last) {
          last.scrollIntoView({ block: "end" });
          await sleep(1500);
        } else {
          break;
        }
      }
    }

    showToast(`✅ Finished archiving ${archivedCount} chats`, 6000);
  }

  /* ---------------- SPA OBSERVER ---------------- */

  const observer = new MutationObserver(() => {
    if (location.pathname.startsWith("/messages")) {
      createButton();
    }
  });

  observer.observe(document.body, { childList: true, subtree: true });
})();
