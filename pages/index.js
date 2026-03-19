import { useState, useEffect } from "react";
import { MainCard } from "../components/MainCard";
import { ContentBox } from "../components/ContentBox";
import { Header } from "../components/Header";
import { DateAndTime } from "../components/DateAndTime";
import { MetricsBox } from "../components/MetricsBox";
import { LoadingScreen } from "../components/LoadingScreen";
import { ErrorScreen } from "../components/ErrorScreen";
import styles from "../styles/Home.module.css";

export const App = () => {
  const [weatherData, setWeatherData] = useState(null);
  const [config, setConfig] = useState(null);
  const [error, setError] = useState(false);

  // Traducteur de codes météo (WMO) - Placé en haut pour être accessible
  const translateWMO = (code) => {
    const codes = {
      0: "Ciel dégagé", 1: "Peu nuageux", 2: "Partiellement nuageux", 3: "Couvert",
      45: "Brouillard", 51: "Bruine légère", 61: "Pluie légère", 80: "Averses", 95: "Orage"
    };
    return codes[code] || "Météo variable";
  };

  // 1. Chargement de la configuration locale
  useEffect(() => {
    fetch("/config.json")
      .then((res) => {
        if (!res.ok) throw new Error("Fichier config introuvable");
        return res.json();
      })
      .then((data) => setConfig(data))
      .catch((err) => {
        console.error("Erreur Config:", err);
        setError(true);
      });
  }, []);

  // 2. Logique de récupération des données météo
  useEffect(() => {
    if (!config) return;

    const getData = async () => {
      try {
        const { lat, lon, cityName } = config;
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&hourly=relative_humidity_2m,surface_pressure&timezone=auto`;

        const res = await fetch(url);
        const data = await res.json();

        if (data.error) throw new Error("Erreur API Open-Meteo");

        const formattedData = {
          name: cityName,
          dt: Math.floor(Date.now() / 1000),
          timezone: data.utc_offset_seconds || 0,
          main: {
            temp: data.current_weather.temperature,
            humidity: data.hourly.relative_humidity_2m[0],
            pressure: data.hourly.surface_pressure[0],
          },
          wind: { speed: data.current_weather.windspeed },
          weather: [{ 
            description: translateWMO(data.current_weather.weathercode),
            icon: "01d" 
          }],
          sys: { 
            country: "FR",
            sunrise: Math.floor(Date.now() / 1000) - 10000,
            sunset: Math.floor(Date.now() / 1000) + 10000 
          }
        };

        setWeatherData(formattedData);
        console.log(`Mise à jour : ${cityName} à ${new Date().toLocaleTimeString()}`);
      } catch (err) {
        console.error("Erreur Récupération Météo:", err);
        setError(true);
      }
    };

    getData();

    const interval = setInterval(getData, config.refreshInterval || 3600000);
    return () => clearInterval(interval);
  }, [config]);

  // Gestion des états d'affichage
  if (error) return <ErrorScreen errorMessage="Erreur de configuration ou de connexion." />;
  if (!weatherData) return <LoadingScreen loadingMessage="Chargement des données..." />;

  return (
    <div className={styles.wrapper}>
      <MainCard
        city={weatherData.name}
        country={weatherData.sys.country}
        description={weatherData.weather[0].description}
        iconName={weatherData.weather[0].icon}
        unitSystem="metric"
        weatherData={weatherData}
      />
      <ContentBox>
        <Header>
          <DateAndTime weatherData={weatherData} unitSystem="metric" />
        </Header>
        <MetricsBox weatherData={weatherData} unitSystem="metric" />
      </ContentBox>
    </div>
  );
};

export default App;