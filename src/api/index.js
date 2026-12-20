// import axios from "axios";
import fetchJsonp from "fetch-jsonp";
import { musicPlayerConfig } from "@/config/musicConfig";

/**
 * 音乐播放器
 */

// 替换 Meting API 模板中的占位符，兼容不带 :r 的备用地址
const buildMetingUrl = (template, server, type, id, auth) => {
  let url = template
    .replace(":server", encodeURIComponent(server))
    .replace(":type", encodeURIComponent(type))
    .replace(":id", encodeURIComponent(id))
    .replace(":r", Math.random());
  if (auth) url += `${url.includes("?") ? "&" : "?"}auth=${encodeURIComponent(auth)}`;
  return url;
};

// 部分公共 Meting 实例会在 JSON 前输出 PHP 警告，取数组区间再解析
const parseMetingResponse = (text) => {
  try {
    return JSON.parse(text);
  } catch (error) {
    const start = text.indexOf("[");
    const end = text.lastIndexOf("]");
    if (start === -1 || end <= start) throw error;
    const data = JSON.parse(text.slice(start, end + 1));
    if (!Array.isArray(data)) throw error;
    return data;
  }
};

// 将网易云等平台返回的 "@" 加密链接转换为可播放地址
const resolveLegacyLinks = async (data) => {
  if (typeof data[0]?.url !== "string" || !data[0].url.startsWith("@")) return data;
  // eslint-disable-next-line no-unused-vars
  const [handle, jsonpCallback, jsonpCallbackFunction, url] = data[0].url.split("@").slice(1);
  const jsonpData = await fetchJsonp(url).then((res) => res.json());
  const domain = (
    jsonpData.req_0.data.sip.find((i) => !i.startsWith("http://ws")) ||
    jsonpData.req_0.data.sip[0]
  ).replace("http://", "https://");

  return data.map((v, i) => ({
    ...v,
    url: domain + jsonpData.req_0.data.midurlinfo[i].purl,
  }));
};

const normalizeMetingTracks = (data) =>
  data
    .map((item) => ({
      name: item.title || item.name || "Unknown",
      artist: item.author || item.artist || "Unknown",
      url: item.url,
      cover: item.pic || item.cover || "",
      lrc: item.lrc || "",
    }))
    .filter((track) => typeof track.url === "string" && track.url);

// 本地歌词既可以是文件地址，也可以直接是 LRC 文本
const normalizeLyricSource = (lyric = "") => {
  const value = String(lyric).trim();
  if (!value) return "";
  const isUrl =
    /^(https?:)?\/\//i.test(value) ||
    value.startsWith("/") ||
    value.startsWith("data:") ||
    /\.(lrc|txt)([?#]|$)/i.test(value);
  return isUrl ? value : `data:text/plain;charset=utf-8,${encodeURIComponent(lyric)}`;
};

const getLocalTracks = (playlist = []) =>
  playlist
    .filter((song) => typeof song?.url === "string" && song.url)
    .map((song) => ({
      name: song.name || song.title || "Unknown",
      artist: song.artist || song.author || "Unknown",
      url: song.url,
      cover: song.cover || song.pic || "",
      lrc: normalizeLyricSource(song.lrc),
    }));

// 按配置获取音乐播放列表：主 API 失败（或返回空列表）时依次尝试备用 API
export const getPlayerList = async (config = musicPlayerConfig) => {
  if (config.mode === "local") return getLocalTracks(config.local?.playlist);
  if (config.mode !== "meting" || !config.meting?.api) {
    throw new Error("请在 src/config/musicConfig.js 中检查音乐播放器配置");
  }

  const meting = config.meting;
  const apis = [meting.api, ...(meting.fallbackApis || [])].filter(Boolean);
  let lastError = null;

  for (const baseApi of apis) {
    try {
      const res = await fetch(
        buildMetingUrl(baseApi, meting.server, meting.type, meting.id, meting.auth),
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = parseMetingResponse(await res.text());
      if (!Array.isArray(data) || data.length === 0) throw new Error("播放列表为空");
      return normalizeMetingTracks(await resolveLegacyLinks(data));
    } catch (error) {
      lastError = error;
      console.warn(`Meting API 请求失败，尝试下一个地址：${baseApi}`, error);
    }
  }

  throw new Error(`所有 Meting API 均不可用：${lastError?.message || "未知错误"}`);
};

// 获取单曲的播放地址列表：主地址失败时，用备用 API 的 type=url 生成同曲目的备用音源
export const getTrackPlaybackUrls = (track, config = musicPlayerConfig) => {
  if (!track?.url) return [];
  const urls = [track.url];
  if (config.mode !== "meting" || !config.meting) return urls;

  const matchId = track.url.match(/[?&]id=([^&]+)/);
  const matchServer = track.url.match(/[?&]server=([^&]+)/);
  if (!matchId || !matchServer) return urls;

  const meting = config.meting;
  for (const fallback of meting.fallbackApis || []) {
    if (!fallback) continue;
    const fallbackUrl = buildMetingUrl(
      fallback,
      decodeURIComponent(matchServer[1]),
      "url",
      decodeURIComponent(matchId[1]),
      meting.auth,
    );
    if (!urls.includes(fallbackUrl)) urls.push(fallbackUrl);
  }
  return urls;
};

/**
 * 天气
 */

// 根据浏览器定位得到的经纬度进行逆地理编码（高德要求经度在前、纬度在后）
export const getRegeo = async (key, longitude, latitude) => {
  if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) {
    throw new Error("定位坐标无效");
  }
  const location = `${longitude.toFixed(6)},${latitude.toFixed(6)}`;
  const res = await fetch(
    `https://restapi.amap.com/v3/geocode/regeo?key=${key}&location=${location}&extensions=base&radius=1000`,
  );
  return await res.json();
};

// 获取高德地理天气信息
export const getWeather = async (key, city) => {
  const res = await fetch(
    `https://restapi.amap.com/v3/weather/weatherInfo?key=${key}&city=${city}`,
  );
  return await res.json();
};

// 获取教书先生天气 API
// https://api.oioweb.cn/doc/weather/GetWeather
export const getOtherWeather = async () => {
  const res = await fetch("https://api.oioweb.cn/api/weather/GetWeather");
  return await res.json();
};
