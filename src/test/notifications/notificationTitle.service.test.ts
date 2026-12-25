import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  registerNotificationTitleListeners,
  resetNotificationTitle,
  showPendingNotificationInTitle,
  unregisterNotificationTitleListeners,
} from "@/services/notification-title.service";

let hidden = false;

function setHidden(value: boolean) {
  hidden = value;
}

describe("notification-title.service", () => {
  beforeEach(() => {
    hidden = false;
    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: () => hidden,
    });
    document.title = "SmartStock";
    resetNotificationTitle();
    registerNotificationTitleListeners();
  });

  afterEach(() => {
    unregisterNotificationTitleListeners();
    resetNotificationTitle();
    hidden = false;
  });

  it("does not change the title while the tab is visible", () => {
    showPendingNotificationInTitle();

    expect(document.title).toBe("SmartStock");
  });

  it("counts notifications that arrive while the tab is hidden", () => {
    setHidden(true);

    showPendingNotificationInTitle();
    expect(document.title).toBe("(1) Nouvelle notification — SmartStock");

    showPendingNotificationInTitle();
    expect(document.title).toBe("(2) Nouvelles notifications — SmartStock");
  });

  it("restores the original title when the tab becomes visible again", () => {
    setHidden(true);
    showPendingNotificationInTitle();

    setHidden(false);
    document.dispatchEvent(new Event("visibilitychange"));

    expect(document.title).toBe("SmartStock");

    setHidden(true);
    showPendingNotificationInTitle();
    expect(document.title).toBe("(1) Nouvelle notification — SmartStock");
  });

  it("restores the original title when the window regains focus", () => {
    setHidden(true);
    showPendingNotificationInTitle();

    setHidden(false);
    window.dispatchEvent(new Event("focus"));

    expect(document.title).toBe("SmartStock");
  });

  it("restores the original title on reset", () => {
    setHidden(true);
    showPendingNotificationInTitle();

    resetNotificationTitle();

    expect(document.title).toBe("SmartStock");
  });
});
