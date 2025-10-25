export const COOKIE_OPTIONS: Cookies.CookieAttributes = {
  domain  : window.location.host.split(":")[0],
  secure  : true,
  path    : "/",
  sameSite: "lax"
}

export const DATA_SOURCE_OPTIONS = [
  { title: "Drone", value: "DRONE" },
  { title: "Manual", value: "MANUAL" }
]

export const FINDING_CATEGORY_OPTIONS = [
  { title: "Blade Damage", value: "BLADE_DAMAGE" },
  { title: "Lightning", value: "LIGHTNING" },
  { title: "Erosion", value: "EROSION" },
  { title: "Unknown", value: "UNKNOWN" }
]

export const REPAIR_PRIORITY_OPTIONS = [
  { title: "Low", value: "LOW" },
  { title: "Medium", value: "MEDIUM" },
  { title: "High", value: "HIGH" }
]

export const SEVERITY_OPTIONS = [
  { title: "1 - Minor", value: 1 },
  { title: "2", value: 2 },
  { title: "3", value: 3 },
  { title: "4", value: 4 },
  { title: "5", value: 5 },
  { title: "6", value: 6 },
  { title: "7", value: 7 },
  { title: "8", value: 8 },
  { title: "9", value: 9 },
  { title: "10 - Critical", value: 10 }
]