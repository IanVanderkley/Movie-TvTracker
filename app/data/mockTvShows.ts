import type { TvDetails } from "@/app/utils/tv";

// Sample television metadata for local testing without TMDB credentials.
export const mockTvShows: TvDetails[] = [
  {
    id: 95396,
    name: "Severance",
    tagline: "There's more to work than life.",
    overview:
      "Employees at Lumon Industries undergo a procedure that separates their work memories from their personal lives. When a colleague appears outside the office, Mark begins to question the world he knows.",
    first_air_date: "2022-02-18",
    last_air_date: "2025-03-21",
    number_of_seasons: 2,
    number_of_episodes: 19,
    status: "Returning Series",
    genres: [{ id: 18, name: "Drama" }, { id: 9648, name: "Mystery" }, { id: 10765, name: "Sci-Fi & Fantasy" }],
    poster_path: "/pPHpeI2X1qEd1CS1SeyrdhZ4qnT.jpg",
    backdrop_path: "/ixgFmf1X59PUZam2qbAfskx2gQr.jpg",
    vote_average: 8.4,
    vote_count: 1000,
    created_by: [{ id: 1, name: "Dan Erickson" }],
    networks: [{ id: 1, name: "Apple TV+" }],
    seasons: [
      { id: 1, name: "Season 1", season_number: 1, episode_count: 9, air_date: "2022-02-18", poster_path: null },
      { id: 2, name: "Season 2", season_number: 2, episode_count: 10, air_date: "2025-01-17", poster_path: null },
    ],
    credits: {
      cast: [
        { id: 1, name: "Adam Scott", character: "Mark Scout", profile_path: null },
        { id: 2, name: "Britt Lower", character: "Helly", profile_path: null },
        { id: 3, name: "Zach Cherry", character: "Dylan", profile_path: null },
        { id: 4, name: "John Turturro", character: "Irving", profile_path: null },
        { id: 5, name: "Tramell Tillman", character: "Seth Milchick", profile_path: null },
        { id: 6, name: "Patricia Arquette", character: "Harmony Cobel", profile_path: null },
      ],
      crew: [],
    },
  },
  {
    id: 70523,
    name: "Dark",
    tagline: "",
    overview:
      "The disappearance of a child in a small German town reveals connections between four families and a mystery that spans generations.",
    first_air_date: "2017-12-01",
    last_air_date: "2020-06-27",
    number_of_seasons: 3,
    number_of_episodes: 26,
    status: "Ended",
    genres: [{ id: 18, name: "Drama" }, { id: 9648, name: "Mystery" }, { id: 10765, name: "Sci-Fi & Fantasy" }],
    poster_path: "/1DLjjvSWMYo17B7wuz6YikB96hH.jpg",
    backdrop_path: null,
    vote_average: 8.7,
    vote_count: 1000,
    created_by: [{ id: 2, name: "Baran bo Odar" }, { id: 3, name: "Jantje Friese" }],
    networks: [{ id: 2, name: "Netflix" }],
    seasons: [
      { id: 3, name: "Season 1", season_number: 1, episode_count: 10, air_date: "2017-12-01", poster_path: null },
      { id: 4, name: "Season 2", season_number: 2, episode_count: 8, air_date: "2019-06-21", poster_path: null },
      { id: 5, name: "Season 3", season_number: 3, episode_count: 8, air_date: "2020-06-27", poster_path: null },
    ],
    credits: {
      cast: [
        { id: 7, name: "Louis Hofmann", character: "Jonas Kahnwald", profile_path: null },
        { id: 8, name: "Lisa Vicari", character: "Martha Nielsen", profile_path: null },
        { id: 9, name: "Andreas Pietschmann", character: "The Stranger", profile_path: null },
        { id: 10, name: "Maja Schöne", character: "Hannah Kahnwald", profile_path: null },
        { id: 11, name: "Oliver Masucci", character: "Ulrich Nielsen", profile_path: null },
        { id: 12, name: "Karoline Eichhorn", character: "Charlotte Doppler", profile_path: null },
      ],
      crew: [{ id: 13, name: "Baran bo Odar", job: "Director", profile_path: null }],
    },
  },
];
