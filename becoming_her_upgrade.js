/* Becoming Her: 2027 — scrolling navigation + daily water and exercise trackers */
(() => {
  const style = document.createElement("style");
  style.textContent = `
    .section { display:block !important; scroll-margin-top:18px; margin-bottom:22px; }
    .section.active { display:block !important; }
    .nav button { cursor:pointer; }
    .wellness-trackers { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:13px; margin-bottom:13px; }
    .tracker-card { background:linear-gradient(145deg,#100e0bf2,#090807f5); border:1px solid var(--line); border-radius:15px; padding:16px; min-width:0; }
    .tracker-card h3 { font-weight:400; font-style:italic; color:var(--gold2); font-size:21px; margin:0 0 12px; border-bottom:1px solid #78552c; padding-bottom:8px; }
    .tracker-total { color:var(--gold2); font-size:27px; margin:8px 0; }
    .tracker-controls { display:flex; gap:7px; flex-wrap:wrap; margin:9px 0; }
    .tracker-controls input,.tracker-controls select { flex:1; min-width:90px; }
    .tracker-log { font-size:13px; color:var(--cream); padding:6px 0; border-bottom:1px solid #392b1b; display:flex; justify-content:space-between; gap:8px; }
    .tracker-log button { background:none; border:0; color:#bd9560; }
    @media(max-width:600px){.wellness-trackers{grid-template-columns:1fr}}
  `;
  document.head.appendChild(style);

  // Show every planner section in one continuous, scrollable page.
  document.querySelectorAll(".section").forEach(section => {
    section.style.display = "block";
    section.classList.add("active");
  });

  const navButtons = [...document.querySelectorAll("#nav [data-section]")];
  function jumpToSection(id) {
    const target = document.getElementById(id);
    if (!target) return;
    navButtons.forEach(button => button.classList.toggle("active", button.dataset.section === id));
    const heading = document.querySelector(`#${id} .panel h3`);
    document.getElementById("pageTitle").textContent =
      (heading?.textContent || id).replace(/\s+/g, " ").trim();
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  navButtons.forEach(button => {
    button.addEventListener("click", event => {
      event.preventDefault();
      jumpToSection(button.dataset.section);
    });
  });
  document.querySelectorAll("[data-go]").forEach(button => {
    button.addEventListener("click", event => {
      event.preventDefault();
      jumpToSection(button.dataset.go);
    });
  });

  // Keep the active menu item in sync while scrolling.
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      const visible = entries.filter(entry => entry.isIntersecting)
        .sort((a,b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) navButtons.forEach(button =>
        button.classList.toggle("active", button.dataset.section === visible.target.id));
    }, { rootMargin:"-15% 0px -70% 0px", threshold:[0,.1,.25] });
    document.querySelectorAll(".section").forEach(section => observer.observe(section));
  }

  // Daily wellness data is stored locally on this device/browser.
  const storageKey = "becomingHerWellness2027";
  let wellness = {};
  try { wellness = JSON.parse(localStorage.getItem(storageKey)) || {}; } catch (_) {}
  const today = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
  };
  const dayData = () => {
    const k = today();
    wellness[k] ||= { water:[], exercise:[], waterGoal:2000, exerciseGoal:30 };
    return wellness[k];
  };
  const save = () => localStorage.setItem(storageKey, JSON.stringify(wellness));
  const esc = value => String(value).replace(/[&<>"']/g, c => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[c]));
  const fitness = document.getElementById("fitness");
  const trackers = document.createElement("div");
  trackers.className = "wellness-trackers";
  trackers.innerHTML = `
    <div class="tracker-card">
      <h3>💧 Daily Water Tracker</h3>
      <div class="muted">Log what you drink and watch your daily total add up.</div>
      <div class="tracker-total" id="waterTotal">0 ml</div>
      <div class="progress"><i id="waterProgress" style="width:0%"></i></div>
      <div class="muted" id="waterGoalText">0% of your daily goal</div>
      <div class="tracker-controls">
        <input class="field" id="waterAmount" type="number" min="1" step="1" value="250" aria-label="Water amount">
        <select class="field" id="waterUnit" aria-label="Water unit"><option value="ml">ml</option><option value="oz">fl oz</option></select>
        <button class="small-btn" id="addWater">Add drink</button>
      </div>
      <label class="muted" for="waterGoal">Daily goal (ml)</label>
      <div class="tracker-controls"><input class="field" id="waterGoal" type="number" min="1" value="2000"><button class="ghost" id="saveWaterGoal">Set goal</button></div>
      <div id="waterLog"></div>
    </div>
    <div class="tracker-card">
      <h3>🏃 Daily Exercise Tracker</h3>
      <div class="muted">Log an activity and its duration in minutes.</div>
      <div class="tracker-total" id="exerciseTotal">0 minutes</div>
      <div class="progress"><i id="exerciseProgress" style="width:0%"></i></div>
      <div class="muted" id="exerciseGoalText">0% of your daily goal</div>
      <div class="tracker-controls">
        <input class="field" id="exerciseName" placeholder="Activity (e.g. walking)">
        <input class="field" id="exerciseMinutes" type="number" min="1" step="1" placeholder="Minutes">
        <button class="small-btn" id="addExercise">Log exercise</button>
      </div>
      <label class="muted" for="exerciseGoal">Daily goal (minutes)</label>
      <div class="tracker-controls"><input class="field" id="exerciseGoal" type="number" min="1" value="30"><button class="ghost" id="saveExerciseGoal">Set goal</button></div>
      <div id="exerciseLog"></div>
    </div>`;
  fitness.insertBefore(trackers, fitness.firstChild);

  function renderTrackers() {
    const day = dayData();
    const water = day.water.reduce((sum, item) => sum + item.ml, 0);
    const exercise = day.exercise.reduce((sum, item) => sum + item.minutes, 0);
    const waterPct = day.waterGoal ? Math.min(100, Math.round(water/day.waterGoal*100)) : 0;
    const exercisePct = day.exerciseGoal ? Math.min(100, Math.round(exercise/day.exerciseGoal*100)) : 0;
    document.getElementById("waterTotal").textContent = `${water.toLocaleString()} ml (${(water/29.5735).toFixed(1)} fl oz)`;
    document.getElementById("waterProgress").style.width = waterPct + "%";
    document.getElementById("waterGoalText").textContent = `${waterPct}% of ${day.waterGoal.toLocaleString()} ml goal`;
    document.getElementById("waterGoal").value = day.waterGoal;
    document.getElementById("waterLog").innerHTML = day.water.map((item,i) =>
      `<div class="tracker-log"><span>${item.amount} ${esc(item.unit)} · ${item.ml} ml</span><button data-remove-water="${i}" aria-label="Remove drink">Remove</button></div>`
    ).join("") || '<div class="empty">No drinks logged yet today.</div>';
    document.getElementById("exerciseTotal").textContent = `${exercise} minutes`;
    document.getElementById("exerciseProgress").style.width = exercisePct + "%";
    document.getElementById("exerciseGoalText").textContent = `${exercisePct}% of ${day.exerciseGoal} minute goal`;
    document.getElementById("exerciseGoal").value = day.exerciseGoal;
    document.getElementById("exerciseLog").innerHTML = day.exercise.map((item,i) =>
      `<div class="tracker-log"><span>${esc(item.name)} · ${item.minutes} min</span><button data-remove-exercise="${i}" aria-label="Remove exercise">Remove</button></div>`
    ).join("") || '<div class="empty">No exercise logged yet today.</div>';
    document.querySelectorAll("[data-remove-water]").forEach(button => button.onclick = () => {
      day.water.splice(Number(button.dataset.removeWater),1); save(); renderTrackers();
    });
    document.querySelectorAll("[data-remove-exercise]").forEach(button => button.onclick = () => {
      day.exercise.splice(Number(button.dataset.removeExercise),1); save(); renderTrackers();
    });
  }

  document.getElementById("addWater").onclick = () => {
    const amount = Number(document.getElementById("waterAmount").value);
    const unit = document.getElementById("waterUnit").value;
    if (!Number.isFinite(amount) || amount <= 0) return alert("Enter a water amount greater than zero.");
    const ml = Math.round(unit === "oz" ? amount * 29.5735 : amount);
    dayData().water.push({amount,unit,ml});
    save(); renderTrackers();
  };
  document.getElementById("saveWaterGoal").onclick = () => {
    const goal = Number(document.getElementById("waterGoal").value);
    if (!Number.isFinite(goal) || goal <= 0) return alert("Enter a goal greater than zero.");
    dayData().waterGoal = Math.round(goal); save(); renderTrackers();
  };
  document.getElementById("addExercise").onclick = () => {
    const name = document.getElementById("exerciseName").value.trim() || "Exercise";
    const minutes = Number(document.getElementById("exerciseMinutes").value);
    if (!Number.isFinite(minutes) || minutes <= 0) return alert("Enter exercise minutes greater than zero.");
    dayData().exercise.push({name,minutes:Math.round(minutes)});
    document.getElementById("exerciseName").value = "";
    document.getElementById("exerciseMinutes").value = "";
    save(); renderTrackers();
  };
  document.getElementById("saveExerciseGoal").onclick = () => {
    const goal = Number(document.getElementById("exerciseGoal").value);
    if (!Number.isFinite(goal) || goal <= 0) return alert("Enter a goal greater than zero.");
    dayData().exerciseGoal = Math.round(goal); save(); renderTrackers();
  };
  renderTrackers();
})();
