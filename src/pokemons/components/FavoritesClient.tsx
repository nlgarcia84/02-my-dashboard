"use client";

import { useAppSelector } from "@/store/hooks";
import { useState } from "react";
import { IoHeartOutline } from "react-icons/io5";
import { PokemonGrid } from "./PokemonGrid";

export const FavoritesClient = () => {
  const favorites = useAppSelector((state) => Object.values(state.pokemons));
  const [pokemons, setPokemons] = useState(favorites);
  return (
    <>
      {pokemons.length === 0 ? (
        <NoFavorites />
      ) : (
        <PokemonGrid pokemons={pokemons} />
      )}
    </>
  );
};

export const NoFavorites = () => {
  return (
    <div className="flex flex-col h-[50vh] items-center justify-center">
      <IoHeartOutline size={100} className="text-red-500" />
      <span>No hay favoritos</span>
    </div>
  );
};
