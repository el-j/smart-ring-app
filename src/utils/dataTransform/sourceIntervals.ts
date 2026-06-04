export const SOURCE_INTERVALS: Record<string, number> = {
  "❤️ Herzfrequenz": 30,
  "🫁 Blutsauerstoff (SpO2)": 60,
  "🌡️ Körpertemperatur": 30,
  "😰 Stresslevel": 30,
  "💚 HRV": 30,
  "🚶 Schritte": 60,
  "😴 Schlaf": 0,        // sleep uses phase data, not interval grid
  "🏃 Sportaktivität": 0, // sport uses session data, not interval grid
};
