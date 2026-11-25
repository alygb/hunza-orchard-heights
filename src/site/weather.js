import { useEffect, useState } from "react";
import { WEATHER_PLACE } from "./data";

/* =====================================================
   LIVE WEATHER — from Open-Meteo (free, no API key).
   Fetched once per page view and shared by every component.
===================================================== */

const URL =
  "https://api.open-meteo.com/v1/forecast" +
  `?latitude=${WEATHER_PLACE.latitude}&longitude=${WEATHER_PLACE.longitude}` +
  "&current=temperature_2m,weather_code,wind_speed_10m" +
  "&daily=weather_code,temperature_2m_max,temperature_2m_min" +
  "&timezone=Asia%2FKarachi&forecast_days=4";

/* WMO weather codes → words + one of our icons */
export function describeWeather(code) {
  if (code === 0) return { text: "Clear", icon: "sun" };
  if (code <= 2) return { text: "Partly cloudy", icon: "sun" };
  if (code === 3) return { text: "Cloudy", icon: "cloud" };
  if (code <= 48) return { text: "Fog", icon: "cloud" };
  if (code <= 57) return { text: "Drizzle", icon: "rain" };
  if (code <= 67) return { text: "Rain", icon: "rain" };
  if (code <= 77) return { text: "Snow", icon: "snow" };
  if (code <= 82) return { text: "Showers", icon: "rain" };
  if (code <= 86) return { text: "Snow showers", icon: "snow" };
  return { text: "Thunderstorm", icon: "rain" };
}

let request = null;

function loadWeather() {
  if (!request) {
    request = fetch(URL)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`Weather ${r.status}`))))
      .then((d) => ({
        temp: Math.round(d.current.temperature_2m),
        wind: Math.round(d.current.wind_speed_10m),
        ...describeWeather(d.current.weather_code),
        days: d.daily.time.map((date, i) => ({
          date,
          max: Math.round(d.daily.temperature_2m_max[i]),
          min: Math.round(d.daily.temperature_2m_min[i]),
          ...describeWeather(d.daily.weather_code[i]),
        })),
      }))
      .catch((err) => {
        request = null; // allow a retry on the next page view
        throw err;
      });
  }
  return request;
}

/* { status: "loading" | "ready" | "error", data } */
export function useHunzaWeather() {
  const [state, setState] = useState({ status: "loading", data: null });
  useEffect(() => {
    let alive = true;
    loadWeather()
      .then((data) => alive && setState({ status: "ready", data }))
      .catch(() => alive && setState({ status: "error", data: null }));
    return () => { alive = false; };
  }, []);
  return state;
}
