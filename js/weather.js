export const RAIN_CONDITIONS = ['Rain', 'Drizzle', 'Thunderstorm', 'Squall', 'Tornado'];

export function classify(info) {
  const { condition, temp, wind, rain, snow } = info;
  const storm = condition === 'Thunderstorm' || condition === 'Tornado';
  const raining = RAIN_CONDITIONS.includes(condition);
  const snowing = condition === 'Snow' || snow > 0;

  return {
    raining,
    storm,
    snowing,
    heavyRain: raining && (rain >= 4 || storm),
    heavySnow: snowing && snow >= 2,
    windy: wind >= 10,
    gust: wind >= 15,
    hot: temp >= 30,
    frost: temp <= -10 && !snowing,
  };
}