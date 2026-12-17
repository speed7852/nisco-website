(() => {
  "use strict";

  const ids = Array.from({ length: 14 }, (_, index) => index + 1);
  const storeKey = "nisco_endeavour32_notes_v1";

  function setStatus(id, message) {
    const status = document.getElementById("saved" + id);
    if (status) status.textContent = message;
  }

  function readNote(id) {
    const field = document.getElementById("note" + id);
    if (!field) return "";
    return field.value;
  }

  function saveNote(id, showConfirmation) {
    const field = document.getElementById("note" + id);
    if (!field) return;
    try {
      localStorage.setItem(storeKey + "_" + id, field.value);
      setStatus(id, showConfirmation ? "Comment saved on this device ✓" : "Changes saved automatically");
    } catch (error) {
      setStatus(id, "Storage blocked by browser");
      if (showConfirmation) {
        window.alert("This browser is blocking local storage. Open the page in Chrome and allow site data, then try again.");
      }
    }
  }

  function loadNotes() {
    ids.forEach((id) => {
      const field = document.getElementById("note" + id);
      if (!field) return;
      try {
        field.value = localStorage.getItem(storeKey + "_" + id) || "";
        setStatus(id, "Notes are stored on this device");
      } catch (error) {
        setStatus(id, "Browser storage unavailable");
      }
      field.addEventListener("input", () => saveNote(id, false));
    });
  }

  function shortlistText() {
    return `Ford Endeavour 3.2L 4WD shortlist — Tamil Nadu

2016 Chennai Anna Nagar — ₹19.50L — 80,000 km
https://www.olx.in/item/cars-c84-used-ford-endeavour-in-anna-nagar-chennai-iid-1863700950

2017 Erode Rangampalaiyam — ₹19.40L — 71,300 km
https://www.olx.in/item/cars-c84-used-ford-endeavour-in-rangampalaiyam-erode-iid-1854941673

2017 Coimbatore Ganapathi — ₹18.99L — 1,01,000 km
https://www.olx.in/item/cars-c84-used-ford-endeavour-in-ganapathi-coimbatore-iid-1855147365

2016 Chennai Iyappanthangal — ₹17L — 1,20,000 km
https://www.olx.in/item/cars-c84-used-ford-endeavour-in-iyappanthangal-evp-park-avenue-chennai-iid-1852090004

2017 Coimbatore Kovaipudur — ₹12.70L — 2,07,000 km
https://www.cars24.com/buy-used-ford-endeavour-2017-cars-coimbatore-13789909717/

2016 Coimbatore Gandhipuram — ₹18.50L — 1,36,000 km (OLX search result)
2016 Coimbatore Old City — ₹22L — 1,05,000 km (OLX search result)
2017 Salem East — ₹16.75L — 1,35,000 km (OLX search result)
2018 Salem Kondanampatty — ₹17.90L — 1,70,000 km (OLX search result)
2016 Tiruppur — ₹21.50L — 72,000 km
2017 Tiruppur — ₹16.99L — 1,97,000 km (OLX search result)
2016 Madurai KK Nagar — ₹16.50L — 1,11,000 km (CarTrade inventory)
2017 Chennai Alwarpet — ₹23.50L — 88,200 km (CarTrade inventory)
2019 Chennai Navalur — ₹21L — 53,500 km (CarTrade inventory)

Search-result leads may not have direct ad links. Confirm availability, 3.2L engine and 4WD before visiting.`;
  }

  async function copyText(value, successMessage) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(value);
      } else {
        const helper = document.createElement("textarea");
        helper.value = value;
        helper.setAttribute("readonly", "");
        helper.style.position = "fixed";
        helper.style.opacity = "0";
        document.body.appendChild(helper);
        helper.select();
        const copied = document.execCommand("copy");
        helper.remove();
        if (!copied) throw new Error("Clipboard unavailable");
      }
      window.alert(successMessage);
    } catch (error) {
      window.prompt("Copy the text below", value);
    }
  }

  function exportNotes() {
    const output = ids.map((id) => "Vehicle " + id + "\n" + readNote(id)).join("\n\n");
    const blob = new Blob([output], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "nisco-endeavour-comments.txt";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  document.addEventListener("click", (event) => {
    const target = event.target.closest("button");
    if (!target) return;
    if (target.dataset.saveNote) saveNote(Number(target.dataset.saveNote), true);
    if (target.dataset.copyNote) copyText(readNote(Number(target.dataset.copyNote)), "Comment copied");
    if (target.dataset.action === "share") {
      const message = "Please review this Ford Endeavour 3.2L 4WD shortlist on NISCO: " + window.location.href;
      window.open("https://wa.me/?text=" + encodeURIComponent(message), "_blank", "noopener");
    }
    if (target.dataset.action === "copy-list") copyText(shortlistText(), "Shortlist copied. Paste it into WhatsApp.");
    if (target.dataset.action === "export") exportNotes();
    if (target.dataset.action === "print") window.print();
  });

  loadNotes();
})();