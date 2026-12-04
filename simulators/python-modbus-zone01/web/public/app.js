const connectionEl = document.querySelector("#connection");
const modeEl = document.querySelector("#mode");
const tankFill = document.querySelector("#tank-fill");
const tankLevel = document.querySelector("#tank-level");
const tankState = document.querySelector("#tank-state");
const flowValue = document.querySelector("#flow-value");
const pumpState = document.querySelector("#pump-state");
const pumpFrequency = document.querySelector("#pump-frequency");
const valveValue = document.querySelector("#valve-value");
const autoEl = document.querySelector("#auto");
const messageEl = document.querySelector("#message");
const lastUpdateEl = document.querySelector("#last-update");

const statusLabels = {
  runFeedback: "Run feedback", running: "Controller running", fault: "Fault",
  permissive: "Permissive", manual: "Manual mode", autoActive: "Auto active",
  flowOk: "Flow OK", lowFlow: "Low-flow trip", processOk: "Process OK",
  pumpFault: "Pump fault", tankLow: "Tank low", tankHigh: "Tank high",
  valveOpenFeedback: "Valve open feedback", operatorStopLatched: "Operator STOP latch",
};

function setConnection(connected) {
  connectionEl.textContent = connected ? "● Connected" : "● Disconnected";
  connectionEl.className = `status-pill ${connected ? "online" : "offline"}`;
}
function setMessage(text, error = false) {
  messageEl.hidden = !text;
  messageEl.textContent = text;
  messageEl.style.borderColor = error ? "#8b3b47" : "#2d617e";
}
function fmt(value, digits = 1) {
  return Number.isFinite(Number(value)) ? Number(value).toFixed(digits) : "--";
}

function render(snapshot) {
  setConnection(snapshot.connected);
  modeEl.textContent = snapshot.mode;
  autoEl.checked = snapshot.commands.auto;
  const m = snapshot.measurements;
  tankLevel.textContent = `${fmt(m.tankLevel)}%`;
  tankFill.style.height = `${Math.max(0, Math.min(100, m.tankLevel))}%`;
  tankState.textContent = m.tankLevel <= snapshot.setpoints.tankLevelLow ? "LOW" : m.tankLevel >= snapshot.setpoints.tankLevelHigh ? "HIGH" : "NORMAL";
  flowValue.textContent = `${fmt(m.flow)} L/min`;
  pumpState.textContent = snapshot.status.running ? "RUNNING" : "STOPPED";
  pumpFrequency.textContent = `${fmt(m.pumpFrequency)} Hz`;
  valveValue.textContent = `${fmt(m.valve)}%`;
  document.querySelector("#m-level").textContent = fmt(m.tankLevel);
  document.querySelector("#m-flow").textContent = fmt(m.flow);
  document.querySelector("#m-frequency").textContent = fmt(m.pumpFrequency);
  document.querySelector("#m-speed").textContent = fmt(m.pumpSpeed);
  document.querySelector("#m-valve").textContent = fmt(m.valve);
  document.querySelector("#m-current").textContent = fmt(m.pumpCurrent);

  const grid = document.querySelector("#status-grid");
  grid.replaceChildren();
  for (const [key, label] of Object.entries(statusLabels)) {
    const value = Boolean(snapshot.status[key]);
    const item = document.createElement("div");
    item.className = "status-item";
    const name = document.createElement("span");
    name.textContent = label;
    const state = document.createElement("strong");
    state.className = value ? "good" : "bad";
    state.textContent = value ? "YES" : "NO";
    item.append(name, state);
    grid.append(item);
  }

  const setpointFields = {
    pumpSpeed: snapshot.setpoints.pumpSpeed, valvePosition: snapshot.setpoints.valvePosition,
    flowLow: snapshot.setpoints.flowLow, tankLevelLow: snapshot.setpoints.tankLevelLow,
    tankLevelHigh: snapshot.setpoints.tankLevelHigh,
  };
  for (const [name, value] of Object.entries(setpointFields)) {
    const field = document.querySelector(`input[name="${name}"]`);
    if (document.activeElement !== field) field.value = fmt(value);
  }
  lastUpdateEl.textContent = `Last update: ${new Date(snapshot.timestamp).toLocaleTimeString()}`;
}

