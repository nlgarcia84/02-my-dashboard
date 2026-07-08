import { FavoritesClient } from "@/pokemons";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Favoritos",
  description: "Listado de Pokemones favoritos",
};

// Página de listado de pokémons - generación estática (SSG)

export default async function PokemonsPage() {
  // return <FavoritesClient />;
  return (
    <div className="flex flex-col">
      <span className="text-5xl my-2">
        Pokémons Favoritos <small className="text-blue-500">Global State</small>
      </span>
      <FavoritesClient />
    </div>
  );
}
