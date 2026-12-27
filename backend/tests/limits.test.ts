// Attacks the real server the way a stranger would, to see that nobody can use up all the traffic or fill the database.
// The server believes the CF-Connecting-IP header from this computer, so every test can be as many visitors as it wants.

import test, { type TestContext } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { connect } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import WebSocket from "ws";
import type { ServerMessage } from "../../shared/protocol.ts";

let nextPort = 10000 + process.pid % 9000;

// Gives back the port. The server stops when the test is over
async function startServer(t: TestContext, dailyTrafficGb: string): Promise<number> {
    const folder = mkdtempSync(join(tmpdir(), "notthefloor-"));
    const port = nextPort++;
    const server: ChildProcess = spawn(process.execPath, [join(import.meta.dirname, "..", "server.ts")], {
        env: { PATH: process.env.PATH, HOST: "127.0.0.1", PORT: String(port), DATABASE_FILE: join(folder, "test.db"), DAILY_TRAFFIC_GB: dailyTrafficGb },
        stdio: ["ignore", "pipe", "ignore"],
    });
    t.after(() => {
        server.kill();
        rmSync(folder, { recursive: true });
    });
    await new Promise((resolve) => server.stdout!.once("data", resolve));
    return port;
}

type Received = { bytes: number; answers: number };

// Asks the same thing many times on one connection, without waiting for the answers
function askManyTimes(port: number, path: string, visitor: string, times: number): Promise<Received> {
    return new Promise((resolve) => {
        const received: Received = { bytes: 0, answers: 0 };
        const socket = connect(port, "127.0.0.1");
        const request = "GET " + path + " HTTP/1.1\r\nHost: x\r\nCF-Connecting-IP: " + visitor + "\r\n";
        socket.on("data", (data) => {
            received.bytes += data.length;
            received.answers += data.toString("latin1").split("HTTP/1.1 ").length - 1;
        });
        socket.on("error", () => {});       // the server hung up
        socket.on("close", () => resolve(received));
        socket.write((request + "\r\n").repeat(times - 1));
        socket.write(request + "Connection: close\r\n\r\n");
    });
}

async function status(port: number, path: string, visitor: string): Promise<number> {
    const response = await fetch("http://127.0.0.1:" + port + path, { headers: { "CF-Connecting-IP": visitor } });
    await response.text();
    return response.status;
}

// Says hello as somebody new. Returns the type of the answer, or "refused"
function sayHello(port: number, visitor: string): Promise<ServerMessage["type"] | "refused"> {
    return new Promise((resolve) => {
        const socket = new WebSocket("ws://127.0.0.1:" + port + "/ws", { headers: { "CF-Connecting-IP": visitor } });
        socket.on("open", () => socket.send('{"type":"hello","name":"Mallory"}'));
        socket.on("message", (data) => {
            resolve((JSON.parse(data.toString()) as ServerMessage).type);
            socket.terminate();
        });
        socket.on("error", () => resolve("refused"));
    });
}

test("limits", { concurrency: true }, async (group) => {

    group.test("lists count as traffic too, and whoever keeps asking after that gets no more answers", async (t) => {
        const port = await startServer(t, "0.01");       // 10 MB a day, so 1 MB an hour for one visitor
        let asked = 0;
        while (asked < 1000 && await status(port, "/api/categories", "1.1.1.1") === 200) asked++;
        assert.ok(asked < 1000, "still allowed after " + asked + " lists");

        const more = await askManyTimes(port, "/api/categories", "1.1.1.1", 2000);
        assert.ok(more.answers <= 60, more.answers + " answers for somebody who is blocked");
        assert.equal(await status(port, "/api/health", "2.2.2.2"), 200, "somebody else notices nothing");
    });

    group.test("after the traffic of a day the server is really silent", async (t) => {
        const port = await startServer(t, "0.001");      // 1 MB
        for (let i = 0; i < 20; i++) await askManyTimes(port, "/api/categories", "3.3.3." + i, 30);
        await new Promise((resolve) => setTimeout(resolve, 1500));      // it adds everything up once a second

        let bytes = 0;
        for (let i = 0; i < 20; i++) bytes += (await askManyTimes(port, "/", "4.4.4." + i, 500)).bytes;
        assert.ok(bytes < 100000, bytes + " bytes sent after the limit");
    });

    group.test("pings are not free", async (t) => {
        const port = await startServer(t, "50");
        const socket = new WebSocket("ws://127.0.0.1:" + port + "/ws");
        await new Promise((resolve) => socket.once("open", resolve));
        socket.send('{"type":"hello","name":"Pinger"}');
        t.after(() => socket.terminate());
        let pongs = 0;
        socket.on("pong", () => { pongs++; });
        for (let i = 0; i < 300; i++) {
            if (socket.readyState === WebSocket.OPEN) socket.ping("x".repeat(125));
            await new Promise((resolve) => setTimeout(resolve, 2));
        }
        assert.notEqual(socket.readyState, WebSocket.OPEN, pongs + " pings answered");
    });

    group.test("somebody with thousands of networks can't fill the database with players", async (t) => {
        const port = await startServer(t, "50");
        let made = 0;
        for (let i = 0; i < 1300; i++) {
            if (await sayHello(port, "2001:db8:1:" + (i + 1).toString(16) + "::1") === "welcome") made++;
        }
        assert.ok(made <= 1001, made + " players from one block of networks");
        assert.equal(await sayHello(port, "2001:db8:2:1::1"), "welcome", "another block still can");
        assert.equal(await sayHello(port, "5.5.5.5"), "welcome");
    });
});
