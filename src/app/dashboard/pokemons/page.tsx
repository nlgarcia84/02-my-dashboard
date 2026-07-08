import { PokemonGrid, PokemonResponse, SimplePokemon } from "@/pokemons";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "151 Pókemons",
  description: "151 Static Pókemons",
};

// Obtiene una lista de pokémons desde la PokeAPI con paginación
// Los datos se serializan a SimplePokemon (solo id y name)
const getPokemons = async (
  limit = 20,
  offset = 0,
): Promise<SimplePokemon[]> => {
  // fetch devuelve un Response, .json() lee el body y lo convierte a objeto JS
  const data: PokemonResponse = await fetch(
    `https://pokeapi.co/api/v2/pokemon?limit=${limit}&offset=${offset}`,
  ).then((res) => res.json());

  // Extrae el id desde la URL: ".../pokemon/25"
  const pokemons = data.results.map((pokemon) => ({
    id: pokemon.url.split("/").at(-2)!,
    name: pokemon.name,
  }));

  return pokemons;
};

// Página de listado de pokémons - generación estática (SSG)
export default async function PokemonsPage() {
  "use cache";
  const pokemons = await getPokemons(151);
  return (
    <div className="flex flex-col">
      <span className="text-5xl my-2">
        Listado de Pokemons <small className="text-blue-500">estático</small>
      </span>

      <PokemonGrid pokemons={pokemons} />
    </div>
  );
}
