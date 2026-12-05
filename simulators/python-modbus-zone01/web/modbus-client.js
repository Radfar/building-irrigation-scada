import net from "net";

const COIL_COUNT = 4;
const DISCRETE_INPUT_COUNT = 14;
const HOLDING_REGISTER_COUNT = 5;
const INPUT_REGISTER_COUNT = 6;

const coil = { auto: 0, start: 1, stop: 2, faultReset: 3 };
const discrete = {
  runFeedback: 0, running: 1, fault: 2, permissive: 3, manual: 4,
  autoActive: 5, flowOk: 6, lowFlow: 7, processOk: 8, pumpFault: 9,
  tankLow: 10, tankHigh: 11, valveOpenFeedback: 12, operatorStopLatched: 13,
};
const holding = { pumpSpeedSp: 0, valvePositionSp: 1, flowLowSp: 2, tankLevelLowSp: 3, tankLevelHighSp: 4 };
const input = { tankLevel: 0, flow: 1, pumpFrequency: 2, pumpSpeed: 3, valve: 4, pumpCurrent: 5 };

function readBit(bits, index) { return Boolean(bits[index]); }
function scaled(value) { return value / 10; }
function assertInteger(name, value, min, max) {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new Error(`${name} must be an integer from ${min} to ${max}`);
  }
}
function hex(buffer) {
  return [...buffer].map((byte) => byte.toString(16).padStart(2, "0").toUpperCase()).join(" ");
}

export class ModbusTCPClient {
  constructor({ host, port, unitId }) {
    this.host = host;
    this.port = port;
    this.unitId = unitId;
    this.transactionId = 0;
    this.connected = false;
    this.queue = Promise.resolve();
    this.trace = [];
  }

  async execute(pdu) {
    const job = this.queue.then(() => this.#request(pdu));
    this.queue = job.catch(() => {});
    return job;
  }

  #record(entry) {
    this.trace.unshift({ timestamp: new Date().toISOString(), ...entry });
    this.trace = this.trace.slice(0, 100);
  }

  #request(pdu) {
    return new Promise((resolve, reject) => {
      const transactionId = (this.transactionId = (this.transactionId + 1) & 0xffff);
      const payload = Buffer.concat([
        Buffer.from([transactionId >> 8, transactionId & 0xff, 0, 0]),
        Buffer.from([0, pdu.length + 1, this.unitId]),
        pdu,
      ]);
      const started = Date.now();
      const socket = new net.Socket();
      let buffer = Buffer.alloc(0);
      let settled = false;

      const cleanup = () => {
        socket.removeAllListeners();
        socket.destroy();
      };
      const fail = (error) => {
        if (settled) return;
        settled = true;
        this.connected = false;
        this.#record({
          transactionId, functionCode: pdu[0], requestHex: hex(payload),
          responseHex: buffer.length ? hex(buffer) : null,
          durationMs: Date.now() - started, result: "ERROR", error: error.message,
        });
        cleanup();
        reject(error);
      };

      socket.setTimeout(3000);
      socket.on("timeout", () => fail(new Error("Modbus TCP request timed out")));
      socket.on("error", fail);
      socket.on("close", () => { this.connected = false; });

