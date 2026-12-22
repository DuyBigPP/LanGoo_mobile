import axios, { AxiosError, type AxiosAdapter } from "axios";
import { api } from "@/api/client";
import { tokenStore } from "@/lib/token-store";

jest.mock("@react-native-async-storage/async-storage", () => require("@react-native-async-storage/async-storage/jest/async-storage-mock"));

/** Máy chủ giả: mọi API trả 401 (token hết hạn), còn /auth/refresh trả lỗi truyền vào. */
function serverWhereRefreshFails(status: number, code: string): AxiosAdapter {
  return async config => {
    const isRefresh = config.url?.includes("/v1/auth/refresh");
    const response = {
      status: isRefresh ? status : 401,
      data: { code: isRefresh ? code : "AUTH_TOKEN_INVALID", message: "" },
      statusText: "",
      headers: {},
      config,
    };
    throw new AxiosError("request failed", undefined, config, null, response);
  };
}

function useServer(adapter: AxiosAdapter) {
  axios.defaults.adapter = adapter; // refresh gọi thẳng axios
  api.defaults.adapter = adapter;
}

describe("gia hạn phiên thất bại sau khi API trả 401", () => {
  beforeEach(() => tokenStore.set({ access_token: "access", refresh_token: "refresh", expires_in: 900 }));

  it("máy chủ lỗi tạm thời thì vẫn giữ đăng nhập", async () => {
    useServer(serverWhereRefreshFails(503, "AUTH_SERVICE_UNAVAILABLE"));
    await expect(api.get("/v1/me/stats")).rejects.toMatchObject({ status: 401 });
    expect(tokenStore.hasSession()).toBe(true);
  });

  it("refresh token chết thì đăng xuất", async () => {
    useServer(serverWhereRefreshFails(401, "AUTH_INVALID_REFRESH_TOKEN"));
    await expect(api.get("/v1/me/stats")).rejects.toMatchObject({ status: 401 });
    expect(tokenStore.hasSession()).toBe(false);
  });
});
