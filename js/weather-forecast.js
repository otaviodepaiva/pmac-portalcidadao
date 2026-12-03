(() => {
  const apiUrl = new URL("https://api.open-meteo.com/v1/forecast");
  apiUrl.search = new URLSearchParams({
    latitude: "-22.9667",
    longitude: "-42.0267",
    current:
      "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m,wind_direction_10m,pressure_msl",
    daily:
      "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max,sunrise,sunset",
    forecast_days: "8",
    timezone: "America/Sao_Paulo",
  }).toString();

  // ICON supplies current conditions; best-match remains for the full forecast.
  const currentApiUrl = new URL(apiUrl);
  currentApiUrl.searchParams.set("models", "icon_seamless");
  currentApiUrl.searchParams.set(
    "current",
    "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m,wind_direction_10m,pressure_msl,precipitation,rain,showers",
  );
  currentApiUrl.searchParams.delete("daily");
  currentApiUrl.searchParams.delete("forecast_days");

  const elements = {
    feature: document.querySelector(".weather-feature"),
    date: document.getElementById("weather-date"),
    current: document.getElementById("weather-current"),
    icon: document.getElementById("weather-current-icon"),
    temperature: document.getElementById("weather-temperature"),
    condition: document.getElementById("weather-condition"),
    feelsLike: document.getElementById("weather-feels-like"),
    rain: document.getElementById("weather-rain"),
    humidity: document.getElementById("weather-humidity"),
    wind: document.getElementById("weather-wind"),
    windDirection: document.getElementById("weather-wind-direction"),
    sunrise: document.getElementById("weather-sunrise"),
    sunset: document.getElementById("weather-sunset"),
    pressure: document.getElementById("weather-pressure"),
    forecast: document.getElementById("weather-forecast-list"),
    status: document.getElementById("weather-status"),
    temperatureIcon: document.getElementById("weather-temperature-icon"),
  };

  const compassPoints = [
    "N",
    "NNE",
    "NE",
    "ENE",
    "E",
    "ESE",
    "SE",
    "SSE",
    "S",
    "SSO",
    "SO",
    "OSO",
    "O",
    "ONO",
    "NO",
    "NNO",
  ];

  const formatWindDirection = (degrees) => {
    if (!Number.isFinite(degrees)) return "--";
    const normalizedDegrees = ((degrees % 360) + 360) % 360;
    const direction =
      compassPoints[Math.round(normalizedDegrees / 22.5) % compassPoints.length];
    return `${direction} ${Math.round(normalizedDegrees)}°`;
  };

  const precipitationIntensity = (code, lightCodes, heavyCodes) => {
    if (lightCodes.includes(code)) return "light";
    if (heavyCodes.includes(code)) return "heavy";
    return "moderate";
  };

  const weatherIcon = (code, isDay = true) => {
    if (code === 0) {
      return {
        description: "Céu limpo",
        icon: isDay ? "fa-sun" : "fa-moon",
        visual: "sunny",
      };
    }
    if (code === 1) {
      return {
        description: "Predominantemente limpo",
        icon: isDay ? "fa-cloud-sun" : "fa-cloud-moon",
        visual: "partly-cloudy",
      };
    }
    if (code === 2) {
      return {
        description: "Parcialmente nublado",
        icon: isDay ? "fa-cloud-sun" : "fa-cloud-moon",
        visual: "partly-cloudy",
      };
    }
    if (code === 3) {
      return {
        description: "Nublado",
        icon: "fa-cloud",
        visual: "cloudy",
      };
    }
    if (code === 45 || code === 48) {
      return {
        description: "Neblina",
        icon: "fa-smog",
        visual: "fog",
      };
    }
    if (code >= 51 && code <= 57) {
      return {
        description: code >= 56 ? "Garoa congelante" : "Garoa",
        icon: "fa-cloud-rain",
        visual: "drizzle",
        intensity: precipitationIntensity(code, [51, 56], [55, 57]),
        freezing: code >= 56,
      };
    }
    if (code >= 61 && code <= 67) {
      return {
        description: code >= 66 ? "Chuva congelante" : "Chuva",
        icon: "fa-cloud-showers-heavy",
        visual: "rain",
        intensity: precipitationIntensity(code, [61, 66], [65, 67]),
        freezing: code >= 66,
      };
    }
    if (code >= 71 && code <= 77) {
      return {
        description: "Neve",
        icon: "fa-snowflake",
        visual: "snow",
        intensity: precipitationIntensity(code, [71, 77], [75]),
      };
    }
    if (code >= 80 && code <= 82) {
      return {
        description: "Pancadas de chuva",
        icon: "fa-cloud-showers-heavy",
        visual: "showers",
        intensity: precipitationIntensity(code, [80], [82]),
      };
    }
    if (code === 85 || code === 86) {
      return {
        description: "Pancadas de neve",
        icon: "fa-snowflake",
        visual: "snow-showers",
        intensity: precipitationIntensity(code, [], [86]),
      };
    }
    if (code >= 95 && code <= 99) {
      return {
        description: code >= 96 ? "Trovoadas e granizo" : "Trovoadas",
        icon: "fa-cloud-bolt",
        visual: "thunderstorm",
        intensity: code >= 96 ? "heavy" : "moderate",
      };
    }
    return {
      description: "Condição variável",
      icon: "fa-cloud",
      visual: "cloudy",
    };
  };

  const illustrationClasses = (code, isDay, windSpeed) => {
    const condition = weatherIcon(code);
    const windLevel =
      windSpeed < 5
        ? "calm"
        : windSpeed < 20
          ? "light"
          : windSpeed < 40
            ? "moderate"
            : "strong";
    const classes = [
      "weather-illustration",
      `weather-illustration--${condition.visual}`,
      `weather-illustration--${isDay ? "day" : "night"}`,
      `weather-illustration--wind-${windLevel}`,
    ];
    if (condition.intensity) {
      classes.push(`weather-illustration--intensity-${condition.intensity}`);
    }
    if (condition.freezing) {
      classes.push("weather-illustration--freezing");
    }
    return classes;
  };

  const setCurrentIllustration = (element, code, isDay, windSpeed) => {
    element.className = [
      "weather-current-icon",
      ...illustrationClasses(code, isDay, windSpeed),
    ].join(" ");
  };

  const setWeatherScene = (element, code, isDay, windSpeed) => {
    const sceneClasses = illustrationClasses(code, isDay, windSpeed)
      .slice(1)
      .map((className) =>
        className.replace("weather-illustration--", "weather-feature--"),
      );
    element.className = ["weather-feature", ...sceneClasses].join(" ");
  };

  const createForecastIllustration = (code, windSpeed) => {
    const wrapper = document.createElement("span");
    wrapper.className = "weather-forecast-icon";
    wrapper.setAttribute("aria-hidden", "true");

    const illustration = document.createElement("span");
    illustration.className = [
      "weather-forecast-art",
      ...illustrationClasses(code, true, windSpeed),
    ].join(" ");

    [
      "weather-art-sun-rays",
      "weather-art-sun",
      "weather-art-moon",
      "weather-art-cloud weather-art-cloud--back",
      "weather-art-cloud weather-art-cloud--front",
      "weather-art-raindrop weather-art-raindrop--one",
      "weather-art-raindrop weather-art-raindrop--two",
      "weather-art-raindrop weather-art-raindrop--three",
      "weather-art-lightning",
      "weather-art-snowflake weather-art-snowflake--one",
      "weather-art-snowflake weather-art-snowflake--two",
      "weather-art-fog",
    ].forEach((className) => {
      const layer = document.createElement("span");
      layer.className = className;
      illustration.append(layer);
    });

    const wind = document.createElement("span");
    wind.className = "weather-art-wind";
    for (let index = 0; index < 3; index += 1) {
      const line = document.createElement("span");
      line.className = "weather-art-wind-line";
      wind.append(line);
    }
    illustration.append(wind);
    wrapper.append(illustration);
    return wrapper;
  };

  const formatTemperature = (temperature) =>
    `${Math.round(temperature)}°`;

  const temperatureTone = (temperature) => {
    if (temperature <= 10) return "cold";
    if (temperature <= 19) return "cool";
    if (temperature <= 25) return "mild";
    if (temperature <= 30) return "warm";
    return "hot";
  };

  const temperatureIconToneClasses = [
    "weather-temperature-icon--cold",
    "weather-temperature-icon--cool",
    "weather-temperature-icon--mild",
    "weather-temperature-icon--warm",
    "weather-temperature-icon--hot",
  ];

  const formatTime = (dateTime) =>
    dateTime.split("T")[1]?.slice(0, 5) ?? "--:--";

  const formatDay = (date) =>
    new Intl.DateTimeFormat("pt-BR", {
      weekday: "short",
      day: "numeric",
    }).format(new Date(`${date}T12:00:00`));

  const createSourceLink = () => {
    const link = document.createElement("a");
    link.href = "https://open-meteo.com/";
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    const icon = document.createElement("i");
    icon.className = "fa-solid fa-database";
    icon.setAttribute("aria-hidden", "true");
    link.append(icon, document.createTextNode(" Dados: Open-Meteo"));
    return link;
  };

  const validateForecast = (data) => {
    const dailyFields = [
      "time",
      "weather_code",
      "temperature_2m_max",
      "temperature_2m_min",
      "precipitation_probability_max",
      "wind_speed_10m_max",
      "sunrise",
      "sunset",
    ];
    if (
      !data?.current ||
      !data?.daily ||
      dailyFields.some(
        (field) =>
          !Array.isArray(data.daily[field]) || data.daily[field].length < 8,
      )
    ) {
      throw new Error("A resposta da previsão está incompleta.");
    }

    const currentFields = [
      "temperature_2m",
      "relative_humidity_2m",
      "apparent_temperature",
      "is_day",
      "weather_code",
      "wind_speed_10m",
      "pressure_msl",
      "precipitation",
      "rain",
      "showers",
    ];
    if (
      currentFields.some(
        (field) => !Number.isFinite(data.current[field]),
      ) ||
      data.daily.time
        .slice(0, 8)
        .some((date) => typeof date !== "string") ||
      ["sunrise", "sunset"].some((field) =>
        data.daily[field]
          .slice(0, 8)
          .some((dateTime) => typeof dateTime !== "string"),
      ) ||
      [
        "weather_code",
        "temperature_2m_max",
        "temperature_2m_min",
        "wind_speed_10m_max",
      ].some(
        (field) =>
          data.daily[field]
            .slice(0, 8)
            .some((value) => !Number.isFinite(value)),
      )
    ) {
      throw new Error("A resposta da previsão contém dados inválidos.");
    }
  };

  const renderForecast = (daily) => {
    const list = document.createDocumentFragment();
    daily.time.slice(1, 8).forEach((date, index) => {
      const forecastIndex = index + 1;
      const forecast = weatherIcon(daily.weather_code[forecastIndex]);
      const day = document.createElement("li");
      day.className = "weather-forecast-day";
      day.title = `${formatDay(date)}: ${forecast.description}, mínima de ${formatTemperature(daily.temperature_2m_min[forecastIndex])}, máxima de ${formatTemperature(daily.temperature_2m_max[forecastIndex])}. Chance de chuva: ${daily.precipitation_probability_max[forecastIndex] ?? "indisponível"}%.`;

      const icon = createForecastIllustration(
        daily.weather_code[forecastIndex],
        daily.wind_speed_10m_max[forecastIndex],
      );

      const temperatures = document.createElement("span");
      temperatures.className = "weather-forecast-temperatures";
      const maximum = document.createElement("span");
      maximum.className = "weather-forecast-max";
      maximum.textContent = formatTemperature(
        daily.temperature_2m_max[forecastIndex],
      );
      const minimum = document.createElement("span");
      minimum.className = "weather-forecast-min";
      minimum.textContent = formatTemperature(
        daily.temperature_2m_min[forecastIndex],
      );
      temperatures.append(maximum, minimum);
      const label = document.createElement("span");
      label.className = "weather-forecast-label";
      label.textContent = formatDay(date);
      day.append(icon, label, temperatures);
      list.append(day);
    });
    elements.forecast.replaceChildren(list);
  };

  const renderForecastData = (data) => {
    const currentWeather = weatherIcon(
      data.current.weather_code,
      data.current.is_day === 1,
    );
    elements.date.textContent = new Intl.DateTimeFormat("pt-BR", {
      weekday: "long",
      day: "numeric",
      month: "long",
    }).format(new Date(`${data.daily.time[0]}T12:00:00`));
    setWeatherScene(
      elements.feature,
      data.current.weather_code,
      data.current.is_day === 1,
      data.current.wind_speed_10m,
    );
    setCurrentIllustration(
      elements.icon,
      data.current.weather_code,
      data.current.is_day === 1,
      data.current.wind_speed_10m,
    );
    const currentTemperature = Math.round(data.current.temperature_2m);
    elements.temperature.textContent = formatTemperature(currentTemperature);
    elements.temperatureIcon.classList.remove(...temperatureIconToneClasses);
    elements.temperatureIcon.classList.add(
      `weather-temperature-icon--${temperatureTone(currentTemperature)}`,
    );
    elements.condition.textContent = currentWeather.description;
    elements.feelsLike.textContent = `Sensação de ${formatTemperature(data.current.apparent_temperature)}`;
    elements.rain.textContent = `${data.daily.precipitation_probability_max[0] ?? "--"}%`;
    elements.humidity.textContent = `${Math.round(data.current.relative_humidity_2m)}%`;
    elements.wind.textContent = `${Math.round(data.current.wind_speed_10m)} km/h`;
    elements.windDirection.textContent = formatWindDirection(
      data.current.wind_direction_10m,
    );
    elements.sunrise.textContent = formatTime(data.daily.sunrise[0]);
    elements.sunset.textContent = formatTime(data.daily.sunset[0]);
    elements.pressure.textContent = `${Math.round(
      data.current.pressure_msl,
    )} hPa`;
    renderForecast(data.daily);
    elements.current.setAttribute("aria-busy", "false");
    elements.status.replaceChildren(createSourceLink());
  };

  const loadForecast = async () => {
    elements.current.setAttribute("aria-busy", "true");
    elements.status.textContent = "Carregando dados meteorológicos...";
    try {
      const [forecastResponse, currentResponse] = await Promise.all([
        fetch(apiUrl),
        fetch(currentApiUrl),
      ]);
      if (!forecastResponse.ok || !currentResponse.ok) {
        const status = !forecastResponse.ok
          ? forecastResponse.status
          : currentResponse.status;
        throw new Error(`A consulta meteorológica falhou (${status}).`);
      }
      const [forecastData, currentData] = await Promise.all([
        forecastResponse.json(),
        currentResponse.json(),
      ]);
      const data = { ...forecastData, current: currentData.current };
      validateForecast(data);
      renderForecastData(data);
    } catch (error) {
      console.error("Não foi possível carregar a previsão do tempo:", error);
      elements.current.setAttribute("aria-busy", "false");
      elements.condition.textContent = "Previsão indisponível";
      const retry = document.createElement("button");
      retry.className = "weather-retry-button";
      retry.type = "button";
      retry.textContent = "Tentar novamente";
      retry.addEventListener("click", loadForecast, { once: true });
      elements.status.replaceChildren(
        document.createTextNode("Não foi possível carregar a previsão. "),
        retry,
        document.createTextNode(" "),
        createSourceLink(),
      );
    }
  };

  if (Object.values(elements).some((element) => !element)) {
    throw new Error("Não foi possível inicializar o card de previsão do tempo.");
  }
  loadForecast();
})();
