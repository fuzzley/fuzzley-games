// Option A, "Answer the door": a wide button under the house, the card's
// first choice, with the door's picture, its words and the stars earned;
// Close drops to a plain button beside nothing else. Run in the page with
// the house card open, as `../design.md` says.
() => {
  const card = document.querySelector("app-house-card .card");
  const sewn = card.querySelector(".sewn");
  const door = [...card.querySelectorAll(".place")].find((p) =>
    p.textContent.includes("Front door"),
  );
  const picture = door.querySelector("img").src;
  const stars = door.querySelector(".mat").textContent.trim();
  const answer = document.createElement("button");
  answer.type = "button";
  answer.className = "";
  answer.style.cssText = [
    "display:grid",
    "box-sizing:border-box",
    "width:100%",
    "border:none",
    "border-radius:16px",
    "font:inherit",
    "grid-template-columns:auto 1fr auto",
    "align-items:center",
    "gap:12px",
    "min-height:72px",
    "padding:10px 14px 10px 10px",
    "text-align:left",
    "background:#c51648",
    "box-shadow:0 4px 0 #8a0d32",
    "color:#fff",
  ].join(";");
  answer.innerHTML = `
    <span style="width:52px;height:52px;border-radius:10px;overflow:hidden;background:#fff;display:block">
      <img src="${picture}" alt="" style="width:100%;height:100%;display:block" />
    </span>
    <span style="display:grid;gap:2px;line-height:1.2">
      <span style="font-size:19px;font-weight:700;white-space:nowrap">Answer the door</span>
      <span style="font-size:14px;font-weight:500;opacity:.9">Grant 3 wishes a visit</span>
    </span>
    <span style="font-size:16px;font-weight:700;background:rgba(255,255,255,.2);padding:4px 10px;border-radius:999px;white-space:nowrap">★ ${stars}</span>`;
  sewn.insertBefore(answer, sewn.querySelector("button.close"));
  const close = sewn.querySelector("button.close");
  close.classList.add("fz-button-secondary");
  document.activeElement?.blur();
  return "A";
};
