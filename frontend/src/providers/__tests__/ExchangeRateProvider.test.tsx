import client from "@client";
import { act, renderHook, waitFor } from "@testing-library/react";
import { HttpResponse, http, type JsonBodyType } from "msw";
import { describe, expect, it, vi } from "vitest";

import { API, server, settle } from "../../test/server";
import { ExchangeRateProvider, useExchangeRate } from "../ExchangeRateProvider";

const RATE_URL = `${API}/exchange-rate/`;

const renderExchangeRate = () =>
  renderHook(() => useExchangeRate(), { wrapper: ExchangeRateProvider });

const mockRate = (body: JsonBodyType, status = 200) =>
  server.use(http.get(RATE_URL, () => HttpResponse.json(body, { status })));

describe("ExchangeRateProvider", () => {
  it("resolves the visitor's currency after mount", () => {
    vi.spyOn(navigator, "language", "get").mockReturnValue("fr-CA");

    const { result } = renderExchangeRate();

    expect(result.current.locale).toBe("fr-CA");
    expect(result.current.currency).toBe("CAD");
  });

  it("starts with no rate and does not fetch one on its own", () => {
    const get = vi.spyOn(client, "get");

    const { result } = renderExchangeRate();

    expect(result.current.rate).toBeNull();
    expect(get).not.toHaveBeenCalled();
  });

  it("fetches the rate once when asked", async () => {
    mockRate({ ca_exchange_rate: "1.4000" });
    const get = vi.spyOn(client, "get");
    const { result } = renderExchangeRate();

    act(() => {
      result.current.ensureRate();
      result.current.ensureRate();
    });

    expect(get).toHaveBeenCalledExactlyOnceWith(RATE_URL);
    await waitFor(() => expect(result.current.rate).toBe(1.4));

    act(() => result.current.ensureRate());

    expect(get).toHaveBeenCalledOnce();
  });

  it("does not fetch a rate that was already set", () => {
    const get = vi.spyOn(client, "get");
    const { result } = renderExchangeRate();

    act(() => result.current.setRate(1.35));
    act(() => result.current.ensureRate());

    expect(result.current.rate).toBe(1.35);
    expect(get).not.toHaveBeenCalled();
  });

  it("leaves the rate unset on error and tries again next time", async () => {
    mockRate({}, 500);
    const get = vi.spyOn(client, "get");
    const { result } = renderExchangeRate();

    act(() => result.current.ensureRate());
    await settle(get);

    expect(result.current.rate).toBeNull();

    mockRate({ ca_exchange_rate: "1.4000" });
    act(() => result.current.ensureRate());

    expect(get).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(result.current.rate).toBe(1.4));
  });

  it("throws when used outside the provider", () => {
    // React logs the thrown error before rethrowing it
    vi.spyOn(console, "error").mockImplementation(() => {});

    expect(() => renderHook(() => useExchangeRate())).toThrow(
      "useExchangeRate must be used within an ExchangeRateProvider",
    );
  });
});
