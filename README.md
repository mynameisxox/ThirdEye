# ThirdEye

**ThirdEye** is an **OSINT dashboard focused on geopolitical events**, built as a personal project inspired by existing tools such as **Glint** and **World Monitor**.

The goal of the project is to explore **how far LIVE OSINT monitoring can be pushed using only open data sources**, while also becoming more familiar with OSINT ecosystems, pipelines, and visualization techniques.

ThirdEye aggregates multiple real-time data sources and displays them through a **global map interface and modular analytical tools**.

**Live at [third-eye.online](https://third-eye.online).**

<p align="center">
  <img src="docs/screenshots/overview.png" width="32%" alt="Tension map over the last week, next to the live news feed" />
  <img src="docs/screenshots/top-countries.png" width="32%" alt="Ukraine selected: the news filtered on it and the ten most tense countries of the week" />
  <img src="docs/screenshots/history.png" width="32%" alt="Tension history of Ukraine over the last week" />
</p>

---

# Project Goal

The idea behind ThirdEye is to build a **real-time geopolitical monitoring dashboard** capable of providing a quick overview of global tensions and activity.

The platform focuses on:

- **Live OSINT data aggregation** (News, Air traffic, Naval movements)
- **Geopolitical signal detection** via sentiment analysis
- **Real-time visualization** on a 3D/2D interactive globe
- **Modular analysis tools** for rapid situational awareness

---

# Country Tension Index Calculation

A core feature of ThirdEye is the **country tension index**, which attempts to estimate geopolitical pressure on each country using news data.

The calculation pipeline works as follows:

1. **Every 15 minutes**, the backend fetches the latest update from the **GDELT Project**.
2. Only articles with a **negative tone** and **geopolitical tension themes** (war, conflict, attacks…) are kept.
3. Each article is attached to **every country mentioned in its locations**.
4. Each country gets a raw score: the **sum of the negative tone** of its articles, so both the volume and the severity of the coverage count.
5. Scores are scaled to **0–100**, using the **95th percentile** of all country scores as the ceiling.

Scaling on the **95th percentile** rather than the maximum keeps one extreme country from flattening every other one.

This produces a **tension index per country** every 15 minutes. The map shows the average of these indexes over the selected period (15 minutes, 1 hour, 1 day or 1 week), split into four levels: Guarded (10+), Elevated (20+), High (40+) and Critical (60+).

I'm still not satisfied with the method I am using, but I made multiple versions of the formula using GDELT data and I have found this one to be the most representative one.

---

# Database Schema (PostgreSQL)

The system relies on a PostgreSQL database to store and correlate real-time feeds.

### Tables Overview

- `articles`: Stores GDELT events, themes, and individual sentiment scores.
- `final_index`: Stores the calculated tension results per country for historical tracking.
- `news_feed`: Real-time headlines from 38 international RSS sources.

### Technical Definitions

```sql
-- Main articles table (GDELT data)
Table "public.articles"
 Column     | Type                        | Nullable | Default
------------+-----------------------------+----------+--------------------------------------
 id         | integer                     | not null | nextval('articles_id_seq'::regclass)
 url        | text                        | not null |
 title      | text                        |          |
 source     | text                        |          |
 country    | text                        | not null |
 avg_tone   | numeric(5,2)                |          |
 themes     | text                        |          |
 fetched_at | timestamp without time zone | not null |
Indexes: "articles_pkey" PRIMARY KEY, "idx_articles_country", "idx_articles_fetched_at"

-- Processed tension index
Table "public.final_index"
 Column    | Type                        | Nullable | Default
-----------+-----------------------------+----------+-----------------------------------------
 id        | integer                     | not null | nextval('final_index_id_seq'::regclass)
 country   | text                        | not null |
 index     | numeric(5,2)                | not null |
 timestamp | timestamp without time zone | not null |

-- International news feed
Table "public.news_feed"
 Column       | Type                     | Nullable | Default
--------------+--------------------------+----------+---------------------------------------
 id           | integer                  | not null | nextval('news_feed_id_seq'::regclass)
 title        | text                     | not null |
 url          | text                     | not null |
 source       | text                     |          |
 published_at | timestamp with time zone |          |
```

---

# Features & Modules

### Global Map Visualization

- **Tension Layer**: Choropleth map based on the calculated index, with its legend and period selector.
- **Country Focus**: Selecting a country outlines it on the globe and filters the news on it.
- **Military Aircraft**: Real-time tracking of military assets (via ADS-B).
- **Naval Vessels**: Live monitoring of naval movements and strategic ships (via AIS).
- **Details on click**: Popups with the technical data of each aircraft or vessel (ICAO hex, type, altitude, MMSI, heading, speed).

### News Tracker

- **Press**: Aggregates **38 international news feeds** every 2 minutes.
- **GDELT**: Articles filtered for geopolitical tension, with their average tone (from −10, hostile, to +10, positive) and a filter by theme.

### Stats

- **Top 10**: The most tense countries over the last 15 minutes, hour, day or week.
- **History**: The tension index of one country over the last hour, day, week or month.

### Monitoring Center

- **Live TV**: Direct streams from France 24, Sky News, Bloomberg, Al Jazeera, and more.
- **Cameras**: Live public camera feeds from strategic locations (Ukraine, Middle East, etc.) with search and focus capabilities.

### Time-Based Filtering

Several modules allow filtering data by **time period**.

Available time windows include:

- Last 15 minutes
- Last hour
- Last day
- Last week
- Last month (country history only)

For example, on the map users can display **tension indexes calculated over different time ranges**, allowing them to observe whether a geopolitical event is **recent, persistent, or fading**.

---

# Coming Soon ?

- **Points of Interest (POI)**: Strategic mapping of military bases, nuclear facilities, and embassies.
- **Smart Alerts**: Notifications triggered by rapid tension index spikes or specific keyword detection.

---

# Disclaimer

ThirdEye only uses **publicly available OSINT data sources**. This project is a personal project intended for research, data visualization experiments, and geopolitical exploration.

---

# License

[GNU AGPL v3](LICENSE). You can use, modify and share ThirdEye, but if you run a modified version as a public service, you must publish its source code under the same license.

Contributions are welcome, see [CONTRIBUTING.md](CONTRIBUTING.md). Security problems: [SECURITY.md](SECURITY.md).
