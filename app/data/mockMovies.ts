
import type { MovieDetails } from "@/app/utils/tmdb";

export const mockMovies: MovieDetails[] = [
  {
    id: 693134,
    title: "Dune: Part Two",
    tagline: "Long live the fighters.",
    overview:
      "Paul Atreides unites with Chani and the Fremen while seeking revenge against the conspirators who destroyed his family. Facing a choice between love and the fate of the universe, he must prevent a terrible future only he can foresee.",
    release_date: "2024-03-01",
    runtime: 166,
    genres: [
      { id: 878, name: "Science Fiction" },
      { id: 12, name: "Adventure" },
    ],
    poster_path: "/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg",
    backdrop_path: "/o869RihWTdTyBcEZBjz0izvEsVf.jpg",
    vote_average: 8.2,
    vote_count: 10000,
    status: "Released",
    credits: {
      cast: [
        {
          id: 1,
          name: "Timothée Chalamet",
          character: "Paul Atreides",
          profile_path: null,
        },
        {
          id: 2,
          name: "Zendaya",
          character: "Chani",
          profile_path: null,
        },
        {
          id: 3,
          name: "Rebecca Ferguson",
          character: "Lady Jessica",
          profile_path: null,
        },
        {
          id: 4,
          name: "Austin Butler",
          character: "Feyd-Rautha",
          profile_path: null,
        },
        {
          id: 5,
          name: "Javier Bardem",
          character: "Stilgar",
          profile_path: null,
        },
        {
          id: 6,
          name: "Florence Pugh",
          character: "Princess Irulan",
          profile_path: null,
        },
      ],
      crew: [
        {
          id: 7,
          name: "Denis Villeneuve",
          job: "Director",
          profile_path: null,
        },
        {
          id: 8,
          name: "Hans Zimmer",
          job: "Original Music Composer",
          profile_path: null,
        },
        {
          id: 9,
          name: "Greig Fraser",
          job: "Director of Photography",
          profile_path: null,
        },
      ],
    },
  },
  {
    id: 157336,
    title: "Interstellar",
    tagline:
      "Mankind was born on Earth. It was never meant to die here.",
    overview:
      "A group of explorers travels beyond our galaxy to find a new home for humanity as Earth becomes increasingly uninhabitable.",
    release_date: "2014-11-07",
    runtime: 169,
    genres: [
      { id: 878, name: "Science Fiction" },
      { id: 18, name: "Drama" },
      { id: 12, name: "Adventure" },
    ],
    poster_path: "/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg",
    backdrop_path: "/pbrkL804c8yAv3zBZR4QPEafpAR.jpg",
    vote_average: 8.7,
    vote_count: 10000,
    status: "Released",
    credits: {
      cast: [
        {
          id: 10,
          name: "Matthew McConaughey",
          character: "Cooper",
          profile_path: null,
        },
        {
          id: 11,
          name: "Anne Hathaway",
          character: "Brand",
          profile_path: null,
        },
        {
          id: 12,
          name: "Jessica Chastain",
          character: "Murph",
          profile_path: null,
        },
        {
          id: 13,
          name: "Michael Caine",
          character: "Professor Brand",
          profile_path: null,
        },
        {
          id: 14,
          name: "Mackenzie Foy",
          character: "Young Murph",
          profile_path: null,
        },
        {
          id: 15,
          name: "Matt Damon",
          character: "Dr. Mann",
          profile_path: null,
        },
      ],
      crew: [
        {
          id: 16,
          name: "Christopher Nolan",
          job: "Director",
          profile_path: null,
        },
        {
          id: 17,
          name: "Hans Zimmer",
          job: "Original Music Composer",
          profile_path: null,
        },
        {
          id: 18,
          name: "Hoyte van Hoytema",
          job: "Director of Photography",
          profile_path: null,
        },
      ],
    },
  },
];
