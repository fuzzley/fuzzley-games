// Option B, "The door rings": the Front door's tile stays where the house
// has it, but stands out: larger, ringed in Liana's berry with a soft glow,
// a "Wishes!" ribbon over its corner and its name in bold berry; in the
// game the bell would swing every few seconds, which a still can't show. Run in the page with the house card open.
() => {
  const card = document.querySelector("app-house-card .card");
  const door = [...card.querySelectorAll(".place")].find((p) =>
    p.textContent.includes("Front door"),
  );
  door.style.zIndex = "2";
  door.style.transform = "scale(1.08)";
  door.style.transformOrigin = "50% 60%";
  const picture = door.querySelector(".picture");
  picture.style.boxShadow =
    "0 0 0 3px #c51648, 0 0 0 9px rgba(197,22,72,.22), 0 6px 14px rgba(0,0,0,.25)";
  const name = door.querySelector(".name");
  name.style.color = "#c51648";
  name.style.fontWeight = "800";
  const ribbon = document.createElement("span");
  ribbon.textContent = "Wishes!";
  ribbon.style.cssText = [
    "position:absolute",
    "top:6px",
    "left:-12px",
    "transform:rotate(-8deg)",
    "padding:2px 10px",
    "border-radius:999px",
    "background:#c51648",
    "color:#fff",
    "font-size:13px",
    "font-weight:800",
    "box-shadow:0 2px 0 #8a0d32",
    "z-index:3",
    "white-space:nowrap",
  ].join(";");
  door.style.overflow = "visible";
  door.appendChild(ribbon);
  document.activeElement?.blur();
  return "B";
};
