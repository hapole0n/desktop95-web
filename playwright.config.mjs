import { defineConfig } from "@playwright/test";

// Scroll bars are a part of the look, a headless browser hides them unless it is told otherwise.
// One worker: the tests move windows and look at the focus, and the golden pictures want a quiet computer.
// Some systems smooth letters in the colours of an LCD screen, others do not: switched off, so the golden pictures are the same everywhere.
// scale "device": a picture at 2x has twice as many pixels. Without it Playwright makes them smaller again and 2x is the same file as 1x.
export default defineConfig({
  testDir: "tests",
  testMatch: "*.spec.mjs",
  globalSetup: "./tests/server.mjs",
  workers: 1,
  timeout: 20_000,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [["list"]],
  snapshotPathTemplate: "tests/golden/{arg}{ext}",
  expect: { timeout: 4_000, toHaveScreenshot: { maxDiffPixelRatio: 0.002, threshold: 0.1, scale: "device", animations: "disabled", caret: "hide" } },
  use: { viewport: { width: 1280, height: 720 }, locale: "en-US", timezoneId: "Europe/Warsaw", launchOptions: { executablePath: process.env.CHROME || undefined, ignoreDefaultArgs: ["--hide-scrollbars"], args: ["--disable-lcd-text"] } },
});
