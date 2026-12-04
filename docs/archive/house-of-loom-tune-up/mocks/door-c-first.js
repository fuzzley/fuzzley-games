// Option C, "The door first": the front door leaves the cutaway for a wide
// card of its own under Liana, the rooms beneath it under a small heading.
// Its place on the ground floor shows the door shut, a picture alone. Run in
// the page with the house card open.
() => {
  const card = document.querySelector("app-house-card .card");
  const sewn = card.querySelector(".sewn");
  const house = sewn.querySelector(".house");
  const door = [...card.querySelectorAll(".place")].find((p) =>
    p.textContent.includes("Front door"),
  );
  const picture = door.querySelector("img").src;
  const stars = door.querySelector(".mat").textContent.trim();
  // The tile on the cutaway becomes a picture alone, faded back.
  door.style.opacity = "0.55";
  door.querySelector(".mat").style.display = "none";
  door.querySelector(".name").textContent = "Front door";
  const hero = document.createElement("button");
  hero.type = "button";
  hero.style.cssText = [
    "display:grid",
    "grid-template-columns:auto 1fr",
    "align-items:center",
    "gap:14px",
    "box-sizing:border-box",
    "width:100%",
    "padding:12px",
    "border:2px solid #c51648",
    "border-radius:18px",
    "background:#fdeef2",
    "box-shadow:0 4px 0 #c51648",
    "color:#1e1e24",
    "font:inherit",
    "text-align:left",
  ].join(";");
  hero.innerHTML = `
    <span style="width:84px;height:84px;border-radius:14px;overflow:hidden;background:#fff;display:block;box-shadow:0 0 0 1px rgba(0,0,0,.08)">
      <img src="${picture}" alt="" style="width:100%;height:100%;display:block" />
    </span>
    <span style="display:grid;gap:4px;line-height:1.2">
      <span style="font-size:21px;font-weight:800">Front door</span>
      <span style="font-size:14px;color:#5b5b66">Grant 3 wishes for each visitor.</span>
      <span style="font-size:14px;font-weight:700;color:#c51648">★ ${stars} of 126 stars</span>
    </span>`;
  const heading = document.createElement("p");
  heading.textContent = "Or decorate a room";
  heading.style.cssText =
    "margin:4px 0 -6px;font-size:14px;font-weight:700;color:#5b5b66;text-align:center";
  sewn.insertBefore(hero, house);
  sewn.insertBefore(heading, house);
  document.activeElement?.blur();
  return "C";
};
