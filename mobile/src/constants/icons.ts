import { Ionicons } from "@expo/vector-icons";

export const Icons = {
  star: "star" as const,
  location: "location-outline" as const,
  call: "call-outline" as const,
  chat: "chatbubble-outline" as const,
  money: "cash-outline" as const,
  check: "checkmark-circle" as const,
  clock: "time-outline" as const,
  heart: "heart-outline" as const,
  document: "document-text-outline" as const,
  card: "card-outline" as const,
  notification: "notifications-outline" as const,
  lock: "lock-closed-outline" as const,
  help: "help-circle-outline" as const,
  calendar: "calendar-outline" as const,
  people: "people-outline" as const,
  search: "search-outline" as const,
  person: "person-outline" as const,
  home: "home-outline" as const,
  settings: "settings-outline" as const,
  edit: "create-outline" as const,
  weight: "fitness-outline" as const,
  droplet: "water-outline" as const,
  medical: "medkit-outline" as const,
  arrowRight: "arrow-forward" as const,
  arrowLeft: "arrow-back" as const,
  close: "close-circle" as const,
  shield: "shield-checkmark-outline" as const,
};

export type IconName = keyof typeof Icons;