      socket.on("data", (chunk) => {
        buffer = Buffer.concat([buffer, chunk]);
        if (buffer.length < 7) return;
        const length = buffer.readUInt16BE(4);
        if (length < 2 || length > 254) {
          fail(new Error(`Invalid MBAP length: ${length}`));
          return;
        }
        const frameLength = 6 + length;
        if (buffer.length < frameLength) return;
        const frame = buffer.subarray(0, frameLength);

        const responseTransactionId = frame.readUInt16BE(0);
        const protocolId = frame.readUInt16BE(2);
        const responseUnitId = frame[6];
        if (responseTransactionId !== transactionId) {
          fail(new Error("Response transaction ID does not match request"));
          return;
        }
        if (protocolId !== 0) {
          fail(new Error(`Unexpected Modbus protocol ID: ${protocolId}`));
          return;
        }
        if (responseUnitId !== this.unitId) {
          fail(new Error(`Unexpected Unit ID: ${responseUnitId}`));
          return;
        }

        const responsePdu = frame.subarray(7);
        if (responsePdu[0] & 0x80) {
          const code = responsePdu[1];
          fail(new Error(`Modbus exception: function ${responsePdu[0] & 0x7f}, exception code ${code}`));
          return;
        }
        if (responsePdu[0] !== pdu[0]) {
          fail(new Error("Response function code does not match request"));
          return;
        }

        settled = true;
        this.connected = true;
        this.#record({
          transactionId, functionCode: pdu[0], requestHex: hex(payload),
          responseHex: hex(frame), durationMs: Date.now() - started, result: "OK",
        });
        cleanup();
        resolve(responsePdu);
      });

      socket.connect(this.port, this.host, () => {
        this.connected = true;
        socket.write(payload);
      });
    });
  }

  async readBits(functionCode, address, quantity) {
    if (![1, 2].includes(functionCode)) throw new Error("Bit reads require FC01 or FC02");
    assertInteger("Address", address, 0, 65535);
    assertInteger("Quantity", quantity, 1, 2000);
    if (address + quantity > 65536) throw new Error("Address range exceeds Modbus limit");
    const pdu = Buffer.from([functionCode, address >> 8, address & 0xff, quantity >> 8, quantity & 0xff]);
    const response = await this.execute(pdu);
    const byteCount = response[1];
    if (byteCount !== Math.ceil(quantity / 8) || response.length < 2 + byteCount) {
      throw new Error("Invalid bit-read response length");
    }
    const bytes = response.subarray(2, 2 + byteCount);
    return Array.from({ length: quantity }, (_, i) => Boolean(bytes[Math.floor(i / 8)] & (1 << (i % 8))));
  }

  async readRegisters(functionCode, address, quantity) {
    if (![3, 4].includes(functionCode)) throw new Error("Register reads require FC03 or FC04");
    assertInteger("Address", address, 0, 65535);
    assertInteger("Quantity", quantity, 1, 125);
    if (address + quantity > 65536) throw new Error("Address range exceeds Modbus limit");
    const pdu = Buffer.from([functionCode, address >> 8, address & 0xff, quantity >> 8, quantity & 0xff]);
    const response = await this.execute(pdu);
    const byteCount = response[1];
    if (byteCount !== quantity * 2 || response.length < 2 + byteCount) {
      throw new Error("Invalid register-read response length");
    }
    return Array.from({ length: quantity }, (_, i) => response.readUInt16BE(2 + i * 2));
  }

  async readArea(functionCode, address, quantity) {
    const values = [1, 2].includes(functionCode)
      ? await this.readBits(functionCode, address, quantity)
      : await this.readRegisters(functionCode, address, quantity);
    return { functionCode, address, quantity, values, transaction: this.trace[0] ?? null };
  }

  async writeCoil(address, value) {
    assertInteger("Address", address, 0, 65535);
    const pdu = Buffer.from([5, address >> 8, address & 0xff, value ? 0xff : 0, 0]);
    const response = await this.execute(pdu);
    if (!response.equals(pdu)) throw new Error("FC05 echo response did not match request");
    return { functionCode: 5, address, value: Boolean(value), transaction: this.trace[0] ?? null };
  }

  async writeRegister(address, value) {
    assertInteger("Address", address, 0, 65535);
    assertInteger("Register value", value, 0, 65535);
    const pdu = Buffer.from([6, address >> 8, address & 0xff, value >> 8, value & 0xff]);
    const response = await this.execute(pdu);
    if (!response.equals(pdu)) throw new Error("FC06 echo response did not match request");
    return { functionCode: 6, address, value, transaction: this.trace[0] ?? null };
  }

  getTrace() { return this.trace; }

  async readSnapshot() {
    const [coils, status, setpoints, measurements] = await Promise.all([
      this.readBits(1, 0, COIL_COUNT),
      this.readBits(2, 0, DISCRETE_INPUT_COUNT),
      this.readRegisters(3, 0, HOLDING_REGISTER_COUNT),
      this.readRegisters(4, 0, INPUT_REGISTER_COUNT),
    ]);
    return {
      timestamp: new Date().toISOString(), connected: true,
      mode: readBit(coils, coil.auto) ? "AUTO" : "MANUAL",
      commands: { auto: readBit(coils, coil.auto) },
      status: {
        runFeedback: readBit(status, discrete.runFeedback), running: readBit(status, discrete.running),
        fault: readBit(status, discrete.fault), permissive: readBit(status, discrete.permissive),
        manual: readBit(status, discrete.manual), autoActive: readBit(status, discrete.autoActive),
        flowOk: readBit(status, discrete.flowOk), lowFlow: readBit(status, discrete.lowFlow),
        processOk: readBit(status, discrete.processOk), pumpFault: readBit(status, discrete.pumpFault),
        tankLow: readBit(status, discrete.tankLow), tankHigh: readBit(status, discrete.tankHigh),
        valveOpenFeedback: readBit(status, discrete.valveOpenFeedback),
        operatorStopLatched: readBit(status, discrete.operatorStopLatched),
      },
      measurements: {
        tankLevel: scaled(measurements[input.tankLevel]), flow: scaled(measurements[input.flow]),
        pumpFrequency: scaled(measurements[input.pumpFrequency]), pumpSpeed: scaled(measurements[input.pumpSpeed]),
        valve: scaled(measurements[input.valve]), pumpCurrent: scaled(measurements[input.pumpCurrent]),
      },
      setpoints: {
        pumpSpeed: scaled(setpoints[holding.pumpSpeedSp]), valvePosition: scaled(setpoints[holding.valvePositionSp]),
        flowLow: scaled(setpoints[holding.flowLowSp]), tankLevelLow: scaled(setpoints[holding.tankLevelLowSp]),
        tankLevelHigh: scaled(setpoints[holding.tankLevelHighSp]),
      },
    };
  }

  async command(body) {
    const allowed = new Set(["start", "stop", "faultReset", "auto"]);
    const commands = Object.keys(body).filter((key) => body[key] !== undefined && allowed.has(key));
    if (commands.length === 0 && !body.setpoints) throw new Error("No supported command or setpoint was provided");

    for (const key of commands) {
      if (key === "auto") await this.writeCoil(coil.auto, Boolean(body.auto));
      else await this.writeCoil(coil[key], true);
    }
    if (body.setpoints) {
      const map = {
        pumpSpeed: holding.pumpSpeedSp, valvePosition: holding.valvePositionSp,
        flowLow: holding.flowLowSp, tankLevelLow: holding.tankLevelLowSp,
        tankLevelHigh: holding.tankLevelHighSp,
      };
      for (const [key, address] of Object.entries(map)) {
        if (body.setpoints[key] === undefined) continue;
        const value = Number(body.setpoints[key]);
        if (!Number.isFinite(value) || value < 0 || value > 6553.5) throw new Error(`Invalid setpoint: ${key}`);
        await this.writeRegister(address, Math.round(value * 10));
      }
    }
    return this.readSnapshot();
  }
}
