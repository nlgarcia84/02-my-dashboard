"use client";

import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { toggleFavorite } from "@/store/pokemons/pokemons";
import Image from "next/image";
import Link from "next/link";
import { IoHeart, IoHeartOutline } from "react-icons/io5";
import { SimplePokemon } from "../../store/pokemons/interfaces/simple-pokemon";

interface PokemonCardProps {
  pokemon: SimplePokemon;
}

// Tarjeta individual de pokémon con imagen, nombre y enlace a detalle
export const PokemonCard = ({ pokemon }: PokemonCardProps) => {
  const { id, name } = pokemon;
  const isFavourite = useAppSelector((state) => !!state.pokemons[id]);
  const dispatch = useAppDispatch();
  const onToggle = () => {
    dispatch(toggleFavorite(pokemon));
  };
  return (
    <div className="mx-auto right-0 mt-2 w-60">
      <div className="bg-white rounded overflow-hidden shadow-lg">
        <div className="flex flex-col items-center justify-center text-center p-6 bg-gray-800">
          <Image
            key={pokemon.id}
            src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/dream-world/${id}.svg`}
            width={0}
            height={0}
            alt={pokemon.name}
            priority={false}
            style={{ width: "auto", height: "100px" }}
          />
          <p className="pt-2 text-lg font-semibold text-gray-50 capitalize">
            {name}
          </p>

          <div className="mt-5">
            <Link
              href={`/dashboard/pokemon/${name}`}
              className="border rounded-full py-2 px-4 text-xs font-semibold text-gray-100"
            >
              Más información
            </Link>
          </div>
        </div>
        <div onClick={onToggle}>
          <div className="px-4 py-2 hover:bg-gray-100 flex items-center cursor-pointer">
            <div className="text-red-600">
              {isFavourite ? <IoHeart /> : <IoHeartOutline />}
            </div>
            <div className="pl-3">
              <p className="text-sm font-medium text-gray-800 leading-none">
                {isFavourite ? "Es favorito" : "No es favorito"}
              </p>
              <p className="text-xs text-gray-500">View your campaigns</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