async function postCommand(body) {
  setMessage("Sending command…");
  try {
    const response = await fetch("/api/zone01/command", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Command failed");
    render(result);
    setMessage("Command accepted");
  } catch (error) { setMessage(error.message, true); }
}

document.querySelectorAll("[data-command]").forEach((button) => {
  button.addEventListener("click", () => postCommand({ [button.dataset.command]: true }));
});
autoEl.addEventListener("change", () => postCommand({ auto: autoEl.checked }));
document.querySelector("#setpoints").addEventListener("submit", (event) => {
  event.preventDefault();
  const values = Object.fromEntries(new FormData(event.currentTarget).entries());
  for (const key of Object.keys(values)) values[key] = Number(values[key]);
  postCommand({ setpoints: values });
});

document.querySelectorAll("[data-view]").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll("[data-view]").forEach((tab) => tab.classList.toggle("active", tab === button));
    document.querySelectorAll(".view").forEach((view) => view.classList.toggle("active", view.id === `view-${button.dataset.view}`));
  });
});

const writeFunction = document.querySelector("#write-function");
const coilValue = document.querySelector("#write-coil-value");
const registerValue = document.querySelector("#write-register-value");
function updateWriteFields() {
  const coilWrite = writeFunction.value === "5";
  coilValue.hidden = !coilWrite;
  registerValue.hidden = coilWrite;
}
writeFunction.addEventListener("change", updateWriteFields);
updateWriteFields();

document.querySelector("#modbus-read").addEventListener("submit", async (event) => {
  event.preventDefault();
  const body = {
    functionCode: Number(document.querySelector("#read-function").value),
    address: Number(document.querySelector("#read-address").value),
    quantity: Number(document.querySelector("#read-quantity").value),
  };
  const output = document.querySelector("#read-result");
  output.textContent = "Sending request…";
  try {
    const response = await fetch("/api/modbus/read", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Read failed");
    output.textContent = JSON.stringify(result, null, 2);
    await refreshTrace();
    setMessage("Modbus read completed");
  } catch (error) { output.textContent = error.message; setMessage(error.message, true); }
});

document.querySelector("#modbus-write").addEventListener("submit", async (event) => {
  event.preventDefault();
  const functionCode = Number(writeFunction.value);
  const body = {
    functionCode,
    address: Number(document.querySelector("#write-address").value),
    value: functionCode === 5 ? Number(coilValue.value) : Number(registerValue.value),
  };
  const output = document.querySelector("#write-result");
  output.textContent = "Sending request…";
  try {
    const response = await fetch("/api/modbus/write", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Write failed");
    output.textContent = JSON.stringify(result, null, 2);
    await refreshTrace();
    setMessage("Modbus write accepted by the device");
  } catch (error) { output.textContent = error.message; setMessage(error.message, true); }
});

async function refreshTrace() {
  try {
    const response = await fetch("/api/modbus/trace");
    const result = await response.json();
    const body = document.querySelector("#trace-table");
    body.replaceChildren();
    if (!result.transactions.length) {
      const row = body.insertRow();
      const cell = row.insertCell();
      cell.colSpan = 5;
      cell.textContent = "No transactions recorded.";
      return;
    }
    for (const item of result.transactions) {
      const row = body.insertRow();
      const values = [
        new Date(item.timestamp).toLocaleTimeString(), `FC${item.functionCode}`,
        item.transactionId, `${item.durationMs} ms`, item.result,
      ];
      values.forEach((value) => { const cell = row.insertCell(); cell.textContent = value; });
    }
    const latest = result.transactions[0];
    document.querySelector("#frame-detail").textContent =
      `Transaction ID: ${latest.transactionId}\nFunction Code: ${latest.functionCode}\nDuration: ${latest.durationMs} ms\nResult: ${latest.result}` +
      `\n\nRequest (MBAP + PDU):\n${latest.requestHex}\n\nResponse (MBAP + PDU):\n${latest.responseHex ?? latest.error ?? "No response"}`;
  } catch (error) { setMessage(error.message, true); }
}
document.querySelector("#refresh-trace").addEventListener("click", refreshTrace);

const wsProtocol = location.protocol === "https:" ? "wss:" : "ws:";
const ws = new WebSocket(`${wsProtocol}//${location.host}`);
ws.addEventListener("open", () => setConnection(true));
ws.addEventListener("close", () => setConnection(false));
ws.addEventListener("error", () => setConnection(false));
ws.addEventListener("message", (event) => {
  const message = JSON.parse(event.data);
  if (message.type === "telemetry") render(message.data);
  if (message.type === "status") {
    setConnection(message.connected);
    if (message.error) setMessage(message.error, true);
  }
});
